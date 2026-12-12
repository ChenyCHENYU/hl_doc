import { defineConfig } from "vitepress";
import type { Plugin } from "vite";
import { readFileSync } from "node:fs";
import { resolve, extname, relative, isAbsolute, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { siteSections } from "./data/site-catalog.ts";
import { petAcquisition } from "./data/pet-acquisition.ts";
import { findPetStat, type PetStat } from "./theme/pet-stats.ts";
import { assetHost } from "./theme/assets.ts";
import { installReadingLayout } from "./theme/reading-layout.ts";
import { directory } from "./data/directory.ts";
const CONFIG_DIR = fileURLToPath(new URL(".", import.meta.url));
const firstPaint = readFileSync(resolve(CONFIG_DIR, "theme/first-paint.css"), "utf8").trim();
const ASSETS_BASE = resolve(CONFIG_DIR, "../../assets");
type SidebarGroup = { text: string; collapsed: boolean; items: { text: string; link: string }[] };
function readData(name: string) {
  return JSON.parse(readFileSync(resolve(CONFIG_DIR, "data", name), "utf-8"));
}
const helpSidebarGroups: SidebarGroup[] = readData("help-sidebar.json");
const sidebarEntries = (key: string) =>
  siteSections.find(section => section.key === key)?.entries.map(({ title, link }) => ({ text: title, link })) ?? [];

const MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

function hlLocalAssets(): Plugin {
  const handler = (req: any, res: any, next: () => void) => {
    if (!req.url || !req.url.startsWith("/hl-assets/")) return next();
    let rel: string;
    try {
      rel = decodeURIComponent(req.url.slice("/hl-assets/".length).split("?")[0]);
    } catch {
      res.statusCode = 400;
      return res.end();
    }
    const file = resolve(ASSETS_BASE, rel);
    const fromBase = relative(ASSETS_BASE, file);
    if (isAbsolute(fromBase) || /^\.\.(?:[\\/]|$)/.test(fromBase)) {
      res.statusCode = 403;
      return res.end();
    }
    try {
      const data = readFileSync(file);
      res.setHeader("Content-Type", MIME[extname(file).toLowerCase()] || "application/octet-stream");
      res.setHeader("Cache-Control", "no-store");
      res.end(data);
    } catch {
      res.statusCode = 404;
      res.end();
    }
  };
  return {
    name: "hl-local-assets",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

const petCodex: ({ id: number; name: string; element: string; sheet: string } & Parameters<typeof petAcquisition>[0])[] = readData("pet-codex.json");
const petStatRecords: PetStat[] = readData("pet-stats-2026.json");
const library: { slug: string; title: string; cat: string }[] = readData("library.json");
const petById = new Map(petCodex.map(pet => [String(pet.id), pet]));
const articleBySlug = new Map(library.map(article => [article.slug, article]));
const libraryGroups = new Map<string, typeof library>();
for (const article of library) {
  if (!libraryGroups.has(article.cat)) libraryGroups.set(article.cat, []);
  libraryGroups.get(article.cat)!.push(article);
}
const articleLink = (article?: (typeof library)[number]) => article
  ? { text: article.title, link: `/guide/library/${article.slug}` }
  : false;
const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
const base = process.env.WIKI_BASE || "/";
const deployUrl = process.env.DEPLOY_URL?.trim() ||
  (productionDomain ? `https://${productionDomain}` : undefined);

export default defineConfig({
  base,
  // The home page and sidebar each link to dozens of other pages.
  router: { prefetchLinks: false },
  transformHtml(html, id) {
    // Force dark before the first paint, including WebViews that skip inline JS.
    html = html.replace("<html ", '<html class="dark" ')
      .replace("</title>", () => `</title>\n    <style id="wiki-first-paint">${firstPaint}</style>`)
      .replace(/<link rel="preload stylesheet" href="([^"]+)" as="style"/g, '<link rel="stylesheet" href="$1"');
    if (basename(id) !== "404.html") return html;
    // VitePress leaves the app root empty on the generated error page.
    return html.replace('<div id="app"></div>', `<div id="app"></div>
    <main class="wiki-static-not-found">
      <h1>找不到这个页面</h1>
      <p>可以返回首页，或到搜索页查找资料。</p>
      <nav aria-label="继续浏览"><a href="${base}">返回首页</a><a href="${base}search/">搜索资料</a></nav>
    </main>`);
  },
  transformPageData(pageData) {
    const merchant = directory.merchants.find(m => pageData.relativePath === `market/merchants/${m.id}.md`);
    if (merchant) {
      pageData.title = `${merchant.nickname} · 商人主页${directory.demo ? "示例" : ""}`;
      pageData.description = `${merchant.servers.join("、")} · ${merchant.profile}`;
      if (directory.demo) pageData.frontmatter.head = [["meta", { name: "robots", content: "noindex" }]];
      return;
    }
    const pet = petById.get(pageData.relativePath.match(/^pets\/(\d+)\.md$/)?.[1] ?? "");
    if (pet) {
      pageData.title = `${pet.name} - 宠物图鉴`;
      const { reshape, archive } = petAcquisition(pet);
      const fields = [
        findPetStat(petStatRecords, pet).record && "2026 原稿属性",
        reshape && "灵石重塑参考",
        archive && "旧图鉴出处",
      ].filter(Boolean);
      pageData.description = `《幻灵游侠》${pet.sheet}「${pet.name}」的档案。查进化关系${fields.length ? `、${fields.join("、")}` : ""}。`;
      return;
    }
    const article = articleBySlug.get(pageData.relativePath.match(/^guide\/library\/([^/]+)\.md$/)?.[1] ?? "");
    if (article) {
      pageData.frontmatter.libraryCategory = article.cat;
      const siblings = libraryGroups.get(article.cat)!;
      const index = siblings.indexOf(article);
      pageData.frontmatter.prev = articleLink(siblings[index - 1]);
      pageData.frontmatter.next = articleLink(siblings[index + 1]);
      if (!pageData.frontmatter.description) pageData.description = `《${article.title}》收录于《幻灵游侠》玩家文库，分类为${article.cat}。`;
    }
  },
  transformHead({ head, page, description, siteConfig }) {
    const tags: typeof head = [["meta", { property: "og:description", content: description }]];
    if (deployUrl && page !== "404.md") {
      const path = page.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, siteConfig.cleanUrls ? "" : ".html");
      const url = new URL(path, deployUrl.replace(/\/?$/, "/")).href;
      tags.push(["link", { rel: "canonical", href: url }], ["meta", { property: "og:url", content: url }]);
    }
    return tags;
  },
  title: "幻灵宝典",
  description: "幻灵游侠 2.5 非官方玩家资料站 — 游戏内宝典 · 宠物图鉴 · 物品大全 · 新手指引线上化",
  lang: "zh-CN",
  appearance: "force-dark",
  head: [
    ["link", { rel: "preconnect", href: assetHost }],
    ["link", { rel: "icon", href: `${base}favicon.ico` }],
    ["meta", { name: "theme-color", content: "#171a17" }],
    ["meta", { name: "color-scheme", content: "dark" }],
    ["meta", { property: "og:site_name", content: "幻灵宝典" }],
    ["meta", { property: "og:type", content: "website" }],
  ],
  sitemap: deployUrl ? { hostname: deployUrl } : undefined,
  ignoreDeadLinks: [/^\/pets\/\d+$/],
  markdown: {
    config(md) {
      installReadingLayout(md);
      md.renderer.rules.table_open = (tokens, index, options, _env, renderer) => {
        tokens[index].attrJoin("class", "wiki-text-table");
        return renderer.renderToken(tokens, index, options);
      };
    },
  },
  vite: {
    plugins: [hlLocalAssets()],
    // Keep min/max-width media queries usable in older mobile WebViews.
    build: { cssTarget: ["safari14", "chrome88"] },
    // 允许 TWIKOO_ENV_ID 等业务变量进入客户端（默认仅 VITE_ 前缀）
    envPrefix: ["VITE_", "TWIKOO_", "DEPLOY_"],
    server: {
      watch: {
        ignored: ["**/dist/**"],
      },
    },
  },
  themeConfig: {
    logo: "/logo.png",
    skipToContentLabel: "跳到正文",
    nav: siteSections.map(({ key, title, activeMatch }) => ({ text: title, activeMatch, items: sidebarEntries(key) })),
    sidebar: {
      "/guide/": [
        { text: "总览", items: [{ text: "分类总览", link: "/guide/" }, { text: "资料源索引", link: "/guide/archive-index" }, { text: "全部栏目", link: "/guide/catalog" }] },
        ...helpSidebarGroups,
        { text: "玩家文库", items: [{ text: "文库总览", link: "/guide/library/" }] },
      ],
      "/guide/library/": [
        { text: "玩家文库", items: [{ text: "文库总览", link: "/guide/library/" }, { text: "游戏内宝典", link: "/guide/" }, { text: "资料源索引", link: "/guide/archive-index" }] },
      ],
      "/pets/": [
        {
          text: "宠物图鉴",
          items: [
            { text: "图鉴总览", link: "/pets/" },
            { text: "2026 五系属性原表", link: "/pets/attributes" },
            { text: "进化系谱大全", link: "/pets/evolutions" },
            { text: "重塑价格表", link: "/pets/prices" },
          ],
        },
      ],
      "/items/": [
        {
          text: "物品大全",
          items: [{ text: "物品条目", link: "/items/" }, { text: "商店名录", link: "/items/shops" }],
        },
      ],
      "/monsters/": [
        {
          text: "怪物手册",
          items: [
            { text: "百层天关守关阵容", link: "/monsters/" },
            { text: "天关防御参数", link: "/monsters/defence" },
            { text: "2016 天关档案", link: "/monsters/archive-2016" },
          ],
        },
      ],
      "/maps/": [{ text: "地图与天关", items: sidebarEntries("maps") }],
      "/quests/": [
        {
          text: "任务攻略",
          items: [
            { text: "总览", link: "/quests/" },
            { text: "飞升全指南（0-5 转）", link: "/quests/ascension" },
            { text: "水属性任务", link: "/quests/water" },
            { text: "木属性任务", link: "/quests/wood" },
            { text: "火属性任务", link: "/quests/fire" },
            { text: "全部飞升攻略", link: "/quests/ascend" },
            { text: "2025 新宠终极规则", link: "/quests/rules2025" },
            { text: "进化幻化公式", link: "/quests/formula" },
            { text: "手机玩与回归", link: "/quests/return" },
          ],
        },
      ],
      "/advanced/": [
        {
          text: "养成进阶",
          items: [
            { text: "总览", link: "/advanced/" },
            { text: "满属性理论（剑雨）", link: "/advanced/manxing-jianyu" },
            { text: "满属性实操（云狐）", link: "/advanced/manxing-yunhu" },
            { text: "满属性实操（AD）", link: "/advanced/manxing-ad" },
            { text: "玩法图表", link: "/advanced/charts" },
            { text: "小技巧合集", link: "/advanced/tips" },
          ],
        },
      ],
      "/heroes/": [
        {
          text: "玩家社区",
          items: sidebarEntries("community"),
        },
      ],
      "/community/": [{ text: "玩家社区", items: sidebarEntries("community") }],
      "/market/": [{ text: "玩家社区", items: sidebarEntries("community") }],
      "/resources/": [
        {
          text: "资源库",
          items: [
            { text: "总览与画廊", link: "/resources/" },
          ],
        },
      ],
      "/museum/": [
        {
          text: "历史陈列馆",
          items: [
            { text: "32 位工具生态", link: "/museum/" },
          ],
        },
      ],
      "/about/": [
        {
          text: "关于本站",
          items: [{ text: "关于本站", link: "/about/" }],
        },
      ],
    },
    outline: { label: "页面导航", level: [2, 3] },
    sidebarMenuLabel: "目录",
    docFooter: { prev: "上一页", next: "下一页" },
    returnToTopLabel: "返回顶部",
    footer: {
      message: "非官方粉丝资料站，游戏内容及版权归 网龙/天晴数码 所有，资料来源见关于本站。",
      copyright: "如有异议请联系站长撤除",
    },
  },
});
