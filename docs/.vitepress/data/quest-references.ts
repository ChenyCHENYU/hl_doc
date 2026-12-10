const questPaths = {
  fire: "/quests/fire",
  water: "/quests/water",
  ascension: "/quests/ascension",
};

const validAnchor: Record<keyof typeof questPaths, RegExp> = {
  fire: /^fire-(?:step-(?:[1-9]|1\d)|materials)$/,
  water: /^water-(?:step-(?:[1-9]|1\d|2[0-4])|materials)$/,
  ascension: /^asc-stage-(?:mortal|turn[1-5])$/,
};

export type QuestKind = keyof typeof questPaths;

export function questReference(path: string, query: Record<string, string>, quest: QuestKind, anchor: string) {
  const params = new URLSearchParams(query);
  params.set("from", `${quest}:${anchor}`);
  return `${path}?${params}`;
}

export function getQuestReturn(query: string) {
  const [quest, anchor, ...rest] = (new URLSearchParams(query).get("from") ?? "").split(":");
  if (!Object.hasOwn(questPaths, quest) || !anchor || rest.length) return null;
  const kind = quest as QuestKind;
  if (!validAnchor[kind].test(anchor)) return null;
  const label = kind === "fire" ? "火任务" : kind === "water" ? "水任务" : "飞升指南";
  const step = anchor.match(/-step-(\d+)$/)?.[1];
  const turn = anchor.match(/-turn(\d)$/)?.[1];
  return {
    href: `${questPaths[kind]}#${anchor}`,
    label: step ? `返回${label}第 ${step} 步` : turn ? `返回飞升指南第 ${turn} 转` : `返回${label}`,
  };
}
