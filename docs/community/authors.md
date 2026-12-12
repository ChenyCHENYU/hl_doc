---
title: 作者与贡献者
description: 幻灵玩家攻略作者、资料提供者与站点贡献者档案。
aside: false
---

<script setup>
import { authors } from "../.vitepress/data/authors";
</script>

# 作者与贡献者

按资料署名查找代表作和专长。联系信息经本人同意后展示。

<div class="author-directory">
  <AuthorCard v-for="profile in authors" :id="`author-${profile.key}`" :key="profile.key" :author="profile.key" />
</div>

## 攻略投稿和署名勘误

请备好原文链接或文件出处、署名和代表作。更正旧稿时，可先在[留言板](/community/guestbook)复制勘误模板，注明有误的条目和正确写法。

<style scoped>
.author-directory { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 286px), 1fr)); gap: 13px; margin-block: 17px 26px; }
.author-directory :deep(.author-card) { display: flex; flex-direction: column; margin: 0; height: 100%; }
</style>
