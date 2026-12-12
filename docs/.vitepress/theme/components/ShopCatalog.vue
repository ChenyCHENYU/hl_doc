<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { equipment, shops } from "../../data/client-catalog.json";
import { usePageQuery } from "../query-state";

const keyword = ref("");
const shopFilter = ref("");
const number = new Intl.NumberFormat("zh-CN");
const byId = new Map(equipment.map((item) => [item.id, item]));
const shelf = shops.map((shop) => ({
  ...shop,
  stock: shop.items.map((id) => byId.get(id)).filter((item) => item != null),
  reserve: shop.extraItems.map((id) => byId.get(id)).filter((item) => item != null),
}));
const productCount = shelf.reduce((sum, shop) => sum + shop.stock.length, 0);
const query = computed(() => keyword.value.normalize("NFKC").toLowerCase().trim());
const itemNumber = computed(() => /^\d+$/.test(query.value) ? Number(query.value) : null);
const results = computed(() => shelf
  .filter((shop) => shopFilter.value === "" || String(shop.id) === shopFilter.value)
  .map((shop) => ({
    ...shop,
    matches: shop.stock.filter((item) => itemNumber.value !== null ? item.id === itemNumber.value
      : [item.name, shop.name].some((value) => value.normalize("NFKC").toLowerCase().includes(query.value))),
  }))
  .filter((shop) => shop.matches.length));

usePageQuery(useRouter(), [keyword, shopFilter], {
  keys: ["q", "shop"],
  read(params) {
    keyword.value = params.get("q") ?? "";
    const id = params.get("shop") ?? "";
    shopFilter.value = shelf.some((shop) => String(shop.id) === id) ? id : "";
  },
  write: () => ({ q: keyword.value.trim(), shop: shopFilter.value }),
});
</script>

<template>
  <div class="shop-catalog field-ui">
    <div class="shop-tools">
      <label>
        <span>店铺</span>
        <select v-model="shopFilter">
          <option value="">全部 {{ shelf.length }} 家</option>
          <option v-for="shop in shelf" :key="shop.id" :value="String(shop.id)">{{ shop.name }} · 货架档案 {{ shop.id }}</option>
        </select>
      </label>
      <label>
        <span>查货架</span>
        <input v-model="keyword" class="item-search" type="search" placeholder="物品名、完整物品编号或店名" />
      </label>
    </div>
    <p class="item-count" role="status">
      {{ query || shopFilter ? `找到 ${results.length} 家店` : `档案共 ${shelf.length} 家店、${productCount} 条货架记录` }}
    </p>
    <details v-for="shop in results" :key="shop.id" class="shop-shelf" :open="Boolean(query || shopFilter)">
      <summary>
        <span>{{ shop.name }}</span>
        <span class="shop-map-label">档案编号 {{ shop.id }}</span>
        <span class="shop-stock-label">{{ shop.matches.length }} 件</span>
      </summary>
      <div class="lookup-scroll" role="region" :aria-label="`${shop.name} ${shop.id} 的货架`" tabindex="0">
        <table>
          <thead><tr><th>物品</th><th>物品 ID</th><th>需求等级</th><th>档案标价</th></tr></thead>
          <tbody>
            <tr v-for="(item, index) in shop.matches" :key="`${item.id}-${index}`">
              <th scope="row"><a :href="withBase(`/items/?tab=equipment&q=${item.id}`)">{{ item.name }}</a></th>
              <td>{{ item.id }}</td>
              <td>{{ item.level }}</td>
              <td>{{ number.format(item.cost) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="shop.reserve.length" class="shop-reserve">
        源文件还有 {{ shop.reserve.map((item) => item.name).join("、") }} 的记录，位于该店配置的货架数量之外，留作存档参考。
      </p>
    </details>
    <p v-if="!results.length" class="shop-empty">没有匹配的货架，试试换店铺或输入物品名称的一部分。</p>
  </div>
</template>

<style scoped>
.shop-tools { display: flex; flex-wrap: wrap; gap: 10px; }
.shop-tools label { display: grid; gap: 5px; flex: 1 1 200px; font-size: 13px; color: var(--field-muted); }
.shop-tools input, .shop-tools select {
  width: 100%; min-height: 40px; padding: 7px 10px; margin: 0; border: 1px solid var(--field-line);
  border-radius: 8px; background: var(--field-paper); color: var(--field-ink); font-size: 14px;
}
.shop-shelf { margin: 0 0 9px; padding: 0; border: 1px solid var(--field-line); border-radius: 12px; background: var(--field-paper); }
.shop-shelf summary { cursor: pointer; padding: 11px 14px; color: var(--field-ink); font-weight: 650; }
.shop-map-label, .shop-stock-label { margin-inline-start: 9px; color: var(--field-muted); font-size: 13px; font-weight: 500; }
.shop-stock-label { float: inline-end; font-variant-numeric: tabular-nums; }
.shop-shelf .lookup-scroll { margin: 0 12px 12px; }
.shop-reserve, .shop-empty { margin: 0 12px 12px; color: var(--field-muted); font-size: 14px; }
@media (max-width: 640px) {
  .shop-tools input, .shop-tools select { font-size: 16px; }
  .shop-shelf table { table-layout: fixed; }
  .shop-shelf :is(th, td) { padding: 6px; white-space: normal; overflow-wrap: anywhere; }
  .shop-shelf :is(th, td):first-child { width: 36%; }
}
</style>
