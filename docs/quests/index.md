---
title: 任务攻略
description: 木、水、火属性任务、仙魔飞升、投胎、宠物规则及回归指引。
aside: false
---

<script setup>
import SectionDirectory from "../.vitepress/theme/components/SectionDirectory.vue";

const sections = [
  {
    key: "progress", title: "属性任务与飞升",
    description: "先看人物和出征宠门槛，再按坐标找 NPC、准备任务物品。",
    entries: [
      { title: "仙魔飞升指南", link: "/quests/ascension", description: "从凡人到五转，分仙魔两道核对条件" },
      { title: "火属性任务", link: "/quests/fire", description: "备料、限时事项和火行令清单，可勾选进度" },
      { title: "水属性任务", link: "/quests/water", description: "水行令、苦行龟、毒药与兽玉" },
      { title: "木属性任务", link: "/quests/wood", description: "逐步查神木令 1–18、坐标和仙木令分支" },
    ],
  },
  {
    key: "version", title: "规则、回归与旧攻略",
    entries: [
      { title: "旧版飞升与投胎", link: "/quests/ascend", description: "保留旧流程、职业选择、红利公式和版本勘误" },
      { title: "2025 新宠终极规则", link: "/quests/rules2025", description: "对照 2025 玩家笔记中的四代成长、重塑范围与超限记录" },
      { title: "进化幻化公式", link: "/quests/formula", description: "对照宠物进化、幻化和装备条件" },
      { title: "老玩家回归", link: "/quests/return", description: "查官方客户端更新安排与回归后的资料入口" },
    ],
  },
];
</script>

# 任务攻略

<SectionDirectory :sections="sections" />
