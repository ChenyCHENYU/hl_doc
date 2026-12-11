const questPaths = {
  fire: "/quests/fire",
  water: "/quests/water",
  wood: "/quests/wood",
  ascension: "/quests/ascension",
};

const validAnchor: Record<keyof typeof questPaths, RegExp> = {
  fire: /^fire-(?:step-(?:[1-9]|1\d)|materials)$/,
  water: /^water-(?:step-(?:[1-9]|1\d|2[0-4])|materials)$/,
  wood: /^wood-(?:step-(?:[1-9]|1[0-8])|ending)$/,
  ascension: /^asc-stage-(?:mortal|turn[1-5])$/,
};

export type QuestKind = keyof typeof questPaths;
const questLabels: Record<QuestKind, string> = {
  fire: "火任务", water: "水任务", wood: "木任务", ascension: "飞升指南",
};

export function questReference(path: string, query: Record<string, string>, quest: QuestKind, anchor: string) {
  const target = new URL(path, "https://quest-reference.invalid");
  for (const [key, value] of Object.entries(query)) target.searchParams.set(key, value);
  target.searchParams.set("from", `${quest}:${anchor}`);
  return `${target.pathname}${target.search}${target.hash}`;
}

export function getQuestReturn(query: string) {
  const [quest, anchor, ...rest] = (new URLSearchParams(query).get("from") ?? "").split(":");
  if (!Object.hasOwn(questPaths, quest) || !anchor || rest.length) return null;
  const kind = quest as QuestKind;
  if (!validAnchor[kind].test(anchor)) return null;
  const label = questLabels[kind];
  const step = anchor.match(/-step-(\d+)$/)?.[1];
  const turn = anchor.match(/-turn(\d)$/)?.[1];
  return {
    href: `${questPaths[kind]}#${anchor}`,
    label: step ? `返回${label}第 ${step} 步` : turn ? `返回飞升指南第 ${turn} 转` :
      anchor === "wood-ending" ? "返回仙木令与剧情分支" : `返回${label}`,
  };
}
