<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";

const props = defineProps<{
  rows: Record<string, string>[];
  columns: readonly (readonly [string, string])[];
  caption: string;
  filter: string;
}>();
const size = 10;
const page = ref(0);
const expanded = ref("");
const interactive = ref(false);
onMounted(() => { interactive.value = true; });
const pages = computed(() => Math.ceil(props.rows.length / size));
const visible = computed(() => props.rows.slice(page.value * size, (page.value + 1) * size));
const hasDetail = (row: Record<string, string>) => props.columns.some(([key]) =>
  key !== "level" && (row[key] || (key !== "note" && key !== "element")));
watch(() => [props.filter, props.caption], () => { page.value = 0; expanded.value = ""; }, { flush: "sync" });
const rangeLabel = (index: number) => {
  const part = props.rows.slice(index * size, (index + 1) * size);
  const first = part[0]?.floor;
  const last = part.at(-1)?.floor;
  if (first === last) return /^\d+$/.test(first) ? `第 ${first} 关` : first;
  return /^\d+$/.test(last) ? `第 ${first}–${last} 关` : `第 ${first} 关至${last}`;
};
</script>

<template>
  <section v-if="rows.length" class="tower-records" :aria-label="caption">
    <div class="record-controls">
      <span role="status">{{ caption }} · {{ rows.length }} 条</span>
      <div v-if="pages > 1" class="record-pager">
        <button type="button" :disabled="page === 0" aria-label="上一组关卡" @click="page--">‹</button>
        <select v-model="page" aria-label="选择关卡分组">
          <option v-for="i in pages" :key="i" :value="i - 1">{{ rangeLabel(i - 1) }}</option>
        </select>
        <button type="button" :disabled="page + 1 >= pages" aria-label="下一组关卡" @click="page++">›</button>
      </div>
    </div>
    <div class="lookup-scroll records-scroll" tabindex="0" role="region" :aria-label="caption">
      <table class="records-table" :class="{ interactive }">
        <caption class="visually-hidden">{{ caption }}</caption>
        <thead><tr><th scope="col">关卡</th><th scope="col">守关怪物</th><th v-for="[key, label] in columns" :key="key" scope="col">{{ label }}</th></tr></thead>
        <tbody>
          <tr v-for="row in visible" :key="row.floor" :class="{ expanded: rows.length === 1 || expanded === row.floor }">
            <th scope="row" class="floor-number" :class="{ numbered: /^\d+$/.test(row.floor) }">{{ row.floor }}</th>
            <td class="lineup">
              <span>{{ row.monster }}<small v-if="row.level" class="mobile-level">{{ row.level }} 级</small></span>
              <button v-if="interactive && rows.length > 1 && hasDetail(row)" type="button" :aria-expanded="expanded === row.floor" :aria-label="`第 ${row.floor} 关详情`" @click="expanded = expanded === row.floor ? '' : row.floor">{{ expanded === row.floor ? '收起' : '详情' }}</button>
            </td>
            <td v-for="[key, label] in columns" :key="key" :data-field="key" class="stat" :class="{ missing: !row[key] }">
              <span class="stat-label" aria-hidden="true">{{ label }}</span>{{ row[key] || '—' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.tower-records { container-type: inline-size; margin-block: 14px 22px; }
.record-controls, .record-pager { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.record-controls { justify-content: space-between; color: var(--field-muted); font-size: 13px; margin-bottom: 10px; }
.record-pager :is(button,select), .lineup button { border: 1px solid var(--field-line); border-radius: 6px; color: var(--field-accent); background: var(--field-bg); }
.record-pager select { appearance: auto; padding: 4px 8px; min-height: 36px; }
.record-pager button { width: 36px; height: 36px; font-size: 20px; }
.record-pager button:disabled { opacity: .35; }
.records-scroll { border: 1px solid var(--field-line); border-radius: 10px; }
.tower-records .records-table { border-collapse: collapse; font-size: 14px; line-height: 1.5; font-variant-numeric: tabular-nums; }
.tower-records .records-table :is(th,td) { padding: 9px 11px; border: 0; border-bottom: 1px solid var(--field-line); vertical-align: middle; }
.tower-records thead th { color: var(--field-muted); background: var(--field-tint); text-align: start; }
.tower-records tbody tr { border: 0; background: var(--field-paper); }
.tower-records tbody tr:nth-child(even) { background: var(--field-bg); }
.tower-records tbody tr:last-child :is(th,td) { border-bottom: 0; }
.tower-records .floor-number { color: var(--field-accent); background: transparent; text-align: start; }
.lineup { min-width: 5em; font-weight: 600; }
.stat.missing { color: var(--field-muted); }
.stat-label, .mobile-level, .lineup button { display: none; }
.visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); }
@container (max-width: 660px) {
  .records-scroll { border: 0; }
  .tower-records .records-scroll .records-table, .tower-records tbody { display: block; }
  .tower-records thead { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
  .tower-records tbody tr { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 2px 8px; border: 1px solid var(--field-line); border-radius: 9px; margin-bottom: 7px; padding: 8px 10px; }
  .tower-records .records-table :is(th,td) { border: 0; padding: 3px 0; }
  .tower-records .floor-number { grid-row: 1; grid-column: 1; align-self: center; font-size: 14px; }
  .tower-records .floor-number.numbered::before { content: '关卡 '; font-weight: normal; color: var(--field-muted); }
  .tower-records .lineup { grid-column: 2 / -1; grid-row: 1; display: flex; justify-content: space-between; gap: 5px; align-items: center; }
  .mobile-level { display: block; color: var(--field-muted); font-size: 12px; font-weight: 400; }
  .lineup button { display: block; padding: 4px 8px; font-size: 12px; flex-shrink: 0; min-height: 32px; }
  .tower-records .interactive tr:not(.expanded) .stat { display: none; }
  .tower-records .stat[data-field="level"],
  .tower-records .stat.missing:is([data-field="note"], [data-field="element"]) { display: none; }
  .tower-records .stat[data-field="note"] { grid-column: 1 / -1; }
  .stat-label { display: block; font-size: 12px; color: var(--field-muted); }
  .stat { overflow-wrap: anywhere; }
}
</style>
