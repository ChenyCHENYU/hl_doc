<script setup lang="ts">
import { computed, ref } from "vue";
import codex from "../../data/pet-codex.json";
import { buildEvolutionGraph, computeLineages, EVO_ELEMENTS, type EvoPet, type Lineage } from "../evolution";
import PetArt from "./PetArt.vue";
import PetQuickView from "./PetQuickView.vue";

const all = computeLineages(codex as EvoPet[]);
const special = buildEvolutionGraph(codex as EvoPet[]).edges.filter((edge) => edge.kind === "historical_special");
const TABS = ["全部", "金", "木", "水", "火", "土"];
const active = ref("全部");
const keyword = ref("");
const quickView = ref<InstanceType<typeof PetQuickView> | null>(null);

const shown = computed<Lineage[]>(() => {
  let list = all;
  if (active.value !== "全部") {
    const code = Object.entries(EVO_ELEMENTS).find(([, v]) => v.label === active.value)?.[0];
    if (code) list = list.filter((l) => l.element === code);
  }
  const k = keyword.value.trim();
  if (k) {
    list = list.filter((l) => l.chain.some((p) => p.name.includes(k)));
  }
  return list;
});
const shownSpecial = computed(() => {
  const element = Object.entries(EVO_ELEMENTS).find(([, value]) => value.label === active.value)?.[0];
  const k = keyword.value.trim();
  return special.filter((edge) => (!element || edge.from.element === element)
    && (!k || edge.from.name.includes(k) || edge.targetName.includes(k)));
});
const shownPetIds = computed(() => Array.from(new Set([
  ...shown.value.flatMap((lineage) => lineage.chain.map((pet) => pet.id)),
  ...shownSpecial.value.flatMap((edge) => edge.to ? [edge.from.id, edge.to.id] : [edge.from.id]),
])));

const petCount = new Set([...all.flatMap((lineage) => lineage.chain.map((pet) => pet.id)),
  ...special.flatMap((edge) => edge.to ? [edge.from.id, edge.to.id] : [edge.from.id])]).size;

function tier(i: number, len: number): string {
  return i === 0 ? "起点" : i === len - 1 ? "资料链尾" : "正常节点";
}
</script>

<template>
  <div class="ex-wrap">
    <div class="pc-toolbar">
      <div class="pc-tabs">
        <button
          v-for="t in TABS"
          :key="t"
          class="pc-tab"
          type="button"
          :aria-pressed="active === t"
          :class="{ active: active === t }"
          @click="active = t"
        >
          {{ t }}
        </button>
      </div>
      <input v-model="keyword" class="item-search pc-search" type="search" placeholder="按宠物名搜系谱（如：狼 / 晶刚）" aria-label="按宠物名筛选系谱" />
    </div>

    <p class="item-count">
      {{ all.length }} 条正常系谱 · {{ special.length }} 条历史特殊关系 · 覆盖 {{ petCount }} 只宠物
    </p>
    <h3 class="ex-heading">正常进化系谱 <small>当前 {{ shown.length }} 条</small></h3>

    <div v-for="l in shown" :key="l.id" class="ex-lineage" :style="{ '--el': EVO_ELEMENTS[l.element]?.color }">
      <span class="ex-badge">{{ EVO_ELEMENTS[l.element]?.label }}系</span>
      <div class="ex-chain">
        <template v-for="(p, i) in l.chain" :key="p.name + i">
          <a :href="`/pets/${p.id}`" aria-haspopup="dialog" class="ex-node vp-raw" :class="{ final: i === l.chain.length - 1 }" @click="quickView?.openFromLink($event, p.id)">
            <PetArt size="thumbnail" :image="p.image" :color="EVO_ELEMENTS[p.element]?.color" :glyph="EVO_ELEMENTS[p.element]?.label" />
            <span class="ex-name">{{ p.name }}</span>
            <span class="ex-tier">{{ tier(i, l.chain.length) }}</span>
          </a>
          <span v-if="i < l.chain.length - 1" class="ex-arrow" aria-label="正常进化">&#10142;</span>
        </template>
      </div>
      <p v-if="l.cyclic" class="item-count">原表存在循环关系，待核对。</p>
    </div>

    <p v-if="!shown.length" class="item-count">没有匹配的正常系谱。</p>
    <h3 class="ex-heading">历史特殊关系 <small>当前 {{ shownSpecial.length }} 条</small></h3>
    <div class="ex-special-list">
      <div v-for="edge in shownSpecial" :key="edge.id" class="ex-special-row">
        <span>{{ EVO_ELEMENTS[edge.from.element]?.label }}系</span>
        <a :href="`/pets/${edge.from.id}`" class="vp-raw" aria-haspopup="dialog" @click="quickView?.openFromLink($event, edge.from.id)">{{ edge.from.name }}</a>
        <span>特殊 →</span>
        <a v-if="edge.to" :href="`/pets/${edge.to.id}`" class="vp-raw" aria-haspopup="dialog" @click="quickView?.openFromLink($event, edge.to.id)">{{ edge.to.name }}</a>
        <span v-else>{{ edge.targetName }}（目标档案待核）</span>
      </div>
    </div>
    <p v-if="!shownSpecial.length" class="item-count">没有匹配的历史特殊关系。</p>
    <p class="ex-source">关系据图鉴“正常进化”“非法进化”两列整理。历史特殊关系不代表现行规则，缺少目标档案时不作自动关联。</p>
    <PetQuickView ref="quickView" :pet-ids="shownPetIds" />
  </div>
</template>

<style scoped>
.ex-wrap {
  margin: 16px 0 32px;
}

.ex-heading { font-size: 17px; margin: 22px 0 12px; color: var(--field-ink); }
.ex-heading small { font-size: 12px; font-weight: 400; color: var(--field-muted); }
.ex-special-list { display: grid; gap: 7px; }
.ex-special-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; padding: 9px 12px; border: 1px dashed var(--field-line); border-radius: 8px; font-size: 13px; }
.ex-special-row a { color: var(--field-accent); font-weight: 650; }
.ex-special-row > span { color: var(--field-muted); }
.ex-source { margin-top: 14px; font-size: 12px; color: var(--field-muted); line-height: 1.7; }

.ex-lineage {
  position: relative;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-soft);
  padding: 18px 18px 14px 64px;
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

.ex-chain {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.ex-node {
  width: 96px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  text-decoration: none;
  overflow: hidden;
  transition: transform 0.15s, box-shadow 0.15s;
}

.ex-node:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px -8px color-mix(in srgb, var(--el) 55%, transparent);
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
  padding-top: 5px;
}

.ex-tier {
  display: block;
  text-align: center;
  font-size: 12px;
  color: var(--vp-c-text-3);
  padding-bottom: 6px;
}

.ex-node.final .ex-tier {
  color: var(--el);
  font-weight: 700;
}

.ex-arrow {
  color: var(--el);
  font-size: 15px;
  flex-shrink: 0;
}

.ex-illegal {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ex-illegal-chip {
  font-size: 12px;
  color: var(--vp-c-text-3);
  border: 1px dashed var(--vp-c-divider);
  border-radius: 7px;
  padding: 2px 8px;
}

@media (max-width: 700px) {
  .ex-lineage {
    padding-left: 18px;
    padding-top: 56px;
  }
}
</style>
