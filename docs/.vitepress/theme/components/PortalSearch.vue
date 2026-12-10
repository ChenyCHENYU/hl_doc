<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import { useRouter } from "vitepress";
import {
  highlights, indexEntry, isDirectSearchMatch, matchSearch, searchExcerpt, searchGroups,
  type SearchEntry, type SearchGroup,
} from "../../data/search-core";
import { featuredSearches } from "../../data/search-featured";
import { loadArticleIndex, loadCatalogIndex, loadQuickIndex } from "../../data/search-index";
import { usePageQuery } from "../query-state";

const props = defineProps<{ compact?: boolean; home?: boolean }>();
const emit = defineEmits<{ navigate: [] }>();
const router = useRouter();
const id = useId();
const searchInput = ref<HTMLInputElement>();
const results = ref<HTMLOListElement>();
const input = ref("");
const group = ref<SearchGroup | "全部">("全部");
const INITIAL_LIMIT = 18;
const MAX_SHARED_LIMIT = 1000;
const limit = ref(INITIAL_LIMIT);
const submitting = ref(false);
const composing = ref(false);
const loadState = ref<"idle" | "loading" | "ready" | "partial">("idle");
const quick = shallowRef<ReturnType<typeof indexEntry>[]>(featuredSearches.map(indexEntry));
const catalog = shallowRef<typeof quick.value>([]);
const articles = shallowRef<typeof quick.value>([]);
const targetLabels: Record<SearchGroup, string> = {
  攻略: "看攻略", 地图: "查地点", 宠物: "看图鉴", 物品: "看物品",
  天关: "查关卡", 专题: "看帮助", 文库: "读原文", 站内: "打开页面",
};
const examples = ["苦行龟", "五转要什么", "第五十关", "水任务第六步", "常枫 40,20"];
let mounted = false;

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
const direct = computed(() => {
  const first = shown.value[0];
  if (!query.value || !first || !isDirectSearchMatch(first, query.value)) return null;
  const sameTitle = matches.value.some((item, position) => position > 0 && item.group === first.group && item.title === first.title);
  return sameTitle ? null : first;
});
const resultsUrl = computed(() => {
  if (!query.value) return "/search/";
  const params = new URLSearchParams({ q: query.value });
  if (group.value !== "全部") params.set("group", group.value);
  return `/search/?${params}`;
});
const isLoading = computed(() => query.value && (loadState.value === "loading" || loadState.value === "idle"));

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

async function loadIndexes() {
  if (!mounted || loadState.value === "ready" || loadState.value === "loading") return;
  loadState.value = "loading";
  const requests = [
    loadQuickIndex().then((entries) => { quick.value = entries; }),
    loadCatalogIndex().then((entries) => { catalog.value = entries; }),
  ];
  if (isFull.value) {
    requests.push(loadArticleIndex().then((entries) => { articles.value = entries; }));
  }
  const responses = await Promise.allSettled(requests);
  loadState.value = responses.some((item) => item.status === "rejected") ? "partial" : "ready";
}

watch(query, () => {
  if (query.value && !composing.value) void loadIndexes();
});

onMounted(() => {
  mounted = true;
  if (props.compact) searchInput.value?.focus();
  if (query.value) void loadIndexes();
});
onBeforeUnmount(() => {
  mounted = false;
});

function chooseExample(value: string) {
  input.value = value;
  group.value = "全部";
  limit.value = INITIAL_LIMIT;
  searchInput.value?.focus();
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

function focusResult(event: KeyboardEvent, offset: number) {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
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
  void router.go(url);
}

async function submitSearch() {
  if (!query.value || composing.value || submitting.value) return;
  if (direct.value || !isFull.value) {
    submitting.value = true;
    emit("navigate");
    try {
      await router.go(direct.value?.url ?? resultsUrl.value);
    } finally {
      submitting.value = false;
    }
    return;
  }
  if (loadState.value === "partial" && !shown.value.length) void loadIndexes();
  await nextTick();
  results.value?.querySelector("a")?.focus();
}

async function clearQuery() {
  input.value = "";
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
  <div class="field-ui ps-search" :class="{ 'ps-compact': compact, 'ps-home': home }">
    <form class="field-search ps-input" action="/search/" role="search" @submit.prevent="submitSearch">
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
        placeholder="宠物、任务、关卡、坐标"
        @keydown.down="focusResult($event, 1)"
        @keydown.up="focusResult($event, -1)"
        @input="limit = INITIAL_LIMIT"
        @compositionstart="composing = true"
        @compositionend="finishComposition"
      />
      <button v-if="query" class="ps-clear" type="button" aria-label="清空搜索" @click="clearQuery">×</button>
      <button type="submit">{{ direct ? "直达" : "搜索" }}</button>
    </form>
    <span :id="`${id}-search-keys`" class="ps-sr">用方向键在搜索结果中移动，回车打开链接。</span>

    <div v-if="!home && !query" class="ps-examples" role="group" aria-label="试试这些搜索">
      <span>试试</span>
      <button v-for="example in examples" :key="example" type="button" @click="chooseExample(example)">{{ example }}</button>
    </div>

    <template v-if="!home || query">
      <div v-if="isFull && (query || group !== '全部') && (allMatches.length || group !== '全部')" class="ps-filters" role="group" aria-label="按资料类型筛选">
        <button v-for="item in groups" :key="item" type="button" :aria-pressed="group === item" @click="chooseGroup(item)">
          {{ item }} <span>{{ item === "全部" ? allMatches.length : counts.get(item) ?? 0 }}</span>
        </button>
      </div>

      <p class="ps-state" role="status">
        <template v-if="composing">输入完成后查找</template>
        <template v-else-if="!query">常用入口</template>
        <template v-else-if="isLoading">{{ matches.length ? `已找到 ${matches.length} 条，正在补充结果` : "正在查找资料…" }}</template>
        <template v-else-if="loadState === 'partial'">已找到 {{ matches.length }} 条，部分资料暂时未能载入</template>
        <template v-else-if="matches.length">找到 {{ matches.length }} 条资料</template>
        <template v-else>未找到匹配资料</template>
      </p>
      <button v-if="loadState === 'partial' && query" class="ps-more ps-retry" type="button" @click="loadIndexes">重试加载</button>

      <ol v-if="shown.length" ref="results" class="ps-results" aria-label="搜索结果" @keydown.down="focusResult($event, 1)" @keydown.up="focusResult($event, -1)">
        <li v-for="(item, position) in shown" :key="item.url" :class="{ 'ps-direct': item === direct }">
          <span v-if="position === 1 && direct" class="ps-related-label">其他相关资料</span>
          <a :href="item.url" :class="{ 'vp-raw': compact }" @click="openLink($event, item.url)">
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
        <p v-else>试试地图名、物品名或更短的关键词，例如「玉洁桥」或「天关50」。</p>
        <button v-if="group !== '全部'" class="ps-more" type="button" @click="chooseGroup('全部')">查看全部分类</button>
        <button v-else-if="isFull" class="ps-more" type="button" @click="clearQuery">清空搜索</button>
      </div>

      <a v-if="!isFull" class="ps-all" :class="{ 'vp-raw': compact }" :href="resultsUrl" @click="openLink($event, resultsUrl)">{{ query ? "查看完整结果" : "打开完整搜索" }} <span aria-hidden="true">→</span></a>
      <button v-else-if="matches.length > shown.length && limit < MAX_SHARED_LIMIT" class="ps-more" type="button" @click="showMore">显示更多结果（还有 {{ matches.length - shown.length }} 条）</button>
      <p v-else-if="matches.length > shown.length" class="ps-state">已显示前 {{ MAX_SHARED_LIMIT }} 条。可以按资料类型缩小范围。</p>
    </template>
  </div>
</template>

<style scoped>
.ps-search { margin: 20px auto 44px; color: var(--field-ink); }
.ps-search:is(.ps-compact, .ps-home) { margin: 0; }
.ps-search.ps-home { max-width: 510px; }
.ps-search .ps-input { gap: 8px; }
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
.ps-retry { margin-bottom: 8px; }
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
  .ps-result-action { font-size: 0; }
  .ps-result-action span { font-size: 15px; }
}
</style>
