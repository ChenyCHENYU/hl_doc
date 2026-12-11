<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";

const props = defineProps<{
  src: string;
  alt: string;
  width?: number;
  height?: number;
  lazy?: boolean;
  previewLabel?: string;
}>();
const emit = defineEmits<{
  loaded: [url: string];
  preview: [event: MouseEvent];
}>();
const image = ref<HTMLImageElement | null>(null);
const frame = ref<HTMLElement | null>(null);
const retryControl = ref<HTMLButtonElement | null>(null);
const attempt = ref(0);
const failed = ref(false);
const retrying = ref(false);

const requestUrl = computed(() => {
  if (!attempt.value) return props.src;
  const url = new URL(props.src, window.location.origin);
  url.searchParams.set("imageRetry", String(attempt.value));
  return url.href;
});

function retry() {
  if (retrying.value) return;
  retrying.value = true;
  attempt.value = Date.now();
}

function markFailed() {
  failed.value = true;
  retrying.value = false;
}

async function markLoaded() {
  const focusLost = retryControl.value === document.activeElement;
  failed.value = false;
  retrying.value = false;
  emit("loaded", requestUrl.value);
  if (focusLost) {
    await nextTick();
    frame.value?.focus({ preventScroll: true });
  }
}

onMounted(() => {
  if (image.value?.complete && !image.value.naturalWidth) markFailed();
});
</script>

<template>
  <div class="retry-image">
    <component
      :is="previewLabel ? 'a' : 'div'"
      v-if="!failed || retrying"
      v-show="!failed"
      ref="frame"
      class="retry-image-frame"
      :tabindex="previewLabel ? undefined : -1"
      :href="previewLabel ? src : undefined"
      :target="previewLabel ? '_blank' : undefined"
      :rel="previewLabel ? 'noopener' : undefined"
      :aria-haspopup="previewLabel ? 'dialog' : undefined"
      :aria-label="previewLabel"
      @click="previewLabel && emit('preview', $event)"
    >
      <img
        ref="image"
        :key="requestUrl"
        :src="requestUrl"
        :alt="alt"
        :width="width"
        :height="height"
        :loading="lazy && !attempt ? 'lazy' : 'eager'"
        decoding="async"
        @error="markFailed"
        @load="markLoaded"
      />
    </component>
    <div v-if="failed" class="retry-image-fallback">
      <span role="status">{{ retrying ? "正在重新加载图片…" : "图片暂时无法加载。" }}</span>
      <button ref="retryControl" type="button" :aria-disabled="retrying || undefined" @click="retry">重新加载</button>
    </div>
  </div>
</template>

<style scoped>
.retry-image { width: 100%; min-width: 0; }
.retry-image-frame { display: block; }
.retry-image-frame:focus-visible, .retry-image-fallback button:focus-visible { outline: 2px solid var(--field-accent); outline-offset: -2px; }
.retry-image-fallback { min-height: 6rem; display: flex; flex-wrap: wrap; gap: .65rem; align-items: center; justify-content: center; align-content: center; padding: .75rem; color: var(--field-muted); font-size: .875rem; }
.retry-image-fallback button { min-height: 36px; padding: 0 .65rem; border: 1px solid var(--field-line); border-radius: 6px; color: var(--field-accent); }
</style>
