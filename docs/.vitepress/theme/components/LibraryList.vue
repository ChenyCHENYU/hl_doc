<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import library from "../../data/library.json";
import { normalizeLookup, readResultLimit, usePageQuery } from "../query-state";

interface LibEntry {
  slug: string;
  title: string;
  cat: string;
  paras: number;
}

const entries = library as LibEntry[];
const cats = ["全部", ...Array.from(new Set(entries.map((e) => e.cat)))];
const activeCat = ref("全部");
const keyword = ref("");
const pageSize = 24;
const limit = ref(pageSize);
const cards = ref<HTMLElement>();

usePageQuery(useRouter(), [activeCat, keyword, limit], {
  keys: ["cat", "q", "show"],
  read(params) {
    const requested = params.get("cat") ?? "全部";
    activeCat.value = cats.includes(requested) ? requested : "全部";
    keyword.value = params.get("q") ?? "";
    limit.value = readResultLimit(params.get("show"), pageSize, entries.length);
  },
  write: () => ({
    cat: activeCat.value === "全部" ? null : activeCat.value,
    q: keyword.value.trim(),
    show: limit.value > pageSize ? String(limit.value) : null,
  }),
});

const filtered = computed(() => {
  const k = normalizeLookup(keyword.value);
  return entries.filter((e) => {
    if (activeCat.value !== "全部" && e.cat !== activeCat.value) return false;
    if (!k) return true;
    return normalizeLookup(`${e.title} ${e.cat}`).includes(k);
  });
});
const visible = computed(() => filtered.value.slice(0, limit.value));

function selectCategory(category: string) {
  if (category === activeCat.value) return;
  activeCat.value = category;
  limit.value = pageSize;
}

async function showMore() {
  const firstNew = visible.value.length;
  limit.value = Math.min(limit.value + pageSize, filtered.value.length);
  await nextTick();
  cards.value?.querySelectorAll("a")[firstNew]?.focus();
}

const CAT_COLOR: Record<string, string> = {
  宠物练级: "#5cae7d",
  宠物养成: "#b8860b",
  宠物分布: "#5b9bd5",
  "锻造-武器": "#d15a5a",
  "锻造-防具": "#4d8fd1",
  "锻造-饰品": "#9a7fd1",
  "锻造-其他": "#c4875a",
  战斗与PK: "#d1893b",
  天关攻略: "#d4af78",
  任务与飞升: "#72b7a4",
  综合其他: "#97a0b0",
};

const CAT_ICON: Record<string, string> = {
  宠物练级: "练",
  宠物养成: "养",
  宠物分布: "布",
  "锻造-武器": "武",
  "锻造-防具": "甲",
  "锻造-饰品": "饰",
  "锻造-其他": "锻",
  战斗与PK: "斗",
  天关攻略: "关",
  任务与飞升: "升",
  综合其他: "汇",
};
</script>

<template>
  <div class="pc-wrap field-ui">
    <div class="pc-toolbar">
      <div class="pc-tabs" role="group" aria-label="文库分类">
        <button
          v-for="c in cats"
          :key="c"
          class="pc-tab"
          type="button"
          :aria-pressed="activeCat === c"
          :class="{ active: activeCat === c }"
          @click="selectCategory(c)"
        >
          {{ c }}<span v-if="c !== '全部'" class="lib-tab-count">{{ entries.filter((e) => e.cat === c).length }}</span>
        </button>
      </div>
      <input v-model="keyword" class="item-search pc-search" type="search" placeholder="搜索标题或主题" aria-label="搜索文库标题或主题" @input="limit = pageSize" />
    </div>

    <p class="item-count" role="status">找到 {{ filtered.length }} 篇 · 显示 {{ visible.length }} 篇 / 文库共 {{ entries.length }} 篇</p>

    <div ref="cards" class="lib-grid">
      <a v-for="e in visible" :key="e.slug" :href="withBase(`/guide/library/${e.slug}`)" class="lib-card" :style="{ borderLeftColor: CAT_COLOR[e.cat] ?? 'var(--vp-c-divider)' }">
        <span class="lib-icon" aria-hidden="true" :style="{ borderColor: (CAT_COLOR[e.cat] ?? '#b8860b') + '55', background: (CAT_COLOR[e.cat] ?? '#b8860b') + '14' }">{{ CAT_ICON[e.cat] ?? "汇" }}</span>
        <div class="lib-body">
          <div class="lib-title">{{ e.title }}</div>
          <div class="lib-meta">
            <span class="lib-cat">{{ e.cat }}</span>
            <span>{{ e.paras }} 段</span>
          </div>
        </div>
        <svg class="lib-arrow" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </a>
    </div>
    <button v-if="visible.length < filtered.length" type="button" class="lib-more" @click="showMore">
      显示更多文章（还剩 {{ filtered.length - visible.length }} 篇）
    </button>
    <p v-else-if="!visible.length">未找到文章，可以换个词或切回「全部」。</p>
  </div>
</template>

<style scoped>
.lib-more { margin-top: 16px; min-height: 44px; border: 1px solid var(--field-line); border-radius: 8px; padding: 6px 13px; color: var(--field-accent); background: var(--field-paper); font-weight: 650; }
.lib-more:hover { border-color: var(--field-accent); }
.lib-tab-count {
  font-size: 12px;
  color: var(--field-muted);
  margin-left: 4px;
}

.lib-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 10px;
  margin: 12px 0 24px;
}

.lib-card {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  border: 1px solid var(--vp-c-divider);
  border-left: 3px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 14px 16px;
  text-decoration: none;
  background: var(--vp-c-bg-soft);
  transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s;
}

.lib-card:hover {
  border-color: rgba(184, 134, 11, 0.45);
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(184, 134, 11, 0.12);
}

.dark .lib-card:hover {
  border-color: rgba(240, 201, 78, 0.45);
  box-shadow: 0 8px 20px rgba(240, 201, 78, 0.16);
}

.lib-icon {
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 800;
  color: var(--vp-c-brand-1);
  background: rgba(184, 134, 11, 0.08);
  border: 1px solid rgba(184, 134, 11, 0.22);
  border-radius: 10px;
}

.dark .lib-icon {
  background: rgba(240, 201, 78, 0.1);
  border-color: rgba(240, 201, 78, 0.28);
}

.lib-body {
  min-width: 0;
  flex: 1;
}

.lib-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.lib-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--field-muted);
}

.lib-cat {
  color: var(--vp-c-brand-1);
}

.lib-arrow {
  flex-shrink: 0;
  color: var(--vp-c-brand-1);
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.15s, transform 0.15s;
}

.lib-card:is(:hover, :focus-visible) .lib-arrow {
  opacity: 1;
  transform: translateX(0);
}
@media (max-width: 420px) {
  .lib-card { gap: 9px; padding: 11px 10px; }
  .lib-icon { width: 32px; height: 32px; }
  .pc-search { font-size: 16px; }
}
</style>
