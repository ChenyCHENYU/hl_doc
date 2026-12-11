<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId } from "vue";
import chartSizes from "../../data/chart-sizes.json";
import { assetUrl } from "../assets";
import { petPreviewOwnership } from "../dialog-ownership";
import RetryImage from "./RetryImage.vue";
const props = defineProps<{ img: string; title: string }>();
const src = computed(() => assetUrl(props.img));
const size = computed(() => (chartSizes as Record<string, number[]>)[props.img]);
const previewSource = ref("");
const dialog = ref<HTMLDialogElement | null>(null);
const headingId = useId();
const opener = ref<HTMLAnchorElement | null>(null);
const scrollOwner = Symbol("chart-preview");
let openerTop = 0;

function releaseScroll() {
  const count = petPreviewOwnership.close(scrollOwner);
  document.documentElement.classList.toggle("pet-preview-open", count > 0);
}

function closePreview() {
  releaseScroll();
  const trigger = opener.value;
  opener.value = null;
  if (!trigger?.isConnected) return;
  trigger.focus({ preventScroll: true });
  const offset = trigger.getBoundingClientRect().top - openerTop;
  if (Math.abs(offset) > 1) window.scrollBy({ top: offset, behavior: "instant" });
}

function preview(event: MouseEvent) {
  if (!dialog.value?.showModal || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  opener.value = event.currentTarget as HTMLAnchorElement;
  previewSource.value = opener.value.querySelector("img")?.currentSrc || src.value;
  openerTop = opener.value.getBoundingClientRect().top;
  dialog.value.showModal();
  petPreviewOwnership.open(scrollOwner);
  document.documentElement.classList.add("pet-preview-open");
}

onBeforeUnmount(releaseScroll);
</script>

<template>
  <figure class="adv-chart">
    <div class="adv-chart-frame">
      <RetryImage
        :key="src"
        :src="src"
        :alt="title"
        :width="size?.[0]"
        :height="size?.[1]"
        :preview-label="`预览大图：${title}`"
        lazy
        @preview="preview"
      />
    </div>
    <figcaption><span>{{ title }}</span><a :href="src" target="_blank" rel="noopener">查看原图 <span aria-hidden="true">↗</span></a></figcaption>
    <Teleport to="body">
      <dialog
        ref="dialog"
        class="adv-chart-dialog"
        :aria-labelledby="headingId"
        @click.self="dialog?.close()"
        @close="closePreview"
      >
        <header>
          <strong :id="headingId">{{ title }}</strong>
          <button type="button" autofocus @click="dialog?.close()">关闭</button>
        </header>
        <div class="adv-chart-original">
          <RetryImage v-if="opener" :key="src" :src="previewSource || src" :alt="title" />
        </div>
      </dialog>
    </Teleport>
  </figure>
</template>

<style scoped>
.adv-chart {
  margin: 20px 0 28px;
}

.adv-chart-frame {
  position: relative;
  border-radius: 14px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 110px;
}

.adv-chart-frame :deep(img) {
  width: 100%;
  height: auto;
  display: block;
}

figcaption {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
figcaption a { color: var(--field-accent); text-decoration: underline; text-underline-offset: 3px; }
figcaption a:focus-visible { outline: 2px solid var(--field-accent); outline-offset: -2px; }
.adv-chart-dialog { inset: 0; width: max-content; max-width: calc(100% - 24px); max-height: 94dvh; margin: auto; padding: 0; border: 1px solid var(--field-line); border-radius: 12px; color: var(--field-ink); background: var(--field-paper); }
.adv-chart-dialog::backdrop { background: rgb(0 0 0 / 70%); }
.adv-chart-dialog[open] { display: flex; flex-direction: column; }
.adv-chart-dialog header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 14px; border-bottom: 1px solid var(--field-line); }
.adv-chart-dialog button { padding: 6px 9px; border: 1px solid var(--field-line); border-radius: 5px; }
.adv-chart-original { overflow: auto; overscroll-behavior: contain; }
.adv-chart-original :deep(img) { display: block; width: auto; max-width: 100%; height: auto; }
</style>
