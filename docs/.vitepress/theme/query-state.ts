import { onBeforeUnmount, onMounted, watch, type WatchSource } from "vue";

type QueryPatch = Record<string, string | null | undefined>;
interface QueryRouter {
  route: { path: string; query: string; hash: string };
  go(href: string, options?: { replace?: boolean }): Promise<unknown>;
}
interface QueryOptions {
  keys: readonly string[];
  read(params: URLSearchParams): void;
  write(): QueryPatch;
  enabled?: boolean;
}

export function normalizeLookup(value: string) {
  return value.normalize("NFKC").toLowerCase().trim();
}

export function readResultLimit(value: string | null, initial: number, total: number) {
  if (!value || !/^\d+$/.test(value)) return initial;
  return Math.min(Math.max(initial, Number(value)), Math.max(total, initial));
}

/** Replace only this view's parameters; preserve unrelated parameters and hash. */
export function patchQuery(query: string, keys: readonly string[], patch: QueryPatch) {
  if (Object.keys(patch).some((key) => !keys.includes(key))) {
    throw new Error("Query patch contains a parameter not owned by this view");
  }
  const params = new URLSearchParams(query);
  for (const key of keys) {
    const value = patch[key];
    if (value == null || value === "") params.delete(key);
    else params.set(key, value);
  }
  const result = params.toString();
  return result ? `?${result}` : "";
}

/** Explicit lifecycle entry points also let the reactive bridge be tested without a browser. */
export function createPageQueryBinding(router: QueryRouter, sources: WatchSource[], options: QueryOptions) {
  let ready = false;
  let ownerPath = "";
  let lastState = "";
  const stateKey = (patch: QueryPatch) => JSON.stringify(options.keys.map((key) => [key, patch[key] || ""]));

  function read() {
    options.read(new URLSearchParams(router.route.query));
    // Reading a URL may infer a default tab or reject invalid parameters. Do not
    // immediately rewrite that navigation, nor produce a read/write feedback loop.
    lastState = stateKey(options.write());
  }

  const stopRoute = watch(() => [router.route.path, router.route.query], () => {
    if (ready && ownerPath === router.route.path) read();
  }, { flush: "sync" });
  const stopState = watch(sources, () => {
    if (!ready || ownerPath !== router.route.path) return;
    const patch = options.write();
    const state = stateKey(patch);
    if (state === lastState) return;
    lastState = state;
    const query = patchQuery(router.route.query, options.keys, patch);
    if (query === router.route.query) return;
    void router.go(`${ownerPath}${query}${router.route.hash}`, { replace: true });
  }, { flush: "post" });

  return {
    start() {
      if (options.enabled === false) return;
      ownerPath = router.route.path;
      read();
      ready = true;
    },
    stop() {
      ready = false;
      stopRoute();
      stopState();
    },
  };
}

export function usePageQuery(router: QueryRouter, sources: WatchSource[], options: QueryOptions) {
  const binding = createPageQueryBinding(router, sources, options);
  onMounted(binding.start);
  onBeforeUnmount(binding.stop);
}
