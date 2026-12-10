<script setup lang="ts">
import { computed } from "vue";
import { qqGroupInvite, type PublicContact } from "../../data/public-contact";
import CopyField from "./CopyField.vue";

const props = defineProps<{ contact?: PublicContact }>();
const invite = computed(() => qqGroupInvite(props.contact));
</script>

<template>
  <dl v-if="contact?.qq || contact?.group" class="contact-details">
    <div v-if="contact.qq">
      <dt>QQ</dt>
      <dd><CopyField :value="contact.qq" label="QQ" /></dd>
    </div>
    <div v-if="contact.group">
      <dt>所在群</dt>
      <dd>
        <span>{{ contact.group.name }}</span>
        <CopyField v-if="contact.group.number" :value="contact.group.number" label="群号" />
        <a v-if="invite" :href="invite" target="_blank" rel="noopener noreferrer">加入 QQ 群 ↗</a>
      </dd>
    </div>
  </dl>
</template>

<style scoped>
.contact-details { display: grid; gap: 5px; margin: 0; font-size: 13px; }
.contact-details > div { display: grid; grid-template-columns: 46px minmax(0, 1fr); gap: 7px; align-items: baseline; }
.contact-details dt { color: var(--field-muted); }
.contact-details dd { display: flex; gap: 5px 9px; align-items: center; flex-wrap: wrap; margin: 0; }
.contact-details a { color: var(--field-accent); }
</style>
