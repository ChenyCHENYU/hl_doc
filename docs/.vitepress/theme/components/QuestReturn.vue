<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { getQuestReturn } from "../../data/quest-references";

const router = useRouter();
const mounted = ref(false);
onMounted(() => { mounted.value = true; });
const destination = computed(() => mounted.value ? getQuestReturn(router.route.query) : null);
</script>

<template>
  <p v-if="destination" class="quest-return">
    <a :href="withBase(destination.href)"><span aria-hidden="true">←</span> {{ destination.label }}</a>
  </p>
</template>

<style scoped>
.quest-return { margin: 0 0 12px; }
.quest-return a { display: inline-flex; align-items: center; gap: 6px; min-height: 38px; color: var(--field-accent); text-underline-offset: 4px; }
</style>
