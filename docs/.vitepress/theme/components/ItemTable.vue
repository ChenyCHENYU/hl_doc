<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useRouter, withBase } from "vitepress";
import { items } from "../../data/items";
import { equipment, shops } from "../../data/client-catalog.json";
import { itemNoteKey, matchesItem } from "../../data/item-lookup";
import { readResultLimit, usePageQuery } from "../query-state";

const keyword = ref("");
const tab = ref<"notes" | "equipment">("notes");
const pageSize = 50;
const limit = ref(pageSize);
const record = ref("");
const results = ref<HTMLElement>();
const number = new Intl.NumberFormat("zh-CN");
const qualityNames: Record<string, string> = { poison: "毒", freeze: "冰", sleep: "睡", chaos: "乱" };
const stockedIds = new Set(shops.flatMap((shop) => shop.items));
const equipmentStats = [
  ["attack", "攻击"], ["defence", "防御"], ["dexterity", "敏捷"],
  ["life", "生命"], ["power", "内力"],
] as const;

const notes = computed(() => items.filter(item => (!record.value || itemNoteKey(item) === record.value)
  && matchesItem(keyword.value, item.id, [item.name, item.note, item.inventer])));
const stats = computed(() => equipment.filter(item => matchesItem(keyword.value, item.id, [item.name])));
const total = computed(() => tab.value === "notes" ? notes.value.length : stats.value.length);

usePageQuery(useRouter(), [keyword, tab, limit, record], {
  keys: ["q", "tab", "show", "record"],
  read(params) {
    keyword.value = params.get("q") ?? "";
    const requested = params.get("tab");
    record.value = requested === "notes" ? params.get("record") ?? "" : "";
    tab.value = requested === "notes" || requested === "equipment" ? requested
      : keyword.value.trim() && !notes.value.length && stats.value.length ? "equipment" : "notes";
    limit.value = readResultLimit(params.get("show"), pageSize, total.value);
  },
  write: () => ({
    q: keyword.value.trim(), tab: keyword.value.trim() || tab.value === "equipment" ? tab.value : null,
    show: limit.value > pageSize ? String(limit.value) : null, record: record.value,
  }),
});

function resetSelection() {
  record.value = "";
  limit.value = pageSize;
}

function selectTab(value: typeof tab.value) {
  if (tab.value === value) return;
  tab.value = value;
  resetSelection();
}

async function showMore() {
  const firstNew = limit.value;
  limit.value = Math.min(firstNew + 100, total.value);
  await nextTick();
  const list = results.value?.querySelectorAll<HTMLElement>(".item-table, .item-cards");
  const visible = Array.from(list ?? []).find(element => element.getClientRects().length);
  visible?.querySelectorAll<HTMLElement>("tbody tr, li.item-card")[firstNew]?.focus();
}

function describeResistance(value: Record<string, number>) {
  return Object.entries(value).map(([key, amount]) => `${qualityNames[key]} ${amount}`).join(" · ") || "—";
}
</script>

<template>
  <div ref="results" class="item-lookup field-ui">
    <div class="item-lookup-tools">
      <div class="pc-tabs" role="group" aria-label="物品资料类型">
        <button type="button" class="pc-tab" :class="{ active: tab === 'notes' }" :aria-pressed="tab === 'notes'" @click="selectTab('notes')">
          物品说明 <span>{{ items.length }}</span>
        </button>
        <button type="button" class="pc-tab" :class="{ active: tab === 'equipment' }" :aria-pressed="tab === 'equipment'" @click="selectTab('equipment')">
          客户端数值 <span>{{ equipment.length }}</span>
        </button>
      </div>
      <input v-model="keyword" @input="resetSelection" class="item-search" type="search" aria-label="搜索物品"
        :placeholder="tab === 'notes' ? '如 风火令、银花婆婆' : '如 乌云剑、300'" />
    </div>
    <p class="item-count" role="status">找到 {{ total }} 条，当前显示 {{ Math.min(limit, total) }} 条。</p>

    <button v-if="record" type="button" class="pc-tab" @click="resetSelection">查看同编号的全部记录</button>

    <div v-if="tab === 'notes' && notes.length" class="lookup-scroll item-table" role="region" aria-label="物品说明结果" tabindex="0">
      <table>
        <thead><tr><th>条目</th><th>名称</th><th>记录 NPC</th><th>描述</th></tr></thead>
        <tbody>
          <tr v-for="i in notes.slice(0, limit)" :key="itemNoteKey(i)" tabindex="-1">
            <td>{{ i.id }}</td>
            <th scope="row">{{ i.name || "未记录名称" }}</th>
            <td>{{ i.inventer || "—" }}</td>
            <td>{{ i.note }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul v-if="tab === 'notes' && notes.length" class="item-cards" aria-label="物品说明结果">
      <li v-for="i in notes.slice(0, limit)" :key="itemNoteKey(i)" tabindex="-1" class="item-card">
        <div class="item-card-heading"><strong>{{ i.name || "未记录名称" }}</strong><small>条目 {{ i.id }}</small></div>
        <p>{{ i.note }}</p>
        <small v-if="i.inventer">记录 NPC · {{ i.inventer }}</small>
      </li>
    </ul>

    <div v-if="tab === 'equipment' && stats.length" class="lookup-scroll item-table" role="region" aria-label="客户端数值结果" tabindex="0">
      <table class="item-stats">
        <thead>
          <tr><th>物品 ID</th><th>名称</th><th>需求等级</th><th>标价</th><th>攻</th><th>防</th><th>敏</th><th>生命</th><th>内力</th><th>抗性</th></tr>
        </thead>
        <tbody>
          <tr v-for="i in stats.slice(0, limit)" :key="i.id" tabindex="-1">
            <td>{{ i.id }}</td>
            <th scope="row">
              {{ i.name }}
              <a v-if="stockedIds.has(i.id)" class="item-stock" :href="withBase(`/items/shops?q=${i.id}`)">查货架</a>
            </th>
            <td>{{ i.level }}</td>
            <td>{{ number.format(i.cost) }}</td>
            <td>{{ i.attack }}</td>
            <td>{{ i.defence }}</td>
            <td>{{ i.dexterity }}</td>
            <td>{{ i.life }}</td>
            <td>{{ i.power }}</td>
            <td>{{ describeResistance(i.qualities as Record<string, number>) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul v-if="tab === 'equipment' && stats.length" class="item-cards" aria-label="客户端数值结果">
      <li v-for="i in stats.slice(0, limit)" :key="i.id" tabindex="-1" class="item-card">
        <div class="item-card-heading"><strong>{{ i.name }}</strong><small>物品 ID {{ i.id }}</small></div>
        <dl class="item-card-values">
          <div><dt>需求等级</dt><dd>{{ i.level }}</dd></div>
          <div><dt>标价</dt><dd>{{ number.format(i.cost) }}</dd></div>
          <div v-for="[key, label] in equipmentStats" :key="key"><dt>{{ label }}</dt><dd>{{ i[key] }}</dd></div>
          <div><dt>抗性</dt><dd>{{ describeResistance(i.qualities as Record<string, number>) }}</dd></div>
        </dl>
        <a v-if="stockedIds.has(i.id)" class="item-card-stock" :href="withBase(`/items/shops?q=${i.id}`)">查货架 <span aria-hidden="true">→</span></a>
      </li>
    </ul>

    <div v-if="!total" class="item-empty">
      <p>当前分类没有匹配的物品。</p>
      <button v-if="tab === 'notes' && stats.length" type="button" class="pc-tab" @click="selectTab('equipment')">查看客户端数值中的 {{ stats.length }} 条</button>
      <button v-else-if="tab === 'equipment' && notes.length" type="button" class="pc-tab" @click="selectTab('notes')">查看物品说明中的 {{ notes.length }} 条</button>
    </div>
    <p v-if="total > limit" class="item-lookup-more">
      <button type="button" class="pc-tab" @click="showMore">显示更多（还剩 {{ total - limit }} 条）</button>
    </p>
  </div>
</template>

<style scoped>
.item-lookup-tools { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
.item-stock { display: block; width: fit-content; font-size: 12px; }
.item-lookup-tools input { flex: 1 1 200px; margin: 0; }
.item-lookup-tools button span { margin-inline-start: 3px; font-variant-numeric: tabular-nums; }
.item-stats { font-variant-numeric: tabular-nums; white-space: nowrap; }
.item-empty { border: 1px solid var(--field-line); border-radius: 12px; padding: 10px 18px 16px; background: var(--field-paper); }
.item-lookup-more { text-align: center; }
.item-lookup .item-cards { display: none; }
@media (max-width: 640px) {
  .item-lookup-tools input { font-size: 16px; }
  .item-lookup .item-table { display: none; }
  .item-lookup .item-cards { display: grid; gap: 10px; list-style: none; padding: 0; margin: 0; }
  .item-cards > .item-card { margin: 0; padding: 12px; border: 1px solid var(--field-line); border-radius: 9px; background: var(--field-paper); }
  .item-card-heading { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 2px 10px; }
  .item-card-heading strong { color: var(--field-ink); }
  .item-card small, .item-card-values dt { color: var(--field-muted); font-size: 12px; }
  .item-card p { margin: 6px 0; font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; }
  .item-card-values { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; margin: 8px 0 0; font-size: 14px; }
  .item-card-values dd { margin: 0; color: var(--field-ink); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .item-card-stock { display: inline-flex; align-items: center; gap: 6px; min-height: 38px; margin: 6px 0 -4px; }
}
</style>
