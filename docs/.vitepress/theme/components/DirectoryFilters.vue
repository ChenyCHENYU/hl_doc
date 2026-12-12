<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vitepress";
import { normalizeLookup, usePageQuery } from "../query-state";

export interface FilterRow {
  id: string;
  servers: string[];
  topics: string[];
  keywords: string[];
}
const props = defineProps<{
  rows: FilterRow[]; param: "merchant" | "listing" | "group"; placeholder: string; category: string;
}>();
const keyword = ref("");
const server = ref("");
const topic = ref("");
const selected = ref("");
const servers = computed(() => [...new Set(props.rows.flatMap(row => row.servers))]);
const topics = computed(() => [...new Set(props.rows.flatMap(row => row.topics))]);
const matches = computed(() => {
  const words = normalizeLookup(keyword.value).split(/\s+/);
  return props.rows.filter(row => {
    if ((selected.value && selected.value !== row.id) || (server.value && !row.servers.includes(server.value))
      || (topic.value && !row.topics.includes(topic.value))) return false;
    const text = normalizeLookup([...row.keywords, ...row.topics, ...row.servers].join(" "));
    return words.every(word => text.includes(word));
  }).map(row => row.id);
});
const active = computed(() => Boolean(selected.value || keyword.value || server.value || topic.value));
function clear() {
  selected.value = keyword.value = server.value = topic.value = "";
}

const categoryKey = props.param === "listing" ? "kind" : "topic";
const stockTab = props.param === "listing" ? { tab: "listings" } : {};
usePageQuery(useRouter(), [selected, keyword, server, topic], {
  keys: [props.param, "q", "server", categoryKey, ...Object.keys(stockTab)],
  read(params) {
    const id = params.get(props.param);
    selected.value = props.rows.some(row => row.id === id) ? id! : "";
    keyword.value = params.get("q") ?? "";
    server.value = servers.value.find(name => name === params.get("server")) ?? "";
    topic.value = topics.value.find(name => name === params.get(categoryKey)) ?? "";
  },
  write: () => ({ ...stockTab, [props.param]: selected.value, q: keyword.value, server: server.value, [categoryKey]: topic.value }),
});
</script>

<template>
  <div v-if="rows.length" class="directory-filter field-ui vp-raw">
    <div class="filters-row">
      <label class="field-search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
        </svg>
        <input v-model="keyword" type="search" :aria-label="placeholder" :placeholder="placeholder" @input="selected = ''" />
      </label>
      <label class="field-select"><select v-model="server" aria-label="按区服筛选" @change="selected = ''">
        <option value="">全部区服</option>
        <option v-for="value in servers" :key="value">{{ value }}</option>
      </select></label>
      <label class="field-select"><select v-model="topic" :aria-label="'按' + category + '筛选'" @change="selected = ''">
        <option value="">全部{{ category }}</option>
        <option v-for="value in topics" :key="value">{{ value }}</option>
      </select></label>
    </div>
    <div v-if="active" class="filter-summary">
      <span role="status">{{ matches.length ? '匹配 ' + matches.length + ' 项' : '没有符合条件的记录' }}</span>
      <button type="button" @click="clear">清空筛选</button>
    </div>
    <slot :ids="matches" />
  </div>
  <slot v-else name="empty" />
</template>

<style scoped>
.directory-filter { margin-block: 16px 26px; }
.filters-row { display: grid; grid-template-columns: minmax(0, 1fr) repeat(2,minmax(132px, 18%)); gap: 9px; margin-bottom: 17px; }
.field-search { padding-block: 0; min-width: 0; border-radius: 9px; }
.field-select { position: relative; display: flex; min-width: 0; }
.field-select::after { content: ""; position: absolute; right: 15px; top: calc(50% - 6px); width: 8px; height: 8px; border-right: 1.5px solid; border-bottom: 1.5px solid; transform: rotate(45deg); pointer-events: none; }
.filters-row select {
  padding: 0 32px 0 11px;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  min-height: 46px;
  color: var(--field-ink);
  background: var(--field-paper);
  border: 1px solid var(--field-line);
  border-radius: 9px;
  font-size: 16px;
  appearance: none;
}
.filter-summary { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: -7px 0 9px; color: var(--field-muted); font-size: 14px; }
.filter-summary button { color: var(--field-accent); min-height: 40px; }
@media (max-width: 700px) {
  .filters-row { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .field-search { grid-column: 1 / -1; }
}
</style>
