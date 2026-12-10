<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vitepress";
import { TWIKOO_ENV_ID } from "../comments";
import { feedbackTemplate, normalizeFeedbackReference } from "../feedback-reference";

const router = useRouter();
const mounted = ref(false);
const textarea = ref<HTMLTextAreaElement>();
const status = ref("");
const reference = computed(() => mounted.value
  ? normalizeFeedbackReference(new URLSearchParams(router.route.query).get("ref") ?? "") : null);
const template = computed(() => feedbackTemplate(reference.value ?? ""));
onMounted(() => { mounted.value = true; });
watch(template, () => { status.value = ""; });

async function copy() {
  const value = template.value;
  try {
    await navigator.clipboard.writeText(value);
    if (value === template.value) status.value = "已复制勘误模板。";
  } catch {
    if (value !== template.value) return;
    textarea.value?.focus();
    textarea.value?.select();
    status.value = "已选中模板，可长按或用快捷键复制。";
  }
}
</script>

<template>
  <section id="report-template" class="field-ui feedback-template">
    <h2>资料勘误模板</h2>
    <p v-if="reference">已带入条目位置。复制模板后，可补充游戏版本、实测结果和资料出处。</p>
    <p v-else>可复制模板，填入原页面地址、版本和实测结果。</p>
    <textarea ref="textarea" rows="6" readonly aria-label="可复制的资料勘误模板" :value="template" />
    <p><button type="button" @click="copy">复制勘误模板</button><span role="status">{{ status }}</span></p>
    <p v-if="!TWIKOO_ENV_ID" class="feedback-mode">此环境的留言仅在浏览器内保存，不能送达站方。</p>
  </section>
</template>

<style scoped>
.feedback-template { scroll-margin-top: 105px; margin-block: 30px; }
.feedback-template textarea { width: 100%; resize: vertical; padding: 10px; border: 1px solid var(--field-line); border-radius: 8px; color: var(--field-ink); background: var(--field-bg); font: inherit; }
.feedback-template button { min-height: 42px; margin-inline-end: 10px; padding: 6px 11px; border: 1px solid var(--field-line); border-radius: 8px; color: var(--field-accent); }
.feedback-template .feedback-mode { font-size: 14px; color: var(--field-muted); }
</style>
