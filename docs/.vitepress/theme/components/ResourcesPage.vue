<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { assetUrl } from "../assets";
import catalog from "../../data/resource-catalog.json";
import gallery from "../../data/gallery.json";
import { galleryAnchor, resourceAnchor } from "../../data/resource-anchors";

interface CatalogEntry {
  name: string;
  type: string;
  status: string;
  note: string;
}

interface GalleryItem {
  file: string;
  title: string;
}

const entries = catalog as CatalogEntry[];
const items = gallery as GalleryItem[];

const STATUS_TABS = ["全部", "已上线", "仅编目", "史料收录", "不收录"];
const activeStatus = ref("全部");
const keyword = ref("");
const activeImage = ref(-1);
const lightbox = computed(() => items[activeImage.value]);
const galleryDialog = ref<HTMLDialogElement | null>(null);
const galleryError = ref(false);
const missingImages = ref(new Set<string>());
let galleryTrigger: HTMLElement | null = null;

async function openImage(index: number, event: MouseEvent) {
  galleryTrigger = event.currentTarget as HTMLElement;
  galleryError.value = false;
  activeImage.value = index;
  await nextTick();
  galleryDialog.value?.showModal();
}
function afterClose() {
  activeImage.value = -1;
  galleryTrigger?.focus({ preventScroll: true });
  galleryTrigger = null;
}

function moveImage(offset: number) {
  const next = activeImage.value + offset;
  if (next < 0 || next >= items.length) return;
  galleryError.value = false;
  activeImage.value = next;
}

const filtered = computed(() => {
  const k = keyword.value.trim().normalize("NFKC").toLowerCase();
  return entries.filter((e) => {
    if (activeStatus.value !== "全部" && e.status !== activeStatus.value) return false;
    if (!k) return true;
    return [e.name, e.note, e.type].some(value => value.normalize("NFKC").toLowerCase().includes(k));
  });
});

const onlineCount = entries.filter((e) => e.status === "已上线").length;
const catalogOnlyCount = entries.filter((e) => e.status === "仅编目").length;
const excludedCount = entries.filter((e) => e.status === "不收录").length;

function src(item: GalleryItem): string {
  return assetUrl(item.file);
}

</script>

<template>
  <div class="pc-wrap field-ui">
    <dl class="res-stats">
      <div><dt>编目条目</dt><dd>{{ entries.length }}</dd></div>
      <div><dt>已上线</dt><dd>{{ onlineCount }}</dd></div>
      <div><dt>仅编目</dt><dd>{{ catalogOnlyCount }}</dd></div>
      <div><dt>不收录</dt><dd>{{ excludedCount }}</dd></div>
      <div><dt>画廊图片</dt><dd>{{ items.length }}</dd></div>
    </dl>
    <nav class="res-jump" aria-label="资源库入口">
      <a href="#resource-index">查看资料编目</a>
      <a href="#resource-gallery">查看壁纸画廊</a>
      <a href="/guide/archive-index">资料源索引</a>
      <a href="/guide/catalog">全部栏目</a>
    </nav>

    <h2 id="resource-index" class="gal-title">资料编目</h2>
    <div class="pc-toolbar">
      <div class="pc-tabs">
        <button
          v-for="s in STATUS_TABS"
          :key="s"
          class="pc-tab"
          :class="{ active: activeStatus === s }"
          :aria-pressed="activeStatus === s"
          @click="activeStatus = s"
        >
          {{ s }}
        </button>
      </div>
      <input v-model="keyword" class="item-search pc-search" type="search" placeholder="搜索资源名 / 说明" aria-label="搜索资源名称或说明" />
    </div>

    <div v-if="filtered.length" class="lookup-scroll" role="region" aria-label="资源编目" tabindex="0">
    <table>
      <thead>
        <tr>
          <th>资源</th>
          <th>类别</th>
          <th>状态</th>
          <th>说明</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="e in filtered" :id="resourceAnchor(e.name)" :key="e.name">
          <td class="pp-name">{{ e.name }}</td>
          <td class="pp-sys">{{ e.type }}</td>
          <td>
            <span class="res-tag" :class="'st-' + e.status">{{ e.status }}</span>
          </td>
          <td>{{ e.note }}</td>
        </tr>
      </tbody>
    </table>
    </div>
    <p v-else role="status">这个分类没有匹配的资源。</p>

    <h2 id="resource-gallery" class="gal-title">幻灵画廊 · 高清壁纸</h2>
    <p class="item-count">来自《▲幻灵游侠优化资源▲》壁纸包，点击看大图；正式环境经 OSS 分发。</p>
    <div class="gal-grid">
      <figure v-for="(g, index) in items" :id="galleryAnchor(g.file)" :key="g.file" class="gal-item">
        <button class="gal-frame" type="button" :aria-label="`查看大图：${g.title}`" aria-haspopup="dialog" @click="openImage(index, $event)">
          <img v-if="!missingImages.has(g.file)" :src="src(g)" alt="" loading="lazy" decoding="async" @error="missingImages.add(g.file)" />
          <span v-else class="gal-unavailable">暂缺原图</span>
        </button>
        <figcaption>{{ g.title }}</figcaption>
      </figure>
    </div>

    <dialog ref="galleryDialog" class="gallery-dialog" aria-labelledby="gallery-title" @close="afterClose" @click.self="galleryDialog?.close()" @keydown.left.prevent="moveImage(-1)" @keydown.right.prevent="moveImage(1)">
      <div v-if="lightbox" class="gallery-dialog-inner">
        <header><h2 id="gallery-title">{{ lightbox.title }}</h2><button autofocus type="button" @click="galleryDialog?.close()">关闭</button></header>
        <img v-if="!galleryError" :key="lightbox.file" :src="src(lightbox)" :alt="lightbox.title" @error="galleryError = true" />
        <p v-else>这张图暂时无法加载。</p>
        <footer class="gallery-pagination">
          <button type="button" :disabled="activeImage === 0" @click="moveImage(-1)">上一张</button>
          <span aria-live="polite">{{ activeImage + 1 }} / {{ items.length }}</span>
          <button type="button" :disabled="activeImage === items.length - 1" @click="moveImage(1)">下一张</button>
        </footer>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.lookup-scroll tr[id], .gal-item[id] { scroll-margin-top: calc(var(--vp-nav-height, 64px) + 16px); }
.lookup-scroll tr:target { background: var(--field-tint); }
.gal-item:target { outline: 2px solid var(--field-accent); outline-offset: 3px; }
.res-stats {
  margin: 0 0 22px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 92px), 1fr));
  gap: 9px;
}
.res-stats > div { border: 1px solid var(--field-line); border-radius: 8px; background: var(--field-bg); padding: 8px 11px; }
.res-stats dt { color: var(--field-muted); font-size: 12px; }
.res-stats dd { margin: 0; color: var(--field-ink); font-size: 20px; font-weight: 720; }
.res-jump { display: flex; flex-wrap: wrap; gap: 8px 15px; }

.res-tag {
  font-size: 12px;
  border-radius: 999px;
  padding: 1px 10px;
  border: 1px solid;
  white-space: nowrap;
}

.res-tag.st-已上线 {
  color: #2e7d32;
  border-color: rgba(46, 125, 50, 0.4);
  background: rgba(46, 125, 50, 0.1);
}

.dark .res-tag.st-已上线 {
  color: #7bd47f;
}

.res-tag.st-仅编目 {
  color: #9a7410;
  border-color: rgba(184, 134, 11, 0.4);
  background: rgba(184, 134, 11, 0.08);
}

.res-tag.st-不收录 {
  color: var(--vp-c-text-3);
  border-color: var(--vp-c-divider);
}

.gal-title {
  margin: 34px 0 4px;
  font-size: 22px;
  font-weight: 700;
}

.gal-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr));
  gap: 14px;
  margin: 16px 0 28px;
}

.gal-item {
  margin: 0;
  cursor: zoom-in;
}

.gal-frame {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  aspect-ratio: 16 / 10;
  width: 100%;
  cursor: zoom-in;
  background: var(--vp-c-bg-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s;
}

.gal-item:hover .gal-frame {
  border-color: rgba(184, 134, 11, 0.45);
  transform: translateY(-3px);
  box-shadow: 0 10px 26px rgba(184, 134, 11, 0.14);
}

.gal-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gal-unavailable {
  font-size: 12px;
  color: var(--vp-c-text-3);
}

figcaption {
  margin-top: 8px;
  text-align: center;
  font-size: 12.5px;
  color: var(--vp-c-text-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gallery-dialog { position: fixed; inset: 0; margin: auto; width: min(940px, 100% - 24px); max-height: 90dvh; overflow: auto; color: var(--field-ink); background: var(--field-paper); border-radius: 14px; border: 1px solid var(--field-line); padding: 0; }
.gallery-dialog::backdrop { background: rgb(10 16 13 / 75%); }
.gallery-dialog-inner { padding: 12px; }
.gallery-dialog header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.gallery-dialog header h2 { font-size: 17px; border: 0; margin: 0; padding: 0; }
.gallery-dialog header button { min-height: 36px; padding: 0 10px; border-radius: 6px; background: var(--field-tint); }
.gallery-dialog img { display: block; margin: auto; max-height: 67dvh; width: auto; object-fit: contain; }
.gallery-pagination { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 9px; }
.gallery-pagination button { border: 1px solid var(--field-line); border-radius: 7px; min-height: 36px; padding-inline: 9px; }
.gallery-pagination button:disabled { opacity: .45; }
.gallery-pagination span { font-size: 13px; color: var(--field-muted); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .gal-frame { transition: none; } }
:global(html:has(.gallery-dialog[open])) { overflow: hidden; }
</style>
