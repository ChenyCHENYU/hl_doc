<script setup lang="ts">
import { computed } from "vue";
import flowsData from "../../data/quest-flows.json";
import codex from "../../data/pet-codex.json";
import { questReference } from "../../data/quest-references";
import { EVO_ELEMENTS } from "../evolution";
import { assetUrl } from "../assets";

const props = defineProps<{ flow: string }>();
function hideBrokenImage(event: Event) {
  if (event.target instanceof HTMLImageElement) event.target.hidden = true;
}

interface Step {
  n: number;
  text: string;
  note: string;
}
interface Flow {
  title: string;
  lead: string;
  prep: { term: string; text: string }[];
  steps: Step[];
}

const flow = computed<Flow | null>(() => (flowsData as Record<string, Flow>)[props.flow] ?? null);

const waterMaterials: Record<string, number> = {
  "一只500级以上忠100的苦行龟": 6,
  "超强毒药": 13,
  "兽玉": 24,
};
const waterAtlas: Partial<Record<number, { label: string; q: string; map: string }>> = {
  6: { label: "罗锅的地图档案", q: "罗锅", map: "700013" },
  13: { label: "欧欧的地图档案", q: "欧欧", map: "300017" },
};
const waterMapLinks = Object.fromEntries(Object.entries(waterAtlas).map(([step, npc]) => [step, {
  label: npc.label,
  href: questReference("/maps/atlas", { tab: "npc", q: npc.q, map: npc.map }, "water", `water-step-${step}`),
}]));
const waterSourceNotes: Record<number, string> = {
  5: "战斗数量有差异。玩家稿记 7 只 700 级铁甲龟，官方旧攻略记 5 只。",
  6: "两份资料均记 500 级以上、忠诚 100 的苦行龟。这是水行令条件。",
  11: "灵衫坐标有差异。玩家稿记 93,58，官方旧攻略记 92,56。",
  14: "过路条件有差异。玩家稿记 5 万两或 10 只 1900 级小妖，官方旧攻略记 5000 两或 9 只。",
};

// 宠物名 → 图鉴信息（按名长降序，避免短名截断长名）
type Pet = { id: number; name: string; element: string; img: string | null; color: string };
const EL = EVO_ELEMENTS as Record<string, { label: string; color: string }>;
const petByName = new Map<string, Pet>();
for (const p of codex) {
  petByName.set(p.name, {
    id: p.id,
    name: p.name,
    element: p.element,
    img: p.image?.ossKey ? assetUrl(p.image.ossKey) : null,
    color: EL[p.element]?.color ?? "#b8860b",
  });
}
const petNames = [...petByName.keys()].sort((a, b) => b.length - a.length);

function petsIn(text: string): Pet[] {
  const found: Pet[] = [];
  for (const nm of petNames) {
    if (found.length >= 6) break;
    if (text.includes(nm)) {
      const p = petByName.get(nm)!;
      if (!found.some((f) => f.name === nm)) found.push(p);
    }
  }
  return found;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Work against the original text so shorter names cannot match inside links.
function richText(text: string, anchor: string): string {
  const names = petsIn(text).slice(0, 3).map((pet) => pet.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!names.length) return escapeHtml(text);
  const matches = new RegExp(`(${names.join("|")})`, "g");
  return text.split(matches).map((part, i) => {
    if (i % 2 === 0) return escapeHtml(part);
    const nm = escapeHtml(part).replace(/"/g, "&quot;");
    const p = petByName.get(part)!;
    const img = p.img
      ? `<img src="${p.img}" alt="${nm}" loading="lazy">`
      : `<i style="background:${p.color}">${EL[p.element]?.label ?? "宠"}</i>`;
    const href = props.flow === "water" ? questReference(`/pets/${p.id}`, {}, "water", anchor) : `/pets/${p.id}`;
    return `<a class="qf-chip" href="${href}" title="查看 ${nm} 图鉴">${img}<b>${nm}</b></a>`;
  }).join("");
}

// 总况
const stats = computed(() => {
  if (!flow.value) return null;
  const f = flow.value;
  const prepPets = f.prep.flatMap((p) => petsIn(p.term + p.text));
  const stepPets = f.steps.flatMap((s) => petsIn(s.text));
  const allPets = [...new Map([...prepPets, ...stepPets].map((p) => [p.name, p])).values()];
  const rewardCount = f.steps.filter((s) => s.text.includes("行令")).length;
  return {
    prepCount: f.prep.length,
    stepCount: f.steps.length,
    rewardLabel: props.flow === "water" ? "水行令" : "火行令",
    rewardCount,
    pets: allPets,
  };
});
</script>

<template>
  <div v-if="flow && stats" class="qf" @error.capture="hideBrokenImage">
    <!-- ── 总况 ── -->
    <section class="qf-overview">
      <div class="qf-stat">
        <b>{{ stats.prepCount }}</b>
        <span>准备项</span>
      </div>
      <div class="qf-stat">
        <b>{{ stats.stepCount }}</b>
        <span>任务步骤</span>
      </div>
      <div class="qf-stat">
        <b>{{ stats.rewardCount }}</b>
        <span>{{ stats.rewardLabel }}</span>
      </div>
      <div class="qf-stat is-pets">
        <b>{{ stats.pets.length }}</b>
        <span>出场宠物</span>
      </div>
      <div v-if="stats.pets.length" class="qf-pets">
        <a v-for="p in stats.pets" :key="p.name" :href="`/pets/${p.id}`" class="qf-pet" :title="`查看 ${p.name} 图鉴`">
          <img v-if="p.img" :src="p.img" :alt="p.name" loading="lazy" />
          <i v-else :style="{ background: p.color }">{{ EL[p.element]?.label ?? "宠" }}</i>
          <b>{{ p.name }}</b>
        </a>
      </div>
    </section>

    <p v-if="flow.lead" class="qf-lead">{{ flow.lead.replace(/\/+$/, "").trim() }}</p>

    <!-- ── 准备清单 ── -->
    <section :id="`${props.flow}-materials`" class="qf-sec">
      <h3 class="qf-title">出发前准备 · {{ flow.prep.length }} 项</h3>
      <div class="qf-prep">
        <div v-for="p in flow.prep" :key="p.term" class="qf-prep-card">
          <b class="qf-prep-term">{{ p.term }}</b>
          <p class="qf-prep-text" v-html="richText(p.text || '见步骤内说明', `${props.flow}-materials`)"></p>
          <a v-if="props.flow === 'water' && waterMaterials[p.term]" :href="`#water-step-${waterMaterials[p.term]}`">用于第 {{ waterMaterials[p.term] }} 步 →</a>
        </div>
      </div>
    </section>

    <!-- ── 步骤流 ── -->
    <section class="qf-sec">
      <h3 class="qf-title">任务流程 · {{ flow.steps.length }} 步</h3>
      <ol class="qf-steps">
        <li v-for="s in flow.steps" :id="`${props.flow}-step-${s.n}`" :key="s.n">
          <span class="qf-num">{{ s.n }}</span>
          <div class="qf-step-body">
            <p class="qf-step-text" v-html="richText(s.text, `${props.flow}-step-${s.n}`)"></p>
            <p v-if="s.note" class="qf-step-note" v-html="richText(s.note, `${props.flow}-step-${s.n}`)"></p>
            <template v-if="props.flow === 'water'">
              <p v-if="waterSourceNotes[s.n]" class="qf-step-note">
                {{ waterSourceNotes[s.n] }} <a href="https://hl.99.com/guide/task/55.shtml" target="_blank" rel="noopener noreferrer">官方旧攻略</a>
              </p>
              <a v-if="waterMapLinks[s.n]" :href="waterMapLinks[s.n].href">{{ waterMapLinks[s.n].label }} →</a>
            </template>
          </div>
        </li>
      </ol>
    </section>
    <section v-if="props.flow === 'water'" id="water-permit" class="qf-sec">
      <h2>取得碧水令</h2>
      <p>拿到第 24 枚水行令后，旧攻略记载需登记 20 只水系宠物，到逆之往事（23,52）找悠然老人选择考验。</p>
      <ul>
        <li><strong>霸王令</strong>去空灵园（31,87）找敖雪兽霸气，依次找石老头、乌云盖天取回聚水珠，再交给霸气换碧水令。</li>
        <li><strong>奇云令</strong>去空灵园找幻云兽瑶奇。此分支在旧攻略中记为彩虹仙子进化路线；需要碧水令时，先核对霸王令分支。</li>
      </ul>
      <p><a href="/guide/library/bd-314">水任务后续原文</a> · <a href="https://hl.99.com/guide/task/55.shtml">官方旧攻略</a> · <a href="/quests/ascension#asc-stage-turn5">返回五转条件</a></p>
    </section>
  </div>
</template>

<style scoped>
.qf {
  margin: 20px 0 30px;
}

/* ── 总况 ── */
.qf-overview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 10px;
  padding: 16px 20px;
  border: 1px solid var(--vp-c-brand-soft);
  background: var(--vp-c-brand-soft);
  border-radius: 14px;
  margin-bottom: 8px;
}

.qf-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 4px;
}

.qf-stat {
  animation: hl-pop 0.5s ease both;
}

.qf-stat:nth-child(1) { animation-delay: 0.03s; }
.qf-stat:nth-child(2) { animation-delay: 0.09s; }
.qf-stat:nth-child(3) { animation-delay: 0.15s; }
.qf-stat:nth-child(4) { animation-delay: 0.21s; }

@media (prefers-reduced-motion: reduce) {
  .qf-stat { animation: none; }
}

.qf-stat b {
  font-size: 26px;
  font-weight: 800;
  line-height: 1.1;
  color: var(--vp-c-brand-1);
  font-variant-numeric: tabular-nums;
}

.qf-stat span {
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.qf-stat.is-pets {
  grid-column: span 1;
}

.qf-pets {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 10px;
  margin-top: 6px;
  border-top: 1px dashed var(--vp-c-divider);
}

.qf-pet {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px 4px 5px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: var(--vp-c-bg);
  text-decoration: none;
  transition: border-color 0.15s, transform 0.15s;
}

.qf-pet:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-1px);
}

.qf-pet img {
  width: 26px;
  height: 26px;
  object-fit: contain;
  border-radius: 50%;
  background: #fff;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.05);
}

.qf-pet i {
  width: 26px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #fff;
  font-style: normal;
  font-size: 12px;
  font-weight: 800;
}

.qf-pet b {
  font-size: 13px;
  color: var(--vp-c-text-1);
}

.qf-lead {
  margin: 14px 2px 4px;
  font-size: 14px;
  line-height: 1.9;
  color: var(--vp-c-text-2);
}

/* ── 小节 ── */
.qf-sec {
  margin-top: 24px;
  scroll-margin-top: 105px;
}

.qf-title {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 800;
  color: var(--vp-c-text-1);
  padding-left: 10px;
  border-left: 3px solid var(--vp-c-brand-1);
}

/* ── 准备清单 ── */
.qf-prep {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 10px;
}

.qf-prep-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.qf-prep-term {
  font-size: 14px;
  color: var(--vp-c-brand-1);
}

.qf-prep-text {
  margin: 0;
  font-size: 13px;
  line-height: 1.75;
  color: var(--vp-c-text-2);
}

/* ── 步骤流 ── */
.qf-steps {
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: qs;
}

.qf-steps li {
  position: relative;
  scroll-margin-top: 105px;
  display: flex;
  gap: 14px;
  padding: 0 0 16px 0;
}

.qf-steps li::before {
  content: "";
  position: absolute;
  left: 17px;
  top: 38px;
  bottom: 0;
  width: 2px;
  border-radius: 2px;
  background: var(--vp-c-brand-soft);
  /* 竖线永远垫在内容之下 */
  z-index: 0;
}

.qf-steps li:last-child::before {
  display: none;
}

.qf-num {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 800;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg);
  border: 2px solid var(--vp-c-brand-soft);
  font-variant-numeric: tabular-nums;
  z-index: 1;
}

.qf-step-body {
  flex: 1;
  min-width: 0;
  padding-top: 4px;
  position: relative;
  z-index: 1;
  animation: hl-fade-up 0.4s ease both;
}

.qf-steps li:nth-child(1) .qf-step-body { animation-delay: 0.03s; }
.qf-steps li:nth-child(2) .qf-step-body { animation-delay: 0.07s; }
.qf-steps li:nth-child(3) .qf-step-body { animation-delay: 0.11s; }
.qf-steps li:nth-child(4) .qf-step-body { animation-delay: 0.15s; }
.qf-steps li:nth-child(5) .qf-step-body { animation-delay: 0.19s; }
.qf-steps li:nth-child(n+6) .qf-step-body { animation-delay: 0.23s; }

@media (prefers-reduced-motion: reduce) {
  .qf-step-body { animation: none; }
}

.qf-step-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.9;
  color: var(--vp-c-text-2);
}

.qf-step-note {
  margin: 6px 0 0;
  padding: 7px 10px;
  border-left: 3px solid #c08a3e;
  background: rgba(192, 138, 62, 0.08);
  border-radius: 0 8px 8px 0;
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--vp-c-text-3);
}

/* 正文内联宠物 chip */
.qf-step-text :deep(.qf-chip),
.qf-prep-text :deep(.qf-chip),
.qf-step-note :deep(.qf-chip) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin: 0 2px;
  padding: 1px 9px 1px 2px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: var(--vp-c-bg);
  text-decoration: none;
  vertical-align: middle;
  white-space: nowrap;
  transition: border-color 0.15s;
}

.qf-chip:hover {
  border-color: var(--vp-c-brand-1);
}

.qf-chip img {
  width: 20px;
  height: 20px;
  object-fit: contain;
  border-radius: 50%;
  background: #fff;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.05);
}

.qf-chip i {
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #fff;
  font-style: normal;
  font-size: 11px;
}

.qf-chip b {
  font-size: 12.5px;
  color: var(--vp-c-text-1);
}

@media (max-width: 560px) {
  .qf-steps li {
    gap: 10px;
  }

  .qf-num {
    width: 30px;
    height: 30px;
    font-size: 12.5px;
  }

  .qf-steps li::before {
    left: 14px;
  }
}
</style>
