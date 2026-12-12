<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { data as rows } from "../../data/pet-attributes.data";
import { EVO_ELEMENTS } from "../evolution";
import { usePageQuery, normalizeLookup, readResultLimit } from "../query-state";
import PetArt from "./PetArt.vue";
import PetQuickView from "./PetQuickView.vue";

const labels = ["攻击", "防御", "敏捷", "生命"];
const q = ref("");
const element = ref("");
const scope = ref("");
const limit = ref(24);
const list = ref<HTMLElement | null>(null);
const preview = ref<InstanceType<typeof PetQuickView> | null>(null);
usePageQuery(useRouter(), [q, element, scope, limit], {
  keys: ["q", "element", "scope", "show"],
  read(params) {
    q.value = params.get("q") ?? "";
    const code = params.get("element") ?? "";
    element.value = Object.hasOwn(EVO_ELEMENTS, code) ? code : "";
    const status = params.get("scope") ?? "";
    scope.value = ["review", "unmatched"].includes(status) ? status : "";
    limit.value = readResultLimit(params.get("show"), 24, rows.length);
  },
  write: () => ({ q: q.value, element: element.value, scope: scope.value, show: limit.value > 24 ? String(limit.value) : "" }),
});
const matches = computed(() => rows.filter(row => {
  if (element.value && row.element !== element.value) return false;
  if (scope.value === "review" && row.complete || scope.value === "unmatched" && row.pet) return false;
  const query = normalizeLookup(q.value);
  return !query || [row.name, row.pet?.name, row.group, row.type].some(term => term && normalizeLookup(term).includes(query));
}));
const petIds = computed(() => matches.value.flatMap(row => row.pet ? [row.pet.id] : []));
const visible = computed(() => matches.value.slice(0, limit.value));
function reset() { q.value = ""; element.value = ""; scope.value = ""; limit.value = 24; }
async function more() {
  const next = limit.value;
  limit.value += 24;
  await nextTick();
  list.value?.querySelectorAll<HTMLElement>("article")[next]?.focus();
}
</script>

<template>
  <div class="field-ui attributes">
    <div class="filters">
      <input v-model="q" class="item-search" type="search" aria-label="按原名、图鉴名或类型查属性" placeholder="搜宠名、养成分类或类型" @input="limit = 24" />
      <select v-model="element" aria-label="筛选五行" @change="limit = 24">
        <option value="">全部五行</option>
        <option v-for="(info, key) in EVO_ELEMENTS" :key="key" :value="key">{{ info.label }}系</option>
      </select>
      <select v-model="scope" aria-label="筛选属性记录" @change="limit = 24">
        <option value="">全部记录</option><option value="review">资料待核</option><option value="unmatched">未关联旧图鉴</option>
      </select>
    </div>
    <p class="item-count" role="status">{{ matches.length === rows.length ? "共" : "匹配" }} {{ matches.length }} 条 · 已显示 {{ visible.length }} 条</p>
    <div ref="list" class="records">
      <article v-for="row in visible" :key="row.element + row.name" tabindex="-1">
        <header>
          <a v-if="row.pet" class="record-pet vp-raw" :aria-label="row.name === row.pet.name ? `查看${row.name}档案` : `${row.name}，查看${row.pet.name}档案`" :href="withBase(`/pets/${row.pet.id}`)" aria-haspopup="dialog"
            @click="preview?.openFromLink($event, row.pet.id)">
            <PetArt v-if="row.pet.artKey" class="record-art" size="thumbnail" :image="{ ossKey: row.pet.artKey }"
              :glyph="EVO_ELEMENTS[row.element]?.label" :color="EVO_ELEMENTS[row.element]?.color" />
            <strong>{{ row.name }}</strong>
          </a>
          <strong v-else>{{ row.name }}</strong>
          <span class="record-group"><i :style="{ background: EVO_ELEMENTS[row.element]?.color }"></i>{{ EVO_ELEMENTS[row.element]?.label }}系 · {{ row.group }}</span>
        </header>
        <dl class="level-stats" aria-label="一级属性">
          <div v-for="(stat, i) in row.stats" :key="i"><dt>{{ labels[i] }}</dt><dd>{{ stat ?? "—" }}</dd></div>
        </dl>
        <dl class="record-details">
          <div><dt>成长 · 三围 / 生命</dt><dd>{{ row.growth.map(v => v ?? "—").join(" / ") }}</dd></div>
          <div><dt>攻 / 防 / 敏占比</dt><dd>{{ row.distribution || "—" }}</dd></div>
          <div v-if="row.type"><dt>原稿类型</dt><dd>{{ row.type }}</dd></div>
        </dl>
        <footer><span>{{ row.source }}<template v-if="!row.complete"> · 资料待核</template></span>
          <span v-if="!row.pet">未关联旧图鉴</span>
        </footer>
      </article>
    </div>
    <button v-if="visible.length < matches.length" type="button" class="pc-tab more" @click="more">显示更多记录（剩余 {{ matches.length - visible.length }} 条）</button>
    <button v-if="!matches.length" type="button" class="pc-tab" @click="reset">清除筛选</button>
    <PetQuickView ref="preview" :pet-ids="petIds" />
  </div>
</template>

<style scoped>
.filters { display: grid; grid-template-columns: minmax(0, 1fr) 9rem 11rem; gap: 8px; margin-block: 18px 8px; }
.filters input { min-width: 0; font-size: 16px; }
.filters select {
  min-width: 0; width: 100%; min-height: 44px; font-size: 16px;
  padding: 6px 28px 6px 10px; border: 1px solid var(--field-line); border-radius: 8px;
  appearance: none; -webkit-appearance: none;
  color: var(--field-ink); background: var(--field-paper) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='8' viewBox='0 0 14 8'%3E%3Cpath d='M2 1l5 5 5-5' fill='none' stroke='%23bbbdb0' stroke-width='1.5'/%3E%3C/svg%3E") no-repeat right 10px center;
}
@media (forced-colors: active) { .filters select { appearance: auto; background-image: none; } }
.records { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr)); gap: 12px; margin-block: 12px; }
article { display: flex; flex-direction: column; padding: 14px; background: var(--field-paper); border: 1px solid var(--field-line); border-radius: 10px; }
header, footer { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; }

header { align-items: center; min-height: 44px; }
.record-pet { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; text-decoration: none; }
.record-pet strong { color: var(--field-accent); }
.record-pet:hover strong, .record-pet:focus-visible strong { text-decoration: underline; }
.record-art { --art-padding: 0px; width: 46px; flex: none; }
header strong { font-size: 18px; color: var(--field-ink); }
.record-group, footer, dt { color: var(--field-muted); font-size: 13px; }
.record-group { display: flex; gap: 6px; align-items: center; }
.record-group i { width: 7px; height: 7px; border-radius: 50%; }
dd { margin: 0; font-size: 14px; color: var(--field-ink); font-variant-numeric: tabular-nums; }
.level-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 10px 0; padding: 9px 0; background: var(--field-bg); border-radius: 8px; text-align: center; }
.level-stats > div + div { border-left: 1px solid var(--field-line); }
.level-stats dd { font-size: 17px; font-weight: 650; }
.record-details { margin: 0 0 10px; display: grid; gap: 5px; }
.record-details div { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.record-details dd { text-align: end; overflow-wrap: anywhere; }
footer { font-size: 12px; margin-top: auto; padding-top: 9px; border-top: 1px solid var(--field-line); }
.more { display: block; margin: 16px auto; min-height: 44px; color: var(--field-accent); }
@media (max-width: 620px) {
  .filters { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
  .filters input { grid-column: 1 / -1; }
  .more { width: 100%; }
  article { padding: 12px; }
}
</style>
