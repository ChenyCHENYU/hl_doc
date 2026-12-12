<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import { useRouter, withBase } from "vitepress";
import {
  highlights, indexEntry, matchSearch, searchExcerpt, searchGroups, selectDirectSearchMatch,
  type SearchEntry, type SearchGroup,
} from "../../data/search-core";
import { featuredSearches } from "../../data/search-featured";
import { loadArticleIndex, loadCatalogIndex, loadQuickIndex } from "../../data/search-index";
import { usePageQuery } from "../query-state";

const props = defineProps<{ compact?: boolean; home?: boolean }>();
const emit = defineEmits<{ navigate: [] }>();
const router = useRouter();
const id = useId();
const searchRoot = ref<HTMLDivElement>();
const searchInput = ref<HTMLInputElement>();
const results = ref<HTMLOListElement>();
const input = ref("");
const showHomeResults = ref(false);
const group = ref<SearchGroup | "全部">("全部");
const INITIAL_LIMIT = 18;
const MAX_SHARED_LIMIT = 1000;
const limit = ref(INITIAL_LIMIT);
const submitting = ref(false);
const composing = ref(false);
type IndexState = "idle" | "loading" | "ready" | "partial";
const lookupState = ref<IndexState>("idle");
const articleState = ref<IndexState>("idle");
const quick = shallowRef<ReturnType<typeof indexEntry>[]>(featuredSearches.map(indexEntry));
const catalog = shallowRef<typeof quick.value>([]);
const articles = shallowRef<typeof quick.value>([]);
const targetLabels: Record<SearchGroup, string> = {
  攻略: "看攻略", 地图: "查地点", 宠物: "看图鉴", 物品: "看物品",
  天关: "查关卡", 专题: "看帮助", 文库: "读原文", 站内: "打开页面",
};
const examples = ["水晶儿怎么获得", "晶天使多少灵石", "神木令3", "五转要什么", "第50关水防", "常枫 40,20"];
const homeExamples = ["水晶儿怎么获得", "神木令3", "五转要什么"];
let mounted = false;
let lookupRequest: Promise<void> | undefined;
let articleRequest: Promise<void> | undefined;

const isFull = computed(() => !props.compact && !props.home);
const query = computed(() => input.value.trim());
const index = computed(() => quick.value.concat(catalog.value, articles.value));
const allMatches = computed(() => {
  if (composing.value) return [];
  if (!query.value) return featuredSearches;
  const seen = new Set<string>();
  return matchSearch(index.value, query.value).filter((entry) => {
    const path = entry.url.replace(/\.html(?=[#?]|$)/, "");
    if (seen.has(path)) return false;
    seen.add(path);
    return true;
  });
});
const counts = computed(() => {
  const values = new Map<SearchGroup, number>();
  for (const item of allMatches.value) values.set(item.group, (values.get(item.group) ?? 0) + 1);
  return values;
});
const groups = computed(() => (["全部", ...searchGroups] as const).filter((name) =>
  name === "全部" || name === group.value || counts.value.has(name)));
const matches = computed(() => group.value === "全部" ? allMatches.value : allMatches.value.filter((entry) => entry.group === group.value));
const shown = computed(() => matches.value.slice(0, props.home ? 4 : props.compact ? 6 : limit.value));
const direct = computed(() => selectDirectSearchMatch(matches.value, query.value));
const resultsUrl = computed(() => {
  if (!query.value) return "/search/";
  const params = new URLSearchParams({ q: query.value });
  if (group.value !== "全部") params.set("group", group.value);
  return `/search/?${params}`;
});
const reloadUrl = computed(() => {
  const { path, query, hash } = router.route;
  return `${path}${query}${hash}`;
});
const needsArticles = computed(() => isFull.value || !direct.value || articleState.value === "partial");
const isLoading = computed(() => Boolean(query.value) && (
  lookupState.value === "idle" || lookupState.value === "loading" ||
  (needsArticles.value && (articleState.value === "idle" || articleState.value === "loading"))
));
const isPartial = computed(() => lookupState.value === "partial" || articleState.value === "partial");

usePageQuery(router, [input, group, limit], {
  keys: ["q", "group", "show"],
  enabled: isFull.value,
  read(params) {
    input.value = (params.get("q") ?? "").slice(0, 150);
    const value = params.get("group");
    group.value = searchGroups.find((name) => name === value) ?? "全部";
    const visibleCount = Number(params.get("show"));
    limit.value = Number.isInteger(visibleCount) && visibleCount > INITIAL_LIMIT
      ? Math.min(visibleCount, MAX_SHARED_LIMIT) : INITIAL_LIMIT;
  },
  write: () => ({ q: query.value, group: group.value === "全部" ? null : group.value,
    show: limit.value > INITIAL_LIMIT ? String(limit.value) : null }),
});

async function loadIndexes(retry = false) {
  if (!mounted) return;
  if (lookupState.value === "idle" || (retry && lookupState.value === "partial")) {
    lookupState.value = "loading";
    lookupRequest = Promise.allSettled([
      loadQuickIndex().then((entries) => { quick.value = entries; }),
      loadCatalogIndex().then((entries) => { catalog.value = entries; }),
    ]).then((responses) => {
      lookupState.value = responses.some((item) => item.status === "rejected") ? "partial" : "ready";
    });
  }
  await lookupRequest;
  // A direct match on the homepage or in the toolbar can open immediately.
  // Load the larger article index on demand if the lookup indexes cannot answer.
  if (!mounted || !query.value || !needsArticles.value) return;
  if (articleState.value === "idle" || (retry && articleState.value === "partial")) {
    articleState.value = "loading";
    articleRequest = loadArticleIndex().then((entries) => {
      articles.value = entries;
      articleState.value = "ready";
    }, () => { articleState.value = "partial"; });
  }
  await articleRequest;
}

watch(query, () => {
  if (query.value && !composing.value) void loadIndexes();
});

onMounted(() => {
  mounted = true;
  if (props.compact) searchInput.value?.focus();
  if (query.value) void loadIndexes();
  if (props.home) {
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
  }
});
onBeforeUnmount(() => {
  mounted = false;
  if (props.home) {
    document.removeEventListener("pointerdown", dismissOutside);
    document.removeEventListener("focusin", dismissOutside);
  }
});

function dismissOutside(event: Event) {
  if (event.target instanceof Node && !searchRoot.value?.contains(event.target)) showHomeResults.value = false;
}

function revealResults() {
  if (props.home) showHomeResults.value = true;
}

function dismissResults(event: KeyboardEvent) {
  if (!props.home || !showHomeResults.value || !query.value || event.isComposing) return;
  event.preventDefault();
  searchInput.value?.focus();
  showHomeResults.value = false;
}

function chooseExample(value: string) {
  input.value = value;
  group.value = "全部";
  limit.value = INITIAL_LIMIT;
  searchInput.value?.focus();
  revealResults();
}

function chooseGroup(value: SearchGroup | "全部") {
  if (value === group.value) return;
  group.value = value;
  limit.value = INITIAL_LIMIT;
}

function finishComposition() {
  composing.value = false;
  if (query.value) void loadIndexes();
}

async function focusResult(event: KeyboardEvent, offset: number) {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (props.home && query.value && !showHomeResults.value) {
    event.preventDefault();
    revealResults();
    await nextTick();
  }
  const links = [...(results.value?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? [])];
  if (!links.length) return;
  const current = links.findIndex((link) => link === document.activeElement);
  event.preventDefault();
  if (current === 0 && offset === -1) searchInput.value?.focus();
  else links[current < 0 ? (offset > 0 ? 0 : links.length - 1) : (current + offset) % links.length]?.focus();
}

function openLink(event: MouseEvent, url: string) {
  if (!props.compact || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  emit("navigate");
  void router.go(withBase(url));
}

async function submitSearch() {
  if (!query.value || composing.value || submitting.value) return;
  if (direct.value || !isFull.value) {
    submitting.value = true;
    emit("navigate");
    try {
      await router.go(withBase(direct.value?.url ?? resultsUrl.value));
    } finally {
      submitting.value = false;
    }
    return;
  }
  if (isPartial.value && !shown.value.length) void loadIndexes(true);
  await nextTick();
  results.value?.querySelector("a")?.focus();
}

async function clearQuery() {
  input.value = "";
  group.value = "全部";
  limit.value = INITIAL_LIMIT;
  await nextTick();
  searchInput.value?.focus();
}

async function showMore() {
  const firstNew = limit.value;
  limit.value = Math.min(limit.value + 24, MAX_SHARED_LIMIT);
  await nextTick();
  results.value?.querySelectorAll("a")[firstNew]?.focus();
}
</script>

<template>
  <div ref="searchRoot" class="field-ui ps-search" :class="{ 'ps-compact': compact, 'ps-home': home }" @keydown.esc="dismissResults">
    <form class="field-search ps-input" :action="withBase('/search/')" role="search" @submit.prevent="submitSearch">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" stroke-width="1.8" />
        <path d="m16 16 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
      </svg>
      <input
        ref="searchInput"
        v-model="input"
        name="q"
        type="search"
        autocomplete="off"
        enterkeyhint="search"
        maxlength="150"
        required
        aria-label="搜索幻灵宝典"
        :aria-describedby="`${id}-search-keys`"
        :placeholder="home ? '宠物名、任务、物品名' : '搜宠物、任务，或直接输入问题'"
        @focus="revealResults"
        @click="revealResults"
        @keydown.down="focusResult($event, 1)"
        @keydown.up="focusResult($event, -1)"
        @input="limit = INITIAL_LIMIT; revealResults()"
        @compositionstart="composing = true"
        @compositionend="finishComposition"
      />
      <button v-if="query" class="ps-clear" type="button" aria-label="清空搜索" @click="clearQuery">×</button>
      <button class="ps-submit" type="submit">{{ direct && !home ? "直达" : "搜索" }}</button>
    </form>
    <span :id="`${id}-search-keys`" class="ps-sr">用方向键在搜索结果中移动，回车打开链接。</span>

    <div v-if="home" class="ps-home-examples" role="group" aria-label="搜索示例">
      <span>试搜</span>
      <button v-for="example in homeExamples" :key="example" type="button" @click="chooseExample(example)">{{ example }}</button>
    </div>

    <div v-if="!home && !query" class="ps-examples" role="group" aria-label="试试这些搜索">
      <span>试试</span>
      <button v-for="example in examples" :key="example" type="button" @click="chooseExample(example)">{{ example }}</button>
    </div>

    <div v-if="!home || (query && showHomeResults)" :class="{ 'ps-home-feedback': home }">
      <div v-if="isFull && (query || group !== '全部') && (allMatches.length || group !== '全部')" class="ps-filters" role="group" aria-label="按资料类型筛选">
        <button v-for="item in groups" :key="item" type="button" :aria-pressed="group === item" @click="chooseGroup(item)">
          {{ item }} <span>{{ item === "全部" ? allMatches.length : counts.get(item) ?? 0 }}</span>
        </button>
      </div>

      <p class="ps-state" role="status">
        <template v-if="composing">输入完成后查找</template>
        <template v-else-if="!query">常用入口</template>
        <template v-else-if="isLoading">{{ matches.length ? `已找到 ${matches.length} 条，正在补充结果` : "正在查找资料…" }}</template>
        <template v-else-if="isPartial">已找到 {{ matches.length }} 条，部分资料暂时未能载入</template>
        <template v-else-if="matches.length">找到 {{ matches.length }} 条资料</template>
        <template v-else>未找到匹配资料</template>
      </p>
      <div v-if="isPartial && query && !isLoading" class="ps-recovery">
        <button class="ps-more ps-retry" type="button" @click="loadIndexes(true)">重试加载</button>
        <a v-if="isFull" class="vp-raw" :href="reloadUrl">重新打开搜索页</a>
        <a v-else :class="{ 'vp-raw': compact }" :href="withBase(resultsUrl)" @click="openLink($event, resultsUrl)">在完整搜索中重试</a>
      </div>

      <ol v-if="shown.length" ref="results" class="ps-results" aria-label="搜索结果" @keydown.down="focusResult($event, 1)" @keydown.up="focusResult($event, -1)">
        <li v-for="(item, position) in shown" :key="item.url" :class="{ 'ps-direct': item === direct }">
          <span v-if="position === 1 && direct" class="ps-related-label">其他相关资料</span>
          <a :href="withBase(item.url)" :class="{ 'vp-raw': compact }" @click="openLink($event, item.url)">
            <div class="ps-result-body">
              <div class="ps-result-meta">
                <span class="ps-kind" :data-group="item.group">{{ item.group }}</span>
                <span v-if="item === direct" class="ps-direct-label">直接定位</span>
              </div>
              <strong><template v-for="(part, partIndex) in highlights(item.title, query)" :key="partIndex">
                <mark v-if="part.hit">{{ part.text }}</mark><template v-else>{{ part.text }}</template>
              </template></strong>
              <p v-if="item.detail || item.text"><template v-for="(part, partIndex) in highlights(searchExcerpt(item, query, compact || home ? 66 : 122), query)" :key="partIndex">
                <mark v-if="part.hit">{{ part.text }}</mark><template v-else>{{ part.text }}</template>
              </template></p>
            </div>
            <span class="ps-result-action" aria-hidden="true">{{ targetLabels[item.group] }} <span>→</span></span>
          </a>
        </li>
      </ol>

      <div v-else-if="!composing && !isLoading && query" class="ps-empty">
        <p v-if="group !== '全部'">「{{ group }}」中没有匹配资料。</p>
        <p v-else>试试只输入宠物名、NPC 名或物品名。任务可以搜「神木令3」，关卡可以搜「第50关水防」。</p>
        <button v-if="group !== '全部'" class="ps-more" type="button" @click="chooseGroup('全部'); searchInput?.focus()">查看全部分类</button>
        <button v-else-if="isFull" class="ps-more" type="button" @click="clearQuery">清空搜索</button>
      </div>

      <a v-if="!isFull && !(isPartial && !isLoading)" class="ps-all" :class="{ 'vp-raw': compact }" :href="withBase(resultsUrl)" @click="openLink($event, resultsUrl)">{{ query ? "查看完整结果" : "打开完整搜索" }} <span aria-hidden="true">→</span></a>
      <button v-else-if="matches.length > shown.length && limit < MAX_SHARED_LIMIT" class="ps-more" type="button" @click="showMore">显示更多结果（还有 {{ matches.length - shown.length }} 条）</button>
      <p v-else-if="matches.length > shown.length" class="ps-state">已显示前 {{ MAX_SHARED_LIMIT }} 条。可以按资料类型缩小范围。</p>
    </div>
  </div>
</template>

<style scoped>
.ps-search { margin: 20px auto 44px; color: var(--field-ink); }
.ps-search:is(.ps-compact, .ps-home) { margin: 0; }
.ps-search.ps-home { position: relative; max-width: 35rem; }
.ps-search .ps-input { gap: 8px; }
.ps-home .ps-input { gap: 11px; min-height: 60px; padding: 6px 6px 6px 15px; border-radius: 11px; border-color: color-mix(in srgb, var(--field-accent) 38%, var(--field-line)); background: var(--field-paper); }
.ps-home .ps-input:focus-within { border-color: var(--field-accent); }
.ps-home .ps-input > svg { color: var(--field-accent); }
.ps-home .ps-input .ps-submit { min-width: 75px; min-height: 46px; border-radius: 7px; background: var(--field-accent); color: var(--field-bg); font-size: 15px; }
.ps-home .ps-input .ps-submit:focus-visible { outline-color: var(--field-bg); }
.ps-home-examples { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px; padding-top: 8px; color: var(--field-muted); font-size: 13px; }
.ps-home-examples > span { padding-inline-end: 4px; }
.ps-home-examples button { padding: 3px 8px; min-height: 30px; border-radius: 5px; color: var(--field-ink); background: var(--field-tint); }
.ps-home-examples button:hover { color: var(--field-accent); }
.ps-home-feedback { position: absolute; inset: calc(100% + 6px) 0 auto; z-index: 4; max-height: min(65dvh, 27rem); padding: 10px; overflow-y: auto; overscroll-behavior: contain; border: 1px solid var(--field-line); border-radius: 10px; background: var(--field-bg); box-shadow: 0 12px 30px #0006; }
.ps-home-feedback .ps-state { margin-block: 0 8px; }
.ps-home-feedback .ps-all { padding-inline-start: 4px; }
.ps-search .ps-input .ps-clear {
  flex: none; width: 32px; min-height: 36px; padding: 0;
  color: var(--field-muted); background: transparent; font-size: 21px; line-height: 1;
}
.ps-search .ps-input .ps-clear:hover { background: var(--field-tint); color: var(--field-ink); }
.ps-search .ps-input .ps-clear:focus-visible { outline: 2px solid var(--field-accent); outline-offset: -2px; }
.ps-search input::-webkit-search-cancel-button { appearance: none; }
.ps-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ps-examples, .ps-filters { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
.ps-examples { margin: 12px 0; color: var(--field-muted); font-size: 13px; }
.ps-filters { margin: 15px 0 10px; }
.ps-examples button, .ps-filters button, .ps-more {
  padding: 5px 10px; min-height: 36px; border: 1px solid var(--field-line); border-radius: 7px;
  color: var(--field-ink); background: var(--field-paper); font-size: 13px;
}
.ps-examples button:hover, .ps-more:hover { border-color: var(--field-accent); }
.ps-filters button span { margin-inline-start: 2px; opacity: .88; font-variant-numeric: tabular-nums; }
.ps-filters button[aria-pressed="true"] { background: var(--field-action); color: var(--field-action-text); border-color: transparent; }
.ps-search .ps-state { margin: 13px 0 8px; color: var(--field-muted); font-size: 13px; }
.ps-recovery { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; margin-bottom: 8px; }
.ps-recovery a { color: var(--field-accent); font-size: 13px; }
.ps-search .ps-results { display: grid; gap: 7px; padding: 0; margin: 0; list-style: none; }
.ps-search .ps-results li { list-style: none; padding: 0; margin: 0; }
.ps-search .ps-results a {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 12px;
  min-height: 63px; padding: 10px 13px; color: var(--field-ink); background: var(--field-paper);
  border: 1px solid var(--field-line); border-radius: 9px; text-decoration: none;
}
.ps-search .ps-results a:hover, .ps-search .ps-results a:focus-visible { border-color: var(--field-accent); background: var(--field-bg); }
.ps-search .ps-direct a { border-color: var(--field-wood); background: color-mix(in srgb, var(--field-wood) 8%, var(--field-paper)); }
.ps-result-body { min-width: 0; }
.ps-result-meta { display: flex; gap: 7px; align-items: baseline; }
.ps-kind { color: var(--field-accent); font-size: 12px; font-weight: 650; }
.ps-kind[data-group="攻略"] { color: var(--field-fire); }
.ps-kind[data-group="地图"], .ps-kind[data-group="宠物"], .ps-direct-label { color: var(--field-wood); }
.ps-direct-label, .ps-related-label { font-size: 12px; font-weight: 650; }
.ps-related-label { display: block; margin: 5px 0 5px; color: var(--field-muted); }
.ps-results strong { display: block; font-size: 15px; font-weight: 730; line-height: 1.45; overflow-wrap: anywhere; }
.ps-search .ps-results p, .ps-search .ps-empty p { margin: 3px 0 0; color: var(--field-muted); line-height: 1.55; font-size: 13px; overflow-wrap: anywhere; }
.ps-result-action { color: var(--field-accent); font-size: 12px; font-weight: 650; white-space: nowrap; }
.ps-result-action span { margin-inline-start: 3px; }
.ps-results mark { color: inherit; background: color-mix(in srgb, var(--field-accent) 22%, transparent); border-radius: 2px; }
.ps-all { display: inline-flex; min-height: 40px; align-items: center; gap: 5px; color: var(--field-accent); font-size: 13px; font-weight: 650; }
.ps-results + .ps-more, .ps-empty .ps-more { margin-top: 10px; }
.ps-search:is(.ps-home, .ps-compact) .ps-results a { padding: 8px 10px; }
@media (max-width: 460px) {
  .ps-search .ps-input { gap: 4px; padding-inline-start: 9px; }
  .ps-search .ps-input button { padding-inline: 9px; font-size: 13px; }
  .ps-home .ps-input .ps-submit { min-width: 61px; font-size: 14px; }
  .ps-home-examples { gap: 3px 5px; }
  .ps-home-examples button { min-height: 36px; padding-inline: 6px; }
  .ps-result-action { font-size: 0; }
  .ps-result-action span { font-size: 15px; }
}
</style>
