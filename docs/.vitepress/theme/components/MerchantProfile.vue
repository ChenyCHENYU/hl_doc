<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { directory, merchantPath, groupPath, marketQuery } from "../../data/directory";
import DirectoryCard from "./DirectoryCard.vue";
import ListingCard from "./ListingCard.vue";
import ContactDetails from "./ContactDetails.vue";

const props = defineProps<{ id: string }>();
const router = useRouter();
const merchant = computed(() => directory.byId.get(props.id)!);
const stock = computed(() => directory.listings.filter(item => item.merchantId === props.id));
const group = computed(() => directory.groupById.get(merchant.value.groupId ?? ""));
const ready = ref(false);
const copyState = ref("");
const shareUrl = ref("");
const shareField = ref<HTMLInputElement>();
onMounted(() => { ready.value = true; });
const query = computed(() => ready.value ? router.route.query : "");
const fromStock = computed(() => new URLSearchParams(query.value).get("tab") === "listings");
const back = computed(() => withBase("/market/") + marketQuery(query.value, fromStock.value)
  + (fromStock.value ? "" : "#merchant-" + props.id));

async function share() {
  const url = new URL(withBase(merchantPath(props.id)), window.location.origin).href;
  try {
    await navigator.clipboard.writeText(url);
    copyState.value = "主页链接已复制";
  } catch {
    shareUrl.value = url;
    copyState.value = "请复制下方链接";
    await nextTick();
    shareField.value?.select();
  }
}
</script>

<template>
  <div class="merchant-page field-ui vp-raw">
    <nav aria-label="商人主页操作">
      <a :href="back">← {{ fromStock ? "寄售清单" : "商人名录" }}</a>
      <button type="button" @click="share">{{ copyState || "复制主页链接" }}</button>
    </nav>
    <div class="share-status" role="status">
      <input v-if="shareUrl" readonly ref="shareField" :value="shareUrl" aria-label="商人主页链接" />
      <span v-else class="sr-only">{{ copyState }}</span>
    </div>
    <div class="merchant-layout">
      <DirectoryCard large :title="merchant.nickname" :tier="merchant.tier" :mascot="merchant.mascot"
        :demo="directory.demo" :tags="merchant.specialties" :scope="merchant.servers.join(' · ')">
        <p>{{ merchant.profile }}</p>
        <template #footer>
          <span v-if="merchant.availability">常在线 · {{ merchant.availability }}</span>
          <a v-if="group" :href="withBase(groupPath(group.id))">{{ group.name }} · 查看群资料 →</a>
          <ContactDetails v-if="merchant.contact" :contact="merchant.contact" />
        </template>
      </DirectoryCard>
      <section v-if="merchant.records?.length" class="record-panel">
        <h2>代表记录</h2>
        <article v-for="(record,index) in merchant.records" :key="record.title">
          <span aria-hidden="true">{{ String(index + 1).padStart(2,'0') }}</span>
          <div>
            <h3>
              <a v-if="record.link" :href="withBase(record.link)">{{ record.title }} ↗</a>
              <template v-else>{{ record.title }}</template>
            </h3>
            <p>{{ record.detail }}</p>
          </div>
        </article>
      </section>
    </div>
    <div class="merchant-layout">
      <section>
        <h2>寄售记录 <small>{{ stock.length }}</small></h2>
        <div class="stock">
          <ListingCard v-for="item in stock" :key="item.id" :item="item" in-profile />
          <p v-if="!stock.length">尚无公开的寄售记录。</p>
        </div>
      </section>
      <section class="merchant-note">
        <template v-if="directory.demo">
          <h2>关于这张名片</h2>
          <p>这是虚构的商人主页示例。代表记录链接到站内攻略，商人、区服与寄售状态仅用于演示。</p>
        </template>
        <template v-else-if="merchant.reputation">
          <h2>信誉记录 · {{ merchant.reputation.level }}</h2>
          <p>{{ merchant.reputation.basis }}</p>
          <p>复核日期 <time>{{ merchant.reputation.reviewedOn }}</time></p>
        </template>
        <template v-else>
          <h2>交易前核对</h2>
          <p>请在游戏内核对区服、角色名、物品属性和报价。展示星级不代表交易信誉。</p>
        </template>
        <a :href="withBase('/market/#寄售与入驻')">查看入驻说明 →</a>
      </section>
    </div>
  </div>
</template>

<style scoped>
.merchant-page { color: var(--field-ink); overflow-wrap: anywhere; }
.merchant-page nav { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin: 0 0 12px; }
.merchant-page nav :is(a, button) { padding: 8px 0; font-size: 14px; }
.merchant-page nav button { border: 1px solid var(--field-line); padding: 8px 12px; border-radius: 8px; color: var(--field-accent); }
.merchant-page a { color: var(--field-accent); }
.merchant-page a:hover { text-decoration: underline; }
.share-status input { width: 100%; padding: 7px; margin-bottom: 12px; background: var(--field-bg); font-size: 16px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.merchant-layout { display: grid; grid-template-columns: minmax(0, 1.28fr) minmax(0, 1fr); gap: 22px; margin-block: 0 26px; }
.merchant-layout > :only-child { grid-column: 1 / -1; }
.merchant-layout section { min-width: 0; }
.merchant-layout h2 { margin: 0 0 14px; border-top: 0; padding-top: 0; font: 700 22px/1.4 var(--field-serif); }
.merchant-layout small { font: 500 15px/1.5 sans-serif; color: var(--field-muted); }
.merchant-layout p { margin: 0; color: #d1d5c9; line-height: 1.85; font-size: 15px; }
.record-panel { padding: 20px 22px; border-radius: 13px; border: 1px solid var(--field-line); background: var(--field-bg); }
.record-panel article { display: flex; gap: 14px; padding: 16px 0; border-top: 1px solid var(--field-line); }
.record-panel article:last-child { padding-bottom: 0; }
.record-panel article > span { flex: none; white-space: nowrap; color: var(--field-wood); font: 700 17px/1.5 Georgia,serif; }
.record-panel h3 { margin: 0 0 6px; font-size: 16px; line-height: 1.6; }
.stock { display: grid; gap: 12px; }
.merchant-note { align-self: start; border-left: 2px solid var(--field-line); padding: 0 20px; }
.merchant-note a { display: inline-block; margin-top: 12px; font-size: 14px; }
@media(max-width: 1030px) { .merchant-layout { grid-template-columns: minmax(0, 1fr); gap: 18px; } }
</style>
