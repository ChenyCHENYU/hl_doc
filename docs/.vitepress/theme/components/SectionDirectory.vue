<script setup lang="ts">
import { withBase } from "vitepress";
import type { SiteEntry } from "../../data/site-catalog";

defineProps<{
  sections: { key: string; title: string; description?: string; entries: SiteEntry[] }[];
}>();
</script>

<template>
  <div class="section-directory vp-raw">
    <section v-for="section in sections" :key="section.key" class="directory-section">
      <header class="directory-title">
        <h2>{{ section.title }}</h2>
        <p v-if="section.description">{{ section.description }}</p>
      </header>
      <ul class="directory-grid">
        <li v-for="entry in section.entries" :key="entry.link">
          <a class="directory-link" :href="withBase(entry.link)">
            <span><strong>{{ entry.title }}</strong><small>{{ entry.description }}</small></span>
            <span class="directory-arrow" aria-hidden="true">›</span>
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.section-directory { display: grid; gap: 24px; margin-block: 20px 30px; color: var(--field-ink); }
.directory-section { display: grid; gap: 12px; min-width: 0; }
.directory-title { display: grid; gap: 4px; }
.directory-title h2 { margin: 0; font: 750 clamp(21px, 3vw, 26px)/1.35 var(--field-serif); }
.directory-title p { margin: 0; color: var(--field-muted); font-size: 14px; }
.directory-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 254px), 1fr));
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.directory-grid li { min-width: 0; }
.directory-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 100%;
  min-height: 72px;
  padding: 13px 15px;
  border: 1px solid var(--field-line);
  border-radius: 10px;
  background: var(--field-paper);
  color: var(--field-ink);
  text-decoration: none;
  transition: background-color .16s ease, border-color .16s ease;
}
.directory-link:hover { border-color: var(--field-accent); background: var(--field-bg); }
.directory-link:focus-visible { outline: 2px solid var(--field-accent); outline-offset: 2px; }
.directory-link strong, .directory-link small { display: block; overflow-wrap: anywhere; }
.directory-link strong { font-size: 15px; line-height: 1.45; }
.directory-link small { margin-top: 3px; font-size: 12px; color: var(--field-muted); line-height: 1.5; }
.directory-arrow { color: var(--field-accent); font-size: 22px; line-height: 1; }
</style>
