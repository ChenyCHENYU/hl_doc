<script setup lang="ts">
import { withBase } from "vitepress";
import { computed, ref } from "vue";
import flowsData from "../../data/quest-flows.json";
import codex from "../../data/pet-codex.json";
import { questReference } from "../../data/quest-references";
import { waterPreparation, waterStages } from "../../data/water-quest";
import { EVO_ELEMENTS } from "../evolution";
import PetArt from "./PetArt.vue";
import PetQuickView from "./PetQuickView.vue";

const props = defineProps<{ flow: string }>();
const quickView = ref<InstanceType<typeof PetQuickView> | null>(null);

interface Step {
  n: number;
  text: string;
  note: string;
}
const isWater = computed(() => props.flow === "water");
const flow = computed(() => flowsData[props.flow as keyof typeof flowsData]);
const waterAtlas: Partial<Record<number, { label: string; q: string; map: string }>> = {
  6: { label: "罗锅的地图档案", q: "罗锅", map: "700013" },
  13: { label: "欧欧的地图档案", q: "欧欧", map: "300017" },
};
const waterMapLinks = Object.fromEntries(Object.entries(waterAtlas).map(([step, npc]) => [step, {
  label: npc.label,
  href: questReference("/maps/atlas", { tab: "npc", q: npc.q, map: npc.map }, "water", `water-step-${step}`),
}]));
const waterSourceNotes: Record<number, string> = {
  3: "官方旧攻略记为 5 只 500 级厚皮鳄，玩家稿未写数量。",
  5: "战斗数量有差异。玩家稿记 7 只 700 级铁甲龟，官方旧攻略记 5 只。",
  10: "玩家稿记嘎嘎（25, 41）、守卫（52, 41），官方旧攻略分别记（26, 42）、（51, 40）。",
  11: "灵衫坐标有差异。玩家稿记 93,58，官方旧攻略记 92,56。",
  14: "过路条件有差异。玩家稿记 5 万两或 10 只 1900 级小妖，官方旧攻略记 5000 两或 9 只。",
  15: "玩家稿记 10 只逐浪仙子，官方旧攻略记 9 只。",
  17: "硬骨鳄坐标在两份资料中为（33, 16）与（33, 17）。玩家稿记巧巧升 200 级，官方旧攻略记 201 级。",
  20: "彩衣等级范围在玩家稿中记为 800–1001 级，官方旧攻略记 800–1000 级。",
};

const waterPetIds: Record<number, number[]> = {
  1: [116], 3: [114], 4: [127], 5: [135, 117], 6: [118], 7: [119],
  8: [141], 9: [134, 138], 10: [128, 119], 11: [136, 66], 12: [125],
  13: [124], 14: [121, 103, 193, 129], 15: [122, 149], 16: [120, 125],
  17: [115, 129], 18: [126], 19: [113], 20: [117, 136, 133], 21: [142],
  23: [138], 24: [143],
};
const petById = new Map(codex.map(pet => [pet.id, pet]));
const EL = EVO_ELEMENTS;
type Pet = (typeof codex)[number];
type StepPart = { text: string; pet?: Pet };

function stepParts(text: string, ids: readonly number[] = []): StepPart[] {
  const pets = new Map(ids.flatMap(id => {
    const pet = petById.get(id);
    return pet ? [[pet.name, pet] as const] : [];
  }));
  if (!pets.size) return [{ text }];
  const names = [...pets.keys()].sort((a, b) => b.length - a.length);
  const matcher = new RegExp(`(${names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  return text.split(matcher).map((part, i) =>
    i % 2 === 0 ? { text: part } : { text: part, pet: pets.get(part) });
}

function petHref(id: number, anchor: string) {
  const path = `/pets/${id}`;
  return isWater.value ? questReference(path, {}, "water", anchor) : path;
}

type Preparation = { title: string; description: string; pet?: number; step?: number; coordinates?: string[] };
const preparation = computed<Preparation[]>(() => isWater.value ? waterPreparation :
  (flow.value?.prep ?? []).map(item => ({ title: item.term, description: item.text })));

const steps = computed(() => (flow.value?.steps ?? []).map((step: Step) => {
  const stage = isWater.value ? waterStages[step.n - 1] : undefined;
  const ids = isWater.value ? waterPetIds[step.n] : undefined;
  // Each step shows the first mention of a pet once, across all its action paragraphs.
  const seen = new Set<string>();
  return {
    n: step.n,
    title: stage?.title ?? `第 ${step.n} 步`,
    paragraphs: (stage?.actions ?? [step.text]).map(action =>
      stepParts(action, ids).map((part): StepPart => {
        if (!part.pet || seen.has(part.text)) return { text: part.text };
        seen.add(part.text);
        return part;
      })),
    note: !isWater.value ? step.note : step.n === 12 ? "玩家提示：可考虑木宠。用水、木系以外的宠物时，玩家稿建议防御值 7000。" : "",
  };
}));

const stepGroups = computed(() => {
  if (!isWater.value) return [{ start: 1, end: steps.value.length, items: steps.value }];
  return [1, 9, 17].map(start => ({ start, end: start + 7, items: steps.value.slice(start - 1, start + 7) }));
});
const petIds = computed(() => isWater.value ? [...new Set(steps.value.flatMap(step => waterPetIds[step.n] ?? []))] : []);
const pets = computed(() => petIds.value.flatMap(id => petById.get(id) ?? []));
</script>

<template>
  <div v-if="flow" class="qf field-ui">
    <section class="qf-sec" :aria-labelledby="`${props.flow}-materials`">
      <h2 :id="`${props.flow}-materials`" class="qf-title">出发前准备</h2>
      <ul class="qf-prep">
        <li v-for="item in preparation" :key="item.title" class="qf-prep-card">
          <h3 class="qf-prep-term">
            <a v-if="item.pet" :href="withBase(petHref(item.pet, 'water-materials'))" class="vp-raw" aria-haspopup="dialog" @click="quickView?.openFromLink($event, item.pet)">
              <PetArt size="inline" :image="petById.get(item.pet)?.image" :color="EL.water.color" :glyph="EL.water.label" />
              {{ item.title }}
            </a>
            <template v-else>{{ item.title }}</template>
          </h3>
          <p class="qf-prep-text">{{ item.description || '见步骤内说明' }}</p>
          <div v-if="item.coordinates" class="qf-coordinates">
            <span>飞镖参考坐标</span>
            <div class="qf-coordinate-list">
              <span v-for="coord in item.coordinates" :key="coord" class="qf-coordinate">{{ coord }}</span>
            </div>
          </div>
          <a v-if="item.step" class="qf-prep-link" :href="`#water-step-${item.step}`">第 {{ item.step }} 步使用 <span aria-hidden="true">→</span></a>
        </li>
      </ul>
    </section>

    <section class="qf-sec" :aria-labelledby="`${props.flow}-steps`">
      <h2 :id="`${props.flow}-steps`" class="qf-title">任务流程</h2>
      <nav class="qf-step-nav" aria-label="按编号跳转任务步骤">
        <a v-for="step in steps" :key="step.n" :href="`#${props.flow}-step-${step.n}`" :aria-label="`第 ${step.n} 步 · ${step.title}`">{{ step.n }}</a>
      </nav>
      <div v-for="group in stepGroups" :key="group.start" class="qf-step-group">
        <h3 v-if="isWater" :id="`water-steps-${group.start}-${group.end}`" class="qf-group-title">水行令 {{ group.start }}–{{ group.end }}</h3>
        <ol class="qf-steps" :start="group.start">
          <li v-for="step in group.items" :id="`${props.flow}-step-${step.n}`" :key="step.n" class="qf-step">
            <span class="qf-num" aria-hidden="true">{{ step.n }}</span>
            <div class="qf-step-body">
              <h4>{{ step.title }}</h4>
              <p v-for="(paragraph, line) in step.paragraphs" :key="line" class="qf-step-text">
                <template v-for="(part, i) in paragraph" :key="i">
                  <a v-if="part.pet" :href="withBase(petHref(part.pet.id, `${props.flow}-step-${step.n}`))" aria-haspopup="dialog" class="qf-chip vp-raw" @click="quickView?.openFromLink($event, part.pet.id)">
                    <PetArt size="inline" :image="part.pet.image" :color="EL[part.pet.element]?.color" :glyph="EL[part.pet.element]?.label" />{{ part.text }}
                  </a>
                  <template v-else>{{ part.text }}</template>
                </template>
              </p>
              <p v-if="step.note" class="qf-step-note">{{ step.note }}</p>
              <template v-if="isWater">
                <p v-if="waterSourceNotes[step.n]" class="qf-step-note">
                  {{ waterSourceNotes[step.n] }} <a href="https://hl.99.com/guide/task/55.shtml" target="_blank" rel="noopener noreferrer">官方旧攻略</a>
                </p>
                <a v-if="step.n === 13" class="qf-step-link" href="#water-materials">查看配料和飞镖坐标 ↑</a>
                <a v-if="waterMapLinks[step.n]" class="qf-step-link" :href="withBase(waterMapLinks[step.n].href)">{{ waterMapLinks[step.n].label }} →</a>
              </template>
            </div>
          </li>
        </ol>
      </div>
    </section>
    <section v-if="isWater" class="qf-sec qf-permit" aria-labelledby="water-permit">
      <h2 id="water-permit" class="qf-title">取得碧水令</h2>
      <p>拿到第 24 枚水行令后，旧攻略记载需登记 20 只水系宠物，到逆之往事（23,52）找悠然老人选择考验。</p>
      <ul>
        <li><strong>霸王令</strong>去空灵园（31,87）找敖雪兽霸气，依次找石老头、乌云盖天取回聚水珠，再交给霸气换碧水令。</li>
        <li><strong>奇云令</strong>去空灵园找幻云兽瑶奇。此分支在旧攻略中记为彩虹仙子进化路线；需要碧水令时，先核对霸王令分支。</li>
      </ul>
      <p><a :href="withBase('/guide/library/bd-314')">水任务后续原文</a> · <a href="https://hl.99.com/guide/task/55.shtml">官方旧攻略</a> · <a :href="withBase('/quests/ascension#asc-stage-turn5')">返回五转条件</a></p>
    </section>
    <section v-if="pets.length" class="qf-sec" aria-labelledby="water-pets">
      <h2 id="water-pets" class="qf-title">任务宠物</h2>
      <div class="qf-pets">
        <a v-for="pet in pets" :key="pet.id" :href="withBase(`/pets/${pet.id}`)" class="qf-pet vp-raw" aria-haspopup="dialog" @click="quickView?.openFromLink($event, pet.id)">
          <PetArt size="inline" :image="pet.image" :color="EL[pet.element]?.color" :glyph="EL[pet.element]?.label" />
          {{ pet.name }}
        </a>
      </div>
    </section>
    <PetQuickView ref="quickView" :pet-ids="petIds" />
  </div>
</template>

<style scoped>
.qf {
  container-type: inline-size;
  margin: 22px 0 32px;
  color: var(--field-ink);
}

.qf [id] { scroll-margin-top: 112px; }
.qf-sec + .qf-sec { margin-top: 32px; }

.qf .qf-title {
  margin: 0 0 14px;
  padding: 0;
  border: 0;
  font-family: var(--field-serif);
  color: var(--field-ink);
  font-size: clamp(21px, 2.3vw, 28px);
  line-height: 1.3;
}

.qf .qf-prep, .qf .qf-steps {
  list-style: none;
  margin: 0;
  padding: 0;
}

.qf .qf-prep {
  display: grid;
  gap: 8px;
}

.qf .qf-prep-card {
  display: grid;
  grid-template-columns: minmax(7rem, .72fr) minmax(0, 4fr) auto;
  align-items: baseline;
  column-gap: 20px;
  row-gap: 6px;
  margin: 0;
  padding: 15px 18px;
  border: 1px solid var(--field-line);
  border-radius: 11px;
  background: var(--field-paper);
}

.qf .qf-prep-term, .qf .qf-prep-text { margin: 0; }
.qf .qf-prep-term { font-size: 16px; font-weight: 750; line-height: 1.35; }
.qf-prep-term a, .qf-chip, .qf-pet { display: inline-flex; align-items: center; gap: 5px; }
.qf .qf-prep-text {
  color: var(--field-ink);
  line-height: 1.75;
  font-size: 14px;
  overflow-wrap: anywhere;
}

.qf .qf-prep-link {
  grid-area: 1 / 3;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 0;
  justify-self: start;
  font-size: 13px;
  white-space: nowrap;
  text-decoration: none;
}

.qf .qf-prep-link:hover, .qf .qf-step-link:hover { text-decoration: underline; }

.qf-coordinates {
  grid-column: 2 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
  font-size: 13px;
  color: var(--field-muted);
}

.qf-coordinate-list { display: flex; flex-wrap: wrap; gap: 5px; }
.qf-coordinate {
  padding: 2px 7px;
  border-radius: 5px;
  background: var(--field-tint);
  color: var(--field-ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.qf-step-nav {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 3.5rem));
  gap: 5px;
  margin-bottom: 21px;
}

.qf .qf-step-nav a {
  display: grid;
  min-width: 0;
  min-height: 34px;
  place-items: center;
  border: 1px solid var(--field-line);
  border-radius: 6px;
  background: var(--field-paper);
  color: var(--field-accent);
  text-decoration: none;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.qf .qf-step-nav a:hover, .qf .qf-pet:hover { border-color: var(--field-accent); }
.qf-step-group + .qf-step-group { margin-top: 22px; }
.qf .qf-group-title {
  margin: 0 0 11px;
  color: var(--field-muted);
  font-size: 15px;
  font-weight: 700;
}

.qf .qf-step {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 11px;
  margin: 0;
  padding: 12px 14px;
  border-top: 1px solid var(--field-line);
}

.qf-step:target {
  border-radius: 7px;
  background: var(--field-paper);
  box-shadow: inset 3px 0 var(--field-accent);
}

.qf-num {
  display: grid;
  width: 32px;
  height: 29px;
  place-items: center;
  border-radius: 7px;
  background: var(--field-tint);
  color: var(--field-accent);
  font: 700 13px / 1 var(--vp-font-family-base);
  font-variant-numeric: tabular-nums;
}

.qf .qf-step h4 {
  margin: 2px 0 5px;
  font-size: 16px;
  line-height: 1.45;
}

.qf .qf-step-text {
  max-inline-size: 62rem;
  margin: 3px 0;
  font-size: 14px;
  line-height: 1.8;
  color: var(--field-muted);
  overflow-wrap: anywhere;
}

.qf .qf-step-note {
  margin: 8px 0 2px;
  padding: 5px 9px;
  border-left: 2px solid var(--field-accent);
  background: var(--field-paper);
  border-radius: 0 5px 5px 0;
  color: var(--field-muted);
  font-size: 13px;
  line-height: 1.65;
}

.qf .qf-step-link {
  display: inline-block;
  margin: 3px 14px 0 0;
  font-size: 13px;
  text-decoration: none;
}

.qf .qf-chip {
  font-weight: 700;
  padding-inline: 2px;
  text-decoration: none;
  vertical-align: middle;
  white-space: nowrap;
}
.qf .qf-chip:hover { text-decoration: underline; text-underline-offset: 3px; }
.qf-permit p, .qf-permit ul { max-inline-size: 62rem; }
.qf-pets { display: flex; flex-wrap: wrap; gap: 6px; }
.qf .qf-pet {
  min-height: 34px;
  padding: 3px 8px 3px 4px;
  border: 1px solid var(--field-line);
  border-radius: 7px;
  background: var(--field-paper);
  color: var(--field-ink);
  font-size: 13px;
  font-weight: 650;
  text-decoration: none;
}

@container (max-width: 36rem) {
  .qf-step-nav { grid-template-columns: repeat(8, minmax(0, 1fr)); }

  .qf .qf-prep-card {
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 8px;
    padding: 12px;
  }

  .qf .qf-prep-text, .qf-coordinates { grid-column: 1 / -1; }
  .qf .qf-prep-link { grid-area: 1 / 2; }
  .qf .qf-step { gap: 8px; padding-inline: 5px; }
  .qf-num { width: 26px; height: 27px; }
}

@container (max-width: 20rem) {
  .qf-step-nav { grid-template-columns: repeat(6, minmax(0, 1fr)); }
}
</style>
