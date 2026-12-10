export const TWIKOO_ENV_ID = import.meta.env?.TWIKOO_ENV_ID?.trim() || "";
const configuredVersion = import.meta.env?.TWIKOO_CLIENT_VERSION;
const version = typeof configuredVersion === "string" && /^\d+\.\d+\.\d+$/.test(configuredVersion)
  ? configuredVersion
  : "1.6.44";
const bundle = version.startsWith("1.") ? "twikoo.all.min.js" : "twikoo.min.js";

export interface LocalComment {
  id: number | string;
  name: string;
  content: string;
  time: number;
}

export function commentPath(relativePath: string): string {
  return "/" + relativePath.replace(/^\/+/, "").replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, ".html");
}

export function commentStorageKeys(path: string): string[] {
  const aliases = path.endsWith("/")
    ? [path, path.slice(0, -1), path + "index.html"]
    : [path, path.replace(/\.html$/, "")];
  return aliases.filter(Boolean).map((alias) => "hl-comments:" + alias);
}

export function readLocalComments(storage: Storage, keys: string[]): LocalComment[] {
  const comments = new Map<number | string, LocalComment>();
  for (const key of keys) {
    const raw = storage.getItem(key);
    if (!raw) continue;
    let entries: unknown;
    try {
      entries = JSON.parse(raw);
    } catch {
      continue;
    }
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      if (entry && (typeof entry.id === "number" || typeof entry.id === "string") &&
          typeof entry.name === "string" && typeof entry.content === "string" &&
          typeof entry.time === "number" && !Number.isNaN(new Date(entry.time).getTime()) && !comments.has(entry.id)) {
        comments.set(entry.id, entry);
      }
    }
  }
  return [...comments.values()].sort((a, b) => b.time - a.time);
}

interface Twikoo {
  init(options: { el: string; envId: string; lang: string; path: string }): Promise<unknown>;
}

let scriptReady: Promise<Twikoo> | undefined;

export function loadTwikoo() {
  if (!scriptReady) {
    scriptReady = new Promise<Twikoo>((resolve, reject) => {
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://cdn.jsdelivr.net/npm/twikoo@${version}/dist/${bundle}`;
      const fail = () => {
        script.remove();
        reject(new Error("Twikoo 客户端加载失败"));
      };
      const expiry = setTimeout(fail, 12_000);
      script.onload = () => {
        clearTimeout(expiry);
        const client = (window as Window & { twikoo?: Twikoo }).twikoo;
        if (client?.init) resolve(client);
        else fail();
      };
      script.onerror = () => {
        clearTimeout(expiry);
        fail();
      };
      document.head.appendChild(script);
    }).catch((error) => {
      scriptReady = undefined;
      throw error;
    });
  }
  return scriptReady;
}
