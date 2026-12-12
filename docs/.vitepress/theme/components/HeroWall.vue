<script setup lang="ts">
import { heroes, sampleHeroes } from "../../data/heroes";
import DirectoryCard from "./DirectoryCard.vue";
import DirectoryGrid from "./DirectoryGrid.vue";
import CopyField from "./CopyField.vue";
const demo = heroes.length === 0;
</script>

<template>
  <p v-if="demo">以下为玩家故事示例。传说、史诗、精英三种名片分别以金、玉、银标记。</p>
  <DirectoryGrid>
    <DirectoryCard v-for="hero in (demo ? sampleHeroes : heroes)" :key="hero.name" :title="hero.name"
      :tier="hero.tier" :tags="hero.tags" :mascot="hero.mascot" :scope="hero.quote" :demo="demo">
      <p>{{ hero.contribution }}</p>
      <template #footer v-if="hero.qq && !demo">
        <span>公开 QQ</span><CopyField :value="hero.qq" label="QQ" />
      </template>
    </DirectoryCard>
  </DirectoryGrid>
</template>
