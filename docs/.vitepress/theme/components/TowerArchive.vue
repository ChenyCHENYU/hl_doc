<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import TowerRecords from "./TowerRecords.vue";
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
    <TowerRecords :rows="rows" :columns="[['level', '等级'], ['element', '五行'], ...columns[mode]]" :filter="lookup" :caption="mode === 'defence' ? '2016 防御参考' : '2016 实测伤害'" />
    <p v-if="!rows.length" role="status">2016 原表没有匹配记录。
      <a v-if="/^\d+$/.test(lookup) && +lookup >= 79 && +lookup <= 100" :href="withBase(`/monsters/?view=roster&floor=${lookup}#百层天关`)">查看第 {{ lookup }} 关的守关阵容 →</a>
    </p>
  </div>
</template>

<style scoped>
.archive-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.archive-tools input { flex: 1 1 170px; margin: 0; font-size: 16px; }
</style>
