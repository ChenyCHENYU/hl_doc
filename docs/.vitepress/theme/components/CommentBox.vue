<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { useData, withBase } from "vitepress";
import { commentPath, commentStorageKeys, loadTwikoo, readLocalComments, TWIKOO_ENV_ID, type LocalComment } from "../comments";

const props = defineProps<{ guestbook?: boolean }>();
const { page } = useData();
const path = computed(() => props.guestbook ? "/community/guestbook.html" : commentPath(page.value.relativePath));
const keys = computed(() => commentStorageKeys(path.value));
const list = ref<LocalComment[]>([]);
const name = ref("");
const message = ref("");
const status = ref("");
const error = ref("");
const cloudState = ref<"loading" | "ready" | "error">("loading");
const twikooEl = ref<HTMLElement | null>(null);
const twikooId = `hl-twikoo-${useId()}`;
const isLive = Boolean(TWIKOO_ENV_ID);
const canSubmit = computed(() => name.value.trim().length > 0 && message.value.trim().length >= 2);
const counter = computed(() => message.value.length);
const timeFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });
let cloudMount = 0;
let activeDraft = "";

function draftKey(thread: string) {
  return `hl-comment-draft:${thread}`;
}

function saveDraft() {
  if (!activeDraft) return;
  try {
    if (message.value.trim()) sessionStorage.setItem(draftKey(activeDraft), message.value);
    else sessionStorage.removeItem(draftKey(activeDraft));
  } catch {
    // 浏览器禁用存储时，当前输入框仍可以编辑和复制。
  }
}

function restoreDraft(thread: string) {
  activeDraft = thread;
  try {
    message.value = (sessionStorage.getItem(draftKey(thread)) ?? "").slice(0, 500);
  } catch {
    message.value = "";
  }
}

function updateDraft() {
  status.value = "";
  saveDraft();
}

function readThread() {
  try {
    list.value = readLocalComments(localStorage, keys.value);
    error.value = "";
  } catch {
    list.value = [];
    error.value = "暂时读不到这页的本地留言，请检查浏览器的站点存储设置。";
  }
}

async function mountTwikoo() {
  const revision = ++cloudMount;
  const thread = path.value;
  const targetId = `${twikooId}-${revision}`;
  cloudState.value = "loading";
  await nextTick();
  const target = twikooEl.value;
  if (!target || revision !== cloudMount) return;
  // VitePress 会复用布局。异步返回时只允许挂到本次创建的容器。
  const host = document.createElement("div");
  host.id = targetId;
  target.replaceChildren(host);
  try {
    const client = await loadTwikoo();
    if (revision !== cloudMount || !host.isConnected) return;
    await client.init({ envId: TWIKOO_ENV_ID, el: `#${CSS.escape(targetId)}`, path: thread, lang: "zh-CN" });
    if (revision === cloudMount) cloudState.value = "ready";
  } catch {
    if (revision === cloudMount) cloudState.value = "error";
  }
}

function syncThread(event: StorageEvent) {
  if (event.storageArea === localStorage && (event.key === null || keys.value.includes(event.key))) readThread();
}

function submit() {
  if (!canSubmit.value) return;
  const now = Date.now();
  const entry: LocalComment = {
    id: globalThis.crypto?.randomUUID?.() ?? String(now),
    name: name.value.trim(),
    content: message.value.trim(),
    time: now,
  };
  try {
    const updated = [entry, ...readLocalComments(localStorage, keys.value)];
    localStorage.setItem(keys.value[0], JSON.stringify(updated));
    list.value = updated;
  } catch {
    error.value = "保存失败。留言内容已留在输入框里，可以重试。";
    return;
  }

  try {
    localStorage.setItem("hl-commenter", JSON.stringify({ name: entry.name }));
  } catch {
    // 记住昵称失败不影响已经保存的留言。
  }
  message.value = "";
  saveDraft();
  status.value = "已保存在当前浏览器。";
  error.value = "";
}

onMounted(() => {
  if (isLive) {
    void mountTwikoo();
    return;
  }
  readThread();
  restoreDraft(path.value);
  try {
    const savedName = JSON.parse(localStorage.getItem("hl-commenter") || "{}")?.name;
    if (typeof savedName === "string") name.value = savedName;
  } catch {
    // 本地昵称仅用于回填。
  }
  window.addEventListener("storage", syncThread);
});

watch(path, (thread) => {
  if (isLive) {
    void mountTwikoo();
    return;
  }
  saveDraft();
  restoreDraft(thread);
  status.value = "";
  readThread();
}, { flush: "post" });

onBeforeUnmount(() => {
  cloudMount++;
  saveDraft();
  window.removeEventListener("storage", syncThread);
});
</script>

<template>
  <section id="discussion" class="cb vp-raw" aria-label="站点讨论">
    <header v-if="!guestbook" class="cb-head">
      <h2>文章讨论 <span v-if="!isLive && list.length" class="cb-count">{{ list.length }}</span></h2>
      <a :href="withBase('/community/guestbook.html')">全站留言板</a>
    </header>

    <template v-if="isLive">
      <p v-if="cloudState === 'loading'" class="cb-hint" role="status">正在加载共享讨论…</p>
      <div ref="twikooEl" class="cb-twikoo" :aria-busy="cloudState === 'loading'" />
      <div v-if="cloudState === 'error'" class="cb-alert" role="status">
        共享讨论暂时无法加载。
        <button class="cb-retry" type="button" @click="mountTwikoo">重试</button>
      </div>
    </template>

    <template v-else>
      <p class="cb-hint">本地预览。留言保存在当前浏览器，未提交的文字暂存于当前标签页。</p>
      <form class="cb-form" @submit.prevent="submit">
        <label class="cb-label">
          昵称
          <input v-model="name" class="cb-input" type="text" maxlength="16" autocomplete="nickname" required>
        </label>
        <label class="cb-label">
          {{ guestbook ? "留言" : "评论" }}
          <textarea
            v-model="message"
            class="cb-input cb-text"
            rows="4"
            minlength="2"
            maxlength="500"
            required
            :placeholder="guestbook ? '说说你想补充的资料，或遇到的问题。' : '补充资料、纠错，或分享你的实测。'"
            @input="updateDraft"
          />
        </label>
        <div class="cb-actions">
          <span class="cb-feedback" role="status">{{ status }}</span>
          <span class="cb-total">{{ counter }} / 500</span>
          <button class="cb-submit" type="submit" :disabled="!canSubmit">{{ guestbook ? "保存留言" : "保存评论" }}</button>
        </div>
        <p v-if="error" class="cb-alert" role="alert">{{ error }}</p>
      </form>

      <ul v-if="list.length" class="cb-list">
        <li v-for="comment in list" :key="comment.id" class="cb-item">
          <span class="cb-avatar" aria-hidden="true">{{ [...comment.name][0] }}</span>
          <div class="cb-main">
            <div class="cb-meta">
              <b>{{ comment.name }}</b>
              <time :datetime="new Date(comment.time).toISOString()">{{ timeFormat.format(comment.time) }}</time>
            </div>
            <p class="cb-content">{{ comment.content }}</p>
          </div>
        </li>
      </ul>
      <p v-else class="cb-empty">{{ guestbook ? "这里还没有留言。" : "这篇还没有评论。" }}</p>
    </template>
  </section>
</template>

<style scoped>
.cb {
  margin: 28px 0 12px;
  color: var(--field-ink);
  scroll-margin-top: 92px;
}

.cb:has(.cb-head) {
  padding-top: 21px;
  border-top: 1px solid var(--field-line);
}

.cb-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 10px;
}

.cb .cb-head h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 0;
  border: 0;
  font: 750 1.25rem / 1.4 var(--field-serif);
}

.cb-head a,
.cb-retry {
  color: var(--field-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  font-weight: 650;
}

.cb-count {
  min-width: 1.55rem;
  padding: 3px 6px;
  border-radius: 999px;
  background: var(--field-tint);
  color: var(--field-muted);
  text-align: center;
  font: 650 .8rem / 1 var(--vp-font-family-base);
}

.cb .cb-hint {
  color: var(--field-muted);
  font-size: .875rem;
  margin: 0 0 12px;
}

.cb-form {
  display: grid;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--field-line);
  border-radius: 13px;
  background: var(--field-paper);
}

.cb-label {
  display: grid;
  gap: 5px;
  font-size: .875rem;
  font-weight: 650;
}

.cb-input {
  width: 100%;
  min-width: 0;
  max-width: 25rem;
  border: 1px solid var(--field-line);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--field-ink);
  padding: 9px 11px;
  font: inherit;
  font-size: 1rem;
  font-weight: 400;
}

.cb-input::placeholder {
  color: var(--field-muted);
  opacity: 1;
}

.cb-text {
  max-width: none;
  min-height: 112px;
  resize: vertical;
}

.cb :is(a, button, input, textarea):focus-visible {
  outline: 2px solid var(--field-accent);
  outline-offset: 2px;
}

.cb-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px 12px;
}

.cb-feedback {
  margin-right: auto;
  color: var(--field-muted);
  font-size: .85rem;
}

.cb-total {
  color: var(--field-muted);
  font-size: .8rem;
  font-variant-numeric: tabular-nums;
}

.cb-submit {
  min-height: 42px;
  padding: 7px 15px;
  border-radius: 8px;
  background: var(--field-action);
  color: var(--field-action-text);
  font: inherit;
  font-weight: 700;
}

.cb-submit:disabled {
  cursor: not-allowed;
  opacity: .5;
}

.cb .cb-alert {
  margin: 0;
  color: var(--field-muted);
  font-size: .875rem;
}

.cb .cb-list {
  display: grid;
  gap: 0;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.cb .cb-item {
  display: flex;
  gap: 12px;
  padding: 12px 0;
  margin: 0;
  border-bottom: 1px solid var(--field-line);
}

.cb-avatar {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--field-tint);
  color: var(--field-accent);
  font-weight: 750;
}

.cb-main {
  min-width: 0;
}

.cb-meta {
  display: flex;
  gap: 4px 10px;
  flex-wrap: wrap;
  align-items: baseline;
  font-size: .875rem;
}

.cb-meta time {
  font-size: .8rem;
  color: var(--field-muted);
}

.cb .cb-content {
  margin: 4px 0 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.cb .cb-empty {
  margin: 12px 0 0;
  padding: 14px;
  border: 1px dashed var(--field-line);
  border-radius: 10px;
  color: var(--field-muted);
  font-size: .875rem;
}

.cb-twikoo :deep(.tk-submit) {
  border-color: var(--field-action);
  background: var(--field-action);
  color: var(--field-action-text);
}
</style>
