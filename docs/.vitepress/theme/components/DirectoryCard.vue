<script setup lang="ts">
import { computed, ref } from "vue";
import { assetUrl } from "../assets";
import { tierMeta, type Tier } from "../../data/heroes";
import { data as art } from "../../data/directory-art.data";
import PetArt from "./PetArt.vue";

const props = withDefaults(defineProps<{
  title: string; tier?: Tier; mascot?: number; scope: string; tags: string[];
  demo?: boolean; large?: boolean; nested?: boolean; href?: string;
}>(), { tier: "elite" });
const scenes = {
  legend: { file: "hl/gallery/downloaded-image (6)-c144.jpg", stars: "★★★" },
  epic: { file: "hl/gallery/downloaded-image (2)-2525.jpg", stars: "★★" },
  elite: { file: "hl/gallery/downloaded-image (15)-1664.jpg", stars: "★" },
};
const banner = computed(() => assetUrl(scenes[props.tier].file) +
  (import.meta.env.DEV ? "" : "?x-oss-process=image/resize,w_720/format,webp/quality,q_80"));
const imageFailed = ref("");
function checkScene(image: unknown) {
  if (image instanceof HTMLImageElement && image.complete && !image.naturalWidth) imageFailed.value = banner.value;
}
const mascot = computed(() => props.mascot && art[props.mascot]);
</script>

<template>
  <article class="guild-card field-ui vp-raw" :class="{ 'guild-large': large }" :data-tier="tier">
    <header class="guild-cover">
      <img v-if="imageFailed !== banner" :ref="checkScene" :key="banner" class="guild-scene" :src="banner" alt="" :loading="large ? 'eager' : 'lazy'" decoding="async" @error="imageFailed = banner" />
      <div class="guild-name">
        <div class="guild-badges">
          <span class="guild-stars"><span aria-hidden="true">{{ scenes[tier].stars }}</span> {{ tierMeta[tier].label }}</span>
          <span v-if="demo" class="guild-demo">示例</span>
        </div>
        <h1 v-if="large">{{ title }}</h1>
        <component v-else :is="nested ? 'h3' : 'h2'"><a v-if="href" :href="href">{{ title }}</a><template v-else>{{ title }}</template></component>
        <p>{{ scope }}</p>
      </div>
      <PetArt v-if="mascot" class="guild-art" :image="mascot" :glyph="title[0]" size="thumbnail" aria-hidden="true" />
      <span v-else class="guild-seal" aria-hidden="true">{{ title[0] }}</span>
    </header>
    <div class="guild-body">
      <ul v-if="tags.length" class="guild-tags"><li v-for="tag in tags" :key="tag">{{ tag }}</li></ul>
      <div class="guild-story"><slot /></div>
      <footer v-if="$slots.footer" class="guild-bottom"><slot name="footer" /></footer>
    </div>
  </article>
</template>

<style scoped>
.guild-card {
  --tier: #bbccdf;
  --wash: #222d3c;
  container: guild / inline-size;
  display: flex;
  flex-direction: column;
  min-width: 0;
  scroll-margin-top: 122px;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--field-line);
  border-color: color-mix(in srgb, var(--tier) 34%, var(--field-line));
  background: var(--field-paper);
  color: var(--field-ink);
  overflow-wrap: anywhere;
  transition: border-color .2s;
}
.guild-card[data-tier=legend] { --tier: #f0c577; --wash: #392e1d; }
.guild-card[data-tier=epic] { --tier: #97dfc4; --wash: #153d32; }
.guild-card:is(:hover,:focus-within,:target) { border-color: var(--tier); }
.guild-card:target { box-shadow: 0 0 0 3px color-mix(in srgb, var(--tier) 15%, transparent); }
.guild-cover {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 150px;
  padding: 18px;
  background: var(--wash);
  border-bottom: 1px solid color-mix(in srgb, var(--tier) 20%, transparent);
}
.guild-scene, .guild-cover::after { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -2; pointer-events: none; }
.guild-cover .guild-scene { margin: 0; object-fit: cover; opacity: .68; }
.guild-cover::after {
  content: "";
  z-index: -1;
  background: linear-gradient(90deg, #0e110ff5, #131814c9 40%, #0c131015 100%), linear-gradient(0deg, #0d120fc4, transparent 80%);
}
.guild-name { min-width: 0; }
.guild-name :is(h1,h2,h3) { margin: 14px 0 5px; padding: 0; border: 0; color: #fff5db; font: 800 26px/1.22 var(--field-serif); letter-spacing: .035em; }
.guild-name :is(h2,h3) a { color: inherit; text-decoration: none; }
.guild-name :is(h2,h3) a:hover { color: var(--tier); }
.guild-name p { margin: 0; color: #e3e4da; font-size: 13px; line-height: 1.6; }
.guild-badges, .guild-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 0; padding: 0; list-style: none; }
.guild-stars { color: var(--tier); font-size: 13px; font-weight: 650; }
.guild-stars span { font-size: 12px; letter-spacing: .09em; }
.guild-demo { color: #f4eddc; background: #15191394; border: 1px solid #f4eddc5c; border-radius: 4px; padding: 0 6px; font-size: 11px; line-height: 18px; }
.guild-art, .guild-seal { flex: 0 0 34%; max-width: 122px; min-width: 0; }
.guild-art { --art-padding: 1%; filter: drop-shadow(0 8px 7px #07130fa8); }
.guild-art :deep(.pet-art-image) { object-fit: contain; }
.guild-seal { color: var(--tier); font: 700 52px/1.4 var(--field-serif); text-align: center; }
.guild-body { display: flex; flex-direction: column; gap: 12px; padding: 17px 18px 15px; flex: 1; }
.guild-tags li { border-radius: 5px; background: color-mix(in srgb, var(--tier) 9%, var(--field-bg)); margin: 0; padding: 2px 8px; color: var(--tier); font-size: 12px; line-height: 1.7; }
.guild-story { color: #d7dacd; font-size: 15px; line-height: 1.8; }
.guild-story :slotted(p) { margin: 0; }
.guild-bottom { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 10px; padding-top: 11px; border-top: 1px solid var(--field-line); margin-top: auto; font-size: 13px; color: var(--field-muted); }
.guild-bottom :slotted(a) { display: inline-flex; align-items: center; min-height: 36px; color: var(--tier); font-weight: 700; text-decoration: none; }
.guild-bottom :slotted(a:hover) { text-decoration: underline; }
@container guild (min-width: 560px) {
  .guild-cover { padding: 24px 30px; }
  .guild-name h1 { font-size: 42px; }
  .guild-body { padding: 22px 30px; }
  .guild-art { max-width: 166px; }
  .guild-story { max-width: 65ch; font-size: 16px; }
}
@container guild (max-width: 305px) {
  .guild-cover { padding: 14px; min-height: 137px; }
  .guild-body { padding: 14px; }
  .guild-name :is(h2,h3) { font-size: 23px; }
  .guild-stars { font-size: 12px; }
}
</style>
