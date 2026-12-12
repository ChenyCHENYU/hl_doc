<script setup lang="ts">
import { withBase } from "vitepress";
import { computed } from "vue";
import { siteSections, type SiteEntry } from "../../data/site-catalog";
import library from "../../data/library.json";
import { assetUrl } from "../assets";
import { EVO_ELEMENTS } from "../evolution";
import PetArt from "./PetArt.vue";

type ReadingLink = SiteEntry & { image?: string; petImage?: { ossKey: string; element: string } };
const props = defineProps<{ path: string }>();
const charts: ReadingLink = {
  title: "五行与炉位图",
  link: "/advanced/charts#elements",
  description: "对照五行生克与锻造材料的位置。",
  image: "hl/charts/forging-wuxing.jpg",
};
const evolution: ReadingLink = {
  title: "2026 宠物进化表",
  link: "/advanced/charts#evolution-2026",
  description: "对照各系宠物的形态与进化次序。",
  image: "hl/charts/pet-evolution-2026.jpg",
};
const routeLinks: Record<string, ReadingLink[]> = {
  "/quests/water": [
    { title: "苦行龟", link: "/pets/118", description: "查水任务所需宠物的获取方式与进化系谱。", petImage: { ossKey: "hl/pets/water/d5754277ae.png", element: "water" } },
    { title: "物品大全", link: "/items/", description: "查冰泪坠、毒药与兽玉的用途和来源。" },
  ],
  "/quests/fire": [
    { title: "地图与练级", link: "/maps/#ice-crystal", description: "查看玉洁桥换冰晶的 NPC、坐标与时段。" },
    { title: "物品大全", link: "/items/", description: "查火任务材料与常用道具。" },
  ],
  "/quests/wood": [
    { title: "木属性任务原文", link: "/guide/library/bd-157", description: "查看神木令的历史对白、交付物和剧情分支。" },
    { title: "木系宠物图鉴", link: "/pets/?element=wood", description: "查木任务相关宠物、形态和获取方式。", petImage: { ossKey: "hl/pets/wood/3f92b226e5.png", element: "wood" } },
  ],
  "/quests/formula": [evolution],
  "/quests/rules2025": [evolution],
  "/pets/evolutions": [evolution],
  "/advanced/manxing-jianyu": [evolution, charts],
  "/guide/topics/help45": [charts],
  "/guide/topics/help23": [charts],
  "/guide/topics/help39": [charts],
  "/guide/wugong": [
    { title: "武功招式系数排名", link: "/advanced/charts#skill-coefficients", description: "打开原图核对常见招式的攻击系数。", image: "hl/charts/zhao-coeff-rank.jpg" },
  ],
  "/guide/library/lib-011": [evolution],
  "/guide/library/bd-157": [
    { title: "神木令 1–18 速查", link: "/quests/wood", description: "按步骤查 NPC、交付物和仙木令分支。" },
  ],
};
const libraryCategory = new Map(library.map(entry => [`/guide/library/${entry.slug}`, entry.cat]));
const libraryLinks: Record<string, ReadingLink[]> = {
  宠物养成: [evolution, { title: "灵石重塑", link: "/pets/prices", description: "按宠物名查获取方式和灵石价格。" }],
  宠物练级: [{ title: "地图与练级", link: "/maps/", description: "核对练级地图、常见怪物、坐标和防御参考。" }],
  宠物分布: [{ title: "宠物图鉴", link: "/pets/", description: "按宠物名核对旧图鉴出处和其他获取方式。" }],
  任务与飞升: [{ title: "任务攻略", link: "/quests/", description: "按任务查看 NPC、坐标、交付物和飞升条件。" }],
  战斗与PK: [{ title: "天关防御表", link: "/monsters/defence", description: "按关卡或怪物名查攻击和防御参考。" }],
};

const normalize = (path: string) => path.replace(/\/$/, "") || "/";
const links = computed(() => {
  const path = props.path;
  if (path === "/" || /^\/pets\/\d+$/.test(path)) return [];
  const section = siteSections.find(item => new RegExp(item.activeMatch).test(path));
  if (!section) return [];
  const category = libraryCategory.get(path) ?? "";
  const topical = category.startsWith("锻造-") ? [charts] : libraryLinks[category] ?? [];
  const categoryLink = category ? [{
    title: `文库 · ${category}`, link: `/guide/library/?${new URLSearchParams({ cat: category })}`, description: "查阅同类原稿与玩家资料。",
  }] : [];
  const next: ReadingLink[] = [...(routeLinks[path] ?? []), ...topical, ...categoryLink, ...section.entries];
  const seen = new Set([path]);
  return next.filter(item => {
    const location = normalize(item.link);
    if (seen.has(location)) return false;
    seen.add(location);
    return true;
  }).slice(0, 3);
});
</script>

<template>
  <nav v-if="links.length" class="reading-links" aria-label="继续查阅">
    <h2>继续查阅</h2>
    <ul>
      <li v-for="link in links" :key="link.link">
        <a :href="withBase(link.link)">
          <PetArt
            v-if="link.petImage"
            class="reading-thumb"
            size="thumbnail"
            :image="link.petImage"
            :color="EVO_ELEMENTS[link.petImage.element]?.color"
            :glyph="EVO_ELEMENTS[link.petImage.element]?.label"
            aria-hidden="true"
          />
          <img v-else-if="link.image" class="reading-thumb" :src="assetUrl(link.image)" alt="" width="54" height="48" loading="lazy" decoding="async" />
          <span><strong>{{ link.title }}</strong><small>{{ link.description }}</small></span>
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.reading-links { margin: 28px 0 16px; padding-top: 17px; border-top: 1px solid var(--field-line); }
.reading-links h2 { margin: 0 0 12px; color: var(--field-ink); font-family: var(--field-serif); font-size: 20px; }
.reading-links ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr)); gap: 8px; margin: 0; padding: 0; list-style: none; }
.reading-links a { display: flex; align-items: center; gap: 10px; min-height: 72px; height: 100%; padding: 9px 12px; border: 1px solid var(--field-line); border-radius: 9px; color: var(--field-ink); background: var(--field-bg); }
.reading-links a:hover, .reading-links a:focus-visible { border-color: var(--field-accent); }
.reading-links a:focus-visible { outline: 2px solid var(--field-accent); outline-offset: 2px; }
.reading-thumb { flex: 0 0 54px; width: 54px; height: 48px; border-radius: 5px; object-fit: contain; }
.reading-links strong { display: block; color: var(--field-accent); font-size: 14px; }
.reading-links small { display: block; margin-top: 2px; color: var(--field-muted); font-size: 12px; line-height: 1.5; }
</style>
