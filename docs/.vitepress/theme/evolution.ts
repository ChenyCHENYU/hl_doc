import type { App } from "vue";

export interface EvoPet {
  id: number;
  name: string;
  element: string;
  type: string;
  evolveIllegal: string;
  evolveNormal: string;
  image: { file: string; ossKey: string; url: string } | null;
}

export type EvolutionKind = "normal" | "historical_special";
export type EvolutionResolution = "resolved" | "missing" | "ambiguous" | "element_mismatch";

export interface EvolutionEdge {
  id: string;
  kind: EvolutionKind;
  from: EvoPet;
  to: EvoPet | null;
  targetName: string;
  resolution: EvolutionResolution;
  sourceField: "evolveNormal" | "evolveIllegal";
}

export interface EvolutionGraph {
  pets: EvoPet[];
  edges: EvolutionEdge[];
}

export interface Lineage {
  id: string;
  element: string;
  chain: EvoPet[];
  edges: EvolutionEdge[];
  cyclic: boolean;
}

const nameKey = (name: string) => name.trim().normalize("NFKC");

/** Keep the two source columns distinct; a historical edge is never a normal ancestor. */
export function buildEvolutionGraph(pets: EvoPet[]): EvolutionGraph {
  const byName = new Map<string, EvoPet[]>();
  for (const pet of pets) {
    const key = nameKey(pet.name);
    byName.set(key, [...(byName.get(key) ?? []), pet]);
  }
  const edges: EvolutionEdge[] = [];
  const fields = [["evolveNormal", "normal"], ["evolveIllegal", "historical_special"]] as const;
  for (const pet of pets) {
    for (const [sourceField, kind] of fields) {
      const targetName = pet[sourceField]?.trim();
      if (!targetName) continue;
      const named = byName.get(nameKey(targetName)) ?? [];
      const candidates = named.filter((target) => target.element === pet.element);
      const resolution: EvolutionResolution = candidates.length === 1 ? "resolved"
        : candidates.length > 1 ? "ambiguous" : named.length ? "element_mismatch" : "missing";
      edges.push({
        id: `${pet.id}:${kind}:${targetName}`,
        kind, from: pet, to: resolution === "resolved" ? candidates[0] : null,
        targetName, resolution, sourceField,
      });
    }
  }
  return { pets, edges };
}

function normalLineages(graph: EvolutionGraph, element?: string): Lineage[] {
  const normal = graph.edges.filter((edge) => edge.kind === "normal" && edge.to);
  const next = new Map(normal.map((edge) => [edge.from.id, edge]));
  const incoming = new Set(normal.map((edge) => edge.to!.id));
  const roots = graph.pets.filter((pet) => next.has(pet.id) && !incoming.has(pet.id));
  const result: Lineage[] = [];
  const covered = new Set<number>();

  function append(root: EvoPet) {
    const chain: EvoPet[] = [];
    const edges: EvolutionEdge[] = [];
    const seen = new Set<number>();
    let current: EvoPet | null = root;
    let cyclic = false;
    while (current) {
      if (seen.has(current.id)) { cyclic = true; break; }
      seen.add(current.id);
      covered.add(current.id);
      chain.push(current);
      const edge = next.get(current.id);
      if (!edge?.to) break;
      if (seen.has(edge.to.id)) { cyclic = true; break; }
      edges.push(edge);
      current = edge.to;
    }
    if (chain.length >= 2 || cyclic) result.push({ id: `normal:${root.id}`, element: root.element, chain, edges, cyclic });
  }

  for (const root of roots) append(root);
  // Cyclic source relationships remain visible without an infinite traversal.
  for (const pet of graph.pets) if (next.has(pet.id) && !covered.has(pet.id)) append(pet);
  return element ? result.filter((lineage) => lineage.element === element) : result;
}

export function computeLineages(pets: EvoPet[], element?: string): Lineage[] {
  return normalLineages(buildEvolutionGraph(pets), element);
}

/** Every normal path contains the requested pet; special links remain separate. */
export function getPetEvolution(pets: EvoPet[], petId: number) {
  const graph = buildEvolutionGraph(pets);
  const current = pets.find((pet) => pet.id === petId) ?? null;
  if (!current) return { current, normal: [] as Lineage[], special: [] as EvolutionEdge[], unresolved: [] as EvolutionEdge[] };
  let normal = normalLineages(graph).filter((lineage) => lineage.chain.some((pet) => pet.id === petId));
  if (!normal.length) normal = [{ id: `single:${petId}`, element: current.element, chain: [current], edges: [], cyclic: false }];
  const visible = new Set(normal.flatMap((lineage) => lineage.chain.map((pet) => pet.id)));
  return {
    current, normal,
    special: graph.edges.filter((edge) => edge.kind === "historical_special"
      && (visible.has(edge.from.id) || !!edge.to && visible.has(edge.to.id))),
    unresolved: graph.edges.filter((edge) => edge.kind === "normal" && edge.resolution !== "resolved"
      && visible.has(edge.from.id)),
  };
}

export const EVO_ELEMENTS: Record<string, { label: string; color: string }> = {
  metal: { label: "金", color: "#d4af37" },
  wood: { label: "木", color: "#5cae7d" },
  water: { label: "水", color: "#5b9bd5" },
  fire: { label: "火", color: "#e0664f" },
  earth: { label: "土", color: "#c4875a" },
};

export function install(app: App, _opts?: unknown) {
  void app;
}
