<script setup lang="ts">
import { withBase } from "vitepress";
import { computed, nextTick, reactive, ref, useId } from "vue";
import { calculateManualGrowth, formatGrowthValue, type GrowthField, type ManualGrowthResult } from "../pet-growth";

const uid = useId();
const values = reactive<Record<GrowthField, string>>({
  level: "", attack: "", defence: "", agility: "", initialTotal: "10", target: "",
});
const sameBasis = ref(false);
const outcome = ref<ManualGrowthResult | null>(null);
const errorSummary = ref<HTMLParagraphElement | null>(null);
const errors = computed(() => outcome.value?.valid === false ? outcome.value.errors : {});
const result = computed(() => outcome.value?.valid === true ? outcome.value : null);
const fields: { key: GrowthField; label: string; hint?: string; optional?: boolean }[] = [
  { key: "level", label: "当前等级", hint: "填写大于 1 的整数" },
  { key: "attack", label: "当前攻击" },
  { key: "defence", label: "当前防御" },
  { key: "agility", label: "当前敏捷" },
  { key: "initialTotal", label: "初始三围合计", hint: "原稿统一按攻 3、防 3、敏 4，合计 10" },
  { key: "target", label: "对照成长", hint: "自行填写同一口径的对照值", optional: true },
];

function clearResult() { outcome.value = null; }

async function calculate() {
  outcome.value = calculateManualGrowth({ ...values, sameBasis: sameBasis.value });
  if (!outcome.value.valid) {
    await nextTick();
    errorSummary.value?.focus();
  }
}

function reset() {
  for (const field of fields) values[field.key] = field.key === "initialTotal" ? "10" : "";
  sameBasis.value = false;
  clearResult();
}
</script>

<template>
  <section class="growth-calculator field-ui vp-raw" :aria-labelledby="`${uid}-title`">
    <header>
      <span class="growth-source-tag">历史公式 · 手工对照</span>
      <h3 :id="`${uid}-title`">用攻、防、敏读数计算平均成长</h3>
      <p>按<a :href="withBase('/advanced/manxing-jianyu#成长计算')">剑雨原稿「成长计算」</a>计算。
        请手工填写初始与当前使用同一口径、尚未爆属性的三围；结果用于数值对照，当前客户端适用性需自行核对。</p>
    </header>

    <form novalidate @submit.prevent="calculate" @input="clearResult" @change="clearResult">
      <fieldset>
        <legend>填写读数</legend>
        <div class="growth-fields">
          <div v-for="field in fields" :key="field.key" class="growth-field">
            <label :for="`${uid}-${field.key}`">{{ field.label }}<span v-if="field.optional">（选填）</span></label>
            <input :id="`${uid}-${field.key}`" v-model="values[field.key]" type="text"
              :inputmode="field.key === 'level' ? 'numeric' : 'decimal'" autocomplete="off"
              :required="!field.optional" :aria-invalid="errors[field.key] ? 'true' : undefined"
              :aria-describedby="[field.hint ? `${uid}-${field.key}-hint` : '', errors[field.key] ? `${uid}-${field.key}-error` : ''].filter(Boolean).join(' ') || undefined" />
            <small v-if="field.hint" :id="`${uid}-${field.key}-hint`">{{ field.hint }}</small>
            <small v-if="errors[field.key]" :id="`${uid}-${field.key}-error`" class="growth-error">{{ errors[field.key] }}</small>
          </div>
        </div>
      </fieldset>
      <label class="growth-basis" :for="`${uid}-basis`">
        <input :id="`${uid}-basis`" v-model="sameBasis" type="checkbox" required
          :aria-invalid="errors.sameBasis ? 'true' : undefined"
          :aria-describedby="errors.sameBasis ? `${uid}-basis-error` : undefined" />
        <span>已确认初始、当前三围采用同一带章／不带章口径，且当前属性尚未爆出面板范围。</span>
      </label>
      <p v-if="errors.sameBasis" :id="`${uid}-basis-error`" class="growth-error">{{ errors.sameBasis }}</p>
      <p v-if="outcome?.valid === false" ref="errorSummary" class="growth-error growth-error-summary" role="alert" tabindex="-1">请按标记修正输入后重新计算。</p>
      <div class="growth-actions">
        <button type="submit">计算成长</button>
        <button type="button" class="growth-reset" @click="reset">重置</button>
      </div>
    </form>

    <div class="growth-result-region" role="status" aria-live="polite" aria-atomic="true">
      <div v-if="result" class="growth-result">
        <dl>
          <div><dt>当前三围合计</dt><dd>{{ formatGrowthValue(result.currentTotal) }}</dd></div>
          <div><dt>平均成长</dt><dd><output>{{ formatGrowthValue(result.growth) }}</output></dd></div>
          <div v-if="result.difference !== null"><dt>成长减对照值</dt><dd><output>{{ formatGrowthValue(result.difference) }}</output></dd></div>
        </dl>
        <p class="growth-equation">({{ formatGrowthValue(result.currentTotal) }} − {{ formatGrowthValue(result.initialTotal) }}) ÷ ({{ result.level }} − 1) = {{ formatGrowthValue(result.growth) }}</p>
        <p>结果最多显示六位小数，小于百万分之一的非零值用科学计数法表示。对照差值仅为减法结果，不判断满属性或养成可达性。</p>
      </div>
    </div>

    <details class="growth-reference">
      <summary>查看公式与适用口径</summary>
      <p><code>平均成长 = (当前攻击 + 当前防御 + 当前敏捷 − 初始三围合计) ÷ (当前等级 − 1)</code></p>
      <p>原稿采用初始三围合计 10。改填实测初始值时，请保持与当前读数的口径一致；生命值不计入三围。本工具仅处理未爆属性的直接读数，不进行爆属性补值、带章换算或升级收益预测。</p>
      <p>来源：<a :href="withBase('/advanced/manxing-jianyu#成长计算')">《满属性理论基础：剑雨》· 成长计算</a>。
        原稿提示实测与应用可能存在偏差，此处保留为历史资料的手工算术对照。</p>
    </details>
  </section>
</template>

<style scoped>
.growth-calculator { padding: 20px; border: 1px solid var(--field-line); border-radius: 12px; color: var(--field-ink); background: var(--field-paper); }
.growth-source-tag { display: inline-block; color: var(--field-accent); background: var(--field-tint); padding: 2px 8px; border-radius: 5px; font-size: 12px; font-weight: 650; }
.growth-calculator h3 { font-family: var(--field-serif); margin: 10px 0 8px; font-size: 22px; line-height: 1.4; }
.growth-calculator p { margin: 8px 0; font-size: 14px; line-height: 1.7; color: var(--field-muted); }
.growth-calculator a { color: var(--field-accent); text-decoration: underline; text-underline-offset: 3px; }
.growth-calculator fieldset { padding: 0; margin: 17px 0 0; border: 0; min-width: 0; }
.growth-calculator legend { padding: 0; font-size: 15px; font-weight: 700; margin-bottom: 9px; }
.growth-fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px 14px; }
.growth-field { min-width: 0; }
.growth-field label { display: block; font-size: 14px; font-weight: 650; margin-bottom: 5px; }
.growth-field label span { color: var(--field-muted); font-weight: 400; }
.growth-field input { display: block; width: 100%; min-height: 40px; padding: 7px 9px; border: 1px solid var(--field-line); border-radius: 6px; color: var(--field-ink); background: var(--field-bg); font-size: 16px; line-height: 1.5; }
.growth-field small { display: block; margin-top: 4px; font-size: 12px; line-height: 1.5; color: var(--field-muted); }
.growth-basis { display: flex; gap: 8px; align-items: flex-start; font-size: 13px; line-height: 1.65; margin-top: 15px; cursor: pointer; }
.growth-basis input { margin-top: 4px; flex: 0 0 auto; accent-color: var(--field-accent); }
.growth-calculator .growth-error { color: var(--field-fire, #b42318); }
.growth-calculator [aria-invalid="true"] { border-color: var(--field-fire, #b42318); }
.growth-error-summary { padding: 6px 8px; border-inline-start: 3px solid var(--field-fire, #b42318); }
.growth-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 15px; }
.growth-actions button { min-height: 40px; padding: 7px 15px; border: 1px solid var(--field-accent); border-radius: 6px; background: var(--field-accent); color: var(--field-paper); font-size: 14px; font-weight: 650; cursor: pointer; }
.growth-actions .growth-reset { color: var(--field-accent); background: transparent; border-color: var(--field-line); }
.growth-calculator :is(input, button, summary):focus-visible { outline: 2px solid var(--field-accent); outline-offset: 3px; }
.growth-result { border: 1px solid var(--field-line); border-radius: 8px; background: var(--field-tint); padding: 12px 14px; margin-top: 17px; }
.growth-result dl { display: flex; flex-wrap: wrap; gap: 12px 28px; margin: 0; }
.growth-result dt { font-size: 12px; color: var(--field-muted); }
.growth-result dd { margin: 1px 0 0; font-size: 24px; font-weight: 700; color: var(--field-accent); overflow-wrap: anywhere; }
.growth-calculator .growth-equation { color: var(--field-ink); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.growth-reference { margin-top: 17px; padding-top: 12px; border-top: 1px solid var(--field-line); }
.growth-reference summary { color: var(--field-accent); cursor: pointer; font-size: 14px; font-weight: 650; }
.growth-reference code { white-space: normal; overflow-wrap: anywhere; font-size: 13px; }
@media (max-width: 720px) { .growth-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 440px) { .growth-calculator { padding: 14px; } .growth-fields { grid-template-columns: 1fr; gap: 11px; } .growth-calculator h3 { font-size: 20px; } }
</style>
