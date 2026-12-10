<script setup lang="ts">
import { computed, ref } from "vue";
import { assetUrl } from "../assets";

const props = withDefaults(defineProps<{
  image?: { file: string; ossKey: string; url: string } | null;
  color?: string;
  glyph?: string;
  alt?: string;
  size?: "card" | "portrait" | "thumbnail";
}>(), {
  color: "#a49269",
  glyph: "宠",
  alt: "",
  size: "card",
});

// JPEG 立绘都是不透明的。这些旧 PNG 也带纸白底，需要与展示框融合。
const paperPngs = new Set([
  "893901c3fb.png", "24a2587f26.png", "41b80df338.png", "46c939508f.png", "b1aed31893.png",
  "03142fc845.png", "b57bc2a6d9.png", "63395554d2.png", "fca863b39d.png", "8de671b0a2.png",
  "53a2d06afd.png", "5261d87859.png", "9f2ffb2ea3.png", "f429c69724.png", "7f37d7223e.png",
  "543c825b1a.png", "b03fa3d74b.png", "244e92190c.png", "fd6517d9f4.png", "f73827dfb4.png",
  "2cd6c3dc07.png", "4e95a2ae12.png", "9ee208d192.png", "e67840b34c.png", "69550d2dd5.png",
  "722f288378.png", "80f81b49a1.png", "32ab8863f8.png", "83da5b1698.png",
]);

// 三张彩底原图按主体和投影的外轮廓裁切。坐标以完整原图为基准。
const cutouts: Record<string, { ratio: number; outline: string }> = {
  // 鬼甲
  "d1c06cae958.png": {
    ratio: 1,
    outline: "75.6% 65.5%, 66.4% 65.5%, 56.3% 70.6%, 42% 70.6%, 31.1% 67.2%, 16% 68.1%, 15.1% 65.5%, 7.6% 63%, 6.7% 59.7%, 12.6% 56.3%, 7.6% 53.8%, 6.7% 49.6%, 10.1% 42%, 13.4% 39.5%, 13.4% 25.2%, 22.7% 29.4%, 23.5% 37%, 38.7% 28.6%, 53.8% 27.7%, 68.9% 40.3%, 68.9% 42.9%, 75.6% 50.4%, 87.4% 56.3%, 95% 56.3%, 94.1% 60.5%, 83.2% 60.5%, 67.2% 54.6%, 72.3% 58.8%, 95% 63.9%, 95% 67.2%",
  },
  // 龙卷天狼
  "da758225afd.jpeg": {
    ratio: 105 / 137,
    outline: "8.6% 65.7%, 21% 64.2%, 29.5% 67.2%, 29.5% 61.3%, 18.1% 54%, 18.1% 51.1%, 20% 46.7%, 40% 43.1%, 40% 40.9%, 27.6% 35.8%, 26.7% 33.6%, 15.2% 40.1%, 14.3% 43.8%, 12.4% 40.9%, 10.5% 43.1%, 9.5% 41.6%, 5.7% 43.1%, 4.8% 39.4%, 7.6% 33.6%, 15.2% 32.8%, 23.8% 27%, 15.2% 26.3%, 10.5% 27.7%, 5.7% 24.8%, 10.5% 18.2%, 9.5% 13.1%, 14.3% 14.6%, 9.5% 8%, 19% 11.7%, 30.5% 8%, 35.2% 2.9%, 35.2% 7.3%, 47.6% 3.6%, 46.7% 5.8%, 41.9% 7.3%, 47.6% 6.6%, 47.6% 8%, 39% 10.9%, 39% 12.4%, 45.7% 13.9%, 52.4% 18.2%, 65.7% 20.4%, 65.7% 21.9%, 57.1% 21.9%, 70.5% 24.1%, 52.4% 24.1%, 53.3% 26.3%, 51.4% 26.3%, 47.6% 23.4%, 52.4% 35%, 61% 43.1%, 58.1% 51.1%, 73.3% 48.9%, 77.1% 50.4%, 79% 54.7%, 75.2% 59.1%, 74.3% 66.4%, 70.5% 70.1%, 82.9% 74.5%, 83.8% 76.6%, 79% 79.6%, 73.3% 78.8%, 73.3% 81.8%, 67.6% 82.5%, 78.1% 83.2%, 78.1% 85.4%, 59% 86.9%, 62.9% 87.6%, 64.8% 90.5%, 71.4% 91.2%, 67.6% 94.2%, 57.1% 94.2%, 34.3% 88.3%, 19% 90.5%, 11.4% 86.9%, 13.3% 85.4%, 12.4% 81%, 14.3% 78.1%, 24.8% 75.9%, 26.7% 71.5%, 9.5% 70.8%, 6.7% 68.6%",
  },
  // 赤阳龙
  "d6ffa842f40.png": {
    ratio: 129 / 118,
    outline: "10.9% 75.4%, 3.9% 73.7%, 3.1% 69.5%, 16.3% 66.1%, 22.5% 67.8%, 22.5% 65.3%, 24.8% 65.3%, 24.8% 61%, 32.6% 55.9%, 32.6% 51.7%, 27.9% 51.7%, 27.1% 55.1%, 24.8% 53.4%, 22.5% 55.9%, 21.7% 51.7%, 30.2% 47.5%, 23.3% 44.9%, 16.3% 44.9%, 17.1% 47.5%, 15.5% 48.3%, 2.3% 45.8%, 1.6% 39%, 3.1% 39%, 4.7% 33.9%, 25.6% 30.5%, 23.3% 34.7%, 30.2% 32.2%, 28.7% 36.4%, 31.8% 33.9%, 36.4% 33.9%, 34.1% 37.3%, 41.9% 35.6%, 40.3% 38.1%, 47.3% 38.1%, 55% 42.4%, 58.9% 41.5%, 58.9% 44.1%, 86.8% 51.7%, 86.8% 55.1%, 56.6% 54.2%, 56.6% 59.3%, 53.5% 62.7%, 53.5% 64.4%, 62% 68.6%, 86.8% 72.9%, 86.8% 76.3%, 69% 73.7%, 59.7% 73.7%, 55% 77.1%",
  },
};

const source = computed(() => {
  if (!props.image) return "";
  return import.meta.env.DEV ? assetUrl(props.image.ossKey) : props.image.url;
});
const filename = computed(() => props.image?.file.split("/").pop() ?? "");
const cutout = computed(() => cutouts[filename.value]);
const paperMatte = computed(() => !cutout.value && (paperPngs.has(filename.value) || /\.jpe?g$/i.test(filename.value)));
const failedSource = ref("");

function markFailed(event: Event) {
  const image = event.currentTarget as HTMLImageElement;
  failedSource.value = image.getAttribute("src") ?? "";
}
</script>

<template>
  <div class="pet-art" :class="`pet-art--${size}`" :style="{ '--art-accent': color }">
    <div class="pet-art-viewport" :class="{ 'pet-art-viewport--cutout': cutout }">
      <img
        v-if="source && source !== failedSource"
        :key="source"
        class="pet-art-image"
        :class="{ 'pet-art-paper': paperMatte, 'pet-art-cutout': cutout }"
        :style="cutout && { '--image-ratio': cutout.ratio, clipPath: `polygon(${cutout.outline})` }"
        :src="source"
        :alt="alt"
        :loading="size === 'portrait' ? 'eager' : 'lazy'"
        decoding="async"
        @error="markFailed"
      />
      <span
        v-else
        class="pet-art-glyph"
        :role="alt ? 'img' : undefined"
        :aria-label="alt ? `${alt}暂无图片` : undefined"
        :aria-hidden="!alt"
      >{{ glyph }}</span>
    </div>
  </div>
</template>

<style scoped>
.pet-art {
  --art-padding: 9px;
  --art-edge: color-mix(in srgb, var(--art-accent) 13%, #eeeae1);
  position: relative;
  isolation: isolate;
  aspect-ratio: 4 / 3;
  min-width: 0;
  overflow: hidden;
  border-radius: 9px;
  background: radial-gradient(ellipse at 50% 42%, #fffdf9 10%, #f5f0e5 68%, var(--art-edge));
  box-shadow: inset 0 0 0 1px #36261a12;
}

:global(.dark) .pet-art {
  --art-edge: color-mix(in srgb, var(--art-accent) 15%, #d6d2c8);
  background: radial-gradient(ellipse at 50% 42%, #f8f6f0 10%, #eae5d8 68%, var(--art-edge));
}

.pet-art--portrait,
.pet-art--thumbnail {
  aspect-ratio: 1;
}

.pet-art--portrait {
  --art-padding: 13%;
  border-radius: 13px;
}

.pet-art--thumbnail {
  --art-padding: 8px;
  border-radius: 0;
}

.pet-art-viewport {
  position: absolute;
  inset: var(--art-padding);
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
}

.pet-art-viewport--cutout {
  container-type: size;
}

.pet-art .pet-art-image {
  display: block;
  width: 100%;
  height: 100%;
  max-height: 100%;
  object-fit: contain;
  image-rendering: auto;
}

.pet-art-paper {
  mix-blend-mode: multiply;
  filter: contrast(1.09);
}

.pet-art .pet-art-cutout {
  width: min(100cqw, calc(100cqh * var(--image-ratio)));
  height: auto;
  aspect-ratio: var(--image-ratio);
}

.pet-art-glyph {
  display: grid;
  width: 42%;
  max-width: 60px;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--art-accent) 36%, #938671);
  border-radius: 50%;
  color: #5e503b;
  font: 700 22px / 1 var(--field-serif);
}

.pet-art--portrait .pet-art-glyph {
  font-size: 28px;
}
</style>
