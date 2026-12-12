---
title: 木属性任务
description: 查神木令 1–18 的 NPC、坐标、交付物和仙木令分支。
outline: 2
---

<script setup>
import { withBase } from "vitepress";
import { ref } from "vue";
import { woodStages } from "../.vitepress/data/wood-quest";
import { questReference } from "../.vitepress/data/quest-references";
import CopyField from "../.vitepress/theme/components/CopyField.vue";
import PetQuickView from "../.vitepress/theme/components/PetQuickView.vue";

const petPreview = ref(null);
const petIds = woodStages.map(step => step.pet);
const petHref = (id, anchor) => questReference(`/pets/${id}`, {}, "wood", anchor);
</script>

# 木属性任务

先到名剑山庄正院找**青灵老人（58,34）**，再按顺序收集神木令 1–18。本页依据[文库原稿](/guide/library/bd-157)整理，坐标和交付条件请与游戏内任务提示核对。

<nav class="wood-jump" aria-label="按神木令跳转">
  <a v-for="step in woodStages" :key="step.n" :href="`#wood-step-${step.n}`" :aria-label="`神木令 ${step.n} · ${step.npc}`">{{ step.n }}</a>
  <a href="#wood-ending">仙木令</a>
</nav>

<section v-for="start in [1, 7, 13]" :key="start" :aria-labelledby="`wood-steps-${start}-${start + 5}`">
  <h2 :id="`wood-steps-${start}-${start + 5}`">神木令 {{ start }}–{{ start + 5 }}</h2>
  <section v-for="step in woodStages.slice(start - 1, start + 5)" :key="step.n" class="wood-step">
    <h3 :id="`wood-step-${step.n}`">神木令 {{ step.n }} · <a :href="withBase(petHref(step.pet, `wood-step-${step.n}`))" class="vp-raw" aria-haspopup="dialog" @click="petPreview?.openFromLink($event, step.pet)">{{ step.npc }}</a></h3>
    <p class="wood-place">{{ step.place.split('（')[0] }} <CopyField :value="step.place.split('（')[1].slice(0, -1)" /></p>
    <p>{{ step.task }}</p>
  </section>
</section>

## 仙木令与剧情分支 {#wood-ending}

收集完神木令 18 后，回名剑山庄正院找青灵老人。原稿记载，答题结果决定获得通灵宝玉或冥灵宝玉。

| 分支 | 路线 | 原稿记载的结果 |
| --- | --- | --- |
| 通灵 | 囚塔二层找<a :href="withBase(petHref(80, 'wood-ending'))">至尊草</a>（16,6），持金箍棒找仙客厅轩辕天（16,15），再去方丈室找方丈（19,14）取玉净瓶，装聚元珠交回。 | 仙木令和 300 级升级药。 |
| 冥灵 | 囚塔一层找<a :href="withBase(petHref(81, 'wood-ending'))">至尊林</a>（16,6），经轩辕天与方丈取得聚元珠后交回。 | 原稿记载需了解至少 18 只木系宠，并携带 800 级以上、忠诚 100 的<a :href="withBase(petHref(79, 'wood-ending'))">东岳神猿</a>，可进化并领取仙木令。 |

<PetQuickView ref="petPreview" :pet-ids="petIds" />

<style scoped>
.wood-jump { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0 28px; }
.wood-jump a { padding: 4px 10px; border: 1px solid var(--field-line); border-radius: 6px; text-decoration: none; }
.wood-jump a:hover, .wood-jump a:focus-visible { border-color: var(--field-accent); }
.wood-step { padding: 12px 16px; margin: 0 0 10px; border: 1px solid var(--field-line); border-radius: 9px; background: var(--field-bg); }
.wood-step h3 { scroll-margin-top: 112px; margin: 0 0 7px; padding: 0; border: 0; font-size: 18px; }
.wood-step p { margin: 4px 0; }
.wood-place { color: var(--field-muted); font-size: 14px; }
</style>
