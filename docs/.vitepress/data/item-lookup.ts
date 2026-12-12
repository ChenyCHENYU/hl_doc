import type { ItemNote } from "./items";

const normalize = (value: string) => value.normalize("NFKC").replaceAll("※", "").toLowerCase().trim();

/** The client reuses some section numbers for different texts, including unnamed records. */
export function itemNoteKey(note: ItemNote) {
  return `${note.id}:${normalize(note.name ?? "")}`;
}

export function itemNoteEntries(notes: ItemNote[]) {
  const counts = new Map<number, number>();
  for (const { id } of notes) counts.set(id, (counts.get(id) ?? 0) + 1);
  return notes.map(note => {
    const key = itemNoteKey(note);
    const params = new URLSearchParams({ tab: "notes", q: String(note.id) });
    if ((counts.get(note.id) ?? 0) > 1) params.set("record", key);
    return {
      group: "物品" as const, key: `item-${key}`,
      title: note.name?.replace(/^※/, "").trim() || `物品说明 ${note.id}`,
      url: `/items/?${params}`, detail: note.note || "",
      aliases: [String(note.id), ...(note.inventer ? [note.inventer] : [])],
    };
  });
}

export function matchesItem(query: string, id: number, fields: (string | undefined)[]) {
  const normalized = normalize(query);
  if (/^\d+$/.test(normalized)) return id === Number(normalized);
  const terms = normalized.split(/\s+/).filter(Boolean);
  return terms.every(term => String(id) === term || fields.some(field => normalize(field ?? "").includes(term)));
}
