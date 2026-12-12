<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { directory, merchantPath, marketQuery } from "../../data/directory";
import DirectoryCard from "./DirectoryCard.vue";
import DirectoryGrid from "./DirectoryGrid.vue";
import DirectoryFilters from "./DirectoryFilters.vue";
import ListingCard from "./ListingCard.vue";

const router = useRouter();
const ready = ref(false);
onMounted(() => { ready.value = true; });
const { demo, merchants, listings, byId } = directory;
const listingsTab = computed(() => {
  if (!ready.value) return false;
  const params = new URLSearchParams(router.route.query);
  return !byId.has(params.get("merchant") ?? "") &&
    (params.get("tab") === "listings" || listings.some(i => i.id === params.get("listing")));
});
const merchantRows = merchants.map(m => ({
  id: m.id, servers: m.servers, topics: m.specialties, keywords: [m.nickname, m.profile],
}));
const stockRows = listings.map(item => ({
  id: item.id, servers: [item.server], topics: [item.kind],
  keywords: [item.name, item.details, item.status, byId.get(item.merchantId)!.nickname],
}));
const currentQuery = computed(() => ready.value ? router.route.query : "");
function tabLink(stock: boolean) {
  return withBase("/market/") + marketQuery(currentQuery.value, stock, true);
}
function profileLink(id: string) {
  return withBase(merchantPath(id)) + marketQuery(currentQuery.value, listingsTab.value);
}
</script>

<template>
  <div class="market field-ui vp-raw">
    <nav class="market-switch" aria-label="寄售与商人分类">
      <a :href="tabLink(false)" :aria-current="!listingsTab ? 'page' : undefined">商人名录 <small>{{ merchants.length }}</small></a>
      <a :href="tabLink(true)" :aria-current="listingsTab ? 'page' : undefined">寄售清单 <small>{{ listings.length }}</small></a>
      <a href="#寄售与入驻" class="market-submit">如何入驻</a>
    </nav>
    <p v-if="demo" class="directory-notice">以下为虚构示例，无真实交易。卡片星级仅区分展示样式。</p>
    <DirectoryFilters v-if="!listingsTab" key="merchants" :rows="merchantRows" param="merchant" placeholder="搜商人、区服或专长" category="专长">
      <template #default="{ ids }">
        <DirectoryGrid>
          <template v-for="merchant in merchants" :key="merchant.id">
            <DirectoryCard v-if="ids.includes(merchant.id)" :id="'merchant-' + merchant.id" :href="profileLink(merchant.id)"
              :title="merchant.nickname" :tier="merchant.tier" :mascot="merchant.mascot" :demo="demo"
              :scope="merchant.servers.join(' · ')" :tags="merchant.specialties">
              <p>{{ merchant.profile }}</p>
              <template #footer>
                <span>{{ merchant.availability || merchant.servers.join(' · ') }}</span>
                <a :href="profileLink(merchant.id)" :aria-label="'查看' + merchant.nickname + '的商人主页'">商人主页 →</a>
              </template>
            </DirectoryCard>
          </template>
        </DirectoryGrid>
      </template>
      <template #empty><p>还没有公开的商人档案。<a href="#寄售与入驻">了解入驻方式</a></p></template>
    </DirectoryFilters>
    <DirectoryFilters v-else key="stock" :rows="stockRows" param="listing" placeholder="搜宠物、装备、状态或商人" category="类别">
      <template #default="{ ids }">
        <DirectoryGrid>
          <template v-for="item in listings" :key="item.id">
            <ListingCard v-if="ids.includes(item.id)" :item="item" :profile-link="profileLink(item.merchantId)" />
          </template>
        </DirectoryGrid>
      </template>
      <template #empty><p>还没有公开的寄售物品。<a href="#寄售与入驻">了解寄售方式</a></p></template>
    </DirectoryFilters>
  </div>
</template>

<style scoped>
.market-switch { display: flex; align-items: center; flex-wrap: wrap; gap: 4px clamp(12px, 2.3vw, 34px); margin: 18px 0 10px; border-bottom: 1px solid var(--field-line); }
.market-switch a { display: flex; align-items: center; gap: 6px; min-height: 48px; margin-bottom: -1px; border-bottom: 2px solid transparent; color: var(--field-muted); font-weight: 650; font-size: 16px; text-decoration: none; }
.market-switch a[aria-current], .market-switch a:hover { color: var(--field-accent); border-color: currentColor; }
.market-switch .market-submit { margin-left: auto; font-size: 14px; }
.market-switch small { font-weight: 500; font-size: 13px; }
.directory-notice { margin: 12px 0; color: var(--field-muted); font-size: 14px; line-height: 1.75; }
@media(max-width: 420px) { .market-switch a { font-size: 14px; } .market-switch .market-submit { font-size: 13px; } }
</style>
