<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { maps, npcs } from "../../data/client-catalog.json";
import { patchQuery, readResultLimit, usePageQuery } from "../query-state";

const PAGE_SIZE = 45;
const byMapId = new Map(maps.map((map) => [map.id, map]));
const regions = [...new Set(maps.map((map) => map.region))];
const unlabelledNpcRecords = npcs.filter(npc => !byMapId.get(npc.mapId)?.name);
const unlabelledMapCount = new Set(unlabelledNpcRecords.map(npc => npc.mapId)).size;
const npcCounts = new Map<number, number>();
for (const npc of npcs) npcCounts.set(npc.mapId, (npcCounts.get(npc.mapId) ?? 0) + 1);

const tab = ref<"map" | "npc">("map");
const keyword = ref("");
const region = ref("");
const onlyMap = ref<number>();
const onlyNpc = ref<number>();
const limit = ref(PAGE_SIZE);
const router = useRouter();
const atlasParams = ["q", "tab", "map", "npc", "region", "show"] as const;

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().trim();
}

const terms = computed(() => normalize(keyword.value).split(/\s+/).filter(Boolean));

function matches(fields: (string | number | undefined)[]) {
  return terms.value.every((term) => fields.some((field) =>
    typeof field === "number" ? String(field) === term : normalize(field ?? "").includes(term)));
}

const mapResults = computed(() => maps.filter((map) => (!region.value || map.region === region.value)
  && matches([map.name, map.id, map.region])));

const npcResults = computed(() => npcs.filter((npc) => {
  const map = byMapId.get(npc.mapId);
  return (onlyMap.value == null || npc.mapId === onlyMap.value)
    && (onlyNpc.value == null || npc.id === onlyNpc.value)
    && (!region.value || map?.region === region.value)
    && matches([npc.name, npc.id, npc.mapId, map?.name, map?.region]);
}));

const total = computed(() => tab.value === "map" ? mapResults.value.length : npcResults.value.length);
function resetLimit() {
  limit.value = PAGE_SIZE;
}

usePageQuery(router, [keyword, tab, region, onlyMap, onlyNpc, limit], {
  keys: atlasParams,
  read(params) {
    keyword.value = params.get("q") ?? "";
    region.value = regions.includes(params.get("region") ?? "") ? params.get("region")! : "";
    const map = params.get("map");
    const id = map && /^\d+$/.test(map) ? Number(map) : undefined;
    onlyMap.value = id != null && npcCounts.has(id) ? id : undefined;
    const npc = params.get("npc");
    onlyNpc.value = npc && /^\d+$/.test(npc) && Number.isSafeInteger(Number(npc)) ? Number(npc) : undefined;
    const requested = params.get("tab");
    tab.value = requested === "map" || requested === "npc" ? requested
      : onlyMap.value != null || onlyNpc.value != null || (terms.value.length && !mapResults.value.length && npcResults.value.length) ? "npc" : "map";
    limit.value = readResultLimit(params.get("show"), PAGE_SIZE, total.value);
  },
  write: () => ({
    q: keyword.value.trim(),
    tab: keyword.value.trim() || region.value || onlyMap.value != null || onlyNpc.value != null || tab.value === "npc" ? tab.value : null,
    map: onlyMap.value == null ? null : String(onlyMap.value),
    npc: onlyNpc.value == null ? null : String(onlyNpc.value),
    region: region.value,
    show: limit.value > PAGE_SIZE ? String(limit.value) : null,
  }),
});

function mapNpcsHref(id: number) {
  const search = patchQuery(router.route.query, atlasParams, {
    tab: "npc",
    map: String(id),
    region: region.value,
  });
  return `/maps/atlas${search}#atlas-results`;
}
</script>

<template>
  <div class="atlas field-ui">
    <div class="atlas-tools">
      <div class="pc-tabs" role="group" aria-label="选择资料类型">
        <button class="pc-tab" type="button" :class="{ active: tab === 'map' }" :aria-pressed="tab === 'map'" @click="tab = 'map'; resetLimit()">地图 {{ maps.length }}</button>
        <button class="pc-tab" type="button" :class="{ active: tab === 'npc' }" :aria-pressed="tab === 'npc'" @click="tab = 'npc'; resetLimit()">NPC 与怪物 {{ npcs.length }}</button>
      </div>
      <label class="atlas-search">
        <span class="atlas-label">搜索档案</span>
        <input v-model="keyword" class="item-search" type="search" :placeholder="tab === 'map' ? '如 雪融谷、九曲回廊' : '如 银花婆婆、仙界接引使'" @input="resetLimit" />
      </label>
      <label>
        <span class="atlas-label">区域</span>
        <select v-model="region" @change="resetLimit">
          <option value="">全部区域</option>
          <option v-for="name in regions" :key="name" :value="name">{{ name }}</option>
        </select>
      </label>
    </div>
    <div id="atlas-results" class="atlas-results">
      <p class="item-count" role="status">找到 {{ total }} 条，当前显示 {{ Math.min(limit, total) }} 条。</p>
      <button v-if="tab === 'npc' && onlyMap != null" type="button" class="pc-tab" @click="onlyMap = undefined; resetLimit()">
        清除地图筛选 {{ byMapId.get(onlyMap)?.name ?? onlyMap }}
      </button>
      <button v-if="tab === 'npc' && onlyNpc != null" type="button" class="pc-tab" @click="onlyNpc = undefined; resetLimit()">清除角色编号 {{ onlyNpc }}</button>
    </div>
    <p v-if="tab === 'npc' && unlabelledMapCount" class="item-count atlas-coverage">
      旧资料有 {{ unlabelledMapCount }} 个地图编号缺名称，涉及 {{ unlabelledNpcRecords.length }} 条角色记录，可按编号查。
      <template v-if="region">已选区域只显示能核对区域的记录。</template>
    </p>
    <div v-if="tab === 'map' && total" class="lookup-scroll atlas-table" role="region" aria-label="地图档案结果" tabindex="0">
      <table>
        <thead><tr><th>地图</th><th>区域</th><th>地图 ID</th><th>关联记录</th></tr></thead>
        <tbody>
          <tr v-for="map in mapResults.slice(0, limit)" :key="map.id">
            <th scope="row">{{ map.name }}</th><td>{{ map.region }}</td><td>{{ map.id }}</td>
            <td>
              <a v-if="npcCounts.get(map.id)" class="atlas-link" :href="withBase(mapNpcsHref(map.id))" :aria-label="`查同地图的 ${npcCounts.get(map.id)} 条记录（${map.name}）`">
                查同地图的 {{ npcCounts.get(map.id) }} 条记录
              </a>
              <span v-else>—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="tab === 'npc' && total" class="lookup-scroll atlas-table" role="region" aria-label="NPC 与怪物历史关联结果" tabindex="0">
      <table>
        <thead><tr><th>NPC / 怪物</th><th>关联地图</th><th>地图 ID</th><th>NPC ID</th></tr></thead>
        <tbody>
          <tr v-for="npc in npcResults.slice(0, limit)" :key="`${npc.id}-${npc.mapId}-${npc.name}`">
            <th scope="row">{{ npc.name }}</th>
            <td>{{ byMapId.get(npc.mapId)?.name || "地图名待核对" }}</td>
            <td>{{ npc.mapId }}</td>
            <td>{{ npc.id }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul v-if="total" class="atlas-cards" :aria-label="tab === 'map' ? '地图档案结果' : 'NPC 与怪物历史关联结果'">
      <template v-if="tab === 'map'">
        <li v-for="map in mapResults.slice(0, limit)" :key="map.id">
          <strong>{{ map.name }}</strong>
          <small>{{ map.region || "区域待核对" }} · 地图 {{ map.id }}</small>
          <a v-if="npcCounts.get(map.id)" class="atlas-link" :href="withBase(mapNpcsHref(map.id))" :aria-label="`查同地图的 ${npcCounts.get(map.id)} 条记录（${map.name}）`">查同地图的 {{ npcCounts.get(map.id) }} 条记录</a>
        </li>
      </template>
      <template v-else>
        <li v-for="npc in npcResults.slice(0, limit)" :key="`${npc.id}-${npc.mapId}-${npc.name}`">
          <strong>{{ npc.name }}</strong>
          <small>{{ byMapId.get(npc.mapId)?.name || "地图名待核对" }} · 地图 {{ npc.mapId }}</small>
          <small>角色编号 {{ npc.id }}</small>
        </li>
      </template>
    </ul>
    <p v-if="!total" class="atlas-empty">当前筛选没有结果。可以改查编号、切换区域，或换一个资料分类。</p>
    <p v-if="total > limit" class="atlas-more">
      <button type="button" class="pc-tab" @click="limit = Math.min(total, limit + PAGE_SIZE)">显示更多（还剩 {{ total - limit }} 条）</button>
    </p>
  </div>
</template>

<style scoped>
.atlas-tools { display: flex; align-items: end; flex-wrap: wrap; gap: 12px; }
.atlas-tools label { display: grid; gap: 4px; }
.atlas-search { flex: 1 1 175px; }
.atlas-label { font-size: 13px; color: var(--field-muted); }
.atlas-tools input, .atlas-tools select {
  width: 100%; min-height: 40px; margin: 0; padding: 7px 10px; border: 1px solid var(--field-line);
  border-radius: 8px; background: var(--field-paper); color: var(--field-ink); font-size: 14px;
}
.atlas-results { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; scroll-margin-top: 110px; }
.atlas-link { color: var(--field-accent); text-decoration: underline; text-underline-offset: 3px; }
.atlas-empty { color: var(--field-muted); }
.atlas-coverage { margin: 4px 0 10px; color: var(--field-muted); }
.atlas-more { text-align: center; }
.atlas .atlas-cards { display: none; }
@media (max-width: 600px) {
  .atlas-tools input, .atlas-tools select { font-size: 16px; }
  .atlas .atlas-table { display: none; }
  .atlas .atlas-cards { display: grid; gap: 7px; list-style: none; padding: 0; margin: 0; }
  .atlas .atlas-cards li { display: grid; gap: 2px; margin: 0; padding: 8px 12px; border: 1px solid var(--field-line); border-radius: 9px; background: var(--field-paper); }
  .atlas-cards small { color: var(--field-muted); }
  .atlas-cards .atlas-link { display: inline-flex; align-items: center; justify-self: start; min-height: 38px; }
}
</style>
