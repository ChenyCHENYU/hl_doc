<script setup lang="ts">
import { computed } from "vue";
import { withBase } from "vitepress";
import { directory, merchantPath } from "../../data/directory";
import type { MarketListing } from "../../data/market";
import { data as art } from "../../data/directory-art.data";
import PetArt from "./PetArt.vue";

const props = defineProps<{ item: MarketListing; profileLink?: string; inProfile?: boolean }>();
const seller = computed(() => directory.byId.get(props.item.merchantId));
</script>

<template>
  <article v-if="seller" class="listing-card vp-raw">
    <div class="listing-line">
      <span>{{ item.server }} · {{ item.kind }}</span>
      <span class="listing-state" :data-state="item.status">{{ directory.demo ? '示例 · ' : '' }}{{ item.status }}</span>
    </div>
    <div class="listing-item">
      <PetArt v-if="item.petId && art[item.petId]" class="listing-art" :image="art[item.petId]" size="thumbnail" />
      <span v-else class="listing-glyph" aria-hidden="true">{{ item.kind[0] }}</span>
      <div>
        <component :is="inProfile ? 'h3' : 'h2'">{{ item.name }}</component>
        <p>{{ item.details }}</p>
      </div>
    </div>
    <div v-if="!directory.demo" class="listing-line">
      <strong>{{ item.ask }}</strong><time :datetime="item.updatedOn">{{ item.updatedOn }}</time>
    </div>
    <div class="listing-line listing-actions">
      <a v-if="!inProfile" :href="profileLink || withBase(merchantPath(seller.id))">{{ seller.nickname }} · 商人主页 →</a>
      <a v-else :href="withBase('/market/?listing=' + item.id)">在寄售清单中查看 →</a>
      <a v-if="item.petId" :href="withBase('/pets/?pet=' + item.petId)">查看图鉴</a>
    </div>
  </article>
</template>

<style scoped>
.listing-card { display: flex; flex-direction: column; gap: 14px; padding: 16px 18px; border: 1px solid var(--field-line); border-radius: 12px; background: var(--field-paper); overflow-wrap: anywhere; }
.listing-line, .listing-item { display: flex; align-items: center; gap: 6px 12px; }
.listing-line { flex-wrap: wrap; justify-content: space-between; font-size: 13px; color: var(--field-muted); }
.listing-state[data-state="在售"] { color: var(--field-wood); }
.listing-state[data-state="已预留"], .listing-line strong, .listing-actions a { color: var(--field-accent); }
.listing-actions { border-top: 1px solid var(--field-line); padding-top: 9px; margin-top: auto; }
.listing-actions a { display: flex; align-items: center; min-height: 34px; }
.listing-actions a:hover { text-decoration: underline; }
.listing-item :is(h2,h3) { margin: 0; padding: 0; border: none; font: 750 21px/1.4 var(--field-serif); color: var(--field-ink); }
.listing-item p { margin: 3px 0 0; color: var(--field-muted); line-height: 1.7; font-size: 14px; }
.listing-art,.listing-glyph { flex: 0 0 56px; }
.listing-glyph { display: grid; place-items: center; aspect-ratio: 1; color: var(--field-accent); background: var(--field-bg); border-radius: 9px; font: 750 24px var(--field-serif); }
</style>
