<script setup lang="ts">
import { computed, nextTick, shallowRef, type Component } from "vue";
import { useData, withBase } from "vitepress";
import codex from "../../data/pet-codex.json";
import stats2026 from "../../data/pet-stats-2026.json";
import library from "../../data/library.json";
import { petAcquisition } from "../../data/pet-acquisition";
import { formatPetPriceYuan, readPetPrice } from "../../data/pet-price-format";
import { EVO_ELEMENTS, getPetEvolution, type EvoPet } from "../evolution";
import { findPetStat, petStatSources, trustedRadarValues, type PetStat } from "../pet-stats";
import PetArt from "./PetArt.vue";
import type PetQuickView from "./PetQuickView.vue";

const props = defineProps<{ id?: string | number; inDialog?: boolean }>();
const emit = defineEmits<{ select: [id: number] }>();
const { params } = useData();
const previewComponent = shallowRef<Component>();
const quickView = shallowRef<InstanceType<typeof PetQuickView>>();
const pet = computed(
  () => (codex as any[]).find((p) => String(p.id) === String(props.id ?? params.value.id)) ?? null
);

const EL = EVO_ELEMENTS;
const price = computed(() => pet.value?.price ?? null);
const acquisition = computed(() => pet.value ? petAcquisition(pet.value) : null);
const priceHref = computed(() => withBase(`/pets/prices?${new URLSearchParams({ q: price.value?.name ?? pet.value?.name ?? "" })}#price-catalog-title`));
const discount = computed(() => {
  const value = readPetPrice(price.value?.discount);
  return value != null && value <= 1
    ? `${Number((value * 10).toFixed(2))} 折`
    : price.value?.discount || "—";
});

const evolution = computed(() => pet.value ? getPetEvolution(codex as EvoPet[], pet.value.id) : null);
const predecessors = computed(() => [...new Map((evolution.value?.normal ?? [])
  .flatMap(lineage => lineage.edges.filter(edge => edge.to?.id === pet.value?.id))
  .map(edge => [edge.from.id, edge.from])).values()]);
const statMatch = computed(() => pet.value ? findPetStat(stats2026 as PetStat[], pet.value)
  : { record: null, status: "missing", note: "" });
const stat = computed(() => statMatch.value.record);
const statSource = computed(() => petStatSources(stat.value));
const statReviewed = computed(() => stat.value?.verification?.status === "source_parsed");
function recordedType(value?: string) {
  const type = value?.trim() ?? "";
  return /^[?？]+$/.test(type) ? "" : type;
}
const oldType = computed(() => recordedType(pet.value?.type));
const newType = computed(() => recordedType(stat.value?.type));
const typeDiffers = computed(() => newType.value && oldType.value !== newType.value);
const element = computed(() => EL[pet.value?.element ?? ""]);
const elementHref = computed(() => withBase(`/pets/?${new URLSearchParams({ element: pet.value?.element ?? "" })}`));

const related = computed(() => {
  if (!pet.value) return [];
  return (library as any[])
    .filter((e) => e.title.includes(pet.value.name) || (pet.value.evolveNormal && e.title.includes(pet.value.evolveNormal)))
    .slice(0, 4);
});

async function selectChainPet(event: MouseEvent, id: number) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (typeof HTMLDialogElement === "undefined" || typeof HTMLDialogElement.prototype.showModal !== "function") return;
  event.preventDefault();
  if (props.inDialog) {
    emit("select", id);
    return;
  }
  const opener = event.currentTarget as HTMLAnchorElement;
  try {
    const { default: Preview } = await import("./PetQuickView.vue");
    previewComponent.value = Preview;
    await nextTick();
    await quickView.value?.open(id, opener);
  } catch {
    window.location.assign(opener.href);
  }
}

const R = 50;
const CENTER = 66;
function pt(i: number, n: number, r: number): [number, number] {
  const a = (Math.PI * 2 * i) / n - Math.PI / 2;
  return [CENTER + Math.cos(a) * r, CENTER + Math.sin(a) * r];
}
// ── 五维雷达：攻 / 防 / 敏 / 血 / 成长（按 2026 全表每轴最大值归一）──
const AXES = ["攻", "防", "敏", "血", "成"];
const radarMax = (() => {
  const mx = [0, 0, 0, 0, 0];
  for (const s of stats2026 as PetStat[]) {
    const vals = trustedRadarValues(s);
    vals.forEach((v, i) => {
      if (Number.isFinite(v) && v > mx[i]) mx[i] = v;
    });
  }
  return mx;
})();
const radarVals = computed(() => trustedRadarValues(stat.value));
const radarPoly = computed(() =>
  radarVals.value
    .map((v, i) => pt(i, 5, Math.min(1, v / (radarMax[i] || 1)) * R).join(","))
    .join(" ")
);
const radarGrid = computed(() => AXES.map((_, i) => pt(i, 5, R).join(",")).join(" "));
const radarLabels = computed(() =>
  AXES.map((ax, i) => {
    const [x, y] = pt(i, 5, R + 12);
    return { ax, x: +x.toFixed(1), y: +y.toFixed(1) };
  })
);
</script>

<template>
  <div v-if="pet" class="pd" :class="{ 'pd--dialog': inDialog }">
    <nav v-if="!inDialog" class="pd-crumb" aria-label="宠物图鉴分类">
      <a :href="withBase('/pets/')">宠物图鉴</a><span aria-hidden="true">/</span>
      <template v-if="element"><a :href="elementHref">{{ element.label }}系</a><span aria-hidden="true">/</span></template>
      <b aria-current="page">{{ pet.name }}</b>
    </nav>

    <div class="pd-head">
      <PetArt class="pd-img" size="portrait" :image="pet.image" :color="EL[pet.element]?.color" :glyph="EL[pet.element]?.label" :alt="pet.name" />
      <div class="pd-main">
        <div class="pd-head-meta">
          <h1 v-if="!inDialog" class="pd-name">{{ pet.name }}</h1>
          <div class="pd-badges">
            <span v-if="!inDialog" class="pd-badge">{{ pet.sheet }}</span>
            <span class="pd-badge type">
              {{ typeDiffers ? oldType ? `旧图鉴 · ${oldType}` : "旧图鉴未记载类型" : oldType || "类型待核" }}
            </span>
          </div>
        </div>

        <div v-if="stat" class="pd-2026">
          <div class="pd-2026-title">2026 原稿属性 <span>{{ statReviewed ? "原稿数值" : "资料待核" }}</span></div>
          <div class="pd-2026-body">
            <svg v-if="radarVals.length === 5" class="pd-radar" viewBox="0 0 132 132" role="img" aria-label="攻防敏血及三围成长相对对照">
              <title>各轴按已核对原稿最大值归一，仅用于相对对照</title>
              <polygon :points="radarGrid" class="pd-radar-grid" />
              <polygon :points="radarPoly" class="pd-radar-fill" />
              <circle cx="66" cy="66" r="50" class="pd-radar-ring" />
              <text v-for="l in radarLabels" :key="l.ax" :x="l.x" :y="l.y" class="pd-radar-label">{{ l.ax }}</text>
            </svg>
            <div class="pd-2026-rows">
              <div><b>一级属性</b><span>攻 {{ stat.atk ?? "—" }} / 防 {{ stat.def ?? "—" }} / 敏 {{ stat.agi ?? "—" }} / 血 {{ stat.hp ?? "—" }}</span></div>
              <div><b>生长率</b><span>三围 {{ stat.growth3 ?? "—" }} · 生命 {{ stat.growthHp ?? "—" }}</span></div>
              <div><b>分配比例</b><span>{{ stat.dist || "原稿未记载" }}</span></div>
              <div><b>原稿分类</b><span>{{ [stat.group, newType].filter(Boolean).join(" · ") || "未记载" }}</span></div>
            </div>
          </div>
          <p v-if="radarVals.length !== 5" class="pd-stat-note">数值有缺项或待核内容，暂不绘制对照图。</p>
          <p v-if="statSource" class="pd-source">来源：{{ statSource }}。原稿资料，未作游戏内实测。</p>
        </div>
        <p v-if="statMatch.note" class="pd-stat-note">
          {{ statMatch.note }}
          <template v-if="pet.id === 6 && stat?.name === '兰萌萌'">
            <a :href="withBase('/guide/library/bd-002')">怪物参数表</a> · <a :href="withBase('/guide/library/bd-003')">玩家练级路线</a>
          </template>
        </p>

        <div v-if="price && acquisition?.reshape" class="pd-price">
          <div class="pd-price-stones">
            <div><b>灵石重塑</b> <strong>{{ price.special || "—" }}</strong> 灵石特惠参考</div>
            <span>原价 {{ price.original || "—" }} 灵石 · {{ discount }}</span>
          </div>
          <div v-if="readPetPrice(price.charge50) != null || readPetPrice(price.charge10) != null" class="pd-price-reference">
            <span>旧表人民币参考</span>
            <span>50 元档 {{ formatPetPriceYuan(price.charge50) }}</span>
            <span>10 元档 {{ formatPetPriceYuan(price.charge10) }}</span>
            <a :href="priceHref">查该宠物价格</a>
          </div>
        </div>
      </div>
    </div>

    <div class="pd-sec">
      <component :is="inDialog ? 'h3' : 'h2'" :id="inDialog ? undefined : 'pet-evolution'">进化系谱</component>
      <template v-for="lineage in evolution?.normal" :key="lineage.id">
        <ol class="pd-chain" role="list" aria-label="正常进化顺序" :style="{ '--chain-count': lineage.chain.length }">
          <li v-for="(p, i) in lineage.chain" :key="p.id">
            <a :href="withBase(`/pets/${p.id}`)" class="pd-chain-node vp-raw" :class="{ me: p.id === pet.id }" :aria-haspopup="inDialog ? undefined : 'dialog'" :aria-current="p.id === pet.id ? 'true' : undefined" @click="selectChainPet($event, p.id)">
              <PetArt size="thumbnail" :image="p.image" :color="EL[p.element]?.color" :glyph="EL[p.element]?.label" />
              <strong>{{ p.name }}</strong>
              <small>{{ p.id === pet.id ? "当前宠物" : i === 0 ? "起点" : i === lineage.chain.length - 1 ? "链尾" : `第 ${i} 阶` }}</small>
            </a>
            <span v-if="i < lineage.chain.length - 1" class="pd-chain-arrow" aria-hidden="true">→</span>
          </li>
        </ol>
        <p v-if="lineage.cyclic" class="pd-stat-note">原表存在循环关系，待核对。</p>
      </template>
      <div v-if="evolution?.special.length" class="pd-special">
        <p class="pd-special-title">历史特殊关系</p>
        <div v-for="edge in evolution.special" :key="edge.id" class="pd-special-row">
          <a :href="withBase(`/pets/${edge.from.id}`)" class="vp-raw" :class="{ me: edge.from.id === pet.id }" @click="selectChainPet($event, edge.from.id)">{{ edge.from.name }}</a>
          <span>特殊 →</span>
          <a v-if="edge.to" :href="withBase(`/pets/${edge.to.id}`)" class="vp-raw" :class="{ me: edge.to.id === pet.id }" @click="selectChainPet($event, edge.to.id)">{{ edge.to.name }}</a>
          <span v-else>{{ edge.targetName }}（目标档案待核）</span>
        </div>
      </div>
      <p v-for="edge in evolution?.unresolved" :key="edge.id" class="pd-stat-note">{{ edge.from.name }} → {{ edge.targetName }}：正常进化目标档案待核。</p>
      <div class="pd-chain-footer">
        <p class="pd-source">关系据图鉴“正常进化”“非法进化”两列整理。历史特殊关系请对照游戏内规则。</p>
        <a :href="withBase('/pets/evolutions')" class="pd-chain-more">查看全部系谱 <span aria-hidden="true">→</span></a>
      </div>
    </div>

    <div class="pd-sec">
      <component :is="inDialog ? 'h3' : 'h2'" :id="inDialog ? undefined : 'pet-acquisition'">获取方式</component>
      <div class="pd-rows">
        <div v-if="acquisition?.reshape" class="pd-row">
          <span>灵石重塑</span>
          <p>
            {{ acquisition.reshape }}实际消耗请以游戏内重塑界面为准。
            <template v-if="price?.name && price.name !== pet.name">价格表写作「{{ price.name }}」。</template>
            <a :href="priceHref">查价格表</a>
          </p>
        </div>
        <div v-if="predecessors.length" class="pd-row">
          <span>正常进化</span>
          <p>图鉴记载可由
            <template v-for="(parent, index) in predecessors" :key="parent.id">
              <template v-if="index > 0">、</template>
              <a :href="withBase(`/pets/${parent.id}`)" class="vp-raw" @click="selectChainPet($event, parent.id)">{{ parent.name }}</a>
            </template>
            进化。
          </p>
        </div>
        <div v-if="acquisition?.archive" class="pd-row"><span>旧图鉴出处</span><p>{{ acquisition.archive }}</p></div>
        <p v-if="!acquisition?.reshape && !acquisition?.archive && !predecessors.length" class="pd-stat-note">现有资料暂未确认这个形态的获取方式。</p>
        <div v-if="pet.note" class="pd-row"><span>备注</span><p>{{ pet.note }}</p></div>
      </div>
    </div>

    <div v-if="related.length" class="pd-sec">
      <component :is="inDialog ? 'h3' : 'h2'" :id="inDialog ? undefined : 'pet-guides'">出现在这些攻略里</component>
      <div class="pd-related">
        <a v-for="r in related" :key="r.slug" :href="withBase(`/guide/library/${r.slug}`)" class="pd-rel-card">
          <b>{{ r.title }}</b><span>{{ r.cat }}</span>
        </a>
      </div>
    </div>
    <component :is="previewComponent" v-if="previewComponent" ref="quickView" />
  </div>
  <div v-else>
    <p>未找到该宠物，<a :href="withBase('/pets/')">返回图鉴</a>。</p>
  </div>
</template>

<style scoped>
.pd {
  container-type: inline-size;
  margin: 18px 0 32px;
}

.pd--dialog {
  margin: 0 0 18px;
  font-size: 14px;
  line-height: 1.6;
}

.pd-crumb {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 13px;
  color: var(--vp-c-text-3);
  margin-bottom: 18px;
}

.pd-crumb a {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.pd-crumb b {
  color: var(--vp-c-text-1);
}

.pd-head {
  display: grid;
  grid-template-columns: clamp(116px, 22%, 182px) minmax(0, 1fr);
  align-items: start;
  gap: clamp(12px, 3cqw, 26px);
  margin-bottom: 28px;
}

.pd--dialog .pd-head { grid-template-columns: clamp(110px, 20%, 154px) minmax(0, 1fr); margin-bottom: 14px; }
.pd-img { width: 100%; align-self: start; }
.pd-head:not(:has(.pd-2026, .pd-price)) {
  grid-template-columns: clamp(94px, 16%, 126px) minmax(0, 1fr);
  align-items: center;
}
.pd--dialog .pd-badges { margin-bottom: 8px; }
.pd--dialog .pd-head:not(:has(.pd-2026, .pd-price)) .pd-badges { margin-bottom: 0; }

.pd-name {
  margin: 0 0 10px;
  font-size: 34px;
  font-weight: 800;
  color: var(--vp-c-text-1);
}

.pd-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 18px;
}

.pd-badge {
  font-size: 12px;
  font-weight: 600;
  border: 1px solid;
  border-radius: 999px;
  padding: 2px 12px;
  color: var(--field-accent);
  border-color: var(--field-line);
}

.pd-badge.type {
  color: var(--vp-c-text-2);
  border-color: var(--vp-c-divider);
}

.pd-2026 {
  border: 1px solid var(--field-line);
  border-radius: 12px;
  background: var(--field-paper);
  padding: 14px 16px;
  margin-bottom: 14px;
}

.pd-2026-title {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-size: 12px;
  font-weight: 700;
  color: var(--field-muted);
  margin-bottom: 10px;
}

.pd-2026-title span { font-weight: 500; }
.pd-source { margin: 9px 0 0; font-size: 11px; line-height: 1.6; color: var(--field-muted); overflow-wrap: anywhere; }
.pd-stat-note { margin: 8px 0; font-size: 12px; color: var(--field-muted); overflow-wrap: anywhere; }

.pd-2026-body {
  display: flex;
  gap: 18px;
  align-items: center;
}

.pd-radar {
  width: 132px;
  height: 132px;
  flex-shrink: 0;
}

.pd-radar-ring {
  fill: none;
  stroke: var(--field-line);
}

.pd-radar-label {
  font-size: 10px;
  font-weight: 700;
  fill: var(--vp-c-text-2);
  text-anchor: middle;
  dominant-baseline: middle;
}

.pd-radar-grid {
  fill: none;
  stroke: var(--field-line);
  stroke-dasharray: 3 3;
}

.pd-radar-fill {
  fill: color-mix(in srgb, var(--field-accent) 20%, transparent);
  stroke: var(--field-accent);
  stroke-width: 1.5;
}

.pd-2026-rows {
  display: grid;
  min-width: 0;
  gap: 6px;
  font-size: 13px;
}

.pd-2026-rows div {
  display: flex;
  gap: 10px;
}

.pd-2026-rows b {
  color: var(--field-muted);
  width: 4.5em;
  flex-shrink: 0;
}

.pd-2026-rows span {
  color: var(--field-ink);
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}

.pd-price {
  border: 1px solid var(--field-line);
  background: var(--field-tint);
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
  color: var(--field-muted);
}

.pd-price-stones, .pd-price-reference {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0 10px;
}

.pd-price-stones b, .pd-price-stones strong, .pd-price-reference a { color: var(--field-accent); }
.pd-price-stones strong {
  font-size: 20px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.pd-price-reference {
  margin-top: 4px;
  border-top: 1px solid var(--field-line);
  padding-top: 4px;
  font-variant-numeric: tabular-nums;
}

.pd-sec :is(h2,h3) {
  font-size: 18px;
  font-weight: 700;
  color: var(--vp-c-text-1);
  margin: 0 0 12px;
  scroll-margin-top: 100px;
}
.pd-sec { border-top: 1px solid var(--field-line); padding-top: 16px; margin-top: 24px; }

.pd .pd-chain {
  --chain-gap: clamp(13px, 3.4cqw, 36px);
  display: grid;
  grid-template-columns: repeat(var(--chain-count), minmax(0, 104px));
  gap: var(--chain-gap);
  padding: 0;
  margin: 0 0 12px;
  list-style: none;
}

.pd .pd-chain > li { position: relative; display: grid; margin: 0; min-width: 0; }
.pd-chain-node {
  display: grid;
  grid-template-rows: auto 1fr auto;
  justify-items: stretch;
  border-radius: 10px;
  border: 1px solid var(--field-line);
  background: var(--field-bg);
  text-decoration: none;
  overflow-wrap: anywhere;
  transition: border-color 0.15s, background 0.15s;
}

.pd-chain-node:hover, .pd-chain-node:focus-visible {
  border-color: var(--field-accent);
  background: var(--field-tint);
}

.pd-chain-node.me {
  border-color: var(--field-accent);
  background: var(--field-tint);
}

.pd-chain-node strong {
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.45;
  color: var(--field-ink);
  padding: 0 3px;
}

.pd-chain-node small {
  text-align: center;
  font-size: 11px;
  line-height: 1.45;
  color: var(--field-muted);
  padding: 3px 3px 7px;
}

.pd-chain-node.me small {
  color: var(--field-accent);
  font-weight: 700;
}

.pd-chain-arrow {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: 100%;
  width: var(--chain-gap);
  transform: translateY(-50%);
  text-align: center;
  line-height: 1;
  color: var(--field-accent);
}

.pd-special { margin: 12px 0; padding: 10px 12px; border: 1px dashed var(--field-line); border-radius: 9px; }
.pd-special-title { margin: 0 0 6px; font-size: 12px; font-weight: 700; color: var(--field-muted); }
.pd-special-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 9px; font-size: 13px; line-height: 1.8; }
.pd-special-row a { color: var(--field-accent); }
.pd-special-row a.me { font-weight: 800; text-decoration: underline; text-underline-offset: 3px; }
.pd-special-row > span { color: var(--field-muted); }

.pd-chain-footer { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; }
.pd-chain-footer .pd-source { margin: 0; }
.pd-chain-more { font-size: 13px; color: var(--field-accent); text-decoration: none; }

.pd-rows {
  display: grid;
  gap: 10px;
}

.pd-row {
  display: grid;
  grid-template-columns: minmax(5.75em, max-content) minmax(0, 1fr);
  gap: 10px;
  font-size: 14px;
  line-height: 1.8;
}

.pd-row span {
  font-weight: 700;
  color: var(--vp-c-brand-1);
  white-space: nowrap;
}

.pd-row p {
  margin: 0;
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
}

.pd-related {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 10px;
}

.pd-rel-card {
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  padding: 12px 14px;
  text-decoration: none;
  background: var(--vp-c-bg-soft);
  transition: border-color 0.15s, transform 0.15s;
}

.pd-rel-card:hover {
  border-color: rgba(184, 134, 11, 0.45);
  transform: translateY(-2px);
}

.pd-rel-card b {
  display: block;
  font-size: 13px;
  color: var(--vp-c-text-1);
  overflow-wrap: anywhere;
}

.pd-rel-card span {
  font-size: 12px;
  color: var(--vp-c-text-3);
}

@container (max-width: 560px) {
  .pd .pd-head, .pd .pd-head:not(:has(.pd-2026, .pd-price)) { grid-template-columns: 78px minmax(0, 1fr); gap: 10px; }
  .pd-main { display: contents; }
  .pd-head-meta { align-self: center; }
  .pd .pd-badges { margin-bottom: 0; }
  .pd-2026, .pd-price, .pd-stat-note { grid-column: 1 / -1; margin: 0; }
  .pd-2026-body { gap: 9px; }
  .pd-radar { width: 86px; height: 86px; }
  .pd-2026-rows div { gap: 6px; }
  .pd-sec { margin-top: 20px; }
}

@container (max-width: 320px) {
  .pd-2026-body { flex-direction: column; align-items: start; }
  .pd-radar { align-self: center; }
}

/* 网格 1fr 列默认 min-width:auto，长名字/徽章会把 .pd-main 顶出容器（移动端 4px 溢出） */
.pd-main {
  min-width: 0;
}

.pd-name {
  overflow-wrap: anywhere;
}
</style>
