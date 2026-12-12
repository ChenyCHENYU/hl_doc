<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { useRouter, withBase } from "vitepress";
import PortalSearch from "./PortalSearch.vue";

const router = useRouter();
const titleId = useId();
const dialog = ref<HTMLDialogElement>();
const trigger = ref<HTMLButtonElement>();
const opened = ref(false);
const modifier = ref("Ctrl");
let opener: HTMLElement | null = null;

async function open(from: HTMLElement | null) {
  if (!dialog.value || typeof dialog.value.showModal !== "function") {
    await router.go(withBase("/search/"));
    return;
  }
  if (dialog.value.open) return;
  opener = from;
  opened.value = true;
  dialog.value.showModal();
  document.documentElement.classList.add("portal-search-open");
  await nextTick();
}

function close() {
  dialog.value?.close();
}

function reset() {
  opened.value = false;
  document.documentElement.classList.remove("portal-search-open");
}

function afterClose() {
  reset();
  opener?.focus({ preventScroll: true });
  opener = null;
}

function closeForNavigation() {
  opener = null;
  close();
}

function shortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
      (!event.ctrlKey && !event.metaKey) || event.key.toLowerCase() !== "k" || document.querySelector("dialog[open]")) return;
  event.preventDefault();
  const focused = document.activeElement;
  void open(focused instanceof HTMLElement && focused !== document.body ? focused : trigger.value ?? null);
}

onMounted(() => {
  if (/Mac|iPhone|iPad/.test(navigator.platform)) modifier.value = "⌘";
  window.addEventListener("keydown", shortcut);
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", shortcut);
  reset();
});
watch(() => router.route.path, closeForNavigation);
</script>

<template>
  <div class="navbar-search">
    <button
      ref="trigger"
      type="button"
      class="navbar-search-trigger"
      :aria-label="`全站搜索 ${modifier} K`"
      aria-haspopup="dialog"
      :aria-expanded="opened"
      :aria-controls="`${titleId}-dialog`"
      aria-keyshortcuts="Control+K Meta+K"
      @click="open(trigger ?? null)"
    >
      <span class="navbar-search-icon" aria-hidden="true"></span>
      <span class="navbar-search-label">搜索</span>
      <kbd aria-hidden="true">{{ modifier }} K</kbd>
    </button>

    <Teleport to="body">
      <dialog
        ref="dialog"
        :id="`${titleId}-dialog`"
        class="navbar-search-dialog"
        :aria-labelledby="titleId"
        @close="afterClose"
        @click.self="close"
      >
        <div class="navbar-search-panel">
          <header>
            <h2 :id="titleId">全站搜索</h2>
            <button type="button" class="navbar-search-close" aria-label="关闭搜索" @click="close">×</button>
          </header>
          <PortalSearch v-if="opened" compact @navigate="closeForNavigation" />
        </div>
      </dialog>
    </Teleport>
  </div>
</template>

<style scoped>
.navbar-search { flex: none; margin-inline: 0 6px; }
.navbar-search-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 40px;
  min-height: 38px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--field-muted);
  font-size: 13px;
}
.navbar-search-trigger:hover { background: var(--field-tint); color: var(--field-ink); border-color: var(--field-line); }
.navbar-search-icon { position: relative; display: block; width: 12px; height: 12px; border: 1.5px solid currentColor; border-radius: 50%; }
.navbar-search-icon::after { position: absolute; inset: 7px auto auto 9px; width: 5px; height: 1.5px; border-radius: 1px; background: currentColor; transform: rotate(45deg); transform-origin: left center; content: ""; }
.navbar-search-trigger kbd, .navbar-search-label { display: none; }
.navbar-search-trigger:focus-visible, .navbar-search-close:focus-visible { outline: 2px solid var(--field-accent); outline-offset: 2px; }
.navbar-search-dialog {
  position: fixed;
  inset: 0;
  margin: min(12dvh, 96px) auto auto;
  padding: 0;
  width: min(650px, calc(100% - 28px));
  max-height: calc(92dvh - min(12dvh, 96px));
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--field-line);
  border-radius: 15px;
  background: var(--field-paper);
  color: var(--field-ink);
  box-shadow: 0 24px 80px #0004;
}
.navbar-search-dialog::backdrop { background: #10130eaa; }
.navbar-search-panel { padding: 13px 17px 16px; }
.navbar-search-panel header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; gap: 8px; }
.navbar-search-panel h2 { font: 750 21px/1.4 var(--field-serif); }
.navbar-search-close { width: 37px; height: 37px; border-radius: 8px; font-size: 22px; line-height: 1; color: var(--field-muted); }
.navbar-search-close:hover { background: var(--field-tint); color: var(--field-ink); }
:global(html.portal-search-open) { overflow: hidden; }
@media (min-width: 768px) {
  .navbar-search { margin-inline: 10px auto; }
  .navbar-search-trigger { padding-inline: 10px; border-color: var(--field-line); }
  .navbar-search-label { display: inline; }
  .navbar-search-trigger kbd { display: inline; border: 1px solid var(--field-line); border-radius: 4px; padding: 0 4px; font-size: 11px; }
}
@media (max-width: 480px) {
  .navbar-search-dialog { margin-top: max(10px, env(safe-area-inset-top)); max-height: calc(100dvh - 24px); }
  .navbar-search-close, .navbar-search-trigger { min-width: 44px; min-height: 44px; }
  .navbar-search-panel header { margin-bottom: 4px; }
  .navbar-search-panel { padding: 10px 12px 12px; }
}
</style>
