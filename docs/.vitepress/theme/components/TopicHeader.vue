<script setup lang="ts">
import { withBase } from "vitepress";
import { computed } from "vue";
import { topicNavigation } from "../topic-navigation";

const props = defineProps<{ cat: string; src: string }>();
const topic = computed(() => topicNavigation(props.cat));
</script>

<template>
  <div class="th-wrap">
    <nav class="th-crumb" aria-label="资料分类">
      <a :href="withBase(topic.parent.href)">{{ topic.parent.label }}</a>
      <template v-if="topic.link">
        <span class="th-sep" aria-hidden="true">/</span>
        <a :href="withBase(topic.link.href)">{{ topic.link.label }}</a>
      </template>
    </nav>
    <span class="th-src">{{ topic.source }} · {{ src }}</span>
  </div>
</template>

<style scoped>
.th-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 0 0 20px;
  padding: 12px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
}

.th-crumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
}

.th-crumb a {
  color: var(--vp-c-brand-1);
  font-weight: 600;
  text-decoration: none;
}

.th-crumb a:hover {
  text-decoration: underline;
}

.th-crumb a:focus-visible { outline: 2px solid var(--field-accent); outline-offset: 3px; }
.th-sep { color: var(--field-muted); }

.th-src {
  font-size: 12px;
  color: var(--field-muted);
  overflow-wrap: anywhere;
}
</style>
