import type { MarkdownRenderer } from "vitepress";

// Both VitePress pages and the search index render the original, generated
// Markdown. Parse only the known article bodies, never frontmatter or Vue tags.
const articlePath = /^guide\/(?:library\/((?:bd|lib)-\d+)|topics\/(help(?:20|46|47|50|51|63|65)))\.md$/;
const numberedTitle = /^(?:[一二三四五六七八九十]{1,3}[、，.．]|[（(][一二三四五六七八九十]+[)）])[^*<>[\]。！？]{1,25}[。！]?$/;
const trainingTitle = /^[金木水火土]属性(?:宠物)?练[级宠]路线[:：]?$/;
const shortHelpTitle = /^(?:1、安家置业|2、房屋交易|创招的条件|如何调整招数|可以使用的内力上限|可以选择的攻击系数|攻击效果的计算|攻击效果超过1000的招数|施展系数和使用等级|世界的主要角色|世界地理分布|社会关系 · 建筑物 · 经济活动|遇到问题如何求救|第[一二三四]、.{2,10}。|[^。！？?]{2,22}[?？])$/;

// Link the long quest narratives to the point where each group of tokens
// starts. Match the original phrase instead of relying on paragraph numbers.
const questSections: Record<string, [string, string][]> = {
  "bd-157": [
    ["绿洲东郊的“[酷毙象]", "神木令 1–6"],
    ["“神木令7”在踏雪原", "神木令 7–12"],
    ["宠物乐园4楼的“[蓝蹄先生]", "神木令 13–18"],
    ["得到“神木令18”后", "选择通灵或冥灵"],
  ],
  "bd-314": [
    ["良禽择木而栖", "水行令 1–6"],
    ["“[乌哩头](/pets/119)小弟”", "水行令 7–12"],
    ["独木原的“[欧欧]", "水行令 13–18"],
    ["水族有一件世代相传的镇族之宝", "水行令 19–24"],
    ["水系幻灵兽是所有幻灵兽中最庞大的一系", "选择霸王令或奇云令"],
  ],
  "bd-315": [
    ["双印谷逆之洞窟外", "火行令 1–6"],
    ["百兽之王辛巴最喜欢", "火行令 7–12"],
    ["梦佛窟外可以找到晓风", "火行令 13–19"],
    ["在断壁找到悠然老人", "选择魅影或碧云"],
  ],
};

function section(slug: string, line: string) {
  if (questSections[slug]) {
    const match = questSections[slug].find(([start]) => line.startsWith(start));
    if (match) return `## ${match[1]}\n\n${line}`;
    if (/^(?:通灵剧情|冥灵剧情|魅影剧情|碧云剧情|霸王令任务|奇云令任务)[:：]?$/.test(line)) return `## ${line}`;
  }
  if (slug === "lib-078" && /^[一二三四五][:：]/.test(line)) return `## ${line}`;
  if (slug === "lib-078" && /^[（(][一二三四五][)）]/.test(line)) return `### ${line}`;
  if (slug === "lib-091" && /^[二三四五]：/.test(line)) return `## ${line}`;
  if (slug === "bd-233" && line === "首先加攻减防的过程 加攻 减防") return "## 首先加攻减防的过程";
  if (slug === "bd-291") {
    if (/^(?:幻灵[仙魔]道|另外附上各个幻灵职业的优势：)$/.test(line)) return `## ${line}`;
    if (/^\d+\. 幻灵.{2}守护佩支线任务/.test(line)) return `### ${line}`;
  }
  if (/^bd-02[56]$/.test(slug) && /^\*\*\d\*\*：.{2,6}（.{2}）$/.test(line)) return `## ${line}`;
  if (slug === "lib-156" && /^\[[^\]]{1,14}\]$/.test(line)) return `## ${line.slice(1, -1)}`;
  if (slug === "lib-009" && /^(水城地图|山城地区|新山城地图|树城地区|西域大漠|雪城地区|深蓝海底|剥皮地狱|天空之城)$/.test(line)) return `## ${line}`;
  if (slug === "bd-151" && /^(?:城市代码：|\d+\. .+|16天空之城地图名称及代码)$/.test(line)) return `## ${line}`;
  if (slug.startsWith("help") && shortHelpTitle.test(line)) return `## ${line}`;
  if (numberedTitle.test(line) || trainingTitle.test(line)) return `## ${line}`;
  return line;
}

function table(headers: string[], rows: string[][]) {
  const row = (cells: string[]) => "| " + cells.map(cell => cell.replaceAll("|", "\\|")).join(" | ") + " |";
  return [row(headers), row(headers.map(() => "---")), ...rows.map(row)].join("\n");
}

const statHeaders = ["宠物", "等级", "攻", "防", "敏", "血", "五行", "备注"];

function distribution(body: string) {
  const blocks: string[] = [];
  let rows: string[][] = [];
  let area = "";
  function flush() {
    if (rows.length) blocks.push(table(["地点", ...statHeaders], rows));
    rows = [];
  }
  for (const line of body.split("\n").map(line => line.trim()).filter(Boolean)) {
    const region = line.match(/^<\s*([\u3400-\u9fff\d]+)\s*>(?:\s*TOP)?$/);
    if (region) {
      flush();
      area = region[1];
      blocks.push(`## ${area}`);
      continue;
    }
    const place = line.match(/^\\-(.+?)\s*-(.*)$/);
    if (place || /^(?:[\u3400-\u9fff]+(?: *\(.{1,14}[)）])?|\*\*[三四]层\*\*：.+)$/.test(line)) {
      area = place ? place[1] + place[2] : line;
      continue;
    }
    const record = line.match(/^((?:战斗过[- ]?)?(?:\[[^\]]+\]\(\/pets\/\d+\)|[\u3400-\u9fff]+)) *(\d+) (\d+) (\d+) (\d+)(?: (\d+))? *([金木水火土]?)(.*)$/);
    const reversed = line.match(/^(\d+) (\S+) (\d+) (\d+) (\d+) (\d+)(.*)$/);
    if (record) {
      const [, pet, level, atk, def, speed, hp, element, note] = record;
      rows.push([area, pet, level, atk, def, speed, hp ?? "", element, note.trim()]);
    } else if (reversed) {
      const [, level, pet, atk, def, speed, hp, note] = reversed;
      rows.push([area, pet, level, atk, def, speed, hp, "", note.trim()]);
    } else {
      // Keep short or ambiguous original records in one field. Never fill in
      // missing stats or infer a column from the size of a number.
      rows.push([area, "", "", "", "", "", "", "", line]);
    }
  }
  flush();
  return blocks.join("\n\n");
}

const forgeColumns: Record<string, string[]> = {
  "步骤 敏捷 攻击 材料": ["步骤", "敏捷", "攻击", "材料"],
  "步骤 攻击属性 防御属性": ["步骤", "攻击属性", "防御属性", "材料"],
  "步骤 所加防御 所减内力 其他说明": ["步骤", "所加防御", "所减内力", "其他说明"],
  "步骤 防御 敏捷 其他说明": ["步骤", "防御", "敏捷", "其他说明"],
  "步骤－甲防－减内": ["步骤", "甲防", "减内", "材料"],
};

function recipes(body: string) {
  const blocks = body.split(/\n{2,}/);
  const output: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const title = Object.keys(forgeColumns).find(t => block.endsWith(t));
    if (!title) {
      output.push(block);
      continue;
    }
    const rows: string[][] = [];
    for (let j = i + 1; j < blocks.length; j++) {
      const match = blocks[j].match(/^(\d+) ([+-]?\d+) ([+-]?\d+) (.+)$/);
      if (!match) break;
      rows.push(match.slice(1));
    }
    if (rows.length < 2) {
      output.push(block);
      continue;
    }
    const intro = block.slice(0, -title.length).trim();
    if (intro) output.push(intro);
    output.push(table(forgeColumns[title], rows));
    i += rows.length;
  }
  return output.join("\n\n")
    .replace(/(?:第\d+个极限内带 \d+内){3,}/g, series =>
      series.replace(/第(\d+)个极限内带 (\d+)内/g, "- 第$1个极限内带 **$2内**\n") + "\n")
    .replace(/敏(?=加敏到\d+ 加(?:第|\d))/g, "敏\n\n");
}

// The older export wraps cells in hard breaks, occasionally even in
// the middle of one record. Require numbered rows in their original order.
function wrappedTable(block: string) {
  if (!block.startsWith("步骤 ") || !block.includes("  \n")) return block;
  const flat = block.replace(/\s+/g, " ").trim();
  const title = Object.keys(forgeColumns).find(t => flat.startsWith(t + " "));
  if (!title) return block;
  const lines = flat.slice(title.length).trim().split(/ (?=\d{1,2} [+-]?\d+ [+-]?\d+ )/);
  const rows = lines.map(line => line.match(/^(\d+) ([+-]?\d+) ([+-]?\d+) (.*)$/)?.slice(1) ?? []);
  if (rows.length < 3 || !rows.every((r, i) => Number(r[0]) === i + 1)) return block;
  const final = rows.at(-1)!;
  const last = final[3].match(/^(.+) (29 用极限甲给衣服.+)$/);
  if (last) final[3] = last[1];
  return table(forgeColumns[title], rows) + (last ? "\n\n" + last[2] : "");
}

function festivalRecipe(body: string) {
  return body
    .replace(/(加攻 减防 |毒药加攻 减防 )((?:\d+ (?:\d+ (?:第\d+个极限甲|加防\d+甲)|第\d+个极限武器 \d+) *){3,})/g,
      (_, label: string, data: string) => {
        const rows = [...data.matchAll(/(\d+) (?:(\d+) (第\d+个极限甲|加防\d+甲)|(第\d+个极限武器) (\d+))/g)]
          .map(([, atk, def, material, equipment, unchanged]) => [atk, def ?? unchanged, material ?? equipment]);
        return label.trim() + "\n\n" + table(["加攻", "减防", "材料"], rows) + "\n\n";
      })
    .replace(/(加内力过程：|加血过程：) /g, "\n\n## $1\n\n")
    .replace(/ (?=\d{1,2}(?:，武器|，不降修| 第[123]个极限鞋| 将武器炼化到))/g, "\n\n");
}

function breakLongParagraph(block: string) {
  if (!block.includes("  \n") || block.length < 255 || /^(?:\||:::|<)/.test(block)) return block;
  const paragraphs: string[] = [];
  let current = "";
  for (const line of block.split("  \n")) {
    const newEntry = /^(?:\*\*)?(?:[^=\s]{1,8}=|第?\d+[、，:：。]|\d+-\*\*\d+级|\d+关|\[[^\]]+\]\(\/pets\/\d+\)\*\*：)/.test(line);
    if (current && (newEntry || (current.length > 130 && /[。！？!?)]$/.test(current)))) {
      paragraphs.push(current);
      current = "";
    }
    current += (current ? "  \n" : "") + line;
  }
  return [...paragraphs, current].join("\n\n");
}

function reflowLegacy(body: string) {
  return body
    .replace(/28 6601\n\n5940 /g, "28 6601 5940 ")
    .split(/\n{2,}/).map(wrappedTable).map(breakLongParagraph).join("\n\n");
}

function directory(body: string) {
  return body.replace(/^(?:Id=\d+=|Zone\d+=|\w+\.map\b|pet\d+\.?ani)(.*)$/gm,
    (line: string, value: string) => `- \`${line.substring(0, line.length - value.length)}\` ${value.trim()}`)
    .replace(/\n\n(?=- `)/g, "\n");
}

// Only replace runs of complete records. The historical exports sometimes
// stop mid-table, so keep unmatched lines in their original order.
function rowsToTable(body: string, pattern: RegExp, labels: string[]) {
  const lines = body.split(/\n{2,}/);
  const blocks: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const rows: string[][] = [];
    for (let j = i; j < lines.length; j++) {
      const match = lines[j].trim().match(pattern);
      if (!match) break;
      rows.push(match.slice(1).map(v => v ?? ""));
    }
    if (rows.length < 2) blocks.push(lines[i]);
    else {
      blocks.push(table(labels, rows));
      i += rows.length - 1;
    }
  }
  return blocks.join("\n\n");
}

function towerRecords(body: string) {
  // The same three tables occur in two Mission archives and the player
  // handbook. Join the latter's wrapped lines before reading identical rows.
  body = body.replace(/\*\*天关挂机快速练级的参考\*\*/g, "天关挂机快速练级的参考\n\n")
    .replace(/  \n(?=\d{2}关|\d{2}(?: |\n)|\d+级打|[一二三]战一级)/g, "\n\n")
    .replace(/  \n/g, " ")
    .replace(/^(天关挂机参考表|天关挂机快速练级的参考|[一二三]战一级|天关挂机的人防和人敏.+|天关61关－80关.+)$/gm, "## $1")
    .replace(/^关数 怪物等级 属性 人防 人敏\n\n/m, "")
    .replace(/^关数 怪物\/等级 攻\/防\/敏\/血 红色是敏比怪低的建议值 蓝色是敏比怪高的建议值\n\n/m, "");
  body = rowsToTable(body, /^(\d{2}) (\S+\d{4}) (\S+) (\S+) (\S+)$/, ["关数", "怪物与等级", "攻/防/敏/血", "敏比怪低", "敏比怪高"]);
  body = rowsToTable(body, /^([\d*]+级\**打.+?一战一级) (个人第.+各关)$/, ["等级条件", "对应关卡"]);
  body = rowsToTable(body, /^(\d+关)(\S+?)， *(人[^，]+)(?:， *(宠.+))?$/, ["关数", "怪物", "人物等级", "宠物等级"]);
  return rowsToTable(body, /^(\d{2}) (\d{4}\S+) ([金木水火土]) (\d+\+) (\d+\+(?: .+)?)$/, ["关数", "怪物等级", "属性", "人防", "人敏"]);
}

function shapeBody(slug: string, body: string) {
  if (slug === "bd-002") return distribution(body);
  if (slug === "lib-009") {
    // This archive used the first data record as the table header.
    body = body.replace(/^(\| [^\n]+ \|)\n(\| --- [^\n]+\|)$/gm, (_, first: string, divider: string) => {
      const labels = statHeaders.slice(0, divider.split("|").length - 2);
      return `| ${labels.join(" | ")} |\n${divider}\n${first}`;
    });
  }
  if (/^(bd-029|bd-279|lib-097)$/.test(slug)) body = towerRecords(body);
  if (slug === "help20") {
    body = rowsToTable(body, /^(.{2})\(([A-Z])\) (F\d)$/, ["动作", "字母键", "功能键"]);
  }
  if (slug === "lib-027") {
    // Step 7 starts at the end of step 6. Fold the split attribute lines
    // before looking for numbered operations. Preserve the original h3 IDs.
    body = body.replace(/  \n(?=### )/g, "\n\n")
      .replace(/  \n(?=[+\-\d]|极限头饰)/g, " ")
      .replace(/ (?=(?:[3-9]|1[0-3567])\. *(?:极限|水城|用草|草鞋))/g, "\n\n")
      .replace(/^(极限鞋[^\n]+?)-+>/gm, "$1 → ");
    body = rowsToTable(body, /^(\d+)\. *(.+?)-{2,}>(.+)$/, ["步骤", "材料及操作", "炼化结果"]);
  }
  if (slug === "lib-078") {
    body = body
      .replace(/^\| Quote: \|\n\| --- \|\n\| (.+) \|$/gm, (_, content: string) =>
        "> " + content.replace(/ (?=\d[、:])/g, "\n>\n> "))
      .replace(/^(\d:.*?)-{4,}(加.+?) *$/gm, "$1 → **$2**\n");
  }
  if (slug === "bd-162") {
    body = body.replace(/^人物等级 所需要经验 挂练功房所需要时间 累计((?:\n\n\d+ \d+ \S+ \S+)+)/m, (_, records: string) =>
      table(["人物等级", "所需要经验", "挂练功房所需要时间", "累计"], records.trim().split("\n\n").map(line => line.split(" "))));
  }
  if (slug.startsWith("bd-") && body.includes("步骤")) body = recipes(body);
  if (slug.startsWith("lib-")) body = reflowLegacy(body);
  if (slug === "bd-230" || slug === "bd-233") body = festivalRecipe(body);
  body = body.replace(/(?:\d+个极限头饰\s+\+\d+\s*){3,}/g, series =>
    "\n\n" + series.trim().replace(/(\d+个极限头饰)\s+(\+\d+)\s*/g, "- $1 **$2**\n") + "\n");
  const sections = body.split("\n").map(original => {
    const line = original.trim();
    if (!line || line.startsWith("|")) return original;
    const shaped = section(slug, line);
    return shaped === line ? original : `\n${shaped}\n`;
  }).join("\n");
  if (/^bd-(151|152|153|284)$/.test(slug)) return directory(sections);
  if (/^bd-(001|222)$/.test(slug)) {
    return sections.replace(/^(?:(?:\*\*)?(?:\[[^\]]+\]\(\/pets\/\d+\)|[\u3400-\u9fff]{1,9}) *(?:\*\*)?[:：].*(?:\n\n|$)){2,}/gm, lines => {
      const rows = lines.trim().split("\n\n").map(line => {
        const split = line.search(/[:：]/);
        return [line.slice(0, split).trim(), line.slice(split + 1).trim() || "原稿未列"];
      });
      return table(["宠物", "原稿获取记录"], rows) + "\n\n";
    });
  }
  return sections;
}

export function installReadingLayout(md: MarkdownRenderer) {
  md.core.ruler.before("block", "reading-layout", state => {
    const found = articlePath.exec(state.env.relativePath ?? "");
    if (!found || state.inlineMode) return;
    const slug = found[1] || found[2];
    const intro = state.src.match(/^[\s\S]*?<TopicHeader [^\n]+\/>\s*(?:> [^\n]+\s*)?/);
    if (!intro) return;
    const source = state.src.slice(intro[0].length);
    const body = shapeBody(slug, source);
    const count = body.match(/^## /gm)?.length ?? 0;
    const toc = count >= 3 && count <= 26 && !/^## /m.test(source) ? "[[toc]]\n\n" : "";
    state.src = intro[0] + toc + body;
  });

  md.core.ruler.after("block", "reading-styles", state => {
    const found = articlePath.exec(state.env.relativePath ?? "");
    if (!found) return;
    const slug = found[1] || found[2];
    const labels: string[] = [];
    let column = 0;
    state.tokens.forEach((token, i, tokens) => {
      const next = tokens[i + 1]?.content ?? "";
      if (token.type === "table_open") {
        labels.length = 0;
        token.attrJoin("class", "archive-table");
        token.attrSet("tabindex", "0");
        if (slug === "bd-002") token.attrJoin("class", "archive-distribution");
      }
      if (token.type === "th_open") labels.push(next);
      if (token.type === "tr_open") column = 0;
      if (token.type === "td_open" && slug === "bd-002") token.attrSet("data-label", labels[column++]);
      if (token.level !== 0) return;
      if (token.type === "toc_open") {
        token.attrJoin("class", "archive-index");
        token.attrSet("aria-label", "本篇目录");
      }
      if (token.type === "ordered_list_open") token.attrJoin("class", "archive-steps");
      if (token.type === "bullet_list_open" && tokens[i + 3]?.content.startsWith("`")) token.attrJoin("class", "archive-files");
      if (token.type === "bullet_list_open" && /^(第1个极限内带|1个极限头饰)/.test(tokens[i + 3]?.content)) token.attrJoin("class", "archive-series");
      if (token.type === "paragraph_open") {
        if (/^\*\*[^*\n]{1,15}\*\*[:：]/.test(next)) token.attrJoin("class", "archive-fact");
        if (/^(?:\d{1,2}[、，:：]|\d{1,2} [^\d]|第[一二三四五六七八九十]+步|[①②③④⑤⑥⑦⑧⑨⑩])/.test(next)) token.attrJoin("class", "archive-step");
        if (/^\d+-\*\*\d+级\*\*/.test(next)) token.attrJoin("class", "archive-level");
      }
    });
  });
}
