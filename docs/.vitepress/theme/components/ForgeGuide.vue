<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { withBase } from "vitepress";
import { EVO_ELEMENTS } from "../evolution";

defineProps<{ cycleOnly?: boolean }>();

// help45 的相生顺序。前进一步为相生，前进两步为相克。
const equipment = {
  metal: { name: "防具", stat: "防御" },
  water: { name: "鞋", stat: "敏捷" },
  wood: { name: "身饰", stat: "内力" },
  fire: { name: "武器", stat: "攻击" },
  earth: { name: "头饰", stat: "血量" },
};
type ElementKey = keyof typeof equipment;
const order: ElementKey[] = ["metal", "water", "wood", "fire", "earth"];
const choices: ElementKey[] = ["fire", "metal", "water", "wood", "earth"];
const selected = ref<ElementKey>("fire");
const main = computed(() => equipment[selected.value]);
const id = useId();

const radius = 94;
function point(i: number): [number, number] {
  const angle = 2 * Math.PI * i / order.length - Math.PI / 2;
  return [130 + radius * Math.cos(angle), 138 + radius * Math.sin(angle)];
}

const nodes = order.map((el, i) => {
  const [x, y] = point(i);
  return { el, x, y, ...EVO_ELEMENTS[el] };
});
function neighbor(i: number, offset: number) {
  return nodes[(i + offset + nodes.length) % nodes.length];
}

// 箭头终点留在节点外，避免文字和圆形边框遮住方向。
const sheng = nodes.map((from, i) => {
  const to = neighbor(i, 1);
  const start = point(i + 0.25);
  const end = point(i + 0.75);
  return {
    name: `${from.label}生${to.label}`,
    path: `M ${start.join(" ")} A ${radius} ${radius} 0 0 1 ${end.join(" ")}`,
  };
});
const ke = nodes.map((_, step) => {
  const i = step * 2;
  const from = neighbor(i, 0);
  const to = neighbor(i, 2);
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const dx = Math.cos(angle) * 29;
  const dy = Math.sin(angle) * 29;
  return {
    name: `${from.label}克${to.label}`,
    x1: from.x + dx, y1: from.y + dy,
    x2: to.x - dx, y2: to.y - dy,
  };
});

const rings = [
  { type: "sheng", label: "外环相生", color: "#e1bc76", edges: sheng },
  { type: "ke", label: "内星相克", color: "#ef957e", edges: ke },
];
const description = rings.map(ring => ring.edges.map(edge => edge.name).join("、")).join("。");

// help23 的四种生克方向和同类装备规则。变化均发生在主炼装备上。
const rules = computed(() => {
  const i = order.indexOf(selected.value);
  const base = nodes[i];
  const stat = main.value.stat;
  const generates = neighbor(i, 1);
  const generatedBy = neighbor(i, -1);
  const controls = neighbor(i, 2);
  const controlledBy = neighbor(i, -2);
  return [
    { side: generates, relation: `${base.label}生${generates.label}`, effect: `${equipment[generates.el].stat}上升`, up: true },
    { side: generatedBy, relation: `${generatedBy.label}生${base.label}`, effect: `${stat}和${equipment[generatedBy.el].stat}上升，以${stat}为主`, up: true },
    { side: controls, relation: `${base.label}克${controls.label}`, effect: `${equipment[controls.el].stat}下降，可能变为负值`, up: false },
    { side: controlledBy, relation: `${controlledBy.label}克${base.label}`, effect: `${stat}下降，陪炼装备越好降得越多`, up: false },
    { side: base, relation: "同类", effect: `${stat}可能上升`, up: true },
  ];
});

const steps = [
  { title: "取得五行炉", detail: "完成相关任务，打开「乾坤五行炉」。" },
  { title: "放入材料", detail: "可放装备、宠物等物品。按炼化经验，可加入 1 至 7 件陪炼物。" },
  { title: "指定主炼", detail: "选择主炼物，通常由它决定产物类型。" },
  { title: "预览结果", detail: "先看属性和使用等级。若不合适，调整炉内位置再预览。" },
];
</script>

<template>
  <div class="fg field-ui">
    <section class="fg-cycle-sec">
      <h2 class="fg-title">五行生克环</h2>
      <div class="fg-panel">
        <div v-if="!cycleOnly" class="fg-equip" role="group" aria-label="选择主炼装备">
          <button
            v-for="el in choices" :key="el" type="button" class="fg-equip-cell"
            :aria-pressed="el === selected" :style="{ '--element': EVO_ELEMENTS[el].color }"
            @click="selected = el"
          >
            <span class="fg-equip-el">{{ EVO_ELEMENTS[el].label }}</span>
            <strong>{{ equipment[el].name }}</strong>
            <span class="fg-stat">{{ equipment[el].stat }}</span>
          </button>
        </div>

        <div class="fg-cycle">
          <figure class="fg-diagram">
            <svg
              viewBox="0 0 260 260" width="260" height="260" class="fg-svg"
              role="img" :aria-label="`五行生克关系图。${description}`"
            >
              <defs>
                <marker
                  v-for="ring in rings" :id="`${id}-${ring.type}`" :key="ring.type"
                  markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="9"
                  refX="10" refY="4.5" orient="auto"
                >
                  <path d="M0 0 10 4.5 0 9 2 4.5Z" :fill="ring.color" />
                </marker>
              </defs>
              <line
                v-for="edge in ke" :key="edge.name" class="fg-ke-line"
                :x1="edge.x1" :y1="edge.y1" :x2="edge.x2" :y2="edge.y2"
                :stroke="rings[1].color" stroke-width="1.6" stroke-dasharray="5 4"
                :marker-end="`url(#${id}-ke)`"
              />
              <path
                v-for="edge in sheng" :key="edge.name" class="fg-sheng-line" :d="edge.path"
                fill="none" :stroke="rings[0].color" stroke-width="2"
                :marker-end="`url(#${id}-sheng)`"
              />
              <g v-for="n in nodes" :key="n.el">
                <circle v-if="!cycleOnly && n.el === selected" :cx="n.x" :cy="n.y" r="26" fill="none" :stroke="n.color" />
                <circle :cx="n.x" :cy="n.y" r="21" fill="#202520" :stroke="n.color" stroke-width="2" class="fg-node" />
                <text
                  :x="n.x" :y="n.y + 6.5" text-anchor="middle" font-size="19" font-weight="700"
                  class="fg-node-text" :fill="n.color"
                >{{ n.label }}</text>
              </g>
            </svg>
            <figcaption class="fg-legend">
              <span v-for="ring in rings" :key="ring.type" :class="ring.type" :style="{ color: ring.color }">
                {{ ring.label }}
              </span>
            </figcaption>
          </figure>

          <div v-if="cycleOnly" class="fg-relations">
            <div v-for="ring in rings" :key="ring.type">
              <strong :style="{ color: ring.color }">{{ ring.label }}</strong>
              <div class="fg-sequence">
                <span v-for="edge in ring.edges" :key="edge.name">{{ edge.name }}</span>
              </div>
            </div>
            <a :href="withBase('/guide/topics/help23')">按主炼装备查看属性变化 →</a>
          </div>
          <div v-else class="fg-results" aria-live="polite" aria-atomic="true">
            <table class="fg-rules">
              <caption>主炼{{ main.name }}<span>选择上方装备，查看陪炼效果</span></caption>
              <thead>
                <tr><th scope="col">陪炼</th><th scope="col">关系</th><th scope="col">{{ main.name }}的属性变化</th></tr>
              </thead>
              <tbody>
                <tr v-for="rule in rules" :key="rule.side.el">
                  <th scope="row">{{ equipment[rule.side.el].name }}</th>
                  <td class="fg-rel">{{ rule.relation }}</td>
                  <td class="fg-effect">
                    <span :class="rule.up ? 'fg-up' : 'fg-down'" aria-hidden="true">{{ rule.up ? '↑' : '↓' }}</span>
                    {{ rule.effect }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <p v-if="!cycleOnly" class="fg-note">
          身饰仅指加内力的装备。商店购入的装备可能有偏差，请以炉内预览为准。
          图中「土克水」依据<a :href="withBase('/guide/topics/help45')">《五行生克关系》</a>。游戏帮助的锻造旧稿有一处误写为「土克火」。
        </p>
      </div>
    </section>

    <section v-if="!cycleOnly" class="fg-process">
      <h2 class="fg-title">乾坤五行炉怎么用</h2>
      <ol class="fg-steps">
        <li v-for="(step, i) in steps" :key="step.title">
          <strong><span aria-hidden="true">0{{ i + 1 }}</span>{{ step.title }}</strong>
          {{ step.detail }}
        </li>
      </ol>
      <aside class="fg-tip">
        <strong>想降低使用等级？</strong>
        例如用武器主炼、防具陪炼，火克金会降低武器的防御。先预览使用等级能降低多少，再决定是否炼化。
        <a :href="withBase('/advanced/charts#qiankun')">对照八个炉位 →</a>
      </aside>
    </section>
  </div>
</template>

<style scoped>
.fg {
  margin: 1.4rem 0 2rem;
  color: var(--field-ink);
  line-height: 1.65;
}
.fg .fg-title {
  margin: 0 0 0.85rem;
  padding: 0 0 0 0.65rem;
  border: 0;
  border-inline-start: 3px solid var(--field-accent);
  color: var(--field-ink);
  font: 750 1.15rem/1.35 var(--field-serif);
}
.fg-panel {
  padding: clamp(0.7rem, 2vw, 1.25rem);
  border: 1px solid var(--field-line);
  border-radius: 12px;
  background: var(--field-paper);
}
.fg-equip {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: clamp(4px, 1vw, 12px);
  margin-bottom: 1rem;
}
.fg-equip-cell {
  display: grid;
  grid-template-columns: auto auto;
  justify-content: center;
  align-items: center;
  column-gap: 0.75rem;
  min-height: 4.5rem;
  padding: 0.5rem 0;
  background: var(--field-bg);
  border: 1px solid var(--field-line);
  border-radius: 8px;
  line-height: 1.45;
  text-align: start;
  font-size: 0.94rem;
}
.fg-equip-cell:hover, .fg-equip-cell[aria-pressed="true"] { border-color: var(--element); }
.fg-equip-cell[aria-pressed="true"] {
  background: var(--field-tint);
  box-shadow: inset 0 -3px var(--element);
}
.fg-equip-el {
  grid-row: span 2;
  color: var(--element);
  font: 800 1.5rem/1 var(--field-serif);
}
.fg-stat { color: var(--field-muted); font-size: 0.82rem; }
.fg-cycle {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 1rem clamp(1rem, 3vw, 3rem);
}
.fg-diagram {
  flex: 1 1 15rem;
  min-width: 0;
  max-width: 21rem;
  margin: 0;
}
.fg-svg { width: 100%; height: auto; aspect-ratio: 1; display: block; }
.fg-node-text { font-family: var(--field-serif); }
.fg-legend {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  font-size: 0.84rem;
}
.fg-legend span { display: inline-flex; gap: 0.4rem; align-items: center; }
.fg-legend span::before { content: ""; width: 1.25rem; border-bottom: 2px solid; }
.fg-legend .ke::before { border-bottom-style: dashed; }
.fg-results, .fg-relations { flex: 2 1 22rem; min-width: 0; }
.fg-relations { display: grid; gap: 1rem; }
.fg-sequence { display: flex; flex-wrap: wrap; gap: 0.5rem 0; margin-top: 0.4rem; }
.fg-sequence span { white-space: nowrap; }
.fg-sequence span:not(:last-child)::after { content: "·"; padding: 0 0.55rem; color: var(--field-muted); }
.fg .fg-rules {
  display: table;
  margin: 0;
  width: 100%;
  text-align: start;
  line-height: 1.6;
}
.fg-rules caption {
  text-align: start;
  font-size: 1rem;
  font-weight: 700;
  padding-bottom: 0.6rem;
  color: var(--field-ink);
}
.fg-rules caption span {
  display: inline-block;
  margin-left: 0.65rem;
  color: var(--field-muted);
  font-size: 0.82rem;
  font-weight: 400;
}
.fg .fg-rules :is(td, th) {
  padding: 0.56rem clamp(0.3rem, 1vw, 0.8rem);
  border: 0;
  border-bottom: 1px solid var(--field-line);
  color: var(--field-ink);
}
.fg .fg-rules thead th { color: var(--field-muted); background: var(--field-bg); }
.fg .fg-rules tbody th { background: none; }
.fg .fg-rules th:first-child, .fg .fg-rules .fg-rel { width: 1%; white-space: nowrap; }
.fg .fg-rules .fg-rel { color: var(--field-muted); }
.fg .fg-rules td.fg-effect { position: relative; padding-inline-start: 1.55rem; }
.fg-up, .fg-down { position: absolute; left: .42rem; font-weight: 700; }
.fg-up { color: var(--field-wood); }
.fg-down { color: var(--field-fire); }
.fg .fg-note, .fg-tip, .fg-steps li { color: var(--field-muted); font-size: 0.9rem; }
.fg .fg-note { margin: 1rem 0 0; }
.fg a { display: inline-block; color: var(--field-accent); }
.fg-process { margin-top: 1.75rem; }
.fg .fg-steps {
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  list-style: none;
}
.fg .fg-steps li { margin: 0; padding-top: 0.65rem; border-top: 1px solid var(--field-line); }
.fg-steps strong { display: block; color: var(--field-ink); margin-bottom: 0.3rem; font-size: 1rem; }
.fg-steps strong span { margin-right: 0.55rem; color: var(--field-accent); font-variant-numeric: tabular-nums; }
.fg-tip { margin-top: 1rem; padding: 0.85rem 1rem; border-radius: 8px; background: var(--field-tint); }
.fg-tip strong { color: var(--field-accent); }
@media (max-width: 760px) {
  .fg-equip-cell { grid-template-columns: auto; gap: 0.25rem; text-align: center; font-size: 0.87rem; }
  .fg-equip-el { grid-row: auto; font-size: 1.2rem; }
  .fg .fg-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 410px) {
  .fg-rules caption span { display: block; margin-left: 0; }
  .fg .fg-steps { grid-template-columns: minmax(0, 1fr); }
}
</style>
