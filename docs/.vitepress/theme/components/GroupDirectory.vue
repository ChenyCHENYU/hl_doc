<script setup lang="ts">
import { nextTick, onMounted, watch } from "vue";
import { useRoute, withBase } from "vitepress";
import { directory, merchantPath } from "../../data/directory";
import { qqGroupInvite } from "../../data/public-contact";
import CopyField from "./CopyField.vue";
import DirectoryCard from "./DirectoryCard.vue";
import DirectoryGrid from "./DirectoryGrid.vue";
import DirectoryFilters from "./DirectoryFilters.vue";

const { demo, merchants, groups } = directory;
const rows = groups.map(g => ({
  id: g.id, servers: g.servers, topics: g.topics, keywords: [g.name, g.intro, g.activity],
}));
const route = useRoute();
async function revealGroup() {
  await nextTick();
  const group = groups.find(g => "#group-" + g.id === route.hash);
  if (group) {
    const card = document.getElementById("group-" + group.id);
    const detail = card?.querySelector("details");
    if (detail) detail.open = true;
    card?.scrollIntoView({ block: "start" });
  }
}
onMounted(revealGroup);
watch(() => route.hash, revealGroup);
</script>

<template>
  <p v-if="demo">以下为虚构群资料示例。群号与入群链接将在群主授权后显示。</p>
  <DirectoryFilters :rows="rows" param="group" placeholder="搜群名、区服或兴趣" category="兴趣">
    <template #default="{ ids }">
      <DirectoryGrid>
        <template v-for="group in groups" :key="group.id">
          <DirectoryCard v-if="ids.includes(group.id)" :id="'group-' + group.id" :title="group.name" :tags="group.topics"
            :scope="group.servers.join(' · ')" :tier="group.tier" :mascot="group.mascot" :demo="demo">
            <p>{{ group.intro }}</p>
            <p class="activity">{{ group.activity }}</p>
            <details class="group-rules">
              <summary>活动与入群说明</summary>
              <ul><li v-for="rule in group.rules" :key="rule">{{ rule }}</li></ul>
              <div v-if="!demo" class="group-contact">
                <CopyField v-if="group.number" :value="group.number" label="群号" />
                <a v-if="qqGroupInvite({ group })" :href="qqGroupInvite({ group })" rel="noopener noreferrer" target="_blank">加入 QQ 群 ↗</a>
                <span v-if="!group.number && !qqGroupInvite({ group })">暂无公开入群方式</span>
              </div>
              <p v-else>示例群暂不开放加入。</p>
            </details>
            <template #footer v-if="merchants.some(m => m.groupId === group.id)">
              <span>群内商人</span>
              <a v-for="merchant in merchants.filter(m => m.groupId === group.id)" :key="merchant.id" :href="withBase(merchantPath(merchant.id))">{{ merchant.nickname }} →</a>
            </template>
          </DirectoryCard>
        </template>
      </DirectoryGrid>
    </template>
    <template #empty><p>还没有获准公开的玩家群，可在下方查看收录方式。</p></template>
  </DirectoryFilters>
</template>

<style scoped>
.activity { margin-top: 12px !important; color: var(--tier); font-size: 14px; }
.group-rules { margin: 6px 0 0; font-size: 14px; }
.group-rules summary { cursor: pointer; line-height: 2.7; margin: 0; color: var(--field-ink); font-weight: 650; }
.group-rules summary:hover, .group-contact a { color: var(--tier); }
.group-rules ul { padding-left: 18px; list-style: disc; }
.group-rules li { margin: 0 0 6px; }
.group-rules p { color: var(--field-muted); font-size: 13px; }
.group-contact { display: flex; gap: 8px 12px; flex-wrap: wrap; align-items: center; }
</style>
