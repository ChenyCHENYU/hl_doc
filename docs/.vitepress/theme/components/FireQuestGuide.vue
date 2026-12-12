<script setup lang="ts">
import { withBase } from "vitepress";
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import flows from "../../data/quest-flows.json";
import { fireMaterialSteps, fireStagePets, fireStages } from "../../data/fire-checklist";
import { questReference } from "../../data/quest-references";
import {
  appendFireProgress, blankFireCharacter, editFireChecks, emptyFireProgress, fireCharacterName, fireCharacterNameLimit,
  fireProgressKey, parseFireProgress, readSavedFireProgress, type FireProgressStore,
} from "../fire-progress";
import CopyField from "./CopyField.vue";
import PetQuickView from "./PetQuickView.vue";

const materials = flows.fire.prep;
const petPreview = ref<InstanceType<typeof PetQuickView> | null>(null);
const firePetIds = [...new Set(Object.values(fireStagePets).flatMap(pets => pets.map(pet => pet.id)))];
const sourceByStep = new Map(flows.fire.steps.map((step) => [step.n, step]));
const materialByStep = new Map(materials.map(material => [fireMaterialSteps[material.term], material]));
const validItems = { prep: new Set(materials.map(({ term }) => term)), steps: new Set(fireStages.map(({ n }) => n)) };
const progress = ref(emptyFireProgress());
const activeCharacter = computed(() => progress.value.characters.find(({ name }) => name === progress.value.active)!);
const checkedPrep = computed({
  get: () => activeCharacter.value.prep,
  set: (prep) => {
    const before = activeCharacter.value.prep;
    changeCharacter((item) => ({ ...item, prep: editFireChecks(before, prep, item.prep) }));
  },
});
const checkedSteps = computed({
  get: () => activeCharacter.value.steps,
  set: (steps) => {
    const before = activeCharacter.value.steps;
    changeCharacter((item) => ({ ...item, steps: editFireChecks(before, steps, item.steps) }));
  },
});
const characterName = ref("");
const restoreText = ref("");
const exportField = ref<HTMLTextAreaElement>();
const backupSummary = ref<HTMLElement>();
const remainingFilter = ref<HTMLInputElement>();
const routeSection = ref<HTMLElement>();
const progressStatus = ref("");
const progressError = ref("");
const storageError = ref("");
const pendingReset = ref("");
const backupText = computed(() => JSON.stringify(progress.value));
type ProgressEdit = (value: FireProgressStore) => FireProgressStore;
let storageReadable = true;
let pendingEdits: ProgressEdit[] = [];
const onlyRemaining = ref(false);
const openSteps = ref([1]);
const nextStep = computed(() => fireStages.find((step) => !checkedSteps.value.includes(step.n)));
const visible = computed(() => onlyRemaining.value ? fireStages.filter((step) => !checkedSteps.value.includes(step.n)) : fireStages);

function latestProgress() {
  const { value } = readSavedFireProgress(localStorage, validItems);
  const active = value.characters.some(({ name }) => name === progress.value.active) ? progress.value.active : value.active;
  return { ...value, active };
}

function saveProgress(edit: ProgressEdit) {
  pendingEdits.push(edit);
  if (!storageReadable) {
    progress.value = edit(progress.value);
    return;
  }
  let value: FireProgressStore;
  try {
    value = pendingEdits.reduce((previous, apply) => apply(previous), latestProgress());
  } catch {
    progress.value = edit(progress.value);
    storageError.value = "无法读取浏览器的进度存档。此页仍可勾选和导出备份。";
    return;
  }
  progress.value = value;
  try {
    localStorage.setItem(fireProgressKey, JSON.stringify(value));
    pendingEdits = [];
    storageError.value = "";
  } catch {
    storageError.value = "浏览器保存失败。进度暂留在当前页面，请复制备份后再离开。";
  }
}

function changeCharacter(edit: (item: typeof activeCharacter.value) => typeof activeCharacter.value) {
  const active = progress.value.active;
  saveProgress((value) => ({ ...value, characters: value.characters.map((item) => item.name === active
    ? edit(item) : item) }));
}

function applyActiveProgress(edit: ProgressEdit) {
  saveProgress(edit);
  pendingReset.value = "";
  openSteps.value = nextStep.value ? [nextStep.value.n] : [];
  applyHash();
}

function switchCharacter(event: Event) {
  const name = (event.target as HTMLSelectElement).value;
  clearProgressMessage();
  applyActiveProgress((value) => ({ ...value, active: name }));
}

function clearProgressMessage() {
  progressStatus.value = "";
  progressError.value = "";
}

function addCharacter() {
  clearProgressMessage();
  const name = fireCharacterName(characterName.value);
  if (!name || progress.value.characters.some((item) => item.name === name)) {
    progressError.value = name ? "已有同名清单。" : "请输入有效的角色或清单名称。";
    return;
  }
  applyActiveProgress((value) => ({ ...value, active: name,
    characters: value.characters.some((item) => item.name === name) ? value.characters : [...value.characters, blankFireCharacter(name)] }));
  characterName.value = "";
  progressStatus.value = `已切换到新清单「${name}」。`;
}

async function resetProgress() {
  if (pendingReset.value !== progress.value.active) return;
  clearProgressMessage();
  changeCharacter((item) => blankFireCharacter(item.name));
  pendingReset.value = "";
  openStep(1);
  progressStatus.value = `已清空「${progress.value.active}」的进度。`;
  await nextTick();
  backupSummary.value?.focus();
}

async function copyProgress() {
  clearProgressMessage();
  try {
    await navigator.clipboard.writeText(backupText.value);
    progressStatus.value = "已复制所有角色的进度备份。";
  } catch {
    exportField.value?.focus();
    exportField.value?.select();
    progressStatus.value = "已选中备份文本，请手动复制。";
  }
}

function restoreProgress() {
  clearProgressMessage();
  try {
    const incoming = parseFireProgress(restoreText.value, validItems);
    applyActiveProgress((value) => appendFireProgress(value, incoming));
    progressStatus.value = `已导入 ${incoming.characters.length} 份清单，原有清单已保留。`;
    restoreText.value = "";
  } catch (error) {
    progressError.value = error instanceof Error ? error.message : "无法读取备份。";
  }
}

function openStep(n: number) {
  if (!openSteps.value.includes(n)) openSteps.value = [...openSteps.value, n];
  if (checkedSteps.value.includes(n)) onlyRemaining.value = false;
}
function applyHash() {
  const n = Number(location.hash.match(/^#fire-step-(\d+)$/)?.[1]);
  if (fireStages.some((step) => step.n === n)) openStep(n);
}
function syncOpen(event: Event, n: number) {
  const isOpen = (event.currentTarget as HTMLDetailsElement).open;
  if (isOpen && !openSteps.value.includes(n)) openStep(n);
  if (!isOpen && openSteps.value.includes(n)) openSteps.value = openSteps.value.filter((value) => value !== n);
}

async function focusRemainingStep(event: Event) {
  if (!onlyRemaining.value || !(event.target as HTMLInputElement).checked) return;
  await nextTick();
  const step = nextStep.value;
  if (step) {
    openStep(step.n);
    routeSection.value?.querySelector<HTMLElement>(`#fire-step-${step.n} > details > summary`)?.focus();
  } else {
    remainingFilter.value?.focus();
  }
}

function referenceAt(path: string, query: Record<string, string>, step: number) {
  return questReference(path, query, "fire", `fire-step-${step}`);
}
onMounted(() => {
  try {
    const { value, migrated } = readSavedFireProgress(localStorage, validItems);
    progress.value = value;
    if (migrated) saveProgress((latest) => latest);
  } catch {
    storageReadable = false;
    storageError.value = "无法读取浏览器的进度存档。此页仍可勾选和导出备份。";
  }
  openSteps.value = nextStep.value ? [nextStep.value.n] : [];
  applyHash();
  window.addEventListener("hashchange", applyHash);
  window.addEventListener("storage", refreshProgress);
});
onUnmounted(() => {
  window.removeEventListener("hashchange", applyHash);
  window.removeEventListener("storage", refreshProgress);
});

function refreshProgress(event: StorageEvent) {
  if (event.key !== fireProgressKey || event.newValue === null || pendingEdits.length) return;
  try {
    progress.value = latestProgress();
    storageReadable = true;
    storageError.value = "";
  } catch {
    storageError.value = "无法读取其他页面保存的进度。当前清单仍可导出。";
  }
}
</script>

<template>
  <div class="field-ui field-reading fire-guide">
    <div class="fire-summary">
      <div>
        <strong>收集 19 条火行令</strong>
        <p>先安排限时材料。出发前勾选已备物品，游戏里按步骤查 NPC 和坐标。</p>
      </div>
      <a v-if="nextStep" :href="`#fire-step-${nextStep.n}`" @click="openStep(nextStep.n)">继续第 {{ nextStep.n }} 步 <span aria-hidden="true">↓</span></a>
      <a v-else href="#fire-permit">已集齐 19 枚火行令，继续取得风火令 ↓</a>
    </div>

    <section class="fire-progress" aria-labelledby="fire-progress-title">
      <h2 id="fire-progress-title">进度清单</h2>
      <div class="fire-progress-controls">
        <label>当前清单
          <select :value="progress.active" @change="switchCharacter">
            <option v-for="item in progress.characters" :key="item.name" :value="item.name">{{ item.name }}</option>
          </select>
        </label>
        <form class="fire-add-character" @submit.prevent="addCharacter">
          <label>新角色或清单名称
            <input v-model="characterName" type="text" :maxlength="fireCharacterNameLimit" autocomplete="off" required />
          </label>
          <button type="submit">新增</button>
        </form>
      </div>
      <details class="fire-progress-backup" @toggle="clearProgressMessage">
        <summary ref="backupSummary">备份与重置</summary>
        <p>备份包含当前浏览器的所有火任务清单。导入会新增清单，重名时自动加后缀。</p>
        <label>备份文本
          <textarea ref="exportField" :value="backupText" readonly rows="2" spellcheck="false" />
        </label>
        <button type="button" @click="copyProgress">复制备份</button>
        <form class="fire-restore-form" @submit.prevent="restoreProgress">
          <label>粘贴备份
            <textarea v-model="restoreText" rows="2" spellcheck="false" required />
          </label>
          <button type="submit">导入备份</button>
        </form>
        <div v-if="pendingReset === progress.active" class="fire-reset-confirm">
          <span>清空「{{ progress.active }}」的材料和步骤勾选？</span>
          <button type="button" @click="resetProgress">确认清空</button>
          <button type="button" @click="pendingReset = ''">取消</button>
        </div>
        <button v-else type="button" :disabled="!checkedPrep.length && !checkedSteps.length" @click="pendingReset = progress.active">清空当前进度</button>
      </details>
      <p v-if="storageError" class="fire-risk" role="alert">{{ storageError }}</p>
      <p v-if="progressError" class="fire-risk" role="alert">{{ progressError }}</p>
      <p v-if="progressStatus" class="fire-note" role="status">{{ progressStatus }}</p>
    </section>

    <section aria-labelledby="fire-time">
      <h2 id="fire-time">先排时间</h2>
      <div class="fire-times">
        <a href="#fire-step-10" @click="openStep(10)"><b>20:00–21:00</b><span>玉洁桥 · 换冰晶</span></a>
        <a href="#fire-step-9" @click="openStep(9)"><b>21:00</b><span>沙城竞技场 · 换玉佩</span></a>
        <a href="#fire-step-15" @click="openStep(15)"><b>22:00–24:00</b><span>时间的伤口 · 换绣球花</span></a>
        <a href="#fire-step-7" @click="openStep(7)"><b>整点</b><span>水城宝洞 · 打钥匙</span></a>
      </div>
      <p class="fire-note">时段据玩家原攻略整理，请对照游戏内时间。第 11 步烟火购买时段仍需核对。</p>
    </section>

    <section aria-labelledby="fire-materials">
      <h2 id="fire-materials">出发前准备 <small>{{ checkedPrep.length }}/{{ materials.length }}</small></h2>
      <ul class="fire-materials">
        <li v-for="material in materials" :key="material.term">
          <label><input v-model="checkedPrep" :value="material.term" type="checkbox" /><span>{{ material.term }}</span></label>
          <details>
            <summary>怎么获得</summary>
            <p>{{ material.text }}</p>
            <a v-if="fireMaterialSteps[material.term]" :href="`#fire-step-${fireMaterialSteps[material.term]}`" @click="openStep(fireMaterialSteps[material.term])">用于第 {{ fireMaterialSteps[material.term] }} 步 →</a>
          </details>
        </li>
      </ul>
    </section>

    <section ref="routeSection" aria-labelledby="fire-route">
      <div class="fire-step-heading">
        <h2 id="fire-route">火行令路线 <small>{{ checkedSteps.length }}/{{ fireStages.length }}</small></h2>
        <label><input ref="remainingFilter" v-model="onlyRemaining" type="checkbox" /> 只看未完成</label>
      </div>
      <progress :value="checkedSteps.length" :max="fireStages.length" aria-label="火行令收集进度" />
      <p class="fire-note">正在查看「{{ progress.active }}」。第 13、18、19 步前先核对宠物条件或战斗准备。</p>
      <ol v-if="visible.length" class="fire-steps">
        <li v-for="step in visible" :id="`fire-step-${step.n}`" :key="step.n">
          <details :open="openSteps.includes(step.n)" @toggle="syncOpen($event, step.n)">
            <summary>
              <span class="step-number">{{ String(step.n).padStart(2, "0") }}</span>
              <b>{{ step.title }}</b>
              <span v-if="checkedSteps.includes(step.n)" class="step-done">已完成</span>
            </summary>
            <div class="fire-step-body">
              <p v-if="step.before" class="fire-required"><b>先准备</b> {{ step.before }}</p>
              <ul class="fire-stops" aria-label="沿途地点">
                <li v-for="[place, npc, point] in step.stops" :key="`${place}-${npc}`">
                  <div><span>{{ place }}</span><strong>{{ npc }}</strong></div>
                  <CopyField v-if="point" :value="point" />
                </li>
              </ul>
              <p v-if="step.risk" class="fire-risk">
                {{ step.risk }} <a v-if="step.n === 13 || step.n === 18" :href="withBase('/guide/library/bd-315')">完整旧攻略</a>
              </p>
              <p class="step-reward"><b>本步拿到</b> 火行令 {{ step.n }}<span v-if="step.result && step.n !== 19"> · {{ step.result }}</span></p>
              <div v-if="step.n === 10 || fireStagePets[step.n]" class="fire-links" aria-label="本步相关资料">
                <a v-if="step.n === 10" :href="withBase(referenceAt('/maps/#ice-crystal', {}, step.n))">玉洁桥坐标与出现时段</a>
                <a v-if="step.n === 10" :href="withBase(referenceAt('/maps/atlas', { tab: 'npc', map: '300039', q: '常枫' }, step.n))">常枫的地图档案</a>
                <a v-if="step.n === 14" :href="withBase(referenceAt('/maps/atlas', { tab: 'npc', map: '500008', q: '小叮咚' }, step.n))">紫阳门的小叮咚</a>
                <a v-for="pet in fireStagePets[step.n] ?? []" :key="pet.id" :href="withBase(referenceAt(`/pets/${pet.id}`, {}, step.n))" class="vp-raw" aria-haspopup="dialog" @click="petPreview?.openFromLink($event, pet.id)">{{ pet.name }}图鉴</a>
              </div>
              <details v-if="materialByStep.has(step.n)" class="step-source">
                <summary>查材料 · {{ materialByStep.get(step.n)?.term }}</summary>
                <p>{{ materialByStep.get(step.n)?.text }}</p>
              </details>
              <details v-if="sourceByStep.get(step.n)" class="step-source">
                <summary>原攻略说明</summary>
                <p>{{ sourceByStep.get(step.n)?.text }}</p>
                <p v-if="sourceByStep.get(step.n)?.note">{{ sourceByStep.get(step.n)?.note }}</p>
              </details>
              <label class="step-check"><input v-model="checkedSteps" :value="step.n" type="checkbox" @change="focusRemainingStep" /> 已取得火行令 {{ step.n }}</label>
            </div>
          </details>
        </li>
      </ol>
      <p v-else role="status">19 步都已标记完成。</p>
    </section>

    <section class="fire-followup">
      <h2 id="fire-permit">取得风火令</h2>
      <p>拿到第 19 枚火行令后，到断壁找悠然老人，选择魅影或碧云的考验。</p>
      <ul>
        <li><strong>魅影</strong>在守侯洞窟（29,52）。旧攻略记载，需登记至少 18 只火系宠物，完成送信和白玉扇支线，最后带 800 级以上、忠诚 100 的幻变天狼出征。</li>
        <li><strong>碧云</strong>在百草池（29,17）。跟进沙城水源支线，交回胡老头的感谢信，可取得风火令和九阳丹。</li>
      </ul>
      <p><a :href="withBase('/guide/library/bd-315')">火任务后续原文</a> · <a href="https://hl.99.com/guide/task/45.shtml">官方旧攻略</a> · <a :href="withBase('/quests/ascension#asc-stage-turn5')">返回五转条件</a></p>
    </section>
    <PetQuickView ref="petPreview" :pet-ids="firePetIds" />
  </div>
</template>

<style scoped>
.fire-followup { scroll-margin-top: 105px; }
.fire-guide { margin: 16px auto 34px; }
.fire-summary { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 17px 20px; border-radius: 13px; border: 1px solid var(--field-line); background: var(--field-tint); }
.fire-summary strong { font-family: var(--field-serif); font-size: 23px; color: var(--field-ink); }
.fire-summary p { color: var(--field-muted); margin: 2px 0 0; }
.fire-summary a { flex: none; background: var(--field-action); color: var(--field-action-text); border-radius: 8px; padding: 6px 11px; font-size: 14px; text-decoration: none; }
.fire-guide section { margin-top: 22px; }
.fire-guide h2 { margin: 0 0 12px; padding: 0; border: none; font-size: clamp(22px, 4vw, 28px); }
.fire-guide h2 small { margin-left: 4px; color: var(--field-muted); font: 650 14px/1.5 var(--vp-font-family-base); font-variant-numeric: tabular-nums; }
.fire-times { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.fire-times a { display: grid; gap: 2px; padding: 9px 12px; border: 1px solid var(--field-line); border-radius: 10px; background: var(--field-paper); color: var(--field-fire); text-decoration: none; }
.fire-times a:hover { border-color: var(--field-fire); }
.fire-times span, .fire-note { font-size: 13px; color: var(--field-muted); }
.fire-note { margin: 8px 0; }
.fire-materials, .fire-steps, .fire-stops { padding: 0; list-style: none; }
.fire-materials { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 11px; }
.fire-materials li { margin: 0; border: 1px solid var(--field-line); padding: 5px 10px; border-radius: 9px; background: var(--field-paper); }
.fire-materials label, .step-check { display: flex; align-items: center; gap: 8px; min-height: 34px; font-weight: 700; cursor: pointer; }
.fire-guide input[type="checkbox"] { accent-color: var(--field-wood); width: 16px; height: 16px; flex: none; }
.fire-materials details, .step-source { font-size: 14px; color: var(--field-muted); }
.fire-materials details summary, .step-source summary { cursor: pointer; color: var(--field-accent); }
.fire-materials details p, .step-source p { margin: 4px 0; }
.fire-step-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 14px; }
.fire-step-heading label { font-size: 14px; color: var(--field-muted); display: inline-flex; align-items: center; gap: 5px; }
.fire-guide progress { width: 100%; height: 9px; accent-color: var(--field-wood); }
.fire-steps > li { margin: 0 0 7px; scroll-margin-top: 105px; }
.fire-steps > li > details { border: 1px solid var(--field-line); border-radius: 11px; background: var(--field-paper); }
.fire-steps > li > details > summary { display: flex; align-items: center; gap: 10px; padding: 9px 13px; cursor: pointer; min-height: 48px; }
.fire-steps > li > details > summary::after { content: "+"; margin-left: auto; color: var(--field-accent); }
.fire-steps > li > details[open] > summary::after { content: "−"; }
.step-number { font-variant-numeric: tabular-nums; min-width: 22px; color: var(--field-fire); font-weight: 770; }
.step-done { color: var(--field-wood); font-size: 13px; }
.fire-step-body { padding: 0 13px 9px; }
.fire-step-body p { margin: 6px 0; }
.fire-required b, .step-reward b { color: var(--field-accent); margin-right: 5px; }
.fire-links { display: flex; flex-wrap: wrap; gap: 3px 14px; font-size: 14px; }
.fire-links a { display: inline-flex; align-items: center; min-height: 34px; }
.fire-stops { margin: 7px 0; }
.fire-stops li { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 2px 8px; padding: 5px 0; margin: 0; border-bottom: 1px solid var(--field-line); }
.fire-stops li > div { display: flex; align-items: baseline; gap: 7px; flex-wrap: wrap; }
.fire-stops li > div span { color: var(--field-muted); font-size: 13px; }
.fire-risk { padding: 6px 9px; border-radius: 6px; color: var(--field-fire); background: var(--field-tint); }
.step-check { margin-top: 7px; border-top: 1px solid var(--field-line); color: var(--field-wood); }
.fire-progress { padding: 14px; border-radius: 10px; border: 1px solid var(--field-line); background: var(--field-paper); }
.fire-progress h2 { font-size: 20px; }
.fire-progress-controls, .fire-add-character, .fire-reset-confirm { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 8px; }
.fire-progress-controls > label, .fire-add-character { flex: 1 1 180px; min-width: 0; }
.fire-add-character label { flex: 1 1 120px; min-width: 0; }
.fire-progress label { display: grid; gap: 3px; font-size: 13px; color: var(--field-muted); }
.fire-progress :is(select, input, textarea, button) { min-height: 40px; border-radius: 7px; border: 1px solid var(--field-line); padding: 4px 9px; background: var(--field-bg); color: var(--field-ink); }
.fire-progress :is(select, input, textarea) { width: 100%; min-width: 0; font-size: 16px; }
.fire-progress textarea { resize: vertical; }
.fire-progress button { color: var(--field-accent); font-size: 14px; font-weight: 650; }
.fire-progress button:disabled { opacity: .65; }
.fire-progress-backup { margin-top: 10px; }
.fire-progress-backup summary { cursor: pointer; color: var(--field-accent); }
.fire-progress-backup p { margin: 6px 0; font-size: 13px; color: var(--field-muted); }
.fire-progress-backup button { margin: 6px 0; }
.fire-restore-form { margin-top: 7px; }
.fire-reset-confirm { align-items: center; }
.fire-reset-confirm span { overflow-wrap: anywhere; }
@media (max-width: 590px) {
  .fire-summary { align-items: flex-start; flex-direction: column; padding: 13px; }
  .fire-times { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .fire-materials { grid-template-columns: 1fr; }
}
</style>
