import { defineLoader } from "vitepress";
import pets from "./pet-codex.json" with { type: "json" };
import { directory } from "./directory.ts";
import { heroes, sampleHeroes } from "./heroes.ts";

function readArt() {
  const ids = new Set([
    ...directory.merchants.map(m => m.mascot),
    ...directory.groups.map(g => g.mascot),
    ...directory.listings.map(item => item.petId),
    ...(heroes.length ? heroes : sampleHeroes).map(h => h.mascot),
  ]);
  return Object.fromEntries(pets.filter(p => ids.has(p.id) && p.image)
    .map(p => [p.id, { ossKey: p.image!.ossKey, name: p.name }]));
}

export declare const data: ReturnType<typeof readArt>;
export default defineLoader({ load: readArt });
