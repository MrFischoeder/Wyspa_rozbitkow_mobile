import { DECK_WALK } from "./data/balance";
import { cellUnderDeck, DECK, deckCenter, builtPlan, extent, type TopKind } from "./raftPlan";
import type { Position, Raft } from "./state";

// Chodzenie po pokładzie dużej tratwy na morzu.

const EDGE = 0.3, ROOMY: Partial<Record<TopKind, number>> = { sail: 0.5, palmSail: 0.5, cabin: 1.02, chest: 0.8, bigChest: 0.9 };

/** Czy gotowy pokład jest na tyle duży, że jest po czym chodzić. */
export function walkable(raft: Pick<Raft, "plan" | "built">): boolean {
  const deck = builtPlan(raft), { width, length } = extent(deck);
  return deck.deck.length >= DECK_WALK && Math.min(width, length) > DECK * 1.5;
}
const stands = (raft: Pick<Raft, "plan" | "built">, deck: readonly number[], { x, z }: Position) => [-EDGE, EDGE].every((dx) => [-EDGE, EDGE].every((dz) => deck.includes(cellUnderDeck(raft.plan, { x: x + dx, z: z + dz }))));
/** Krok po pokładzie. Za burtę wejść się nie da, a maszt i kajutę się obchodzi. */
export function walkDeck(raft: Pick<Raft, "plan" | "built">, from: Position, dx: number, dz: number): Position {
  const { deck, tops } = builtPlan(raft), fits = (p: Position) => stands(raft, deck, p);
  const around = (p: Position): Position => {
    for (const [cell, kind] of Object.entries(tops)) {
      const radius = ROOMY[kind], o = deckCenter(raft.plan, Number(cell)), away = Math.hypot(p.x - o.x, p.z - o.z);
      if (!radius || away >= radius || away === 0) continue;
      const side = (p.x - o.x) * dz - (p.z - o.z) * dx >= 0 ? -1 : 1, nx = (p.x - o.x) / away, nz = (p.z - o.z) / away, push = 0.5 * Math.hypot(dx, dz);
      p = { x: o.x + nx * radius + nz * side * push, z: o.z + nz * radius - nx * side * push };
    }
    return p;
  };
  return [{ x: from.x + dx, z: from.z + dz }, { x: from.x + dx, z: from.z }, { x: from.x, z: from.z + dz }].map(around).find(fits) ?? from;
}
