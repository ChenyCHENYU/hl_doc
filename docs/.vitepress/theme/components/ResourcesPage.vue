<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { usePageQuery } from "../query-state";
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
      <a v-if="skinSamples.length" href="#skin-samples">查看客户端皮肤</a>
      <a :href="withBase('/guide/archive-index')">资料源索引</a>
      <a :href="withBase('/guide/catalog')">全部栏目</a>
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
          <td class="pp-name"><a v-if="destinations[e.name]" :href="withBase(destinations[e.name])">{{ e.name }}</a><template v-else>{{ e.name }}</template></td>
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

    <h2 id="resource-gallery" class="gal-title">幻灵画廊</h2>
    <p class="item-count">《幻灵游侠优化资源》中的高清壁纸、玩家制作插画和游戏截图。点击图片可打开原图。</p>
    <div class="gal-grid">
      <figure v-for="(g, index) in items" :id="galleryAnchor(g.file)" :key="g.file" class="gal-item">
        <a class="gal-frame" :href="src(g)" target="_blank" rel="noopener" :aria-label="`查看大图：${g.label}`" aria-haspopup="dialog" @click="openImage(index, $event)">
          <img v-if="!missingImages.has(g.file)" :src="loadedImages.get(g.file) || src(g)" alt="" loading="lazy" decoding="async" @error="missingImages.add(g.file)" />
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
.skin-samples ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; padding: 0; list-style: none; }
.skin-samples li { display: flex; align-items: center; gap: 9px; margin: 0; padding: 7px 10px; border: 1px solid var(--field-line); border-radius: 7px; background: var(--field-bg); }
.skin-samples li img { flex: none; border-radius: 4px; object-fit: contain; }
.skin-unavailable { display: grid; width: 30px; height: 30px; flex: none; place-items: center; color: var(--field-muted); }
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
  color: var(--field-accent);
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
.gallery-dialog header button { min-height: 36px; padding: 0 10px; border-radius: 6px; background: var(--field-tint); }
.gallery-dialog :deep(img) { display: block; margin: auto; max-height: 67dvh; width: auto; object-fit: contain; }
.gallery-pagination { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 9px; }
.gallery-pagination button { border: 1px solid var(--field-line); border-radius: 7px; min-height: 36px; padding-inline: 9px; }
.gallery-pagination button:disabled { opacity: .45; }
.gallery-pagination span { font-size: 13px; color: var(--field-muted); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .gal-frame { transition: none; } }
:global(html:has(.gallery-dialog[open])) { overflow: hidden; }
</style>
