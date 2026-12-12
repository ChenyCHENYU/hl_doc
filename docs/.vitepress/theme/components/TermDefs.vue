<script setup lang="ts">
import { highlight } from "../text";

interface TermDef {
  term: string;
  def: string;
}

defineProps<{ items: TermDef[] }>();
</script>

<template>
  <dl class="td-grid">
    <div v-for="t in items" :key="t.term" class="td-card">
      <dt class="td-term">{{ t.term }}</dt>
      <dd class="td-def" v-html="highlight(t.def)"></dd>
    </div>
  </dl>
</template>

<style scoped>
.td-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
  gap: 12px;
  margin: 14px 0 22px;
}

.td-card {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  padding: 14px 16px;
  overflow-wrap: anywhere;
}

.td-term {
  font-size: 14px;
  font-weight: 700;
  color: var(--vp-c-brand-1);
  margin-bottom: 6px;
}

.td-def {
  margin: 0;
  font-size: 14px;
  line-height: 1.75;
  color: var(--vp-c-text-2);
}
</style>

<style>
.td-def .hl-key {
  color: var(--vp-c-brand-1);
  font-weight: 700;
}
</style>
