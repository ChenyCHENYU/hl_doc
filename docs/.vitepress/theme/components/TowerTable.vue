<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRouter } from "vitepress";
import tower from "../../data/tower-defense.json";
import { usePageQuery } from "../query-state";
import { normalizeTowerLookup } from "../tower-lookup";

interface TowerRow {
  mode: string;
  floor: string;
  level: string;
  monster: string;
  element: string;
  maxAtk: string;
  defHuman: string;
  defEarth: string;
  defFire: string;
  defWater: string;
  defWood: string;
  defMetal: string;
  agi: string;
}

const rows = tower as TowerRow[];
const keyword = ref("");
const query = computed(() => normalizeTowerLookup(keyword.value));
const limit = ref(40);
usePageQuery(useRouter(), [keyword], {
  keys: ["floor", "q"],
  read(params) { keyword.value = params.get("floor") || params.get("q") || ""; },
  write() {
    const value = query.value;
    return /^\d+$/.test(value) ? { floor: value } : { q: value };
  },
});
watch(keyword, () => { limit.value = 40; });

const EL: Record<string, string> = { 金: "#d4af37", 木: "#5cae7d", 水: "#5b9bd5", 火: "#e0664f", 土: "#c4875a" };
const detailColumns = [
  ["level", "等级"], ["maxAtk", "最大攻击（含阵）"], ["agi", "敏捷（含阵）"],
  ["defMetal", "金宠防御"], ["defWood", "木宠防御"], ["defWater", "水宠防御"],
  ["defFire", "火宠防御"], ["defEarth", "土宠防御"],
] as const;

const filtered = computed(() => {
  const k = query.value;
  if (!k) return rows;
  return rows.filter((r) => r.monster.includes(k) || r.element.includes(k) || r.floor === k);
});
const visible = computed(() => filtered.value.slice(0, limit.value));

const numbered = rows.filter((row) => /^\d+$/.test(row.floor)).sort((a, b) => Number(a.floor) - Number(b.floor));
const lastFloor = Number(numbered.at(-1)?.floor || 1);
const numberOrNull = (value: string) => value.trim() && Number.isFinite(Number(value)) ? Number(value) : null;
const maxDef = Math.max(0, ...numbered.map((row) => numberOrNull(row.defHuman) ?? 0));
const peakAttack = numbered.reduce<TowerRow | undefined>((peak, row) =>
  (numberOrNull(row.maxAtk) ?? -1) > (peak ? Number(peak.maxAtk) : -1) ? row : peak, undefined);
const scale = Math.max(1, maxDef, Number(peakAttack?.maxAtk || 0));
const defenceJump = numbered.reduce<{ floor: string; amount: number } | null>((best, row, index) => {
  const prev = numbered[index - 1];
  const defence = numberOrNull(row.defHuman);
  const prior = prev ? numberOrNull(prev.defHuman) : null;
  if (defence == null || prior == null || Number(row.floor) !== Number(prev.floor) + 1) return best;
  const amount = defence - prior;
  return amount > (best?.amount ?? 0) ? { floor: row.floor, amount } : best;
}, null);

function trend(field: "defHuman" | "maxAtk") {
  const lines: string[][] = [];
  let segment: string[] = [];
  let last: number | undefined;
  for (const row of numbered) {
    const value = numberOrNull(row[field]);
    const floor = Number(row.floor);
    if (value == null || (last != null && floor !== last + 1)) segment = [];
    if (value == null) continue;
    if (!segment.length) lines.push(segment);
    segment.push(`${((floor - 1) / Math.max(1, lastFloor - 1)) * 640},${145 - (value / scale) * 135}`);
    last = floor;
  }
  return lines.map((points) => points.join(" "));
}

const defLines = trend("defHuman");
const atkLines = trend("maxAtk");
</script>

<template>
  <div class="pc-wrap field-ui">
    <div class="pc-toolbar">
      <p class="item-count" role="status" style="margin: 0">共 {{ rows.length }} 条，找到 {{ filtered.length }} 条</p>
      <input v-model="keyword" class="item-search pc-search" type="search" placeholder="如：10 / 厚皮鳄 / 火" aria-label="筛选天关关数、怪物或属性" />
    </div>

    <details class="tower-overview" :open="!query">
      <summary>关卡趋势与统计</summary>
      <div class="dash-cards">
        <div class="dash-card"><b>{{ numbered.length }}</b><span>编号关卡</span></div>
        <div class="dash-card"><b>{{ maxDef }}</b><span>最高人防需求</span></div>
        <div v-if="defenceJump" class="dash-card"><b>第 {{ defenceJump.floor }} 关 · +{{ defenceJump.amount }}</b><span>最大相邻关人防增量</span></div>
        <div v-if="peakAttack" class="dash-card"><b>第 {{ peakAttack.floor }} 关</b><span>已记录攻击峰值</span></div>
      </div>
      <svg viewBox="0 0 640 150" class="dash-chart" preserveAspectRatio="none" aria-hidden="true">
        <polyline v-for="line in defLines" :key="line" :points="line" class="dash-line" />
        <polyline v-for="line in atkLines" :key="line" :points="line" class="dash-line atk" />
      </svg>
      <p class="item-count">
        <span class="lg gold">— 人防需求曲线</span> <span class="lg red">— 最大攻击曲线</span>（横轴 1–{{ lastFloor }} 关，缺失参数留空）
      </p>
    </details>

    <div v-if="visible.length" class="lookup-scroll tower-table" role="region" aria-label="天关防御表" tabindex="0">
    <table>
      <thead>
        <tr>
          <th>关数</th>
          <th>等级</th>
          <th>怪物</th>
          <th>属性</th>
          <th>最大攻击（含阵）</th>
          <th>人防需求</th>
          <th>金防</th>
          <th>木防</th>
          <th>水防</th>
          <th>火防</th>
          <th>土防</th>
          <th>敏捷（含阵）</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in visible" :key="r.floor + r.monster">
          <td class="pp-sys">{{ r.floor }}</td>
          <td>{{ r.level }}</td>
          <td class="pp-name">{{ r.monster }}</td>
          <td><span class="tower-el" :style="{ borderColor: EL[r.element] }">{{ r.element }}</span></td>
          <td>{{ r.maxAtk || "—" }}</td>
          <td class="pp-hot">{{ r.defHuman || "—" }}</td>
          <td>{{ r.defMetal || "—" }}</td>
          <td>{{ r.defWood || "—" }}</td>
          <td>{{ r.defWater || "—" }}</td>
          <td>{{ r.defFire || "—" }}</td>
          <td>{{ r.defEarth || "—" }}</td>
          <td>{{ r.agi || "—" }}</td>
        </tr>
      </tbody>
    </table>
    </div>

    <ul v-if="visible.length" class="tower-cards" aria-label="天关防御结果">
      <li v-for="r in visible" :key="r.floor + r.monster">
        <details :open="filtered.length === 1">
          <summary>
            <strong>{{ /^\d+$/.test(r.floor) ? `第 ${r.floor} 关` : r.floor }} · {{ r.monster }}</strong>
            <span>{{ r.element }} · 人防 {{ r.defHuman || "待补" }}</span>
          </summary>
          <dl>
            <div v-for="[key, label] in detailColumns" :key="key"><dt>{{ label }}</dt><dd>{{ r[key] || "待补" }}</dd></div>
          </dl>
        </details>
      </li>
    </ul>
    <p v-if="!filtered.length" class="item-count">没有匹配的关卡。可以输入关数、怪物名称或五行。</p>

    <p v-if="filtered.length > limit" class="item-count">
      <button type="button" class="pc-tab" @click="limit += 40">加载更多（还剩 {{ filtered.length - limit }} 条）</button>
    </p>
  </div>
</template>

<style scoped>
.tower-overview { margin: 0 0 12px; }
.tower-overview summary { display: list-item; width: fit-content; min-height: 36px; padding-block: 4px; color: var(--field-accent); cursor: pointer; }
.tower-overview .dash-cards { margin-top: 6px; }
.tower-table :is(th, td) { padding: 7px 9px; }
.tower-table td { white-space: nowrap; }
.tower-el {
  display: inline-block;
  color: var(--field-ink);
  font-size: 12px;
  font-weight: 700;
  border: 1px solid;
  border-radius: 6px;
  padding: 0 8px;
}
.vp-doc .tower-cards { display: none; }
@media (max-width: 640px) {
  .pc-search { font-size: 16px; }
  .tower-table { display: none; }
  .vp-doc .tower-cards { display: grid; gap: 8px; list-style: none; margin: 0; padding: 0; }
  .tower-cards li { margin: 0; border: 1px solid var(--vp-c-divider); border-radius: 10px; background: var(--vp-c-bg-soft); }
  .tower-cards summary { min-height: 44px; padding: 8px 11px; cursor: pointer; }
  .tower-cards summary span { display: block; padding-inline-start: 18px; color: var(--vp-c-text-2); font-size: 13px; }
  .tower-cards dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 7px; padding: 0 11px 11px; margin: 0; }
  .tower-cards dt { color: var(--vp-c-text-2); font-size: 12px; }
  .tower-cards dd { margin: 0; font-variant-numeric: tabular-nums; }
}
</style>

<style>
.dash-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.dash-card {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dash-card b {
  font-size: 20px;
  color: var(--vp-c-brand-1);
  font-variant-numeric: tabular-nums;
}

.dash-card span {
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.dash-chart {
  width: 100%;
  height: 150px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  margin-bottom: 6px;
}

.dash-line {
  fill: none;
  stroke: var(--vp-c-brand-1);
  stroke-width: 2;
}

.dash-line.atk {
  stroke: #d15a5a;
  stroke-dasharray: 4 3;
  opacity: 0.8;
}

.lg.gold { color: var(--vp-c-brand-1); font-weight: 600; }
.lg.red { color: #d15a5a; font-weight: 600; }
</style>
