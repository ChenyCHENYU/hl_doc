---
title: 玩家社区
description: 幻灵宝典的留言板、作者档案、玩家风采与宠物寄售。
aside: false
---

<script setup>
import SectionDirectory from "../.vitepress/theme/components/SectionDirectory.vue";
import { siteSections } from "../.vitepress/data/site-catalog";

const community = siteSections.find(section => section.key === "community");
const sections = [{ ...community, title: "社区栏目", description: "", entries: community.entries.filter(entry => entry.link !== "/community/") }];
</script>

# 玩家社区

攻略有出入，或手上有更完整的图表和实测记录，可以到留言板补充来源、区服和版本。文章下方也可以直接讨论该篇内容。

<SectionDirectory :sections="sections" />
