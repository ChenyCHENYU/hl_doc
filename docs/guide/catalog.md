---
title: 全部栏目
description: 幻灵宝典目录，按玩法、图鉴、地图、文库与社区查找内容。
aside: false
---

<script setup>
import { siteSections } from "../.vitepress/data/site-catalog";
import SectionDirectory from "../.vitepress/theme/components/SectionDirectory.vue";
</script>

# 全部栏目

按用途浏览，或用[全站搜索](/search/)查宠物名、地图、NPC、物品和攻略原文。

<SectionDirectory :sections="siteSections" />

## 专题索引

- 人物与战斗：[人物称号](/guide/titles)、[自创武功](/guide/wugong)、[投胎红利](/quests/ascend#sec-8)
- 养成与图表：[满属性理论](/advanced/manxing-jianyu)、[玩法图表](/advanced/charts)、[进化幻化公式](/quests/formula)
- 版本与回归：[2025 新宠终极规则](/quests/rules2025)、[回归指引](/quests/return)、[原始资料与收录进度](/guide/archive-index)
