<script setup lang="ts">
import { withBase } from "vitepress";
import { nextTick, ref, shallowRef } from "vue";
import { EVO_ELEMENTS } from "../evolution";
import { assetUrl } from "../assets";
import { siteSections } from "../../data/site-catalog";
import PetArt from "../components/PetArt.vue";
import EvolutionShowcase from "../components/EvolutionShowcase.vue";
import PortalSearch from "../components/PortalSearch.vue";
import type PetQuickView from "../components/PetQuickView.vue";
import { data } from "./catalog.data";

const heroArt = assetUrl("hl/gallery/official-character-wallpaper-b1d578c12a5c.jpg");
const heroWebp = [480, 720, 1024].map(width =>
  `${heroArt}?x-oss-process=image/resize,w_${width}/format,webp/quality,q_82 ${width}w`
).join(", ");
const useWebp = ref(!import.meta.env.DEV);
// The image request can finish before Vue attaches the error handler.
function checkHero(img: unknown) {
  if (img instanceof HTMLImageElement && img.complete && !img.naturalWidth) useWebp.value = false;
}

const routes = [
  { glyph: "火", tone: "fire", title: "火属性任务", text: "查材料、限时事项与火行令路线。", url: "/quests/fire" },
  { glyph: "练", tone: "wood", title: "找练级地点", text: "对照新山各层坐标、怪物与风险。", url: "/maps/" },
  { glyph: "飞", tone: "gold", title: "升仙与入魔", text: "从凡人到五转，查下一阶所需条件。", url: "/quests/ascension" },
  { glyph: "关", tone: "wood", title: "天关配装", text: "按关卡或怪物查看攻击与防御参考。", url: "/monsters/defence" },
  { glyph: "养", tone: "gold", title: "宠物养成", text: "查询来源、系谱、重塑价格与标准属性。", url: "/pets/" },
  { glyph: "锻", tone: "fire", title: "进阶打造", text: "查满属性实操、五行锻造和招式系数。", url: "/advanced/" },
];

const collections = siteSections.map(section => ({
  ...section,
  entries: section.key === "community" ? section.entries.slice(1, 4) : section.entries.slice(0, 3),
}));
const featuredIds = data.pets.map(pet => pet.id);
const quickViewComponent = shallowRef<typeof PetQuickView | null>(null);
const quickView = ref<InstanceType<typeof PetQuickView> | null>(null);
const previewIds = ref(featuredIds);
let previewRequest = 0;

async function openPetPreview(event: MouseEvent, id: number, ids: number[]) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (typeof HTMLDialogElement === "undefined" || typeof HTMLDialogElement.prototype.showModal !== "function") return;
  const trigger = event.currentTarget as HTMLAnchorElement;
  event.preventDefault();
  const request = ++previewRequest;
  previewIds.value = ids;
  try {
    quickViewComponent.value ??= (await import("../components/PetQuickView.vue")).default;
    await nextTick();
    if (request === previewRequest) await quickView.value?.open(id, trigger);
  } catch {
    if (request === previewRequest) window.location.assign(trigger.href);
  }
}

function elementLabel(element: string) {
  return EVO_ELEMENTS[element]?.label ?? "宠";
}
</script>

<template>
  <main class="portal-home field-ui">
    <div class="portal-shell">
      <section class="portal-hero" aria-labelledby="portal-title">
        <div class="hero-copy">
          <p class="hero-kicker">幻灵游侠 2.5 玩家资料站</p>
          <h1 id="portal-title">幻灵宝典</h1>
          <p class="hero-summary">查任务路线、宠物获取方式、锻造配方和飞升条件。</p>
          <PortalSearch home />
        </div>
        <figure class="portal-art">
          <picture>
            <source v-if="useWebp" type="image/webp" :srcset="heroWebp" sizes="(max-width: 620px) 100vw, (max-width: 760px) 38vw, (max-width: 1280px) 42vw, 536px" />
            <img :ref="checkHero" :src="heroArt" width="1024" height="768" alt="《幻灵游侠》官方壁纸，三位游侠在蓝绿色星光中亮相" fetchpriority="high" @error="useWebp = false" />
          </picture>
          <figcaption><a :href="withBase('/resources/#resource-gallery')">浏览画廊 <span aria-hidden="true">→</span></a><a href="https://hl.99.com/download/wallpaper.shtml" target="_blank" rel="noopener noreferrer">官方壁纸出处 <span aria-hidden="true">↗</span></a></figcaption>
        </figure>
      </section>

      <dl class="portal-stats" aria-label="站内资料数量">
        <div v-for="stat in data.stats" :key="stat.name">
          <dt><a :href="withBase(stat.url)">{{ stat.name }}</a></dt>
          <dd>{{ stat.count }}</dd>
        </div>
      </dl>

      <section class="portal-section" aria-labelledby="route-title">
        <div class="portal-heading">
          <h2 id="route-title">常用玩法</h2>
          <a :href="withBase('/quests/')">全部任务攻略 <span aria-hidden="true">↗</span></a>
        </div>
        <div class="route-grid">
          <a v-for="r in routes" :key="r.url" class="route-card" :data-tone="r.tone" :href="withBase(r.url)">
            <span class="route-glyph" aria-hidden="true">{{ r.glyph }}</span>
            <span class="route-copy"><strong>{{ r.title }}</strong><span>{{ r.text }}</span></span>
            <span class="route-arrow" aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <section class="portal-section" aria-labelledby="catalog-title">
        <div class="portal-heading">
          <h2 id="catalog-title">资料索引</h2>
          <a :href="withBase('/guide/catalog')">全部栏目 <span aria-hidden="true">↗</span></a>
        </div>
        <div class="collection-grid">
          <section v-for="section in collections" :key="section.key" class="collection">
            <h3>{{ section.title }}</h3>
            <ul>
              <li v-for="entry in section.entries" :key="entry.link">
                <a :href="withBase(entry.link)">
                  <span><strong>{{ entry.title }}</strong><small>{{ entry.description }}</small></span>
                  <span class="collection-arrow" aria-hidden="true">↗</span>
                </a>
              </li>
            </ul>
          </section>
        </div>
      </section>

      <section class="portal-section portal-pet-section" aria-labelledby="pet-title">
        <div class="portal-heading">
          <h2 id="pet-title">经典宠物</h2>
          <a :href="withBase('/pets/')">全部 {{ data.stats[0].count }} 只宠物 <span aria-hidden="true">↗</span></a>
        </div>
        <ul class="portal-pets">
          <li v-for="pet in data.pets" :key="pet.id">
            <a
              class="vp-raw"
              :href="withBase(`/pets/?pet=${pet.id}`)"
              aria-haspopup="dialog"
              @click="openPetPreview($event, pet.id, featuredIds)"
            >
              <PetArt class="pet-tile-art" size="thumbnail" :image="pet.image" :color="EVO_ELEMENTS[pet.element]?.color" :glyph="elementLabel(pet.element)" />
              <strong>{{ pet.name }}</strong>
              <small>{{ elementLabel(pet.element) }}系</small>
            </a>
          </li>
        </ul>
      </section>

      <section class="portal-section portal-evolution" aria-labelledby="evolution-title">
        <div class="portal-heading">
          <h2 id="evolution-title">五行进化系谱</h2>
          <a :href="withBase('/pets/evolutions')">浏览全部 {{ data.evolutionCount }} 条系谱 <span aria-hidden="true">↗</span></a>
        </div>
        <EvolutionShowcase @preview="openPetPreview" />
      </section>

      <footer class="portal-credit">
        <p>非官方玩家资料站 · 内容整理自游戏客户端、玩家资料表格及<a href="https://hl.99.com/guide/" target="_blank" rel="noopener noreferrer">官方指南</a>。游戏原始素材版权归网龙、天晴数码。</p>
        <a :href="withBase('/about/')">资料来源与勘误</a>
      </footer>
    </div>
    <component :is="quickViewComponent" v-if="quickViewComponent" ref="quickView" :pet-ids="previewIds" />
  </main>
</template>

<style scoped>
.portal-home { color: var(--field-ink); background: var(--field-bg); }
.portal-shell {
  width: min(78rem, calc(100% - 2 * var(--wiki-page-gutter)));
  margin-inline: auto;
}
.portal-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  align-items: start;
  gap: clamp(24px, 5vw, 70px);
  padding: clamp(26px, 4vw, 52px) 0 30px;
}
.hero-copy, .portal-art { min-width: 0; }
.hero-copy { padding-block: clamp(8px, 2.5vw, 32px) 0; }
.hero-kicker { margin: 0; color: var(--field-accent); font-size: 13px; font-weight: 680; letter-spacing: .06em; }
.hero-copy h1 {
  margin: 10px 0 12px;
  font-family: var(--field-serif);
  font-size: clamp(44px, 5vw, 72px);
  line-height: 1.14;
  letter-spacing: -.035em;
  font-weight: 800;
}
.hero-summary { margin: 0 0 23px; color: var(--field-muted); font-size: 16px; line-height: 1.75; text-wrap: pretty; }
.portal-art {
  overflow: hidden;
  margin: 0;
  border: 1px solid var(--field-line);
  border-radius: 13px;
  background: var(--field-paper);
}
.portal-art img {
  display: block;
  /* The official JPEG has a white strip in its first pixel column. */
  width: calc(100% + 1px);
  max-width: none;
  margin-inline-start: -1px;
  height: auto;
  aspect-ratio: 5 / 3;
  object-fit: cover;
  object-position: center top;
}
.portal-art figcaption { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 15px; padding: 9px 13px; color: var(--field-muted); font-size: 12px; }
.portal-art a { flex: none; color: var(--field-accent); }
.portal-art a:hover { text-decoration: underline; text-underline-offset: 3px; }
.portal-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); margin: 0 0 32px; padding: 12px 0; border: 1px solid var(--field-line); border-radius: 10px; background: var(--field-paper); }
.portal-stats div { display: flex; flex-direction: column-reverse; align-items: center; gap: 4px; padding: 6px 8px; text-align: center; }
.portal-stats div + div { border-inline-start: 1px solid var(--field-line); }
.portal-stats dd { margin: 0; font-size: clamp(20px, 2.4vw, 26px); font-weight: 750; line-height: 1.2; font-variant-numeric: tabular-nums; }
.portal-stats dt { color: var(--field-muted); font-size: 13px; }
.portal-stats dt a:hover { color: var(--field-accent); text-decoration: underline; text-underline-offset: 3px; }
.portal-section { padding: clamp(24px, 3vw, 38px) 0; border-bottom: 1px solid var(--field-line); }
.portal-stats + .portal-section { padding-top: 0; }
.portal-heading { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 6px 14px; margin-bottom: 14px; }
.portal-heading h2 { margin: 0; color: var(--field-ink); font-family: var(--field-serif); font-size: clamp(23px, 2.6vw, 32px); font-weight: 800; line-height: 1.4; }
.portal-heading > a { color: var(--field-accent); font-size: 13px; font-weight: 700; }
.portal-heading > a:hover { text-decoration: underline; text-underline-offset: 4px; }
.route-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.route-card { display: flex; align-items: flex-start; gap: 12px; min-width: 0; padding: 15px; border: 1px solid var(--field-line); border-radius: 10px; background: var(--field-paper); }
.route-card:hover { border-color: var(--field-accent); }
.route-card[data-tone="fire"] { --route-color: var(--field-fire); }
.route-card[data-tone="wood"] { --route-color: var(--field-wood); }
.route-card[data-tone="gold"] { --route-color: var(--field-accent); }
.route-glyph { display: grid; place-items: center; flex: 0 0 36px; height: 36px; color: var(--route-color); background: color-mix(in srgb, var(--route-color) 10%, var(--field-paper)); border-radius: 8px; font-family: var(--field-serif); font-size: 18px; font-weight: 800; }
.route-copy { display: grid; gap: 2px; flex: 1; min-width: 0; }
.route-copy strong, .collection strong { color: var(--field-ink); font-size: 15px; line-height: 1.45; }
.route-copy > span, .collection small { color: var(--field-muted); font-size: 13px; line-height: 1.6; }
.route-arrow, .collection-arrow { color: var(--field-accent); }
.collection-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); gap: 12px; }
.collection { padding: 6px 13px 5px; min-width: 0; border: 1px solid var(--field-line); border-radius: 9px; background: var(--field-paper); }
.collection h3 { margin: 0; padding: 8px 0; color: var(--field-accent); font-size: 14px; }
.collection ul, .portal-pets { margin: 0; padding: 0; list-style: none; }
.collection li { border-top: 1px solid var(--field-line); }
.collection a { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 53px; padding: 6px 3px; }
.collection a:hover strong { color: var(--field-accent); }
.collection strong, .collection small { display: block; }
.portal-pets { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
.portal-pets a { display: grid; grid-template-areas: "art name" "art type"; grid-template-columns: minmax(0, 54px) minmax(0, 1fr); align-items: end; column-gap: 8px; min-height: 68px; padding: 5px 8px; background: var(--field-paper); border: 1px solid var(--field-line); border-radius: 9px; }
.portal-pets a:hover { border-color: var(--field-accent); }
.pet-tile-art { grid-area: art; align-self: center; border-radius: 7px; }
.portal-pets strong { grid-area: name; font-size: 13px; line-height: 1.4; overflow-wrap: anywhere; }
.portal-pets small { grid-area: type; align-self: start; color: var(--field-muted); font-size: 12px; }
.portal-credit { display: flex; justify-content: space-between; gap: 14px 26px; padding: 20px 0 28px; color: var(--field-muted); font-size: 13px; line-height: 1.7; }
.portal-credit p { margin: 0; }
.portal-credit > a { flex: none; color: var(--field-accent); }
.portal-credit p a { color: var(--field-accent); text-decoration: underline; text-underline-offset: 3px; }
.portal-credit a:hover { text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 960px) {
  .portal-pets { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
@media (max-width: 760px) {
  .portal-hero { gap: 19px; grid-template-columns: minmax(0, 6fr) minmax(0, 4fr); }
  .hero-copy { padding-block-start: 0; }
  .hero-summary { margin-bottom: 17px; }
  .portal-stats { margin-bottom: 24px; }
  .route-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .route-card { padding: 10px; gap: 8px; }
  .route-glyph { flex-basis: 30px; height: 32px; font-size: 15px; }
}
@media (max-width: 620px) {
  .portal-hero { grid-template-columns: minmax(0, 1fr); gap: 22px; padding-block: 25px 21px; }
  .hero-copy h1 { margin-block: 7px 10px; }
  .portal-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); row-gap: 8px; margin-bottom: 24px; }
  .portal-stats div:nth-child(4) { border-inline-start: 0; }
  .collection-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .portal-pets { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .portal-pets a { grid-template-columns: minmax(0, 46px) minmax(0, 1fr); min-height: 59px; padding: 4px 6px; }
  .portal-credit { flex-wrap: wrap; }
}
@media (max-width: 440px) {
  .route-arrow { display: none; }
  .route-copy strong { font-size: 14px; }
  .portal-pets { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 354px) {
  .route-grid { grid-template-columns: minmax(0, 1fr); }
  .collection-grid { grid-template-columns: 1fr; }
}
</style>
