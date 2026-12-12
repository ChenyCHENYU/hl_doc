<script setup lang="ts">
import { withBase } from "vitepress";
import { computed } from "vue";
import { authorByKey } from "../../data/authors";
import ContactDetails from "./ContactDetails.vue";

const props = defineProps<{ author: string; compact?: boolean }>();
const profile = computed(() => authorByKey[props.author]);
</script>

<template>
  <aside v-if="profile" class="author-card vp-raw" :aria-label="`${profile.name}的作者资料`">
    <div class="author-main">
      <span class="author-avatar" aria-hidden="true">{{ profile.name.slice(0, 1) }}</span>
      <div class="author-heading">
        <div class="author-name">
          <strong>{{ profile.name }}</strong>
          <span class="author-credit">{{ profile.credit }}</span>
        </div>
        <p v-if="profile.aliases?.length" class="author-alias">曾用名 {{ profile.aliases.join("、") }}</p>
        <ul class="author-tags"><li v-for="tag in profile.tags" :key="tag">{{ tag }}</li></ul>
      </div>
    </div>
    <p class="author-contribution">{{ profile.contribution }}</p>
    <dl v-if="!compact && profile.history?.length" class="author-history">
      <div v-for="record in profile.history" :key="record.label">
        <dt>{{ record.label }}</dt>
        <dd>{{ record.description }}</dd>
      </div>
    </dl>
    <ContactDetails :contact="profile.contact" />
    <p v-if="profile.reputation" class="author-reputation">
      <strong>{{ profile.reputation.label }}</strong>
      <span>{{ profile.reputation.basis }}</span>
    </p>
    <ul v-if="!compact && profile.works?.length" class="author-works">
      <li v-for="work in profile.works" :key="work.link">
        <a :href="withBase(work.link)">{{ work.title }} <span aria-hidden="true">›</span></a>
      </li>
    </ul>
  </aside>
</template>

<style scoped>
.author-card {
  display: grid;
  grid-template-rows: auto auto;
  align-content: start;
  gap: 12px;
  min-width: 0;
  margin: 18px 0;
  padding: 17px;
  border: 1px solid var(--field-line);
  border-radius: 12px;
  background: var(--field-bg);
  color: var(--field-ink);
  overflow-wrap: anywhere;
  scroll-margin-top: 100px;
}
.author-card:target { border-color: var(--field-accent); }
.author-main { display: flex; gap: 12px; align-items: center; }
.author-avatar {
  display: grid;
  width: 47px;
  height: 47px;
  flex: none;
  place-items: center;
  border: 1px solid var(--field-line);
  border-radius: 12px;
  background: var(--field-paper);
  color: var(--field-accent);
  font: 750 23px/1 var(--field-serif);
}
.author-heading { min-width: 0; }
.author-name { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 8px; }
.author-name strong { font-size: 18px; line-height: 1.35; }
.author-credit { color: var(--field-wood); font-size: 12px; font-weight: 650; }
.author-alias { margin: 2px 0 0; color: var(--field-muted); font-size: 12px; }
.author-tags, .author-works { display: flex; flex-wrap: wrap; gap: 4px 8px; margin: 4px 0 0; padding: 0; list-style: none; }
.author-tags li, .author-works li { margin: 0; }
.author-tags li { color: var(--field-muted); font-size: 12px; }
.author-tags li + li::before { content: "·"; margin-right: 7px; }
.author-contribution, .author-reputation { margin: 0; font-size: 14px; line-height: 1.65; }
.author-history { display: grid; gap: 6px; margin: 0; padding-top: 9px; border-top: 1px solid var(--field-line); font-size: 13px; }
.author-history dt { font-weight: 650; }
.author-history dd { margin: 2px 0 0; color: var(--field-muted); }
.author-reputation strong { color: var(--field-wood); margin-right: 6px; }
.author-works { border-top: 1px solid var(--field-line); padding-top: 8px; margin: auto 0 0; }
.author-works a { display: inline-flex; gap: 6px; align-items: center; min-height: 30px; color: var(--field-accent); font-size: 13px; }
.author-works a:hover { text-decoration: underline; }
</style>
