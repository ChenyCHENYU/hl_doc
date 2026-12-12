export const searchGroups = ["攻略", "地图", "宠物", "物品", "天关", "专题", "文库", "站内"] as const;
export type SearchGroup = typeof searchGroups[number];

export interface SearchEntry {
  group: SearchGroup;
  title: string;
  url: string;
  detail: string;
  aliases?: string[];
  key?: string;
  petId?: number;
  petNames?: string[];
  petAcquisition?: { reshape: string; archive: string };
  text?: string;
  primary?: boolean;
  stockItems?: { id: number; name: string; level: number }[];
  towerValues?: Partial<Record<TowerField, string>>;
}

type TowerField = "金防" | "木防" | "水防" | "火防" | "土防" | "人防" | "最大攻击" | "最大伤害" | "敏捷";

const coordinatePattern = /(?<![\d.])(\d{1,3})\s*[,，、.。/／]\s*(\d{1,3})(?![\d.])/g;
const knownTerms = new Map([
  ["飛升", "飞升"], ["飛昇", "飞升"], ["功徳", "功德"], ["飛泯滅", "飞泯灭"],
  ["天關", "天关"], ["寵物", "宠物"], ["地圖", "地图"], ["紅利", "红利"],
  ["小叮咚", "小丁咚"], ["造福众生", "照福众生"], ["熔浆地狱", "焰浆地狱"],
  ["鬥寵", "斗宠"], ["斗寵", "斗宠"], ["鬥宠", "斗宠"], ["轉", "转"], ["層", "层"], ["關", "关"],
  ["任務", "任务"], ["創建", "创建"], ["幫派", "帮派"],
  ["銀行", "银行"], ["進化", "进化"], ["鍛造", "锻造"], ["裝備", "装备"],
  ["烏雲劍", "乌云剑"], ["購買", "购买"], ["買", "买"], ["哪裡", "哪里"], ["什麼", "什么"], ["條件", "条件"],
  ["防禦", "防御"], ["傷害", "伤害"], ["攻擊", "攻击"],
]);
const knownTermPattern = new RegExp([...knownTerms.keys()].join("|"), "g");

export function cleanSearchText(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(knownTermPattern, (word) => knownTerms.get(word) ?? word)
    .replace(/(?<!\d)[1-5](?=\s*转)/g, (level) => "一二三四五"[Number(level) - 1]);
}

export function compactSearchText(text: string) {
  return cleanSearchText(text).replace(/[^\p{Letter}\p{Number}]+/gu, "");
}

type IndexedEntry = ReturnType<typeof indexEntry>;
const archiveGroups = new Set<SearchGroup>(["文库", "专题"]);

function coords(text: string) {
  return Array.from(text.matchAll(coordinatePattern), ([, x, y]) => `${Number(x)},${Number(y)}`);
}

export function indexEntry(entry: SearchEntry) {
  const content = [entry.detail, entry.text ?? ""].join(" ");

  return {
    entry,
    title: compactSearchText(entry.title),
    aliases: (entry.aliases ?? []).map(compactSearchText).filter(Boolean),
    detail: compactSearchText(entry.detail),
    body: compactSearchText(entry.text ?? ""),
    coords: new Set(coords(cleanSearchText(`${entry.title} ${content} ${entry.aliases?.join(" ") ?? ""}`))),
    stocks: entry.stockItems?.map((stock) => ({ ...stock, key: compactSearchText(stock.name) })),
  };
}

const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh", { granularity: "word" }) : null;
const conversationalTerms = new Set([
  "怎么", "如何", "哪里", "在哪", "多少", "有啥", "什么", "请问", "可以", "才能",
  "帮我", "看看", "查查", "来着", "的一", "的吗", "呢", "吗", "啊",
]);

type SearchIntent =
  | { kind: "step"; quest: "fire" | "water" | "wood"; number: number }
  | { kind: "floor"; number: number; archive: boolean; field?: TowerField }
  | { kind: "ascension"; number: number }
  | { kind: "pet"; name: string; action: "acquire" | "capture" | "reshape" | "evolve" }
  | { kind: "shop"; name: string };

const hanDigits = "零一二三四五六七八九";
const ordinal = "([0-9]{1,3}|[零〇一二两三四五六七八九十百]{1,6})";
const defenceField = "([金木水火土](?:系)?(?:宠(?:物)?)?(?:防御|防)|人防(?:需求)?|最大攻击|最大伤害|敏捷)";
const stepPhrase = new RegExp(`^([火水木])(?:(?:属性)?任务第?${ordinal}(?:步|关)?|行令第?${ordinal}(?:步|号)?)$|^神木令第?${ordinal}(?:步|号)?$`);
const floorPhrase = new RegExp(`^(?:(2016)天关|天关)?第?${ordinal}(?:关|层)?${defenceField}?$`);

export function readOrdinal(value: string): number {
  if (/^\d+$/.test(value)) return Number(value);
  const digits = value.replaceAll("〇", "零").replaceAll("两", "二");
  if (/^[零一二三四五六七八九]{1,3}$/.test(digits)) {
    return Number([...digits].map((digit) => hanDigits.indexOf(digit)).join(""));
  }
  const form = digits.match(/^(?:([一二三四五六七八九])百)?(?:零)?(?:([一二三四五六七八九])?(十))?([一二三四五六七八九])?$/);
  if (!form) return 0;
  const [, hundreds, tens, hasTen, ones] = form;
  return (hundreds ? hanDigits.indexOf(hundreds) * 100 : 0)
    + (hasTen ? (tens ? hanDigits.indexOf(tens) : 1) * 10 : 0)
    + (ones ? hanDigits.indexOf(ones) : 0);
}

function trimQuestion(value: string) {
  const compact = compactSearchText(value);
  return compact.replace(/^(?:请问|帮我(?:查一下|查查|看看|查)?)(?=.+)/, "")
    .replace(/(?<=.)(?:需要什么|要带什么|要什么|有什么要求|需要哪些材料|是多少|要多少|多少|怎么做|怎么过|怎么拿|如何完成|在哪里抓|在哪抓|哪里抓|在哪里|在哪|吗|呢|啊)$/, "");
}

function parseIntent(phrase: string, question: string): SearchIntent | undefined {
  const step = phrase.match(stepPhrase);
  if (step) {
    const quest = step[1] === "火" ? "fire" : step[1] === "水" ? "water" : "wood";
    return { kind: "step", quest, number: readOrdinal(step[2] ?? step[3] ?? step[4]) };
  }

  const floor = /天关|第|关|层/.test(phrase) ? phrase.match(floorPhrase) : null;
  if (floor) {
    const field = floor[3]?.replace(/^([金木水火土])(?:系)?(?:宠(?:物)?)?(?:防御|防)$/, "$1防").replace("人防需求", "人防") as TowerField | undefined;
    return { kind: "floor", number: readOrdinal(floor[2]), archive: Boolean(floor[1]), field };
  }

  const ascension = phrase.match(/^(?:飞升|飞)?第?([一二三四五])转(?:飞升|条件|要求|攻略)?$/);
  if (ascension) return { kind: "ascension", number: hanDigits.indexOf(ascension[1]) };

  const shop = phrase.match(/^(.+?)(?:在哪里买(?:到|的)?|在哪买(?:到|的)?|哪里买(?:到|的)?|去哪买(?:到)?|怎么买|哪里有卖|哪个店卖)$|^(?:去哪里买|哪里买|在哪买|购买)(.+)$/);
  if (shop) return { kind: "shop", name: shop[1] ?? shop[2] };

  const petQuestion = question
    .replace(/^(?:请问|帮我(?:查一下|查查|看看|查)?)(?=.+)/, "")
    .replace(/[吗呢啊呀]+$/, "");
  const patterns = [
    ["reshape", /^(.+?)(?:重塑(?:价格|价|需要多少灵石|要多少灵石|多少灵石|多少钱)?|(?:需要|要|花)?多少灵石|灵石价格|怎么重塑)$/],
    ["capture", /^(.+?)(?:去哪里?|在哪里?|哪里?能?|怎么)(?:抓|捉)(?:到)?$|^(?:去哪里?|在哪里?|哪里?能?)(?:抓|捉)(?:到)?(.+)$/],
    ["acquire", /^(.+?)(?:从哪(?:里)?获得|怎么获得|如何获得|如何获取|怎么获取|从哪来|怎么得(?:到)?|怎么弄到|获取方式|出处)$/],
    ["evolve", /^(.+?)(?:进化路线|进化系谱|进化图|怎么进化|如何进化|进化成什么|由什么进化|怎么来的)$/],
  ] as const;
  for (const [action, pattern] of patterns) {
    const match = petQuestion.match(pattern);
    if (match) {
      const name = match[1] ?? match[2];
      return { kind: "pet", action, name: name.replace(/(?:这只)?宠物$/, "") || name };
    }
  }
}

function parseQuery(query: string) {
  const value = cleanSearchText(query.trim()).slice(0, 150);
  const coordinates = coords(value);
  const remainder = value.replace(coordinatePattern, " ");
  const collapsed = trimQuestion(remainder);
  const intent = parseIntent(collapsed, compactSearchText(remainder));
  const phrase = intent?.kind === "shop" ? intent.name : collapsed;
  const words = (remainder.match(/[\p{Letter}\p{Number}]+/gu) ?? []).filter((word) => !conversationalTerms.has(word));
  const segmented = segmenter && !coordinates.length && words.length <= 1 && phrase.length > 3
    ? Array.from(segmenter.segment(phrase))
      .filter(({ isWordLike, segment }) => isWordLike && !conversationalTerms.has(segment))
      .map(({ segment }) => segment)
    : words;
  return { phrase, coordinates, terms: words, segmented, intent };
}

function scoreTerm(item: IndexedEntry, term: string): number {
  if (!term) return 0;
  if (item.title === term) return 120;
  if (item.aliases.includes(term)) return 104;
  if (item.title.startsWith(term)) return 88;
  if (item.title.includes(term)) return 80;
  if (item.aliases.some((alias) => alias.startsWith(term))) return 72;
  if (item.aliases.some((alias) => alias.includes(term))) return 56;
  if (item.detail.includes(term)) return 36;
  return item.body.includes(term) ? 20 : 0;
}

function scoreTerms(item: IndexedEntry, terms: string[]) {
  if (!terms.length) return 0;
  const scores = terms.map((term) => scoreTerm(item, term));
  return scores.includes(0) ? 0 : scores.reduce((sum, score) => sum + score, 0) / scores.length;
}

function intentScore(item: IndexedEntry, intent: SearchIntent | undefined): number {
  if (!intent) return 0;
  if (intent.kind === "step") {
    return item.entry.group === "攻略" && item.entry.url.replace(/\.html(?=#|$)/, "") === `/quests/${intent.quest}#${intent.quest}-step-${intent.number}` ? 350 : 0;
  }
  if (intent.kind === "floor") {
    const floor = String(intent.number);
    const historical = item.entry.url.startsWith("/monsters/archive-2016");
    if (item.entry.group === "天关" && item.aliases.includes(`天关${floor}`)) {
      const damage = item.entry.url.includes("tab=damage");
      if (item.entry.url.includes("view=roster")) return !intent.archive && !intent.field ? (intent.number >= 79 ? 360 : 340) : 0;
      if (intent.field && !item.entry.towerValues?.[intent.field]) return 0;
      if (intent.field === "最大伤害") return damage ? 375 : 0;
      return !intent.archive && !historical ? 350 : historical ? 315 : 0;
    }
    return !intent.archive && !intent.field && item.entry.group === "地图" && [
      `天关第${floor}层`, `天关${floor}层`,
    ].includes(item.title) ? 230 : 0;
  }
  if (intent.kind === "ascension") {
    return item.entry.group === "攻略" && item.entry.url.replace(/\.html(?=#|$)/, "") === `/quests/ascension#asc-stage-turn${intent.number}` ? 330 : 0;
  }
  if (intent.kind === "pet") {
    if (item.entry.group !== "宠物" || item.entry.petId == null) return 0;
    if (item.title === intent.name) return 370;
    return item.entry.petNames?.some(name => compactSearchText(name) === intent.name) ? 345 : 0;
  }
  return item.stocks?.some((stock) => stockMatches(stock, intent.name)) ? 350 : 0;
}

function stockMatches(stock: { id: number; key: string }, term: string) {
  const id = term.match(/^(?:物品编号|装备编号|装备)?(\d+)$/)?.[1];
  return id ? String(stock.id) === id : stock.key === term;
}

function searchDestinations(item: IndexedEntry, intent: SearchIntent | undefined): SearchEntry[] {
  if (intent?.kind === "pet" && intentScore(item, intent)) {
    const section = intent.action === "evolve" ? "pet-evolution" : "pet-acquisition";
    return [{ ...item.entry, url: `${item.entry.url}#${section}` }];
  }
  if (intent?.kind !== "shop") return [item.entry];
  const stocks = item.stocks?.filter((stock) => stockMatches(stock, intent.name)) ?? [];
  if (!stocks.length) return [item.entry];
  const [path, query] = item.entry.url.split("?");
  return stocks.map((stock) => {
    const params = new URLSearchParams(query);
    params.set("q", String(stock.id));
    const stockDetail = [`档案货架有 ${stock.name}`, `物品编号 ${stock.id}`, stock.level > 0 && `需求 ${stock.level} 级`]
      .filter(Boolean).join(" · ");
    return { ...item.entry, url: `${path}?${params}`, detail: stockDetail };
  });
}

export function matchSearch(index: IndexedEntry[], query: string, group?: SearchGroup): SearchEntry[] {
  const { phrase, coordinates, terms, segmented, intent } = parseQuery(query);
  if (!phrase && !coordinates.length) return [];

  const scored = index.flatMap((item, order) => {
    if (group && group !== item.entry.group) return [];
    if (coordinates.some((point) => !item.coords.has(point))) return [];
    const destination = intentScore(item, intent);
    // A numbered route is an identity lookup, so broader text matches are misleading.
    if (intent?.kind === "step" || intent?.kind === "floor") {
      return destination ? [{ item, score: destination, order }] : [];
    }

    const direct = scoreTerm(item, phrase);
    const multi = terms.length > 1 ? scoreTerms(item, terms) * 0.83 : 0;
    const inferred = segmented.length > 1 || segmented[0] !== phrase ? scoreTerms(item, segmented) * 0.7 : 0;
    const score = Math.max(destination, direct, multi, inferred);
    if (phrase && !score) return [];

    const archivePenalty = archiveGroups.has(item.entry.group) && score < 80 ? 8 : 0;
    const referenceBonus = coordinates.length && item.entry.group === "地图" ? 18 : 0;
    const primaryBonus = item.entry.primary && score >= 80 ? 20 : 0;
    return [{ item, score: score + referenceBonus + primaryBonus - archivePenalty, order }];
  });

  return scored.sort((a, b) => b.score - a.score || a.order - b.order).flatMap(({ item }) => searchDestinations(item, intent));
}

export function isDirectSearchMatch(entry: SearchEntry, query: string): boolean {
  const { phrase, coordinates, intent } = parseQuery(query);
  if (!phrase) return false;
  const item = indexEntry(entry);
  if (coordinates.some((point) => !item.coords.has(point))) return false;
  if (intentScore(item, intent)) return true;
  if (intent) return false;
  // A bare ID or generic nickname can refer to entities in different data sources.
  return !/^\d+$/.test(phrase) && (item.title === phrase ||
    ((entry.primary === true || (entry.group === "地图" && coordinates.length > 0)) && item.aliases.includes(phrase)));
}

export function selectDirectSearchMatch(entries: SearchEntry[], query: string): SearchEntry | null {
  const [first, ...others] = entries;
  if (!first || !isDirectSearchMatch(first, query)) return null;
  const { intent } = parseQuery(query);
  if (intent?.kind === "shop") {
    return others.some((other) => other.stockItems?.some((stock) =>
      stockMatches({ id: stock.id, key: compactSearchText(stock.name) }, intent.name))) ? null : first;
  }
  const title = compactSearchText(first.title);
  return others.some((other) => other.group === first.group && compactSearchText(other.title) === title) ? null : first;
}

export function searchExcerpt(entry: SearchEntry, query: string, maxLength = 122) {
  const phrase = query.trim();
  const { phrase: normalized, terms, segmented, coordinates, intent } = parseQuery(phrase);
  const field = intent?.kind === "floor" ? intent.field : undefined;
  const fieldValue = field ? entry.towerValues?.[field] : undefined;
  if (fieldValue) return `${field} ${fieldValue} · ${entry.detail}`;
  if (intent?.kind === "pet" && intentScore(indexEntry(entry), intent)) {
    if (intent.action === "reshape") return entry.petAcquisition?.reshape || "现有重塑价格表未收录这一形态，可查看图鉴中的进化与获取线索。";
    if (intent.action === "capture") return entry.petAcquisition?.archive
      ? `旧图鉴出处：${entry.petAcquisition.archive}` : "旧图鉴未注明捕捉地点，可查看已收录的获取方式。";
    if (intent.action === "evolve") return "打开档案，查看这个形态所在的进化系谱。";
    return entry.petAcquisition?.reshape || entry.petAcquisition?.archive || entry.detail;
  }
  const full = [entry.detail, entry.text ?? ""].join(" ").trim();
  if (full.length <= maxLength) return full;

  const reference = Array.from(full.matchAll(coordinatePattern)).find((match) =>
    coordinates.includes(`${Number(match[1])},${Number(match[2])}`),
  );
  const focus = [...new Set([intent?.kind === "floor" ? intent.field ?? "" : "", phrase, normalized, ...terms, ...segmented])]
    .filter((part) => part.length > 1)
    .map((part) => full.toLowerCase().indexOf(part.toLowerCase()))
    .find((position) => position >= 0);
  const start = Math.max(0, (reference?.index ?? focus ?? 0) - 32);
  const end = Math.min(full.length, start + maxLength);
  return `${start ? "…" : ""}${full.slice(start, end)}${end < full.length ? "…" : ""}`;
}

export function highlights(text: string, query: string) {
  const { phrase, terms, segmented, coordinates, intent } = parseQuery(query);
  const values = [...new Set([query.trim(), phrase, intent?.kind === "floor" ? intent.field ?? "" : "", intent?.kind === "pet" ? intent.name : "", ...terms, ...segmented])]
    .filter((term) => term.length > 1)
    .sort((a, b) => b.length - a.length);
  const escaped = values.map((value) => value.replace(/[.*+?^$${}()|[\]\\]/g, "\\$&"));
  const points = coordinates.map((point) => {
    const [x, y] = point.split(",");
    return `(?<![\\d.])${x}\\s*[,，、.。/／]\\s*${y}(?![\\d.])`;
  });
  const ordinalMatch = intent?.kind === "step" || intent?.kind === "floor"
    ? `(?:${intent.kind === "floor" ? "天关(?:第)?" : { water: "水行令", fire: "火行令", wood: "神木令" }[intent.quest]})\\s*${intent.number}(?!\\d)` : "";
  const parts = [ordinalMatch, ...escaped, ...points].filter(Boolean);
  if (!parts.length) return [{ text, hit: false }];
  return text.split(new RegExp(`(${parts.join("|")})`, "gi"))
    .flatMap((part, index) => part ? [{ text: part, hit: index % 2 === 1 }] : []);
}
