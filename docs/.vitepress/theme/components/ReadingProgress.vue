<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vitepress";

const progress = ref(0);
const props = defineProps<{ enabled: boolean }>();
const route = useRoute();
function measure() {
  if (!props.enabled) return;
  const root = document.documentElement;
  const range = root.scrollHeight - root.clientHeight;
  progress.value = range > 0 ? Math.min(100, Math.max(0, root.scrollTop / range * 100)) : 0;
}

onMounted(() => {
  window.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);
  measure();
});

watch(() => route.path, measure, { flush: "post" });
onUnmounted(() => {
  window.removeEventListener("scroll", measure);
  window.removeEventListener("resize", measure);
});
</script>

<template>
  <div v-if="enabled" aria-hidden="true" class="rp-bar" :style="{ width: progress + '%' }"></div>
</template>

<style scoped>
.rp-bar {
  position: fixed;
  top: 0;
  left: 0;
  height: 3px;
  z-index: 90;
  background: linear-gradient(90deg, var(--field-wood), var(--field-accent));
  transition: width 0.1s linear;
}
@media (prefers-reduced-motion: reduce) { .rp-bar { transition: none; } }
</style>
