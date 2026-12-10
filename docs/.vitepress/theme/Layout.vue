<script setup lang="ts">
import DefaultTheme from "vitepress/theme";
import { useData, useRouter } from "vitepress";
import { computed, onMounted, ref } from "vue";
import ReadingProgress from "./components/ReadingProgress.vue";
import NotFound from "./components/NotFound.vue";
import NavbarSearch from "./components/NavbarSearch.vue";
import QuestReturn from "./components/QuestReturn.vue";
import { siteSections } from "../data/site-catalog";
import { authorByKey } from "../data/authors";
import { feedbackLink } from "./feedback-reference";

const { Layout } = DefaultTheme;
const router = useRouter();
const { frontmatter, page } = useData();
const mounted = ref(false);
onMounted(() => { mounted.value = true; });
const routePath = computed(() => router.route.path.replace(/\.html$/, "").replace(/\/$/, "") || "/");
const discussionRoutes = /^\/(guide\/(library\/(lib|bd)-[^/]+|topics\/[^/]+|cards\/[^/]+|titles|wugong)|quests\/[^/]+|advanced\/(manxing-[^/]+|charts|tips)|museum|pets\/\d+)$/;
const showComments = computed(() => routePath.value !== "/community/guestbook" &&
  (frontmatter.value.comments ?? discussionRoutes.test(routePath.value)));
const reportHref = computed(() => feedbackLink(routePath.value, mounted.value ? router.route.hash : ""));
const authors = computed(() => Array.isArray(frontmatter.value.authors)
  ? [...new Set<string>(frontmatter.value.authors)].filter(key => Object.hasOwn(authorByKey, key))
  : []);

const sectionHome = computed(() => {
  const path = routePath.value;
  const section = siteSections.find(entry => new RegExp(entry.activeMatch).test(path));
  const parent = ["/guide/library", "/advanced", "/items"].find(prefix =>
    path === prefix || path.startsWith(prefix + "/"));
  return (parent ? section?.entries.find(entry => entry.link === parent + "/") : undefined) ?? section?.entries[0];
});
const contentMode = computed(() => {
  const path = routePath.value;
  if (/^\/(pets(\/(prices|evolutions))?|items(\/shops)?|maps\/atlas|monsters|resources|heroes|guide\/library|market|search)$/.test(path)) return "wide";
  if (/^\/(quests\/.+|advanced\/manxing-.+|guide\/(library|topics)\/.+|pets\/\d+|maps|about|community\/guestbook)$/.test(path)) return "reading";
  return "catalog";
});
</script>

<template>
  <ReadingProgress :enabled="discussionRoutes.test(routePath)" />
  <div class="wiki-frame" :data-content-mode="contentMode">
    <Layout>
      <template #not-found>
        <NotFound />
      </template>
      <template #nav-bar-content-before>
        <NavbarSearch />
      </template>
      <template #doc-before>
        <nav v-if="routePath !== '/'" class="wiki-breadcrumb" aria-label="页面位置">
          <a href="/">首页</a>
          <template v-if="sectionHome && routePath !== sectionHome.link.replace(/\/$/, '')">
            <span aria-hidden="true">/</span>
            <a :href="sectionHome.link">{{ sectionHome.title }}</a>
          </template>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ page.title }}</span>
          <a v-if="reportHref" class="wiki-report" :href="reportHref">反馈资料错误</a>
        </nav>
        <QuestReturn v-if="routePath !== '/'" />
      </template>
      <template #doc-after>
        <AuthorCard v-for="author in authors" :key="author" :author="author" compact />
        <CommentBox v-if="showComments" :key="routePath" />
      </template>
    </Layout>
  </div>
</template>

<style scoped>
.wiki-breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 3px 8px;
  margin-block-end: 13px;
  font-size: 12px;
  color: var(--field-muted);
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.wiki-breadcrumb a { color: var(--field-accent); }
.wiki-breadcrumb a:hover { text-decoration: underline; }
.wiki-report { margin-inline-start: auto; }
</style>
