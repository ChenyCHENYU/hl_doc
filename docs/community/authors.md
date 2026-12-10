---
title: 作者与贡献者
description: 幻灵玩家攻略作者、资料提供者与站点贡献者档案。
aside: false
---

<script setup>
import { authors } from "../.vitepress/data/authors";
</script>

# 作者与贡献者

按资料署名记录代表作、专长和可查证的贡献。QQ、所在群和入群链接由本人选择是否公开。

<div class="author-directory">
  <AuthorCard v-for="profile in authors" :id="`author-${profile.key}`" :key="profile.key" :author="profile.key" />
</div>

## 攻略投稿和署名勘误

欢迎补充原文链接或文件出处、希望展示的昵称和代表作。若要补充联系信息或信誉说明，可先在[站点留言板](/community/guestbook)留下投稿意向，等站方确认后再提供拟公开的字段。

<style scoped>
.author-directory { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 286px), 1fr)); gap: 13px; margin-block: 17px 26px; }
.author-directory :deep(.author-card) { margin: 0; height: 100%; }
</style>
