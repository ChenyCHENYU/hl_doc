<script setup lang="ts">
import { withBase } from "vitepress";
import { computed, nextTick, ref, watch } from "vue";
import entries from "../../data/library.json";

const props = defineProps<{ path: string }>();
const groups = new Map<string, typeof entries>();
for (const entry of entries) {
  if (!groups.has(entry.cat)) groups.set(entry.cat, []);
  groups.get(entry.cat)!.push(entry);
}
const slug = computed(() => props.path.split("/").at(-1));
const shelfList = ref<HTMLElement | null>(null);
const current = computed(() => entries.find(entry => entry.slug === slug.value));
const opened = ref("");
const showAll = ref(false);
watch(() => props.path, () => {
  opened.value = current.value?.cat ?? "";
  showAll.value = false;
}, { immediate: true });

const selected = computed(() => groups.get(opened.value) ?? []);
const nearby = computed(() => {
  const index = selected.value.findIndex(entry => entry.slug === slug.value);
  if (showAll.value || index < 0 || selected.value.length <= 5) return selected.value;
  const start = Math.min(Math.max(index - 2, 0), selected.value.length - 5);
  return selected.value.slice(start, start + 5);
});

async function expand() {
  const previous = nearby.value;
  const index = selected.value.indexOf(previous.at(-1)!) + 1;
  showAll.value = true;
  await nextTick();
  const links = shelfList.value?.querySelectorAll<HTMLAnchorElement>("li.library-entry a");
  links?.[index < selected.value.length ? index : 0]?.focus();
}

function toggle(category: string) {
  opened.value = opened.value === category ? "" : category;
  showAll.value = false;
}
</script>

<template>
  <div ref="shelfList" class="library-shelves">
    <div v-for="[category, articles] in groups" :key="category" class="shelf">
      <button type="button" class="shelf-title" :aria-expanded="opened === category" @click="toggle(category)">
        <span>{{ category }}</span><small>{{ articles.length }} 篇</small>
        <span aria-hidden="true" class="chevron">›</span>
      </button>
      <ul v-if="opened === category">
        <li v-for="article in nearby" :key="article.slug" class="library-entry" :class="{ 'is-active': article.slug === slug }">
          <a :aria-current="article.slug === slug ? 'page' : undefined" :href="withBase(`/guide/library/${article.slug}.html`)">{{ article.title }}</a>
        </li>
        <li v-if="nearby.length < articles.length">
          <button class="shelf-more" type="button" @click="expand">展开本类全部 {{ articles.length }} 篇</button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.library-shelves { padding-top: 8px; border-top: 1px solid var(--field-line); }
.shelf-title { display: flex; align-items: center; width: 100%; min-height: 40px; gap: 8px; padding: 6px 9px; text-align: start; font-size: 14px; font-weight: 600; }
.shelf-title small { margin-inline-start: auto; color: var(--field-muted); font-weight: 400; }
.chevron { font-size: 19px; color: var(--field-muted); }
[aria-expanded="true"] .chevron { transform: rotate(90deg); }
.shelf ul { margin: 0 0 8px 9px; padding: 0 0 0 7px; border-inline-start: 1px solid var(--field-line); list-style: none; }
.library-entry a, .shelf-more { display: block; width: 100%; padding: 7px 10px; font-size: 13px; line-height: 1.5; text-align: start; overflow-wrap: anywhere; border-radius: 4px; }
.library-entry a { color: var(--field-muted); }
.library-entry a[aria-current="page"] { box-shadow: inset 2px 0 var(--field-accent); background: var(--vp-c-brand-soft); color: var(--field-accent); font-weight: 650; }
.shelf-more { color: var(--field-accent); }
.library-shelves :is(a, button):hover { color: var(--field-ink); }
.library-shelves :is(a, button):focus-visible { outline: 2px solid var(--field-accent); outline-offset: -2px; }
</style>
