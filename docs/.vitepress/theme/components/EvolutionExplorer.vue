<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { usePageQuery } from "../query-state";
import codex from "../../data/pet-codex.json";
import { buildEvolutionGraph, computeLineages, EVO_ELEMENTS, type EvoPet, type Lineage } from "../evolution";
import PetArt from "./PetArt.vue";
import PetQuickView from "./PetQuickView.vue";

const all = computeLineages(codex as EvoPet[]);
const special = buildEvolutionGraph(codex as EvoPet[]).edges.filter((edge) => edge.kind === "historical_special");
const tabs = [{ code: "", label: "全部" }, ...Object.entries(EVO_ELEMENTS).map(([code, { label }]) => ({ code, label }))];
const active = ref("");
const keyword = ref("");
usePageQuery(useRouter(), [active, keyword], {
  keys: ["element", "q"],
  read(params) {
    const element = params.get("element") ?? "";
    active.value = Object.hasOwn(EVO_ELEMENTS, element) ? element : "";
    keyword.value = params.get("q") ?? "";
  },
  write: () => ({ element: active.value, q: keyword.value }),
});
const quickView = ref<InstanceType<typeof PetQuickView> | null>(null);

const shown = computed<Lineage[]>(() => {
  let list = all;
  if (active.value) list = list.filter(l => l.element === active.value);
  const k = keyword.value.trim();
  if (k) {
    list = list.filter((l) => l.chain.some((p) => p.name.includes(k)));
  }
  return list;
});
const shownSpecial = computed(() => {
  const k = keyword.value.trim();
  return special.filter((edge) => (!active.value || edge.from.element === active.value)
    && (!k || edge.from.name.includes(k) || edge.targetName.includes(k)));
});
const shownPetIds = computed(() => Array.from(new Set([
  ...shown.value.flatMap((lineage) => lineage.chain.map((pet) => pet.id)),
  ...shownSpecial.value.flatMap((edge) => edge.to ? [edge.from.id, edge.to.id] : [edge.from.id]),
])));

const petCount = new Set([...all.flatMap((lineage) => lineage.chain.map((pet) => pet.id)),
  ...special.flatMap((edge) => edge.to ? [edge.from.id, edge.to.id] : [edge.from.id])]).size;

function tier(i: number, len: number): string {
  return i === 0 ? "起点" : i === len - 1 ? "资料链尾" : `第 ${i} 阶`;
}
</script>

<template>
  <div class="ex-wrap">
    <div class="pc-toolbar">
      <div class="pc-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.code"
          class="pc-tab"
          type="button"
          :aria-pressed="active === tab.code"
          :class="{ active: active === tab.code }"
          @click="active = tab.code"
        >
          {{ tab.label }}
        </button>
      </div>
      <input v-model="keyword" class="item-search pc-search" type="search" placeholder="按宠物名搜系谱（如：狼 / 晶刚）" aria-label="按宠物名筛选系谱" />
    </div>

    <p class="item-count">
      {{ all.length }} 条正常系谱 · {{ special.length }} 条历史特殊关系 · 覆盖 {{ petCount }} 只宠物
    </p>
    <h2 id="evolution-normal" class="ex-heading">正常进化系谱 <small class="ignore-header">当前 {{ shown.length }} 条</small></h2>

    <div v-for="l in shown" :key="l.id" class="ex-lineage" :style="{ '--el': EVO_ELEMENTS[l.element]?.color }">
      <span class="ex-badge">{{ EVO_ELEMENTS[l.element]?.label }}系</span>
      <ol class="ex-chain" role="list" aria-label="正常进化顺序" :style="{ '--chain-count': l.chain.length }">
        <li v-for="(p, i) in l.chain" :key="p.id">
          <a :href="withBase(`/pets/${p.id}`)" aria-haspopup="dialog" class="ex-node vp-raw" :class="{ final: i === l.chain.length - 1 }" @click="quickView?.openFromLink($event, p.id)">
            <PetArt size="thumbnail" :image="p.image" :color="EVO_ELEMENTS[p.element]?.color" :glyph="EVO_ELEMENTS[p.element]?.label" />
            <span class="ex-name">{{ p.name }}</span>
            <span class="ex-tier">{{ tier(i, l.chain.length) }}</span>
          </a>
          <span v-if="i < l.chain.length - 1" class="ex-arrow" aria-hidden="true">→</span>
        </li>
      </ol>
      <p v-if="l.cyclic" class="item-count">原表存在循环关系，待核对。</p>
    </div>

    <p v-if="!shown.length" class="item-count">没有匹配的正常系谱。</p>
    <h2 id="evolution-special" class="ex-heading">历史特殊关系 <small class="ignore-header">当前 {{ shownSpecial.length }} 条</small></h2>
    <div class="ex-special-list">
      <div v-for="edge in shownSpecial" :key="edge.id" class="ex-special-row">
        <span>{{ EVO_ELEMENTS[edge.from.element]?.label }}系</span>
        <a :href="withBase(`/pets/${edge.from.id}`)" class="vp-raw" aria-haspopup="dialog" @click="quickView?.openFromLink($event, edge.from.id)">{{ edge.from.name }}</a>
        <span>特殊 →</span>
        <a v-if="edge.to" :href="withBase(`/pets/${edge.to.id}`)" class="vp-raw" aria-haspopup="dialog" @click="quickView?.openFromLink($event, edge.to.id)">{{ edge.to.name }}</a>
        <span v-else>{{ edge.targetName }}（目标档案待核）</span>
      </div>
    </div>
    <p v-if="!shownSpecial.length" class="item-count">没有匹配的历史特殊关系。</p>
    <p class="ex-source">关系据图鉴“正常进化”“非法进化”两列整理。历史特殊关系不代表现行规则，缺少目标档案时不作自动关联。</p>
    <PetQuickView ref="quickView" :pet-ids="shownPetIds" />
  </div>
</template>

<style scoped>
.ex-wrap { container-type: inline-size; margin: 16px 0 32px; }

.ex-wrap .ex-heading { font-size: 18px; margin: 22px 0 12px; padding-top: 14px; color: var(--field-ink); scroll-margin-top: 100px; }
.ex-heading small { font-size: 12px; font-weight: 400; color: var(--field-muted); }
.ex-special-list { display: grid; gap: 7px; }
.ex-special-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; padding: 9px 12px; border: 1px dashed var(--field-line); border-radius: 8px; font-size: 13px; }
.ex-special-row a { color: var(--field-accent); font-weight: 650; }
.ex-special-row > span { color: var(--field-muted); }
.ex-source { margin-top: 14px; font-size: 12px; color: var(--field-muted); line-height: 1.7; }

.ex-lineage {
  position: relative;
  border: 1px solid var(--field-line);
  border-radius: 14px;
  background: var(--field-paper);
  padding: 16px 16px 16px 63px;
  margin-bottom: 14px;
}

.ex-badge {
  position: absolute;
  left: 16px;
  top: 20px;
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 800;
  color: var(--el);
  border: 1.5px solid var(--el);
  border-radius: 10px;
  background: color-mix(in srgb, var(--el) 10%, transparent);
}

.ex-lineage .ex-chain {
  --chain-gap: clamp(13px, 3.1cqw, 30px);
  display: grid;
  grid-template-columns: repeat(var(--chain-count), minmax(0, 104px));
  gap: var(--chain-gap);
  padding: 0;
  margin: 0;
  list-style: none;
}
.ex-chain > li { position: relative; display: grid; margin: 0; min-width: 0; }

.ex-node {
  display: grid;
  grid-template-rows: auto 1fr auto;
  border-radius: 10px;
  border: 1px solid var(--field-line);
  background: var(--field-bg);
  text-decoration: none;
  overflow-wrap: anywhere;
  transition: background 0.15s, border-color 0.15s;
}

.ex-node:hover, .ex-node:focus-visible {
  border-color: var(--el);
  background: var(--field-tint);
}

.ex-node.final {
  border-color: color-mix(in srgb, var(--el) 65%, transparent);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--el) 40%, transparent);
}

.ex-name {
  display: block;
  text-align: center;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--vp-c-text-1);
  padding: 0 3px;
  line-height: 1.45;
}

.ex-tier {
  display: block;
  text-align: center;
  font-size: 12px;
  color: var(--vp-c-text-3);
  padding: 3px 3px 6px;
  line-height: 1.45;
}

.ex-node.final .ex-tier {
  color: var(--el);
  font-weight: 700;
}

.ex-arrow {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: 100%;
  width: var(--chain-gap);
  transform: translateY(-50%);
  text-align: center;
  color: var(--el);
  font-size: 15px;
  line-height: 1;
}

@container (max-width: 475px) {
  .ex-lineage {
    padding: 52px 12px 12px;
  }
  .ex-badge { left: 12px; top: 11px; }
}
</style>
