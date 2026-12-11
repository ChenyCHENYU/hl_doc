<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vitepress";
import archive from "../../data/tower-2016.json";
import { usePageQuery } from "../query-state";
import { normalizeTowerLookup } from "../tower-lookup";

const mode = ref<"defence" | "damage">("defence");
const query = ref("");
const lookup = computed(() => normalizeTowerLookup(query.value));
const columns = {
  defence: [
    ["maxAtk", "最大攻击（含阵）"], ["defHuman", "人防"], ["defMetal", "金防"], ["defWood", "木防"],
    ["defWater", "水防"], ["defFire", "火防"], ["defEarth", "土防"],
  ],
  damage: [
    ["ordinary", "普通最大伤害"], ["goldScale", "金鳞最大伤害"], ["ordinaryWithBonus", "普通 × 1.15"],
    ["maximum", "最大伤害"], ["halfMaximum", "最大伤害 ÷ 2"],
  ],
};

const rows = computed(() => {
  const key = lookup.value;
  return (archive[mode.value] as Record<string, string>[]).filter((row) =>
    !key || row.floor === key || row.monster.includes(key) || row.element === key);
});

usePageQuery(useRouter(), [query, mode], {
  keys: ["floor", "q", "tab"],
  read(params) {
    query.value = params.get("floor") || params.get("q") || "";
    mode.value = params.get("tab") === "damage" ? "damage" : "defence";
  },
  write() {
    const value = lookup.value;
    return { ...(/^\d+$/.test(value) ? { floor: value } : { q: value }), tab: mode.value === "damage" ? "damage" : null };
  },
});
</script>

<template>
  <div class="tower-archive field-ui">
    <div class="archive-tools">
      <div class="pc-tabs" role="group" aria-label="历史天关表口径">
        <button class="pc-tab" type="button" :class="{ active: mode === 'defence' }" :aria-pressed="mode === 'defence'" @click="mode = 'defence'">防御参考</button>
        <button class="pc-tab" type="button" :class="{ active: mode === 'damage' }" :aria-pressed="mode === 'damage'" @click="mode = 'damage'">实测伤害</button>
      </div>
      <input v-model="query" class="item-search" type="search" aria-label="搜索 2016 年天关档案" placeholder="如第 50 关、呆刺头、水系" />
    </div>
    <p class="item-count" role="status">找到 {{ rows.length }} 关。</p>
    <div v-if="rows.length" class="lookup-scroll archive-table" role="region" aria-label="历史天关参数表" tabindex="0">
      <table>
        <thead><tr><th>关数</th><th>怪物</th><th>等级</th><th>属性</th><th v-for="[key, label] in columns[mode]" :key="key">{{ label }}</th></tr></thead>
        <tbody>
          <tr v-for="row in rows" :key="row.floor">
            <th scope="row">{{ row.floor }}</th><td>{{ row.monster }}</td><td>{{ row.level }}</td><td>{{ row.element }}</td>
            <td v-for="[key] in columns[mode]" :key="key">{{ row[key] || "—" }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul v-if="rows.length" class="archive-cards" aria-label="历史天关结果">
      <li v-for="row in rows" :key="row.floor">
        <details :open="rows.length === 1">
          <summary>
            <strong>第 {{ row.floor }} 关 · {{ row.monster }}</strong>
            <span>{{ row.element }} · {{ mode === "defence" ? `人防 ${row.defHuman || "待补"}` : `最大伤害 ${row.maximum || "待补"}` }}</span>
          </summary>
          <dl>
            <div><dt>等级</dt><dd>{{ row.level || "待补" }}</dd></div>
            <div v-for="[key, label] in columns[mode]" :key="key"><dt>{{ label }}</dt><dd>{{ row[key] || "待补" }}</dd></div>
          </dl>
        </details>
      </li>
    </ul>
    <p v-if="!rows.length">没有匹配的关卡。</p>
  </div>
</template>

<style scoped>
.archive-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.archive-tools input { flex: 1 1 170px; margin: 0; }
.tower-archive table { white-space: nowrap; font-variant-numeric: tabular-nums; }
.vp-doc .archive-cards { display: none; }
@media (max-width: 640px) {
  .archive-tools input { font-size: 16px; }
  .archive-table { display: none; }
  .vp-doc .archive-cards { display: grid; gap: 8px; list-style: none; margin: 0; padding: 0; }
  .archive-cards li { margin: 0; border: 1px solid var(--field-line); border-radius: 10px; background: var(--field-bg); }
  .archive-cards summary { min-height: 44px; padding: 8px 11px; cursor: pointer; }
  .archive-cards summary span { display: block; padding-inline-start: 18px; color: var(--field-muted); font-size: 13px; }
  .archive-cards dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 7px; padding: 0 11px 11px; margin: 0; }
  .archive-cards dt { color: var(--field-muted); font-size: 12px; }
  .archive-cards dd { margin: 0; font-variant-numeric: tabular-nums; }
}
</style>
