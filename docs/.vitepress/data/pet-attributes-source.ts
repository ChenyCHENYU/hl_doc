import codex from "./pet-codex.json" with { type: "json" };
import records from "./pet-stats-2026.json" with { type: "json" };
import { findPetStat, petStatSources, type PetStat } from "../theme/pet-stats.ts";

export function readAttributes() {
  const links = new Map<PetStat, { id: number; name: string; artKey?: string }>();
  const source = records as PetStat[];
  for (const pet of codex) {
    const { record } = findPetStat(source, pet);
    if (record) links.set(record, { id: pet.id, name: pet.name, artKey: pet.image?.ossKey });
  }
  return source.map(record => ({
    name: record.name, element: record.element, group: record.group, type: record.type,
    stats: [record.atk, record.def, record.agi, record.hp],
    growth: [record.growth3, record.growthHp], distribution: record.dist,
    complete: record.verification?.status === "source_parsed",
    source: petStatSources(record), pet: links.get(record),
  }));
}
