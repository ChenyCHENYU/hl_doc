<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRouter, withBase } from "vitepress";
import codex from "../../data/pet-codex.json";
import stats2026 from "../../data/pet-stats-2026.json";
import { petAcquisition } from "../../data/pet-acquisition";
import { computeLineages } from "../evolution";
import { CONFIRMED_PET_STAT_ALIASES, findPetStat, type PetStat } from "../pet-stats";
import { readResultLimit, usePageQuery } from "../query-state";
import PetArt from "./PetArt.vue";
import PetQuickView from "./PetQuickView.vue";

interface PetEntry {
  id: number;
  name: string;
  sheet: string;
  element: string;
  type: string;
  evolveIllegal: string;
  evolveNormal: string;
  source: string;
  note: string;
  image: { file: string; ossKey: string; url: string } | null;
  price: { sys: string; name: string; original: string; discount: string; special: string } | null;
}

const pets = codex as PetEntry[];

const withImg = pets.filter((p) => p.image).length;
const withStats = pets.filter((pet) => findPetStat(stats2026 as PetStat[], pet).record).length;
const withPrice = pets.filter((p) => p.price).length;
const lineages = computeLineages(pets).length;

const ELEMENTS: Record<string, { label: string; glyph: string; color: string }> = {
  metal: { label: "金", glyph: "金", color: "#d4af37" },
  wood: { label: "木", glyph: "木", color: "#5cae7d" },
  water: { label: "水", glyph: "水", color: "#5b9bd5" },
  fire: { label: "火", glyph: "火", color: "#e0664f" },
  earth: { label: "土", glyph: "土", color: "#c4875a" },
  shop: { label: "店", glyph: "店", color: "#b8860b" },
  forge: { label: "锻", glyph: "锻", color: "#97a0b0" },
};

const TABS = [
  { key: "all", label: "全部" },
  { key: "metal", label: "金属性" },
  { key: "wood", label: "木属性" },
  { key: "water", label: "水属性" },
  { key: "fire", label: "火属性" },
  { key: "earth", label: "土属性" },
  { key: "shop", label: "新山宠店" },
  { key: "forge", label: "锻造" },
];

const activeTab = ref("all");
const keyword = ref("");
const pageSize = 60;
const limit = ref(pageSize);
const cards = ref<HTMLElement>();
const quickView = ref<InstanceType<typeof PetQuickView> | null>(null);
const router = useRouter();

usePageQuery(router, [activeTab, keyword, limit], {
  keys: ["element", "q", "show"],
  read(params) {
    const element = params.get("element");
    activeTab.value = TABS.find((tab) => tab.key === element)?.key ?? "all";
    keyword.value = params.get("q") ?? "";
    limit.value = readResultLimit(params.get("show"), pageSize, pets.length);
  },
  write: () => ({
    element: activeTab.value === "all" ? null : activeTab.value,
    q: keyword.value.trim(),
    show: limit.value > pageSize ? String(limit.value) : null,
  }),
});

const filtered = computed(() => {
  const k = keyword.value.trim().normalize("NFKC").toLowerCase();
  return pets.filter((p) => {
    if (activeTab.value !== "all" && p.element !== activeTab.value) return false;
    if (!k) return true;
    const aliases = CONFIRMED_PET_STAT_ALIASES.filter((alias) => alias.codexName === p.name && alias.element === p.element);
    const acquisition = petAcquisition(p);
    return [p.name, p.type, p.price?.name, acquisition.reshape, acquisition.archive, p.evolveNormal, p.evolveIllegal, ...aliases.map((alias) => alias.sourceName)]
      .some((value) => value?.normalize("NFKC").toLowerCase().includes(k));
  });
});

const visible = computed(() => filtered.value.slice(0, limit.value));
const orderedPetIds = computed(() => filtered.value.map((pet) => pet.id));

function selectElement(element: string) {
  if (element === activeTab.value) return;
  activeTab.value = element;
  limit.value = pageSize;
}

async function showMore() {
  const firstNew = visible.value.length;
  limit.value = Math.min(limit.value + pageSize, filtered.value.length);
  await nextTick();
  cards.value?.querySelectorAll("a")[firstNew]?.focus();
}

let linkedPet: string | null = null;
let codexPath = "";

function openLinkedPet() {
  if (router.route.path !== codexPath) return;
  const value = new URLSearchParams(router.route.query).get("pet");
  if (value === linkedPet) return;
  linkedPet = value;
  if (value && /^\d+$/.test(value)) void quickView.value?.open(Number(value));
}

onMounted(() => {
  codexPath = router.route.path;
  openLinkedPet();
});

watch(() => router.route.query, openLinkedPet, { flush: "post" });

function clearLinkPreview(manual: boolean) {
  if (!manual || router.route.path !== codexPath || !linkedPet) return;
  const params = new URLSearchParams(router.route.query);
  // A newer preview navigation may have arrived before the old close event.
  if (params.get("pet") !== linkedPet) return;
  params.delete("pet");
  const query = params.size ? `?${params}` : "";
  void router.go(`${codexPath}${query}${router.route.hash}`, { replace: true });
}
</script>

<template>
  <div class="pet-codex">
    <div class="codex-overview">
      <div class="codex-overview-main"><b>{{ pets.length }}</b> 宠物条目</div>
      <div class="codex-counts">
        <span>图鉴图 <b>{{ withImg }}</b></span>
        <a :href="withBase('/pets/attributes')">五系属性 <b>{{ withStats }}</b></a>
        <a :href="withBase('/pets/prices')">重塑价格 <b>{{ withPrice }}</b></a>
        <a :href="withBase('/pets/evolutions')">进化系谱 <b>{{ lineages }}</b></a>
      </div>
    </div>

    <div class="codex-tools">
      <div class="codex-tabs" role="group" aria-label="按属性筛选">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          type="button"
          :aria-pressed="activeTab === tab.key"
          @click="selectElement(tab.key)"
        >
          {{ tab.label }}
        </button>
      </div>
      <input v-model="keyword" type="search" aria-label="搜索宠物" placeholder="宠物名、获取方式或进化形态" @input="limit = pageSize" />
    </div>

    <p class="codex-result" aria-live="polite">
      找到 {{ filtered.length }} 条，显示 {{ visible.length }} 条
    </p>

    <div v-if="visible.length" ref="cards" class="codex-cards">
      <a
        v-for="p in visible"
        :key="p.id"
        :href="withBase(`/pets/${p.id}`)"
        class="codex-card vp-raw"
        :style="{ '--pet-color': ELEMENTS[p.element]?.color || '#b8860b' }"
        aria-haspopup="dialog"
        @click="quickView?.openFromLink($event, p.id)"
      >
        <PetArt :image="p.image" :color="ELEMENTS[p.element]?.color" :glyph="ELEMENTS[p.element]?.glyph" />
        <div class="codex-card-info">
          <strong>{{ p.name }}</strong>
          <span>{{ p.type && !/^？+$/.test(p.type) ? p.type : "类型待补" }}</span>
        </div>
        <span v-if="p.price" class="codex-card-price">灵石重塑</span>
      </a>
    </div>
    <p v-else class="codex-empty">没有匹配的宠物，试试切换属性或调整关键词。</p>

    <p v-if="filtered.length > limit" class="codex-more">
      <button type="button" @click="showMore">加载更多（还剩 {{ filtered.length - limit }} 条）</button>
    </p>

    <PetQuickView ref="quickView" :pet-ids="orderedPetIds" @close="clearLinkPreview" />
  </div>
</template>

<style scoped>
.pet-codex {
  color: var(--field-ink);
}
.pet-codex a, .pet-codex button { transition: border-color .15s ease, background-color .15s ease, color .15s ease; }
.pet-codex :is(a, button, input):focus-visible { outline: 2px solid var(--field-accent); outline-offset: 3px; }
.codex-overview { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px 24px; padding: 13px 16px; background: var(--field-tint); border: 1px solid var(--field-line); border-radius: 12px; }
.codex-overview-main { font-size: 14px; color: var(--field-muted); }
.codex-overview-main b { color: var(--field-ink); font-size: 20px; margin-right: 4px; }
.codex-counts { display: flex; flex-wrap: wrap; gap: 3px 16px; font-size: 13px; color: var(--field-muted); }
.codex-counts b { font-variant-numeric: tabular-nums; }
.codex-counts a { color: var(--field-accent); }
.codex-tools { display: grid; gap: 10px; margin-top: 16px; }
.codex-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.codex-tabs button, .codex-more button { min-height: 36px; padding: 4px 11px; border: 1px solid var(--field-line); border-radius: 8px; background: var(--field-paper); color: var(--field-muted); font-size: 14px; font-weight: 600; }
.codex-tabs button[aria-pressed="true"] { background: var(--field-action); border-color: var(--field-action); color: var(--field-action-text); }
.codex-tabs button:hover, .codex-more button:hover { border-color: var(--field-accent); }
.codex-tools input { padding: 8px 12px; min-height: 43px; width: min(100%, 390px); border: 1px solid var(--field-line); border-radius: 9px; background: var(--field-paper); color: var(--field-ink); font-size: 16px; }
.codex-tools input::placeholder { color: var(--field-muted); opacity: 1; }
.pet-codex .codex-result { margin: 10px 0; color: var(--field-muted); font-size: 13px; }
.codex-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 154px), 1fr)); gap: 12px; }
.codex-cards a.codex-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--field-line);
  border-radius: 13px;
  background: var(--field-paper);
  box-shadow: 0 2px 5px #17120d0b;
  padding: 8px;
  text-decoration: none;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.codex-cards a.codex-card:hover {
  border-color: color-mix(in srgb, var(--pet-color) 55%, var(--field-line));
  box-shadow: 0 5px 14px #17120d23;
}
.codex-card-info { display: grid; gap: 2px; padding: 9px 4px 4px; }
.codex-card-info strong { color: var(--field-ink); font-size: 15px; line-height: 1.35; overflow-wrap: anywhere; }
.codex-card-info > span { color: var(--field-muted); font-size: 12px; line-height: 1.55; }
.codex-card-price { align-self: flex-start; margin: auto 4px 2px; color: var(--field-accent); font-size: 11px; }
.codex-more { text-align: center; }
.codex-empty { color: var(--field-muted); }
@media (max-width: 600px) {
  .codex-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .codex-overview { padding: 10px 12px; }
  .codex-counts { display: grid; grid-template-columns: 1fr 1fr; width: 100%; gap: 6px 12px; }
  .codex-tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .codex-tabs button { min-height: 42px; padding-inline: 2px; font-size: 13px; }
  .codex-tools input { width: 100%; }
  .codex-card-price { font-size: 12px; }
}
</style>
