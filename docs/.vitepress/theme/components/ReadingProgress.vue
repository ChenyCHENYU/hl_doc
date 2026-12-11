<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vitepress";

const progress = ref(0);
const props = defineProps<{ enabled: boolean }>();
const route = useRoute();
let article: HTMLElement | null = null;
let observer: ResizeObserver | undefined;

function measure() {
  if (!article) return;
  const bounds = article.getBoundingClientRect();
  const navHeight = document.querySelector(".VPNav")?.getBoundingClientRect().height ?? 0;
  const readingRange = bounds.height + navHeight - window.innerHeight;
  progress.value = readingRange > 0
    ? Math.min(100, Math.max(0, (navHeight - bounds.top) / readingRange * 100))
    : 0;
}

function observeArticle() {
  observer?.disconnect();
  article = props.enabled ? document.querySelector(".VPDoc main .vp-doc") : null;
  progress.value = 0;
  if (article) {
    observer?.observe(article);
    measure();
  }
}

onMounted(() => {
  if (typeof ResizeObserver !== "undefined") observer = new ResizeObserver(measure);
  window.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);
  observeArticle();
});

watch(() => [route.path, props.enabled], observeArticle, { flush: "post" });
onUnmounted(() => {
  observer?.disconnect();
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
