import { createContentLoader, type ContentData } from "vitepress";
import { readAttributes } from "./pet-attributes-source.ts";
import type { SearchEntry, SearchGroup } from "./search-core";

const headingPattern = /<h([1-6])(?:\s[^>]*)?>([\s\S]*?)<\/h\1>/gi;
const namedEntities: Record<string, string> = {
  amp: "&", apos: "'", gt: ">", lt: "<", nbsp: " ", quot: '"',
};

function readableText(html: string) {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/?(?:b|strong|em|mark|a|i|span|code)\b[^>]*>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (entity, value: string) => {
      if (!value.startsWith("#")) return namedEntities[value] ?? entity;
      const code = value.startsWith("#x") ? Number.parseInt(value.slice(2), 16) : Number(value.slice(1));
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function groupFor(url: string): SearchGroup {
  if (url.startsWith("/guide/library/")) return "文库";
  if (/^\/guide\/(topics|cards)\//.test(url)) return "专题";
  if (/^\/(quests|advanced)\//.test(url)) return "攻略";
  if (url.startsWith("/monsters/")) return "天关";
  if (url.startsWith("/maps/")) return "地图";
  if (url.startsWith("/pets/")) return "宠物";
  if (url.startsWith("/items/")) return "物品";
  return "站内";
}

function entriesFor({ url, frontmatter, html }: ContentData): SearchEntry[] {
  if (!html || url === "/" || url === "/404.html" || url === "/search/" || frontmatter.search === false) return [];
  if (/^\/pets\/(?:%5Bid%5D|\[id\]|\d+)\.html$/i.test(url)) return [];

  const headings = Array.from(html.matchAll(headingPattern));
  const pageHeading = headings.find((heading) => heading[1] === "1");
  const headingText = pageHeading ? readableText(pageHeading[2]) : "";
  const pageTitle = typeof frontmatter.title === "string" ? frontmatter.title.replace(/\s+-\s+幻灵宝典.*$/, "") : headingText;
  if (!pageTitle) return [];

  const group = groupFor(url);
  const summary = typeof frontmatter.description === "string" ? frontmatter.description : "";
  const sections = headings.filter((heading) => heading[1] !== "1");
  const intro = readableText(html.slice(0, sections[0]?.index)).replace(headingText, "").trim();
  const keywords: string[] = Array.isArray(frontmatter.keywords)
    ? frontmatter.keywords.filter((item): item is string => typeof item === "string")
    : typeof frontmatter.keywords === "string" ? frontmatter.keywords.split(/[，,、]/) : [];

  const page: SearchEntry = {
    group, title: pageTitle, url, detail: summary,
    aliases: [...keywords, headingText].filter(Boolean),
    text: intro,
  };

  return [
    page,
    ...sections.flatMap((section, position): SearchEntry[] => {
      const header = section[0].split(">", 1)[0];
      const id = header.match(/\bid="([^"]+)"/)?.[1];
      const title = readableText(section[2].replace(/<a\b[^>]*class="header-anchor"[^>]*>[\s\S]*?<\/a>/gi, ""));
      if (!id || !title) return [];
      const body = html.slice(section.index + section[0].length, sections[position + 1]?.index);
      return [{ group, title, url: `${url}#${id}`, detail: pageTitle, aliases: keywords, text: readableText(body) }];
    }),
  ];
}

export declare const data: SearchEntry[];

export default createContentLoader("**/*.md", {
  render: true,
  globOptions: { ignore: ["**/.vitepress/**", "**/node_modules/**"] },
  transform: pages => [
    ...pages.flatMap(entriesFor),
    ...readAttributes().filter(row => !row.pet).map((row): SearchEntry => ({
      group: "宠物", title: row.name, primary: true,
      url: `/pets/attributes?q=${encodeURIComponent(row.name)}&element=${row.element}`,
      detail: `2026 五系原稿 · ${row.group} · ${row.source}`,
    })),
  ],
});
