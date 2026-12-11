<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { useRouter, withBase } from "vitepress";
import historical from "../../data/tower-2016.json";
import collected from "../../data/tower-defense.json";
import { usePageQuery } from "../query-state";
import {
  buildComparisonGroups, cellText, compareField, comparisonFields, deltaText, identityKey,
  type ComparisonField,
} from "../tower-comparison";

const groups = buildComparisonGroups(historical.defence, collected);
const defaultId = identityKey({ floor: "50", monster: "呆刺头", element: "金" });
const selectedId = ref(defaultId);
const field = ref<ComparisonField>("defWater");
const id = useId();
const selected = computed(() => groups.find((group) => group.id === selectedId.value)!);
const label = (floor: string) => /^\d+$/.test(floor) ? `第 ${floor} 关` : floor;
const title = computed(() => {
  const { floor, monster, element } = selected.value.identity;
  return `${label(floor)} · ${monster}（${element}）`;
});
const comparisons = computed(() => comparisonFields.map((item) => ({ ...item, ...compareField(selected.value, item.key) })));
const active = computed(() => comparisons.value.find((item) => item.key === field.value)!);
const paired = groups.filter((group) => group.historical.length === 1 && group.collected.length === 1);
const changedFields = paired.reduce((total, group) => total + comparisonFields.filter((item) => {
  const { delta } = compareField(group, item.key);
  return delta !== null && delta !== 0;
}).length, 0);
const singleSource = groups.filter((group) => !group.historical.length || !group.collected.length).length;

function groupNote(group: typeof groups[number]) {
  if (!group.historical.length) return " · 仅现收录";
  if (!group.collected.length) return " · 仅历史表";
  if (comparisonFields.some((item) => {
    const { delta } = compareField(group, item.key);
    return delta !== null && delta !== 0;
  })) return " · 有数值差异";
  return "";
}

function comparisonParams() {
  const { floor, monster, element } = selected.value.identity;
  return {
    compareFloor: floor, compareMonster: monster, compareElement: element,
    compareField: field.value === "defWater" ? null : field.value,
  };
}

usePageQuery(useRouter(), [selectedId, field], {
  // Independent from the historical table's floor/q/tab controls on this page.
  keys: ["compareFloor", "compareMonster", "compareElement", "compareField"],
  read(params) {
    const key = identityKey({
      floor: params.get("compareFloor") || "50",
      monster: params.get("compareMonster") || "呆刺头",
      element: params.get("compareElement") || "金",
    });
    selectedId.value = groups.some((group) => group.id === key) ? key : defaultId;
    const keyField = params.get("compareField");
    field.value = comparisonFields.find((item) => item.key === keyField)?.key || "defWater";
  },
  write: comparisonParams,
});

const oldHref = computed(() => {
  const params = new URLSearchParams({ floor: selected.value.identity.floor });
  for (const [key, value] of Object.entries(comparisonParams())) if (value) params.set(key, value);
  return withBase(`/monsters/archive-2016?${params}#历史原表`);
});
const currentHref = computed(() => withBase(`/monsters/defence?${new URLSearchParams({ floor: selected.value.identity.floor })}#天关防御参数表`));
const explanation = computed(() => {
  const delta = active.value.delta;
  if (delta === null) return "缺少可配对数值，不计算差值。";
  if (!delta) return "两份资料的这一项数值相同。";
  return `现收录表比历史表${delta < 0 ? "低" : "高"} ${Math.abs(delta)}。`;
});
const maximum = computed(() => Math.max(0, active.value.historical.value ?? 0, active.value.collected.value ?? 0));
const barWidth = (value: number | null) => maximum.value > 0 && value !== null ? `${Math.max(0, value) / maximum.value * 100}%` : "0%";
function reset() { selectedId.value = defaultId; field.value = "defWater"; }
</script>

<template>
  <section class="tower-comparison field-ui" :aria-labelledby="`${id}-heading`">
    <h3 :id="`${id}-heading`">按同一关卡身份逐项对照</h3>
    <p class="comparison-note">只有关数、怪物名、五行完全相同的记录才配对。{{ paired.length }} 组身份可配对，共 {{ changedFields }} 项数值不同；另有 {{ singleSource }} 组仅单表收录。</p>
    <div class="comparison-controls">
      <label :for="`${id}-identity`">选择关卡与怪物
        <select :id="`${id}-identity`" v-model="selectedId">
          <option v-for="group in groups" :key="group.id" :value="group.id">{{ label(group.identity.floor) }} · {{ group.identity.monster }}（{{ group.identity.element }}）{{ groupNote(group) }}</option>
        </select>
      </label>
      <label :for="`${id}-field`">比较字段
        <select :id="`${id}-field`" v-model="field">
          <option v-for="item in comparisonFields" :key="item.key" :value="item.key">{{ item.label }}</option>
        </select>
      </label>
      <button type="button" class="comparison-reset" @click="reset">重置为第 50 关水防</button>
    </div>

    <div role="status" aria-live="polite" aria-atomic="true" class="comparison-result">
      <p class="comparison-title">{{ title }} · {{ active.label }}</p>
      <div class="comparison-values">
        <div class="comparison-value historical">
          <span>2016 历史表</span>
          <strong>{{ cellText(active.historical) }}</strong>
          <div class="comparison-track" aria-hidden="true"><span :style="{ width: barWidth(active.historical.value) }" /></div>
        </div>
        <div class="comparison-value collected">
          <span>现收录表</span>
          <strong>{{ cellText(active.collected) }}</strong>
          <div class="comparison-track" aria-hidden="true"><span :style="{ width: barWidth(active.collected.value) }" /></div>
        </div>
        <div class="comparison-value difference">
          <span>差值：现收录 − 历史</span>
          <strong>{{ deltaText(active.delta) }}</strong>
          <span>{{ explanation }}</span>
        </div>
      </div>
    </div>

    <div class="lookup-scroll" role="region" :aria-label="`${title}的共同参数对照`" tabindex="0">
      <table>
        <caption>{{ title }}：共同参数与差值</caption>
        <thead><tr><th scope="col">字段</th><th scope="col">2016 历史表</th><th scope="col">现收录表</th><th scope="col">现收录 − 历史</th></tr></thead>
        <tbody>
          <tr v-for="item in comparisons" :key="item.key" :class="{ 'has-difference': item.delta !== null && item.delta !== 0 }">
            <th scope="row">{{ item.label }}</th>
            <td>{{ cellText(item.historical) }}</td><td>{{ cellText(item.collected) }}</td>
            <td>{{ deltaText(item.delta) }}<span v-if="item.delta !== null && item.delta !== 0" class="difference-note">（有差异）</span></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="comparison-links">
      <a v-if="selected.historical.length" :href="oldHref">查看该关的 2016 历史原表</a>
      <a v-if="selected.collected.length" :href="currentHref">查看该关的现收录原表</a>
    </p>
    <p class="comparison-note">“未收录该身份”表示缺记录，“数值未填”表示已有记录但该字段为空。差值仅使用两张防御参考表中填有数字的共同字段。两份原表的最大攻击均标注含阵。</p>
    <p class="comparison-sources">来源：《2016 最新天关怪物攻击数据.xls》（防御参考 Sheet1/Sheet2）与《天关防御参数.xlsx》。现收录表的整理年代未注明，“现收录”指本站已收录资料，不代表当前区服实测值。数值差异本身不能证明官方调整。</p>
  </section>
</template>

<style scoped>
.tower-comparison { margin: 20px 0 28px; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.tower-comparison h3 { margin-top: 0; }
.comparison-note, .comparison-sources { color: var(--vp-c-text-2); font-size: 13px; line-height: 1.7; }
.comparison-controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; margin: 20px 0; }
.comparison-controls label { display: flex; flex: 1 1 210px; flex-direction: column; gap: 6px; min-width: 0; font-size: 13px; font-weight: 600; }
.comparison-controls label + label { flex-basis: 130px; }
.comparison-controls select { width: 100%; min-width: 0; min-height: 44px; padding: 8px 10px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg); color: var(--vp-c-text-1); font: inherit; }
.comparison-controls select:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }
.comparison-reset { min-height: 44px; padding: 8px 10px; border: 1px solid var(--vp-c-divider); border-radius: 6px; color: var(--vp-c-brand-1); }
.comparison-title { font-weight: 600; }
.comparison-values { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 20px; }
.comparison-value { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 14px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 12px; }
.comparison-value strong { font-size: 22px; font-variant-numeric: tabular-nums; line-height: 1.4; overflow-wrap: anywhere; }
.comparison-track { height: 5px; overflow: hidden; border-radius: 3px; background: var(--vp-c-bg-soft); }
.comparison-track span { display: block; height: 100%; background: var(--vp-c-text-2); }
.collected .comparison-track span { background: var(--vp-c-brand-1); }
.tower-comparison table { font-size: 13px; font-variant-numeric: tabular-nums; }
.tower-comparison caption { padding: 0 0 10px; text-align: left; color: var(--vp-c-text-2); }
.tower-comparison td { min-width: 105px; }
.has-difference { font-weight: 600; }
.difference-note { white-space: nowrap; }
.comparison-links { display: flex; flex-wrap: wrap; gap: 8px 20px; font-size: 13px; }
@media (max-width: 640px) {
  .tower-comparison { padding: 14px; }
  .comparison-values { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .comparison-value { padding: 12px; }
  .comparison-value.difference { grid-column: 1 / -1; }
  .comparison-controls label { flex-basis: 100%; }
  .comparison-controls label + label { flex-basis: 130px; }
}
</style>
