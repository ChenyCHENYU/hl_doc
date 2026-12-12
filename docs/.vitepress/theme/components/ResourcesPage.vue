<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { normalizeLookup, usePageQuery } from "../query-state";
import { assetUrl } from "../assets";
import catalog from "../../data/resource-catalog.json";
import gallery from "../../data/gallery.json";
import skinSamples from "../../data/skin-samples.json";
import { galleryAnchor, resourceAnchor } from "../../data/resource-anchors";
import RetryImage from "./RetryImage.vue";

interface CatalogEntry {
  name: string;
  type: string;
  status: string;
  note: string;
}

interface GalleryItem {
  file: string;
  title: string;
  label: string;
}

const entries = catalog as CatalogEntry[];
const items = gallery as GalleryItem[];

const STATUS_TABS = ["全部", "已上线", "仅编目", "史料收录", "不收录"];
const activeStatus = ref("全部");
const keyword = ref("");
usePageQuery(useRouter(), [activeStatus, keyword], {
  keys: ["status", "q"],
  read(params) {
    const status = params.get("status") ?? "";
    activeStatus.value = STATUS_TABS.includes(status) ? status : "全部";
    keyword.value = params.get("q") ?? "";
  },
  write: () => ({ status: activeStatus.value === "全部" ? null : activeStatus.value, q: keyword.value }),
});
const activeImage = ref(-1);
const lightbox = computed(() => items[activeImage.value]);
const galleryDialog = ref<HTMLDialogElement | null>(null);
const useThumbnails = !import.meta.env.DEV;
const useOriginal = ref(new Set<string>());
const missingImages = ref(new Set<string>());
const loadedImages = ref(new Map<string, string>());
const missingSkins = ref(new Set<string>());
const destinations: Record<string, string> = {
  "幻灵7大宝典/": "/guide/library/",
  "【2026五系图鉴大全】/": "/pets/attributes",
  "天关防御参数.xlsx": "/monsters/defence",
  "重塑宠物价格.xlsx": "/pets/prices",
  "宠物进化表2026.png": "/advanced/charts#evolution-2026",
  "招系数排名.png": "/advanced/charts#skill-coefficients",
  "开荒装备.png": "/advanced/charts#starter-equipment",
  "乾坤五行炉.png / 八卦炉.jpg": "/advanced/charts#qiankun",
  "火任务.jpg": "/quests/fire",
  "水任务、火属性任务、全部飞升、新宠终极规则、公式及回归文稿": "/quests/",
  "进化幻化公式及装备介绍.txt": "/quests/formula",
  "幻灵高清壁纸/": "#resource-gallery",
  "幻灵游侠界面皮肤/": "#skin-samples",
  "四色排骨.png / 女角色.png": "#resource-gallery",
  "手机玩幻灵的方法及回归的切入点.txt": "/quests/return",
};
let galleryTrigger: HTMLElement | null = null;

async function openImage(index: number, event: MouseEvent) {
  if (!galleryDialog.value?.showModal || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  galleryTrigger = event.currentTarget as HTMLElement;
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
  activeImage.value = next;
}

function restoreImage(item: GalleryItem, url: string) {
  loadedImages.value.set(item.file, url);
  missingImages.value.delete(item.file);
}

const matches = computed(() => {
  const terms = normalizeLookup(keyword.value).split(/\s+/).filter(Boolean);
  if (!terms.length) return entries;
  return entries.filter(entry => {
    const text = normalizeLookup([entry.name, entry.note, entry.type, entry.status].join(" "));
    return terms.every(term => text.includes(term));
  });
});
const tabs = computed(() => STATUS_TABS.map(status => ({
  status,
  entries: status === "全部" ? matches.value : matches.value.filter(entry => entry.status === status),
})));
const filtered = computed(() => tabs.value.find(tab => tab.status === activeStatus.value)?.entries ?? []);

function clearFilters() {
  activeStatus.value = "全部";
  keyword.value = "";
}

function src(item: GalleryItem): string {
  return assetUrl(item.file);
}

function thumbnail(item: GalleryItem) {
  return `${src(item)}?x-oss-process=image/resize,w_480/format,webp/quality,q_82`;
}

function thumbnailFailed(item: GalleryItem) {
  if (!useThumbnails || useOriginal.value.has(item.file)) missingImages.value.add(item.file);
  else useOriginal.value.add(item.file);
}

function checkThumbnail(el: unknown, item: GalleryItem) {
  if (el instanceof HTMLImageElement && el.complete && !el.naturalWidth) thumbnailFailed(item);
}
</script>

<template>
  <div class="pc-wrap field-ui resource-library">
    <nav class="res-stats" aria-label="资源库入口">
      <a href="#resource-index"><span>资料编目</span><strong>{{ entries.length }} <small>条</small></strong></a>
      <a href="#resource-gallery"><span>壁纸画廊</span><strong>{{ items.length }} <small>张</small></strong></a>
      <a v-if="skinSamples.length" href="#skin-samples"><span>客户端皮肤</span><strong>{{ skinSamples.length }} <small>套</small></strong></a>
    </nav>

    <h2 id="resource-index" class="gal-title">资料编目</h2>
    <div class="pc-toolbar catalog-tools">
      <div class="pc-tabs" role="group" aria-label="按收录状态筛选">
        <button
          v-for="tab in tabs"
          :key="tab.status"
          type="button"
          class="pc-tab"
          :class="{ active: activeStatus === tab.status }"
          :aria-pressed="activeStatus === tab.status"
          @click="activeStatus = tab.status"
        >
          {{ tab.status }} <span>{{ tab.entries.length }}</span>
        </button>
      </div>
      <input v-model="keyword" class="item-search pc-search" type="search" placeholder="搜索资源名、类别或说明" aria-label="搜索资源名称、类别或说明" />
    </div>
    <div class="catalog-count">
      <span role="status">{{ filtered.length ? `显示 ${filtered.length} 条资料` : "没有匹配的资料，试试其他分类或关键词。" }}</span>
      <button v-if="keyword || activeStatus !== '全部'" type="button" @click="clearFilters">清空筛选</button>
    </div>
    <div v-if="filtered.length" class="lookup-scroll catalog-wrap" role="region" aria-label="资源编目" tabindex="0">
      <table>
        <thead>
          <tr>
            <th scope="col">资源</th>
            <th scope="col">类别</th>
            <th scope="col">状态</th>
            <th scope="col">说明</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in filtered" :id="resourceAnchor(e.name)" :key="e.name">
            <th scope="row" class="pp-name">
              <a v-if="destinations[e.name]" :href="withBase(destinations[e.name])">{{ e.name }}</a>
              <template v-else>{{ e.name }}</template>
            </th>
            <td class="pp-sys">{{ e.type }}</td>
            <td><span class="res-tag" :class="'st-' + e.status">{{ e.status }}</span></td>
            <td class="pp-note">
              <template v-if="e.note.startsWith('见 /museum/ 历史陈列馆')">
                见<a :href="withBase('/museum/')">历史陈列馆</a>{{ e.note.slice('见 /museum/ 历史陈列馆'.length) }}
              </template>
              <template v-else>{{ e.note }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav class="res-jump" aria-label="其他资料入口">
      <a :href="withBase('/guide/archive-index')">资料源索引 →</a>
      <a :href="withBase('/guide/catalog')">全部栏目 →</a>
    </nav>

    <h2 id="resource-gallery" class="gal-title">幻灵画廊</h2>
    <p class="item-count">《幻灵游侠优化资源》中的高清壁纸、玩家制作插画和游戏截图。点击图片可打开原图。</p>
    <div class="gal-grid">
      <figure v-for="(g, index) in items" :id="galleryAnchor(g.file)" :key="g.file" class="gal-item">
        <a class="gal-frame" :href="src(g)" target="_blank" rel="noopener" :aria-label="`查看大图：${g.label}`" aria-haspopup="dialog" @click="openImage(index, $event)">
          <picture v-if="!missingImages.has(g.file)">
            <source v-if="useThumbnails && !useOriginal.has(g.file)" type="image/webp" :srcset="thumbnail(g)" />
            <img :ref="el => checkThumbnail(el, g)" :src="loadedImages.get(g.file) || src(g)" alt="" loading="lazy" decoding="async" @error="thumbnailFailed(g)" />
          </picture>
          <span v-else class="gal-unavailable">图片加载失败，点此重试</span>
        </a>
        <figcaption>{{ g.label }}</figcaption>
      </figure>
    </div>

    <section v-if="skinSamples.length" class="skin-samples">
      <h2 id="skin-samples" class="gal-title">客户端皮肤样本</h2>
      <p class="item-count">对照 {{ skinSamples.length }} 套经典皮肤的原始聊天按钮纹样。</p>
      <ul>
        <li v-for="sample in skinSamples" :key="sample.name" :id="`skin-${sample.name}`">
          <img v-if="!missingSkins.has(sample.file)" :src="assetUrl(sample.file)" alt="" loading="lazy" width="30" height="30" @error="missingSkins.add(sample.file)" />
          <span v-else class="skin-unavailable" role="img" aria-label="皮肤预览暂不可用">—</span>
          <span>{{ sample.name }}</span>
        </li>
      </ul>
    </section>

    <dialog ref="galleryDialog" class="gallery-dialog" :aria-labelledby="lightbox ? 'gallery-title' : undefined" @close="afterClose" @click.self="galleryDialog?.close()" @keydown.left.prevent="moveImage(-1)" @keydown.right.prevent="moveImage(1)">
      <div v-if="lightbox" class="gallery-dialog-inner">
        <header><h2 id="gallery-title" class="ignore-header">{{ lightbox.label }}</h2><button autofocus type="button" @click="galleryDialog?.close()">关闭</button></header>
        <RetryImage
          :key="lightbox.file"
          :src="loadedImages.get(lightbox.file) || src(lightbox)"
          :alt="lightbox.label"
          @loaded="restoreImage(lightbox, $event)"
        />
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
.resource-library { container-type: inline-size; }
.skin-samples ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; padding: 0; list-style: none; }
.skin-samples ul li { display: flex; align-items: center; gap: 9px; margin: 0; padding: 7px 10px; border: 1px solid var(--field-line); border-radius: 7px; background: var(--field-bg); overflow-wrap: anywhere; }
.skin-samples li img { flex: none; margin: 0; border-radius: 4px; object-fit: contain; }
.skin-unavailable { display: grid; width: 30px; height: 30px; flex: none; place-items: center; color: var(--field-muted); }
.lookup-scroll tr[id], .gal-item[id], .skin-samples li[id] { scroll-margin-top: calc(var(--vp-nav-height, 64px) + 46px); }
.gal-item:target, .skin-samples li:target { outline: 2px solid var(--field-accent); outline-offset: 3px; }
.res-stats {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: clamp(6px, 1.3cqw, 14px);
}
.res-stats a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 15px 18px;
  border: 1px solid var(--field-line);
  border-radius: 10px;
  background: var(--field-paper);
  text-decoration: none;
  color: var(--field-ink);
  font-size: 15px;
  font-weight: 650;
}
.res-stats a:hover { border-color: var(--field-accent); background: var(--field-tint); }
.res-stats a strong { font-size: 23px; line-height: 1.2; color: var(--field-accent); font-variant-numeric: tabular-nums; }
.res-stats small { font-size: 13px; font-weight: 500; color: var(--field-muted); }
.res-jump { display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 14px; margin-top: 15px; }
.catalog-tools { align-items: center; margin-bottom: 0; }
.catalog-tools .pc-search { flex: 1 1 235px; max-width: 30rem; min-height: 44px; padding-block: 7px; }
.catalog-tools .pc-tab { padding-inline: 13px; border-radius: 8px; }
.catalog-tools .pc-tab span { margin-inline-start: 3px; font-variant-numeric: tabular-nums; font-weight: 450; }
.catalog-count { display: flex; align-items: center; gap: 5px 12px; min-height: 44px; margin-block: 4px; font-size: 14px; line-height: 1.55; color: var(--field-muted); }
.catalog-count button { flex: none; min-height: 40px; color: var(--field-accent); }
.catalog-wrap { border-radius: 10px; border: 1px solid var(--field-line); }
.catalog-wrap table { table-layout: fixed; font-size: 14px; line-height: 1.65; }
.catalog-wrap table :is(th, td) { text-align: start; padding: 12px 14px; border: 0; white-space: normal; overflow-wrap: anywhere; }
.catalog-wrap table thead th { color: var(--field-muted); background: var(--field-tint); }
.catalog-wrap thead th:first-child { width: 32%; }
.catalog-wrap thead th:nth-child(2) { width: 8em; }
.catalog-wrap thead th:nth-child(3) { width: 8em; }
.catalog-wrap tbody tr { border: 0; border-top: 1px solid var(--field-line); background: var(--field-paper); }
.catalog-wrap tbody tr:nth-child(even) { background: var(--field-bg); }
.catalog-wrap table tbody th { background: transparent; color: var(--field-ink); font-size: 15px; }
.catalog-wrap .pp-note, .catalog-wrap .pp-sys { color: var(--field-muted); }
.catalog-wrap a { color: var(--field-accent); text-underline-offset: 3px; }
.catalog-wrap tbody tr:target { box-shadow: inset 3px 0 var(--field-accent); background: var(--field-tint); }
@container (max-width: 730px) {
  .res-stats a { flex-direction: column; padding: 12px 4px; line-height: 1.4; font-size: 14px; }
  .catalog-tools { flex-direction: column; align-items: stretch; gap: 10px; }
  .catalog-tools .pc-search { flex: auto; max-width: none; font-size: 16px; }
  .catalog-tools .pc-tabs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; }
  .catalog-tools .pc-tab { display: grid; justify-items: center; align-content: center; padding: 6px 1px; font-size: 12px; line-height: 1.55; min-height: 48px; white-space: nowrap; }
  .catalog-tools .pc-tab span { margin: 0; font-size: 15px; }
  .catalog-wrap { border: 0; }
  .resource-library .lookup-scroll.catalog-wrap > table, .catalog-wrap tbody { display: block; }
  .catalog-wrap thead { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
  .catalog-wrap tbody tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 5px 12px;
    border: 1px solid var(--field-line);
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 9px;
  }
  .catalog-wrap table tbody :is(th, td) { padding: 0; }
  .catalog-wrap .pp-name, .catalog-wrap .pp-note { grid-column: 1 / -1; }
  .catalog-wrap .pp-sys { font-size: 13px; }
  .catalog-wrap .pp-note { padding-top: 4px; }
}

.res-tag {
  font-size: 12px;
  border-radius: 999px;
  padding: 1px 10px;
  border: 1px solid;
  white-space: nowrap;
}

.res-tag.st-已上线 {
  color: var(--field-wood);
  border-color: rgba(102, 190, 151, 0.36);
  background: rgba(102, 190, 151, 0.08);
}

.res-tag.st-史料收录 {
  color: #b0d5f1;
  border-color: rgba(125, 182, 233, 0.4);
  background: rgba(125, 182, 233, 0.08);
}

.res-tag.st-仅编目 {
  color: var(--field-accent);
  border-color: rgba(184, 134, 11, 0.4);
  background: rgba(184, 134, 11, 0.08);
}

.res-tag.st-不收录 {
  color: var(--vp-c-text-3);
  border-color: var(--vp-c-divider);
}

.resource-library .gal-title {
  margin: 30px 0 8px;
  font: 700 clamp(20px, 3cqw, 26px)/1.35 var(--field-serif);
  color: var(--field-ink);
  border-top: 0;
  padding-top: 0;
}
.resource-library .item-count {
  margin: 0 0 14px;
  color: var(--field-muted);
  font-size: 14px;
  line-height: 1.65;
}

.gal-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 135px), 1fr));
  gap: 12px;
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
  text-decoration: none;
  transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s;
}

.gal-item:hover .gal-frame {
  border-color: rgba(184, 134, 11, 0.45);
  transform: translateY(-3px);
  box-shadow: 0 10px 26px rgba(184, 134, 11, 0.14);
}

.gal-frame picture, .gal-frame img {
  display: block;
  margin: 0;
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
  color: var(--field-muted);
  overflow-wrap: anywhere;
}

@media (min-width: 720px) {
  .gal-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr)); }
}

.gallery-dialog { position: fixed; inset: 0; margin: auto; width: min(940px, 100% - 24px); max-height: 90dvh; overflow: auto; color: var(--field-ink); background: var(--field-paper); border-radius: 14px; border: 1px solid var(--field-line); padding: 0; }
.gallery-dialog::backdrop { background: rgb(10 16 13 / 75%); }
.gallery-dialog-inner { padding: 12px; }
.gallery-dialog header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.gallery-dialog header h2 { font-size: 17px; border: 0; margin: 0; padding: 0; }
.gallery-dialog header button { min-height: 44px; flex: none; padding: 0 10px; border-radius: 6px; background: var(--field-tint); }
.gallery-dialog :deep(img) { display: block; margin: auto; max-height: 67dvh; width: auto; object-fit: contain; }
.gallery-pagination { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 9px; }
.gallery-pagination button { border: 1px solid var(--field-line); border-radius: 7px; min-height: 44px; padding-inline: 9px; }
.gallery-pagination button:disabled { opacity: .45; }
.gallery-pagination span { font-size: 13px; color: var(--field-muted); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .gal-frame { transition: none; } }
:global(html:has(.gallery-dialog[open])) { overflow: hidden; }
</style>
