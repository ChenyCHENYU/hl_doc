<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { data as rows } from "../../data/pet-attributes.data";
import { EVO_ELEMENTS } from "../evolution";
import { usePageQuery, normalizeLookup, readResultLimit } from "../query-state";
import PetArt from "./PetArt.vue";
import PetQuickView from "./PetQuickView.vue";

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
    <p class="item-count" role="status">共 {{ rows.length }} 条原稿记录 · 符合 {{ matches.length }} 条 · 当前显示 {{ visible.length }} 条</p>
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
          <span>{{ EVO_ELEMENTS[row.element]?.label }}系 · {{ row.group }}</span>
        </header>
        <dl>
          <div><dt>一级攻 / 防 / 敏 / 血</dt><dd>{{ row.stats.map(v => v ?? "—").join(" / ") }}</dd></div>
          <div><dt>三围 / 生命成长</dt><dd>{{ row.growth.map(v => v ?? "—").join(" / ") }}</dd></div>
          <div><dt>攻 / 防 / 敏占比</dt><dd>{{ row.distribution || "—" }}</dd></div>
          <div v-if="row.type"><dt>原稿类型栏</dt><dd>{{ row.type }}</dd></div>
        </dl>
        <footer><span>{{ row.source }}<template v-if="!row.complete"> · 资料待核</template></span>
          <span v-if="!row.pet">未关联旧图鉴</span>
        </footer>
      </article>
    </div>
    <button v-if="visible.length < matches.length" type="button" class="pc-tab" @click="more">显示更多记录</button>
    <button v-if="!matches.length" type="button" class="pc-tab" @click="reset">清除筛选</button>
    <PetQuickView ref="preview" :pet-ids="petIds" />
  </div>
</template>

<style scoped>
.filters { display: flex; flex-wrap: wrap; gap: 8px; margin-block: 18px 8px; }
.filters input { flex: 1 1 12rem; min-width: 0; }
.filters select { min-height: 40px; padding: 4px 10px; border: 1px solid var(--field-line); border-radius: 7px; background: var(--field-paper); color: var(--field-ink); appearance: auto; }
.records { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: 12px; margin-block: 12px; }
article { display: flex; flex-direction: column; padding: 14px; background: var(--field-paper); border: 1px solid var(--field-line); border-radius: 10px; }
header, footer { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; }

header { align-items: center; min-height: 42px; padding-bottom: 7px; border-bottom: 1px solid var(--field-line); }
.record-pet { display: inline-flex; align-items: center; gap: 7px; min-height: 38px; }
.record-pet strong { color: var(--field-accent); }
.record-pet:hover strong, .record-pet:focus-visible strong { text-decoration: underline; }
.record-art { --art-padding: 0px; width: 40px; flex: none; }
header strong { font-size: 18px; color: var(--field-ink); }
header span, footer, dt { color: var(--field-muted); font-size: 12px; }
dl { margin: 10px 0; }
dl div { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
dd { margin: 0; font-size: 13px; font-variant-numeric: tabular-nums; text-align: end; }
footer { margin-top: auto; padding-top: 7px; border-top: 1px solid var(--field-line); }

</style>
