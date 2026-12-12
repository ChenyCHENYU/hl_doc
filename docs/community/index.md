---
title: 玩家社区
description: 查商人主页和玩家交流群，读玩家故事、作者介绍和代表作，整理资料勘误。
aside: false
---

<script setup>
import { withBase } from "vitepress";
import SectionDirectory from "../.vitepress/theme/components/SectionDirectory.vue";
import { siteSections } from "../.vitepress/data/site-catalog";
import { directory, merchantPath, groupPath } from "../.vitepress/data/directory";
import { authors } from "../.vitepress/data/authors";
import DirectoryCard from "../.vitepress/theme/components/DirectoryCard.vue";
const community = siteSections.find(section => section.key === "community");
const sections = [{ ...community, title: "更多社区栏目", description: "", entries: community.entries.filter(entry =>
  !["/community/", "/market/", "/community/groups", "/community/authors"].includes(entry.link)) }];
const merchant = directory.merchants[0];
const group = directory.groups.find(entry => entry.tier !== merchant?.tier) ?? directory.groups[0];
</script>

# 玩家社区

<div class="community-hub field-ui vp-raw">
  <div class="hub-pair">
    <section>
      <h2><a :href="withBase('/market/')">商人名录 <span>浏览全部 →</span></a></h2>
      <DirectoryCard v-if="merchant" nested :title="merchant.nickname" :href="withBase(merchantPath(merchant.id))" :tags="merchant.specialties"
        :scope="merchant.servers.join(' · ')" :tier="merchant.tier" :demo="directory.demo" :mascot="merchant.mascot">
        <p>{{ merchant.profile }}</p>
        <template #footer>
          <a :href="withBase('/market/?tab=listings')">寄售清单</a>
          <a :href="withBase(merchantPath(merchant.id))">查看商人主页 →</a>
        </template>
      </DirectoryCard>
      <p v-else>尚无公开档案。<a :href="withBase('/market/#寄售与入驻')">查看入驻说明</a></p>
    </section>
    <section>
      <h2><a :href="withBase('/community/groups')">玩家交流群 <span>浏览全部 →</span></a></h2>
      <DirectoryCard v-if="group" nested :title="group.name" :href="withBase(groupPath(group.id))" :tags="group.topics" :scope="group.servers.join(' · ')"
        :tier="group.tier" :demo="directory.demo" :mascot="group.mascot">
        <p>{{ group.intro }}</p>
        <template #footer>
          <span>{{ group.activity }}</span>
          <a :href="withBase(groupPath(group.id))">活动与群规 →</a>
        </template>
      </DirectoryCard>
      <p v-else>尚无公开群资料。<a :href="withBase('/community/groups')">查看收录说明</a></p>
    </section>
  </div>
  <nav class="hub-authors" aria-label="查找资料作者">
    <a :href="withBase('/community/authors')">作者与贡献者 →</a>
    <a v-for="author in authors" :key="author.key" :href="withBase('/community/authors#author-' + author.key)">{{ author.name }}</a>
  </nav>
</div>

<SectionDirectory :sections="sections" />

<style scoped>
.hub-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; }
.hub-pair section { min-width: 0; display: flex; flex-direction: column; }
.hub-pair :deep(.guild-card) { flex: 1; }
.hub-pair section > h2 { margin: 4px 0 14px; border: 0; padding: 0; font: 700 23px/1.4 var(--field-serif); }
.hub-pair section > h2 a { color: var(--field-ink); display: flex; align-items: center; justify-content: space-between; font-weight: 700; text-decoration: none; }
.hub-pair section > h2 span { color: var(--field-accent); font: 500 14px var(--vp-font-family-base); }
.hub-authors { display: flex; align-items: center; gap: 2px 21px; flex-wrap: wrap; padding: 12px 0; margin: 24px 0; border-block: 1px solid var(--field-line); }
.hub-authors a { color: var(--field-muted); text-decoration: none; font-size: 15px; line-height: 2.4; }
.hub-authors a:first-child, .hub-authors a:hover { color: var(--field-accent); }
@media(max-width: 730px) {
  .hub-pair { grid-template-columns: minmax(0,1fr); }
  .hub-authors a:first-child { width: 100%; }
}
</style>
