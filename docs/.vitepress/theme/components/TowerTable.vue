<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter, withBase } from "vitepress";
import TowerRecords from "./TowerRecords.vue";
import roster from "../../data/tower-roster.json";
import tower from "../../data/tower-defense.json";
import { usePageQuery } from "../query-state";
import { normalizeTowerLookup } from "../tower-lookup";

type TowerRow = (typeof tower)[number];
const rows = tower;
const keyword = ref("");
const props = withDefaults(defineProps<{ view?: "roster" | "defence" }>(), { view: "roster" });
const router = useRouter();
const query = computed(() => normalizeTowerLookup(keyword.value));

usePageQuery(router, [keyword], {
  keys: ["floor", "q", "view"],
  read(params) {
    keyword.value = params.get("floor") || params.get("q") || "";
  },
  write() {
    const value = query.value;
    return { ...(/^\d+$/.test(value) ? { floor: value } : { q: value }), view: props.view === "roster" && value ? "roster" : null };
  },
});

function sectionHref(view: "roster" | "defence") {
  const params = new URLSearchParams(router.route.query);
  params.delete("view");
  if (view === "roster" && (params.has("floor") || params.has("q"))) params.set("view", "roster");
  const search = params.size ? `?${params}` : "";
  return withBase((view === "roster" ? "/monsters/" : "/monsters/defence.html") + search);
}

// Existing bookmarks predate the dedicated defence page. Replace their history
// entry, retaining the floor/filter so Back returns to the page the reader left.
function followLegacyDefenceLink() {
  if (props.view !== "roster" || router.route.data.relativePath !== "monsters/index.md") return;
  const params = new URLSearchParams(router.route.query);
  const view = params.get("view");
  const oldAnchor = router.route.hash === "#天关防御参数表";
  const hasFilter = params.has("floor") || params.has("q");
  const value = params.get("floor") || params.get("q") || "";
  if (view === "defence" || (!view && (hasFilter || oldAnchor) && !(Number(value) > 81))) {
    void router.go(sectionHref("defence") + (oldAnchor ? "#天关防御参数表" : ""), { replace: true });
  }
}
onMounted(followLegacyDefenceLink);
watch(() => [router.route.query, router.route.hash], followLegacyDefenceLink, { flush: "post" });

const rosterRows = roster.map(row => ({
  floor: String(row.floor), level: String(row.level), monster: row.monsters.join("、"),
  element: row.element, note: row.floor === 90 ? "原稿仅列奔雷狒" : row.note,
}));
const rosterColumns = [["level", "等级"], ["element", "原载五行"], ["note", "玩家备注"]] as const;
const defenceColumns = [
  ["level", "等级"], ["element", "五行"], ["maxAtk", "最大攻击（含阵）"], ["defHuman", "人防需求"],
  ["defMetal", "金防"], ["defWood", "木防"], ["defWater", "水防"],
  ["defFire", "火防"], ["defEarth", "土防"], ["agi", "敏捷（含阵）"],
] as const;
const filtered = computed(() => {
  const source = props.view === "roster" ? rosterRows : tower;
  const key = query.value;
  return source.filter(row => !key || row.floor === key || row.monster.includes(key) || row.element === key);
});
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
    <div class="roster-tools">
      <nav class="pc-tabs" aria-label="天关资料种类">
        <a v-for="tab in (['roster', 'defence'] as const)" :key="tab" class="pc-tab"
          :class="{active: view === tab}" :aria-current="view === tab ? 'page' : undefined" :href="sectionHref(tab)">
          {{ tab === 'roster' ? '百关守关阵容' : '攻防参数' }}
        </a>
      </nav>
      <input v-model="keyword" class="item-search" type="search" placeholder="查关数、怪物或五行" aria-label="筛选天关关数、怪物或五行" />
    </div>
    <p v-if="view === 'roster'" class="item-count">取自《幻灵玩家宝典》。第 81 关起，原稿记为三战过一关。<a :href="withBase('/guide/library/lib-099')">查看百关原始记录 →</a></p>
    <p v-else class="item-count">《天关防御参数》记有 1–81 关及铜人殿，攻防数值到第 78 关。</p>
    <TowerRecords :rows="filtered" :columns="view === 'roster' ? rosterColumns : defenceColumns" :filter="query"
      :caption="view === 'roster' ? '单人天关守关阵容' : '关卡攻防参数'" />
    <p v-if="!filtered.length" role="status">当前资料没有匹配记录。
      <a v-if="view === 'defence' && rosterRows.some(r => r.floor === query || r.monster.includes(query))"
        :href="sectionHref('roster')" class="pc-tab">查看对应守关阵容</a>
    </p>
    <p v-if="['79','80','81'].includes(query)" class="item-count">第 {{ query }} 关等级有两种记录。玩家宝典为 {{ rosterRows.find(r => r.floor === query)?.level }} 级，防御参数表为 {{ tower.find(r => r.floor === query)?.level }} 级。</p>

    <details v-if="view === 'defence'" class="tower-overview">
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

  </div>
</template>

<style scoped>
.tower-overview { margin: 0 0 12px; }
.tower-overview summary { display: list-item; width: fit-content; min-height: 36px; padding-block: 4px; color: var(--field-accent); cursor: pointer; }
.tower-overview .dash-cards { margin-top: 6px; }
.roster-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.roster-tools .pc-tab { text-decoration: none; }
.roster-tools input { flex: 1 1 170px; margin: 0; font-size: 16px; }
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
