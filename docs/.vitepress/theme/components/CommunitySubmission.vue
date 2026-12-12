<script setup lang="ts">
import { nextTick, ref } from "vue";
import { withBase } from "vitepress";
import { TWIKOO_ENV_ID } from "../comments";

const topics = {
  merchant: { label: "商人档案", summary: "公开昵称、服务区服、专长与代表记录", lines: ["游戏昵称", "区服", "擅长领域", "自我介绍", "常在线时段", "可公开的代表记录及出处"] },
  listing: { label: "寄售物品", summary: "物品规格、所在区服、报价和当前状态", lines: ["商人昵称", "区服", "品名与类别", "规格或等级、成长", "游戏内报价", "当前状态与更新日期"] },
  group: { label: "玩家群", summary: "群名称、交流主题、活动时间和群规", lines: ["群名称", "区服", "主要话题", "例行活动与时间", "入群要求", "可公开的信息范围"] },
  hero: { label: "英雄墙", summary: "游戏昵称、故事与代表性的游戏经历", lines: ["游戏昵称", "一句话介绍", "玩家故事", "代表记录或截图说明", "授权展示范围"] },
};
const props = defineProps<{ kinds: (keyof typeof topics)[] }>();
const current = ref(props.kinds[0]);
const status = ref("");
const area = ref<HTMLTextAreaElement>();
function template() {
  return topics[current.value].lines.map(label => label + "　").join("\n");
}
async function copy() {
  try {
    await navigator.clipboard.writeText(template());
    status.value = "已复制，可粘贴到备忘录填写。";
  } catch {
    status.value = "请选中下方模板复制。";
    await nextTick();
    area.value?.select();
  }
}
</script>

<template>
  <div class="submission field-ui vp-raw">
    <div v-if="kinds.length > 1" class="kind-list" role="group" aria-label="要准备的资料">
      <button v-for="kind in kinds" type="button" :key="kind" :aria-pressed="current === kind" @click="current = kind; status = ''">{{ topics[kind].label }}</button>
    </div>
    <div class="submission-body">
      <div>
        <strong>{{ topics[current].summary }}</strong>
        <p v-if="current === 'merchant'">信誉说明需附可查依据和复核日期。本人同意后才会展示联系信息。</p>
        <p v-else-if="current === 'listing'">确认有货后再登记。已经预留或售出时，请同步更新状态。</p>
        <p v-else-if="current === 'group'">由群主或管理员确认公开范围。请勿在公开留言中粘贴私人邀请。</p>
        <p v-else>请只提交本人授权的故事和截图，分享前先遮挡账号及私人信息。</p>
        <p v-if="!TWIKOO_ENV_ID" class="save-note">当前留言仅保存在本机。可先复制模板备好资料，站方尚未开放在线收件。</p>
        <a v-else :href="withBase('/community/guestbook')">到留言板提交意向 →</a>
      </div>
      <button type="button" class="copy" @click="copy">复制{{ topics[current].label }}模板</button>
    </div>
    <div v-if="status" role="status">
      {{ status }}
      <textarea v-if="status.startsWith('请')" ref="area" aria-label="可复制的模板" rows="6" readonly :value="template()" />
    </div>
  </div>
</template>

<style scoped>
.submission { background: var(--field-bg); border: 1px solid var(--field-line); border-radius: 12px; padding: 19px; font-size: 14px; line-height: 1.75; }
.submission-body, .kind-list { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 14px; align-items: center; }
.submission-body > div { flex: 1 1 340px; }
.kind-list { justify-content: flex-start; margin-bottom: 12px; gap: 6px; }
.submission button { padding: 7px 11px; border-radius: 7px; border: 1px solid var(--field-line); color: var(--field-muted); min-height: 40px; }
.submission button[aria-pressed=true],.submission button:hover { color: var(--field-accent); border-color: currentColor; }
.submission .copy { background: var(--field-tint); color: var(--field-accent); }
.submission strong { color: var(--field-ink); font-size: 16px; }
.submission p { margin: 6px 0 0; color: var(--field-muted); }
.submission .save-note { font-size: 13px; }
.submission div[role=status],.submission a { margin-top: 9px; color: var(--field-wood); }
.submission textarea { display: block; width: 100%; background: var(--field-paper); padding: 10px; }
</style>
