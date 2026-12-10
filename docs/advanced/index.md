---
title: 养成进阶
description: 满属性理论与实操、五行锻造、幻化成长、玩法图表和进阶技巧。
aside: false
---

<script setup>
import SectionDirectory from "../.vitepress/theme/components/SectionDirectory.vue";
import PetGrowthCalculator from "../.vitepress/theme/components/PetGrowthCalculator.vue";

const sections = [
  {
    key: "build", title: "满属性打造",
    description: "先了解代数和成长规则，再按宠型对照案例。",
    entries: [
      { title: "理论基础 · 剑雨", link: "/advanced/manxing-jianyu", description: "宠物代数、幻化副宠、三围比例和成长控制" },
      { title: "云狐实操 · 恨天提供素材", link: "/advanced/manxing-yunhu", description: "1550 后减属性、幻化固定三围，附原文配图位置" },
      { title: "AD 攻防宠实操", link: "/advanced/manxing-ad", description: "38/31/31 三围、内带制作与减属性阈值" },
    ],
  },
  {
    key: "tools", title: "配方和速查",
    entries: [
      { title: "成长手工对照", link: "#pet-growth-calculator", description: "按剑雨历史公式手工输入三围，计算平均成长与自选对照差值" },
      { title: "玩法图表", link: "/advanced/charts", description: "五行相生相克、锻造位置和宠物进化图" },
      { title: "进化幻化公式", link: "/quests/formula", description: "成长计算、进化幻化与装备规则" },
      { title: "小技巧", link: "/advanced/tips", description: "游戏名称竖排等操作技巧" },
      { title: "自创武功", link: "/guide/wugong", description: "创招条件、招式系数和提升方法" },
    ],
  },
];
</script>

# 养成进阶

<SectionDirectory :sections="sections" />

## 成长手工对照 {#pet-growth-calculator}

<PetGrowthCalculator />
