<script setup lang="ts">
import { computed, ref } from "vue";
import { assetUrl } from "../assets";
import transparentPetImages from "../../data/pet-cutouts.json";

const props = withDefaults(defineProps<{
  image?: { ossKey: string } | null;
  color?: string;
  glyph?: string;
  alt?: string;
  size?: "card" | "portrait" | "thumbnail" | "inline";
}>(), {
  color: "#a49269",
  glyph: "宠",
  alt: "",
  size: "card",
});

const failedSource = ref("");
const source = computed(() => {
  const key = (transparentPetImages as Record<string, string>)[props.image?.ossKey ?? ""];
  return key ? assetUrl(key) : "";
});

function checkImage(image: unknown) {
  if (image instanceof HTMLImageElement && image.complete && !image.naturalWidth) {
    failedSource.value = image.getAttribute("src") ?? "";
  }
}
</script>

<template>
  <span class="pet-art" :class="`pet-art--${size}`" :style="{ '--art-accent': color }">
    <span class="pet-art-viewport">
      <img
        v-if="source && source !== failedSource"
        :ref="checkImage"
        :key="source"
        class="pet-art-image"
        :src="source"
        :alt="alt"
        :loading="size === 'portrait' ? 'eager' : 'lazy'"
        decoding="async"
        @error="checkImage($event.currentTarget)"
      />
      <span
        v-else
        class="pet-art-glyph"
        :role="alt ? 'img' : undefined"
        :aria-label="alt ? `${alt}暂无图片` : undefined"
        :aria-hidden="!alt"
      >{{ glyph }}</span>
    </span>
  </span>
</template>

<style scoped>
.pet-art {
  --art-padding: 8px;
  position: relative;
  display: block;
  aspect-ratio: 4 / 3;
  min-width: 0;
}
.pet-art--portrait,
.pet-art--thumbnail { aspect-ratio: 1; }
.pet-art--inline {
  --art-padding: 0;
  flex: 0 0 23px;
  width: 23px;
  height: 23px;
}
.pet-art--portrait { --art-padding: 9%; }

.pet-art-viewport {
  position: absolute;
  inset: var(--art-padding);
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
}

.pet-art .pet-art-image {
  margin: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-height: 100%;
  object-fit: scale-down;
}

.pet-art-glyph {
  display: grid;
  width: 65%;
  max-width: 48px;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--art-accent) 42%, transparent);
  border-radius: 50%;
  background: color-mix(in srgb, var(--art-accent) 8%, transparent);
  color: color-mix(in srgb, var(--art-accent) 72%, var(--field-ink));
  font: 700 18px / 1 var(--field-serif);
}
.pet-art--inline .pet-art-glyph { font-size: 11px; }
</style>
