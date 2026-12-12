<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { usePageQuery } from "../query-state";
import { listings, merchants, type MarketListing } from "../../data/market";
import ContactDetails from "./ContactDetails.vue";

const section = ref<"listings" | "merchants">("listings");
const keyword = ref("");
const server = ref("");
const kind = ref<MarketListing["kind"] | "">("");
const selectedId = ref("");
const byId = new Map(merchants.map(merchant => [merchant.id, merchant]));
const publishedListings = listings.filter(item => byId.get(item.merchantId)?.servers.includes(item.server))
  .sort((a, b) => b.updatedOn.localeCompare(a.updatedOn));
const servers = [...new Set(merchants.flatMap(merchant => merchant.servers))].sort((a, b) => a.localeCompare(b, "zh-CN"));
const kinds = [...new Set(publishedListings.map(item => item.kind))];
const normalize = (value: string) => value.trim().normalize("NFKC").toLowerCase();
const query = computed(() => normalize(keyword.value));
const matches = (fields: string[]) => fields.some(value => normalize(value).includes(query.value));

const shownListings = computed(() => publishedListings.filter(item =>
  (!selectedId.value || item.id === selectedId.value) &&
  (!server.value || item.server === server.value) && (!kind.value || item.kind === kind.value) &&
  matches([item.name, item.server, item.kind, item.details, byId.get(item.merchantId)?.nickname ?? ""]),
));
const shownMerchants = computed(() => merchants.filter(merchant =>
  (!selectedId.value || merchant.id === selectedId.value) &&
  (!server.value || merchant.servers.includes(server.value)) &&
  matches([merchant.nickname, merchant.profile, ...merchant.servers, ...merchant.specialties]),
).sort((a, b) => Number(Boolean(b.reputation)) - Number(Boolean(a.reputation))));

function switchSection(value: typeof section.value) {
  section.value = value;
  keyword.value = "";
  kind.value = "";
  selectedId.value = "";
}

function selectMerchant(id: string) {
  switchSection("merchants");
  server.value = "";
  selectedId.value = id;
}

function clearFilters() {
  keyword.value = "";
  server.value = "";
  kind.value = "";
  selectedId.value = "";
}

usePageQuery(useRouter(), [section, selectedId, keyword, server, kind], {
  keys: ["tab", "merchant", "listing", "q", "server", "kind"],
  read(params) {
    const merchant = params.get("merchant") ?? "";
    const listing = params.get("listing") ?? "";
    const hasMerchant = byId.has(merchant);
    const hasListing = publishedListings.some(item => item.id === listing);
    section.value = hasMerchant || (!hasListing && params.get("tab") === "merchants") ? "merchants" : "listings";
    selectedId.value = hasMerchant ? merchant : hasListing ? listing : "";
    keyword.value = params.get("q") ?? "";
    server.value = servers.find(name => name === params.get("server")) ?? "";
    kind.value = section.value === "listings" ? kinds.find(value => value === params.get("kind")) ?? "" : "";
  },
  write: () => ({
    tab: section.value === "merchants" && !selectedId.value ? section.value : null,
    merchant: section.value === "merchants" ? selectedId.value : null,
    listing: section.value === "listings" ? selectedId.value : null,
    q: keyword.value, server: server.value, kind: kind.value,
  }),
});
</script>

<template>
  <div class="market field-ui vp-raw">
    <div class="market-toolbar">
      <div role="group" aria-label="寄售与商人分类" class="market-switch">
        <button type="button" :aria-pressed="section === 'listings'" @click="switchSection('listings')">寄售清单 <small>{{ publishedListings.length }}</small></button>
        <button type="button" :aria-pressed="section === 'merchants'" @click="switchSection('merchants')">商人名录 <small>{{ merchants.length }}</small></button>
      </div>
      <a href="#寄售与入驻" class="market-submit">寄售与入驻 ›</a>
    </div>

    <div v-if="section === 'listings' ? publishedListings.length : merchants.length" class="market-filters">
      <input v-model="keyword" type="search" aria-label="搜索寄售或商人" :placeholder="section === 'listings' ? '搜宠物、装备或商人昵称' : '搜昵称或擅长领域'" @input="selectedId = ''" />
      <select v-model="server" aria-label="按区服筛选">
        <option value="">所有区服</option>
        <option v-for="name in servers" :key="name" :value="name">{{ name }}</option>
      </select>
      <select v-if="section === 'listings'" v-model="kind" aria-label="按寄售类别筛选">
        <option value="">所有类别</option>
        <option v-for="name in kinds" :key="name" :value="name">{{ name }}</option>
      </select>
      <button v-if="selectedId" type="button" @click="clearFilters">查看全部</button>
    </div>

    <div v-if="section === 'listings' && shownListings.length" class="market-grid">
      <article v-for="item in shownListings" :key="item.id" class="market-card">
        <p class="market-meta"><span>{{ item.server }} · {{ item.kind }}</span><span class="market-state" :data-state="item.status">{{ item.status }}</span></p>
        <h2>{{ item.name }}</h2>
        <p>{{ item.details }}</p>
        <p class="market-ask"><strong>{{ item.ask }}</strong> <small>卖家报价</small></p>
        <p class="market-meta">{{ byId.get(item.merchantId)?.nickname }} <time :datetime="item.updatedOn">{{ item.updatedOn }}</time></p>
        <div class="market-actions">
          <a v-if="item.petId" :href="withBase(`/pets/?pet=${item.petId}`)">查看宠物图鉴 ›</a>
          <button type="button" @click="selectMerchant(item.merchantId)">查看商人 ›</button>
        </div>
      </article>
    </div>
    <div v-else-if="section === 'merchants' && shownMerchants.length" class="market-grid">
      <article v-for="merchant in shownMerchants" :key="merchant.id" class="market-card">
        <p class="market-meta"><span>{{ merchant.servers.join(" · ") }}</span><span v-if="merchant.reputation" class="market-state">名誉商人</span></p>
        <h2>{{ merchant.nickname }}</h2>
        <p>{{ merchant.profile }}</p>
        <p v-if="merchant.specialties.length" class="market-specialties">{{ merchant.specialties.join(" · ") }}</p>
        <details v-if="merchant.reputation" class="market-reputation">
          <summary>{{ merchant.reputation.level }} · 查看评定依据</summary>
          <p>{{ merchant.reputation.basis }}（复核于 {{ merchant.reputation.reviewedOn }}）</p>
        </details>
        <ContactDetails :contact="merchant.contact" />
      </article>
    </div>
    <div v-else class="market-empty" aria-live="polite">
      <template v-if="section === 'listings' && !publishedListings.length">
        <strong>暂无已发布的寄售</strong>
        <p>准备上架宠物、装备或材料，可先查看提交所需资料。</p>
        <a :href="withBase('/pets/')">先浏览宠物图鉴 ›</a>
      </template>
      <template v-else-if="section === 'merchants' && !merchants.length">
        <strong>暂无已公开的商人档案</strong>
        <p>入驻材料经复核后，可展示区服、擅长领域、公开联系资料和已核对的信誉记录。</p>
        <a href="#寄售与入驻">了解入驻 ›</a>
      </template>
      <template v-else>
        <strong>没有符合筛选条件的记录</strong>
        <button type="button" @click="clearFilters">清空筛选</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.market { display: grid; gap: 13px; margin-block: 18px 25px; color: var(--field-ink); }
.market-toolbar, .market-switch, .market-filters, .market-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
.market-toolbar { justify-content: space-between; }
.market-switch button, .market-filters :is(input, select, button) {
  min-height: 40px;
  border: 1px solid var(--field-line);
  border-radius: 8px;
  padding: 7px 10px;
  background: var(--field-paper);
  color: var(--field-ink);
  font-size: 14px;
}
.market-switch button[aria-pressed="true"] { border-color: var(--field-action); background: var(--field-action); color: var(--field-action-text); }
.market-switch small { margin-left: 5px; font-size: 12px; font-variant-numeric: tabular-nums; }
.market-filters input { flex: 1 1 250px; min-width: 0; font-size: 16px; }
.market-filters select { max-width: 100%; }
.market-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 11px; }
.market-card, .market-empty { display: grid; align-content: start; gap: 8px; padding: 17px; border: 1px solid var(--field-line); border-radius: 11px; background: var(--field-bg); }
.market-card h2, .market-card p, .market-empty p { margin: 0; overflow-wrap: anywhere; }
.market-card h2 { font: 750 22px/1.35 var(--field-serif); }
.market-card p, .market-empty p { font-size: 14px; line-height: 1.65; }
.market-empty { min-height: 158px; align-content: center; }
.market-empty p, .market-meta { color: var(--field-muted); }
.market-card .market-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
.market-state { color: var(--field-wood); font-weight: 680; }
.market-state[data-state="已售"] { color: var(--field-muted); }
.market-ask strong, .market-specialties, .market-submit, .market a, .market-actions button, .market-empty button { color: var(--field-accent); }
.market-actions button, .market-empty button { justify-self: start; }
.market-actions a, .market-submit, .market-empty a, .market-actions button, .market-empty button { display: inline-flex; align-items: center; min-height: 34px; font-size: 14px; }
.market a:hover, .market button:hover { text-decoration: underline; }
.market-reputation summary { color: var(--field-wood); cursor: pointer; font-size: 13px; }
.market-reputation p { margin-top: 5px; color: var(--field-muted); }
</style>
