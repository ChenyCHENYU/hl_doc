<script setup lang="ts">
import { ref, watch } from "vue";
const props = withDefaults(defineProps<{ value: string; label?: string }>(), { label: "坐标" });
const status = ref("");
const field = ref<HTMLElement>();
watch(() => props.value, () => { status.value = ""; });

async function copy() {
  const value = props.value;
  try {
    await navigator.clipboard.writeText(value);
    if (props.value === value) status.value = "已复制";
  } catch {
    if (props.value !== value) return;
    const selection = window.getSelection();
    if (field.value && selection) {
      const range = document.createRange();
      range.selectNodeContents(field.value);
      selection.removeAllRanges();
      selection.addRange(range);
      status.value = "已选中，请复制";
    } else {
      status.value = "请手动复制";
    }
  }
}
</script>

<template>
  <span class="copy-field">
    <b ref="field">{{ value }}</b>
    <button type="button" :aria-label="`复制${label} ${value}`" @click="copy">{{ status || "复制" }}</button>
    <span class="visually-hidden" role="status">{{ status }}</span>
  </span>
</template>

<style scoped>
.copy-field { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 6px; white-space: nowrap; min-width: 0; }
.copy-field b { font-variant-numeric: tabular-nums; }
.copy-field button { border: 1px solid var(--field-line); padding: 2px 8px; min-height: 30px; border-radius: 6px; font-size: 12px; font-weight: 650; color: var(--field-accent); background: var(--field-paper); }
.copy-field button:hover { border-color: var(--field-accent); }
.copy-field button:focus-visible { outline: 2px solid var(--field-accent); outline-offset: 3px; }
.visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; white-space: nowrap; clip-path: inset(50%); }
</style>
