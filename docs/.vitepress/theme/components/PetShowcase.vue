<script setup lang="ts">
import { ref } from "vue";
import { withBase } from "vitepress";
import codex from "../../data/pet-codex.json";
import { petRules } from "../../data/pets";
import { computeLineages, EVO_ELEMENTS } from "../evolution";
import PetArt from "./PetArt.vue";
import PetQuickView from "./PetQuickView.vue";

// The help panel lists independent examples per tier. Follow actual codex links instead.
const tiers = ["一级进化宠", "二级进化宠", "三级进化宠", "终级宠物"];
const lineages = computeLineages(codex, "fire").filter(({ chain, cyclic }) =>
  !cyclic && chain.length === tiers.length && [195, 196].includes(chain[0].id));
const petIds = lineages.flatMap(({ chain }) => chain.map(pet => pet.id));
const quickView = ref<InstanceType<typeof PetQuickView> | null>(null);
</script>

<template>
  <div class="tier-examples field-ui vp-raw">
    <div class="tier-routes">
      <ol v-for="line in lineages" :key="line.id" :aria-label="`${line.chain[0].name}的火系路线`" role="list">
        <li v-for="(pet, i) in line.chain" :key="pet.id">
          <span v-if="i" class="tier-action">{{ i === line.chain.length - 1 ? "幻化" : "进化" }}</span>
          <a :href="withBase(`/pets/${pet.id}`)" aria-haspopup="dialog" @click="quickView?.openFromLink($event, pet.id)">
            <PetArt size="thumbnail" :image="pet.image" :color="EVO_ELEMENTS.fire.color" glyph="火" />
            <small>{{ tiers[i] }}</small>
            <strong>{{ pet.name }}</strong>
          </a>
        </li>
      </ol>
    </div>
    <div class="tier-caption">
      <strong>旧版进化规则</strong>
      <a :href="withBase('/guide/cards/cw?topic=help10')">查看游戏内帮助原文 →</a>
    </div>
    <dl>
      <div v-for="rule in petRules" :key="rule.title">
        <dt>{{ rule.title }}</dt>
        <dd>{{ rule.detail }}</dd>
      </div>
    </dl>
    <PetQuickView ref="quickView" :pet-ids="petIds" />
  </div>
</template>

<style scoped>
.tier-examples { container-type: inline-size; margin-block: 18px 24px; color: var(--field-ink); }
.tier-routes, .tier-routes ol { display: grid; gap: 10px; }
.tier-routes ol { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 50px; list-style: none; padding: 0; margin: 0; }
.tier-routes li { position: relative; min-width: 0; margin: 0; }
.tier-routes a {
  display: grid;
  grid-template-columns: clamp(52px, 6cqw, 82px) minmax(0, 1fr);
  grid-template-rows: 1fr 1fr;
  align-items: center;
  height: 100%;
  padding: 6px 8px 6px 3px;
  border: 1px solid var(--field-line);
  background: var(--field-paper);
  border-radius: 10px;
  line-height: 1.5;
  text-decoration: none;
}
.tier-routes li:last-child a { background: var(--field-tint); }
.tier-routes a:hover, .tier-routes a:focus-visible { border-color: var(--field-accent); }
.tier-routes .pet-art { grid-row: 1 / -1; }
.tier-routes small { color: var(--field-muted); font-size: 12px; align-self: end; }
.tier-routes strong { font-size: 15px; align-self: start; color: var(--field-ink); }
.tier-action {
  position: absolute;
  top: 50%;
  right: 100%;
  width: 50px;
  transform: translateY(-50%);
  font-size: 12px;
  line-height: 1;
  text-align: center;
  color: var(--field-muted);
}
.tier-action::after { content: "→"; display: block; font-size: 18px; }
.tier-routes li:last-child .tier-action { color: var(--field-accent); }
.tier-caption { display: flex; align-items: center; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; margin: 18px 0 9px; }
.tier-caption a { color: var(--field-accent); font-size: 14px; }
.tier-caption a:hover { text-decoration: underline; }
.tier-examples dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 26px; margin: 0; }
.tier-examples dl > div { border-top: 1px solid var(--field-line); padding-top: 10px; }
.tier-examples dt { color: var(--field-accent); font-size: 15px; font-weight: 650; }
.tier-examples dd { margin: 3px 0 0; color: var(--field-muted); font-size: 14px; line-height: 1.75; }
@container (max-width: 710px) {
  .tier-routes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tier-routes ol { grid-template-columns: minmax(0, 1fr); gap: 28px; }
  .tier-routes a { grid-template-columns: clamp(48px, 16cqw, 68px) minmax(0, 1fr); padding: 4px; }
  .tier-routes strong { font-size: 14px; }
  .tier-action { top: -28px; right: 0; width: 100%; height: 28px; transform: none; display: flex; justify-content: center; align-items: center; gap: 4px; }
  .tier-action::after { content: "↓"; font-size: 15px; }
}
@container (max-width: 480px) {
  .tier-examples dl { grid-template-columns: minmax(0, 1fr); }
}
</style>
