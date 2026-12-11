import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { nextTick, reactive, ref } from "vue";

// Use the project's existing compiler so the tests do not require Node's newer
// native TypeScript loader and emit no generated files into the source tree.
const helper = ts.transpileModule(readFileSync(new URL("../docs/.vitepress/theme/query-state.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/from ["']vue["']/, `from ${JSON.stringify(import.meta.resolve("vue"))}`);
const { createPageQueryBinding, normalizeLookup, patchQuery, readResultLimit } = await import(`data:text/javascript;base64,${Buffer.from(helper).toString("base64")}`);

function routerAt(href) {
  const initial = new URL(href, "https://example.test");
  const route = reactive({ path: initial.pathname, query: initial.search, hash: initial.hash });
  const navigations = [];
  return {
    route, navigations,
    async go(href, options) {
      navigations.push({ href, options });
      const next = new URL(href, "https://example.test");
      route.path = next.pathname;
      route.query = next.search;
      route.hash = next.hash;
    },
  };
}

test("only the owned parameters change; unrelated values and duplicates survive", () => {
  const result = patchQuery("?q=old&tab=notes&source=friend&tag=a&tag=b", ["q", "tab"], { q: "乌云剑" });
  const params = new URLSearchParams(result);
  assert.equal(params.get("q"), "乌云剑");
  assert.equal(params.has("tab"), false);
  assert.equal(params.get("source"), "friend");
  assert.deepEqual(params.getAll("tag"), ["a", "b"]);
  assert.throws(() => patchQuery("", ["q"], { floor: "53" }), /not owned/);
});

test("same-page navigation and parameter removal replace old filters without a feedback write", async () => {
  const router = routerAt("/items/?q=old&tab=notes");
  const keyword = ref("");
  const tab = ref("notes");
  const binding = createPageQueryBinding(router, [keyword, tab], {
    keys: ["q", "tab"],
    read(params) { keyword.value = params.get("q") ?? ""; tab.value = params.get("tab") ?? "notes"; },
    write: () => ({ q: keyword.value, tab: tab.value }),
  });
  try {
    binding.start();
    assert.equal(keyword.value, "old");
    await router.go("/items/?tab=equipment&q=300");
    await nextTick();
    assert.equal(keyword.value, "300");
    assert.equal(tab.value, "equipment");
    assert.equal(router.navigations.length, 1);
    // VitePress updates this same reactive query for browser back/forward too.
    router.route.query = "";
    await nextTick();
    assert.equal(keyword.value, "");
    assert.equal(tab.value, "notes");
    assert.equal(router.navigations.length, 1);
  } finally { binding.stop(); }
});

test("editing filters updates a shareable URL with replace and preserves its anchor", async () => {
  const router = routerAt("/maps/atlas?source=quest#map-list");
  const keyword = ref("");
  const map = ref("");
  const binding = createPageQueryBinding(router, [keyword, map], {
    keys: ["q", "map"],
    read(params) { keyword.value = params.get("q") ?? ""; map.value = params.get("map") ?? ""; },
    write: () => ({ q: keyword.value, map: map.value }),
  });
  try {
    binding.start();
    keyword.value = "银花婆婆";
    map.value = "500016";
    await nextTick();
    assert.equal(router.navigations.length, 1);
    const navigation = router.navigations[0];
    assert.deepEqual(navigation.options, { replace: true });
    const url = new URL(navigation.href, "https://example.test");
    assert.equal(url.searchParams.get("q"), "银花婆婆");
    assert.equal(url.searchParams.get("map"), "500016");
    assert.equal(url.searchParams.get("source"), "quest");
    assert.equal(url.hash, "#map-list");
    map.value = "";
    await nextTick();
    assert.equal(new URLSearchParams(router.route.query).has("map"), false);
  } finally { binding.stop(); }
});

test("URL-derived inferred defaults do not rewrite the incoming navigation", async () => {
  const router = routerAt("/items/?q=300");
  const tab = ref("notes");
  const binding = createPageQueryBinding(router, [tab], {
    keys: ["q", "tab"],
    read() { tab.value = "equipment"; },
    write: () => ({ q: "300", tab: tab.value }),
  });
  try {
    binding.start();
    await nextTick();
    assert.equal(tab.value, "equipment");
    assert.equal(router.navigations.length, 0);
  } finally { binding.stop(); }
});

test("shared lookup pages restore their result count within the valid range", () => {
  assert.equal(readResultLimit("120", 60, 323), 120);
  assert.equal(readResultLimit("483", 24, 483), 483);
  assert.equal(readResultLimit("99999", 24, 483), 483);
  for (const value of [null, "3", "-24", "1e4", "24.5", "all"]) {
    assert.equal(readResultLimit(value, 24, 483), 24);
  }
});

test("an unmounted or disabled bridge cannot rewrite another page", async () => {
  for (const enabled of [true, false]) {
    const router = routerAt("/search/?q=old");
    const input = ref("");
    const binding = createPageQueryBinding(router, [input], {
      keys: ["q"], enabled,
      read(params) { input.value = params.get("q") ?? ""; },
      write: () => ({ q: input.value }),
    });
    binding.start();
    input.value = "pending edit";
    router.route.path = "/quests/fire";
    router.route.query = "?from=search";
    await nextTick();
    assert.equal(router.navigations.length, 0);
    binding.stop();
    input.value = "after unmount";
    await nextTick();
    assert.equal(router.navigations.length, 0);
  }
});

test("Latin case and fullwidth input find the same real library articles", () => {
  const entries = JSON.parse(readFileSync(new URL("../docs/.vitepress/data/library.json", import.meta.url), "utf8"));
  const match = (query) => entries.filter((entry) => normalizeLookup(`${entry.title} ${entry.cat}`).includes(normalizeLookup(query))).map((entry) => entry.slug);
  assert.ok(match("PK宠").length > 0);
  assert.deepEqual(match("pk宠"), match("PK宠"));
  assert.deepEqual(match("ＰＫ宠"), match("PK宠"));
});
