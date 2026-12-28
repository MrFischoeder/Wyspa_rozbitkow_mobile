import { cellAt, edgeKind, edgeOf, isJoint, isOuter, LEVELS, neighbour, riseFits, tidy, type EdgeKind, inside, type Level } from "../src/game/plan";
import { deckAt, fits, tidyRaft, type DeckKind, type TopKind } from "../src/game/raftPlan";
import type { HousePlan, RaftPlan, Rise } from "../src/game/state";

// Przykładowe plany do testów geometrii. W grze jest jedna chatka i jedna tratwa.

const cells = (left: number, top: number, width: number, height: number) => Array.from({ length: width * height }, (_, i) => cellAt(left + (i % width), top + Math.floor(i / width)));
const ready = (rooms: number[][], edges: Record<string, EdgeKind>[], stairs: (Rise | null)[] = []): HousePlan =>
  tidy({ rooms: LEVELS.map((level) => rooms[level] ?? []) as HousePlan["rooms"], edges: LEVELS.map((level) => edges[level] ?? {}) as HousePlan["edges"], stairs: LEVELS.map((level) => stairs[level] ?? null) as HousePlan["stairs"] });
export const templates: readonly { name: string; plan: HousePlan }[] = [
  { name: "Chatka", plan: ready([cells(2, 2, 1, 1)], [{ "h2,3": "door", "v3,2": "window" }]) },
  { name: "Dom", plan: ready([cells(1, 1, 2, 2)], [{ "h1,3": "door", "h2,3": "window", "v1,1": "window", "h2,1": "window" }]) },
  { name: "Z piętrem", plan: ready([cells(1, 1, 3, 2), cells(1, 1, 3, 2)], [{ "h2,3": "door", "h1,3": "window", "h3,3": "window", "v4,2": "window" }, { "h1,3": "window", "h2,3": "rail", "h3,3": "window", "v1,2": "window" }], [{ cell: cellAt(2, 1), way: 1 }]) },
  { name: "Wieża", plan: ready([cells(2, 2, 1, 1), cells(2, 2, 1, 1), cells(2, 2, 1, 1)], [{ "h2,3": "door" }, { "h2,3": "window" }, { "h2,2": "window", "h2,3": "window", "v2,2": "window", "v3,2": "window" }], [{ cell: cellAt(2, 2), way: 0, ladder: true }, { cell: cellAt(2, 2), way: 1, ladder: true }]) },
];

const block = (left: number, top: number, width: number, height: number) => Array.from({ length: width * height }, (_, i) => deckAt(left + (i % width), top + Math.floor(i / width)));
const tops = (list: readonly (readonly [number, number, TopKind])[]) => Object.fromEntries(list.map(([c, r, kind]) => [deckAt(c, r), kind]));
export const raftTemplates = {
  small: { name: "Mała", plan: tidyRaft({ deck: block(1, 3, 2, 2), strong: [], tops: tops([[1, 3, "oar"], [2, 3, "oar"]]) }) },
  home: { name: "Do domu", plan: tidyRaft({ deck: block(1, 2, 3, 3), strong: [...block(1, 2, 1, 3), ...block(3, 2, 1, 3)], tops: tops([[2, 2, "sail"], [1, 3, "oar"], [2, 3, "cabin"], [3, 3, "oar"], [2, 4, "rudder"]]) }) },
  big: { name: "Wielka", plan: tidyRaft({ deck: block(1, 0, 3, 6), strong: [...block(1, 0, 1, 6), ...block(3, 0, 1, 6)], tops: tops([[2, 0, "sail"], [1, 1, "cabin"], [2, 1, "cabin"], [3, 1, "cabin"], [2, 3, "sail"], [1, 3, "oar"], [3, 3, "oar"], [1, 4, "chest"], [3, 4, "chest"], [2, 5, "rudder"]]) }) },
} as const;
export type RaftTemplate = keyof typeof raftTemplates;

// Rysowanie planów: zostało tylko tu, żeby sprawdzać geometrię na przypadkowych układach.

/** Dodaje albo usuwa pokój. Piętro może stać tylko nad niższym poziomem. */
export function setRoom(plan: HousePlan, level: Level, cell: number, on: boolean): HousePlan {
  const rooms = plan.rooms.map((cells, i) => (i !== level ? [...cells] : on ? [...cells, cell] : cells.filter((one) => one !== cell))) as HousePlan["rooms"];
  // Usunięcie pokoju przy schodach na piętrze zabiera też schody.
  const lost = (rise: Rise, at: number) => !on && ((cell === rise.cell && (at === level || at === level - 1)) || (at === level - 1 && !rise.ladder && cell === neighbour(rise.cell, rise.way)));
  const stairs = plan.stairs.map((rise, at) => (rise && lost(rise, at) ? null : rise)) as HousePlan["stairs"];
  // Okno, za którym powstał pokój, staje się przejściem. Drzwi zostają.
  const opened = (edge: string, kind: EdgeKind) => on && kind === "window" && [0, 1, 2, 3].some((way) => edgeOf(cell, way) === edge && inside(plan, level, neighbour(cell, way)));
  const edges = plan.edges.map((kinds, i) => Object.fromEntries(Object.entries(kinds).filter(([edge, kind]) => !(i === level && opened(edge, kind))))) as HousePlan["edges"];
  return tidy({ ...plan, rooms, edges, stairs });
}

/** Stawia ścianę, drzwi albo okno, a drugie dotknięcie to cofa. Na skraju piętra zamiast ściany może być balustrada. */
export function toggleEdge(plan: HousePlan, level: Level, edge: string, tool: "wall" | "door" | "window"): HousePlan {
  const now = edgeKind(plan, level, edge);
  if (now === null) return plan;
  const outer = isOuter(plan, level, edge), blank = outer && level > 0 && !isJoint(plan, level, edge) ? "rail" : "open";
  const next = now !== tool ? tool : tool === "wall" ? blank : outer ? "wall" : "open";
  return tidy({ ...plan, edges: plan.edges.map((edges, i) => (i === level ? { ...edges, [edge]: next } : edges)) as HousePlan["edges"] });
}

/** Stawia schody albo drabinę, przy kolejnych dotknięciach obraca je, a na końcu usuwa. */
export function toggleRise(plan: HousePlan, level: Level, cell: number, ladder = false): HousePlan {
  const now = plan.stairs[level], from = now?.cell === cell && !!now.ladder === ladder ? now.way + 1 : 0, rise = (way: number): Rise => ({ cell, way, ...(ladder && { ladder: true as const }) });
  const way = [0, 1, 2, 3].find((one) => one >= from && riseFits(plan, level, rise(one)));
  return tidy({ ...plan, stairs: plan.stairs.map((one, i) => (i !== level ? one : way === undefined ? null : rise(way))) as HousePlan["stairs"] });
}

export const emptyRaft = (): RaftPlan => ({ deck: [], strong: [], tops: {} });
const without = (cells: readonly number[] = [], cell: number) => cells.filter((one) => one !== cell);
/** Maluje pokład z wybranego materiału. */
export function setDeck(plan: RaftPlan, cell: number, on: boolean, kind: DeckKind = "deck"): RaftPlan {
  const list = (own: DeckKind, cells?: readonly number[]) => [...without(cells, cell), ...(on && kind === own ? [cell] : [])];
  return tidyRaft({ ...plan, bamboo: list("bamboo", plan.bamboo), shell: list("shell", plan.shell), deck: on ? [...plan.deck, cell] : plan.deck.filter((one) => one !== cell) });
}
export const setStrong = (plan: RaftPlan, cell: number, on: boolean): RaftPlan => tidyRaft({ ...plan, bamboo: on ? without(plan.bamboo, cell) : plan.bamboo, shell: on ? without(plan.shell, cell) : plan.shell, strong: on ? [...plan.strong, cell] : plan.strong.filter((one) => one !== cell) });
/** Stawia rzecz na polu. Drugie dotknięcie ją zdejmuje, a inna rzecz zastępuje poprzednią. */
export function toggleTop(plan: RaftPlan, cell: number, kind: TopKind): RaftPlan {
  const { [cell]: now, ...rest } = plan.tops;
  return tidyRaft({ ...plan, tops: now === kind ? rest : fits(plan.deck, cell, kind) ? { ...plan.tops, [cell]: kind } : plan.tops });
}
