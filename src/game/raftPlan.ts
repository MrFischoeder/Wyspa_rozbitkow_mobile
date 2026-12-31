import { CANOE } from "./data/balance";
import type { ItemId } from "./data/items";
import { BIG_CHEST, RAFT_CHEST } from "./data/stores";
import { total, type PartType } from "./parts";
import { fromPlan } from "./plan";
import type { InventorySlot, Position, Raft, RaftPlan } from "./state";

// Plan tratwy: pokład z pól, wzmocnienia i to, co na nim stoi. Stąd też biorą się osiągi. Bez zasad tury.

/** Pola planu. Rząd 0 to dziób. Nowa tratwa mieści się w pierwszych pięciu kolumnach, a szersza powstaje z połączenia dwóch. */
export const COLS = 10;
/** Tyle kolumn widać naraz w oknie planu. */
export const PAGE = 5;
export const ROWS = 6;
/** Bok pola w metrach. */
export const DECK = 1.6;

export type TopKind = "oar" | "sail" | "palmSail" | "rudder" | "cabin" | "chest" | "scull" | "bigChest";
/** Z czego jest pole pokładu. */
export type DeckKind = "deck" | "bamboo" | "shell";
/** Trzy części dłubanki: wydrążony pień, pływak na kijach i wiosło. */
export type CanoePart = "dugout" | "float" | "paddle";
export type RaftPart = DeckKind | "strong" | TopKind | CanoePart;
export interface RaftPiece {
  /** Stała nazwa, np. `sail:12`. */
  id: string;
  kind: RaftPart;
  cell: number;
}

export const raftParts: Record<RaftPart, PartType & { icon: string }> = {
  deck: { name: "Pokład", icon: "🪵", work: 20, needs: { wood: 2, plank: 2, twine: 3 } },
  bamboo: { name: "Pokład z bambusa", icon: "🎋", work: 15, needs: { bamboo: 6, twine: 3 } },
  shell: { name: "Kadłub łodzi", icon: "🚤", work: 30, needs: { plank: 4, hardwood: 1, nails: 4, resin: 2 }, tool: "saw" },
  strong: { name: "Wzmocnienie", icon: "🟫", work: 25, needs: { hardwood: 2, resin: 2 } },
  oar: { name: "Wiosło", icon: "🚣", work: 10, needs: { stick: 2, plank: 2, twine: 1 } },
  sail: { name: "Żagiel", icon: "⛵", work: 30, needs: { wood: 2, twine: 3, sailcloth: 1 } },
  palmSail: { name: "Żagiel z plecionki", icon: "🪭", work: 25, needs: { wood: 1, weave: 4, twine: 3 } },
  rudder: { name: "Ster", icon: "☸️", work: 20, needs: { plank: 4, stick: 2, twine: 3 } },
  cabin: { name: "Kabina", icon: "🏠", work: 40, needs: { stick: 6, leaf: 6, twine: 3 } },
  chest: { name: "Skrzynia", icon: "📦", work: 30, needs: { plank: 6, twine: 3 } },
  scull: { name: "Wiosło", icon: "🚣", work: 10, needs: { stick: 2, plank: 2 } },
  bigChest: { name: "Duża skrzynia", icon: "🧳", work: 30, needs: { plank: 8, twine: 6 } },
  dugout: { name: "Wydłubany pień", icon: "🛶", work: 60, needs: { trunk: 1 }, tool: "axe" },
  float: { name: "Pływak na kijach", icon: "🪾", work: 30, needs: { trunk: 1, stick: 4, twine: 3 }, tool: "axe" },
  paddle: { name: "Krótkie wiosło", icon: "🚣", work: 10, needs: { stick: 1, plank: 1 }, tool: "axe" },
};
export const canoeParts = ["dugout", "float", "paddle"] as const satisfies readonly CanoePart[];
export const topKinds = ["oar", "sail", "palmSail", "rudder", "cabin", "chest", "scull", "bigChest"] as const satisfies readonly TopKind[];
/** Rzeczy trudne do zdobycia. Przy rozbiórce wracają w całości. */
export const precious: readonly ItemId[] = ["sailcloth"];

/** Dłubanka ma jeden plan, zawsze taki sam: trzy pola w rzędzie, a pływak wystaje z boku. */
export const isCanoe = ({ plan }: Pick<Raft, "plan">) => plan.canoe === true;
/** Jak nazywa się ta łódź na ekranie. */
export const boatName = (raft: Pick<Raft, "plan">) => (isCanoe(raft) ? "Dłubanka" : "Tratwa");
/** Numery pól idą rzędami osobno w lewej i prawej połowie, więc dawne tratwy z pięciu kolumn mają te same numery co zawsze. */
const HALF = PAGE * ROWS;
export const deckAt = (c: number, r: number) => (c < 0 || r < 0 || c >= COLS || r >= ROWS ? -1 : Math.floor(c / PAGE) * HALF + r * PAGE + (c % PAGE));
export const column = (cell: number) => Math.floor(cell / HALF) * PAGE + (cell % PAGE);
export const rowOf = (cell: number) => Math.floor((cell % HALF) / PAGE);
const around = (cell: number) => [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([c, r]) => deckAt(column(cell) + c!, rowOf(cell) + r!));

/** Po których burtach pole wystaje na wodę: -1 lewa na planie, 1 prawa. */
export const openSides = (deck: readonly number[], cell: number) => ([-1, 1] as const).filter((side) => !deck.includes(deckAt(column(cell) + side, rowOf(cell))));
const openBehind = (deck: readonly number[], cell: number) => !deck.includes(deckAt(column(cell), rowOf(cell) + 1));
/** Wiosło sięga wody tylko z burty, a ster tylko z rufy. */
export const fits = (deck: readonly number[], cell: number, kind: TopKind) => deck.includes(cell) && (kind === "oar" ? openSides(deck, cell).length > 0 : kind === "rudder" ? openBehind(deck, cell) : true);

/** Usuwa z planu to, co straciło miejsce. */
export function tidyRaft({ deck, strong, tops, bamboo = [], shell = [], canoe, modular }: RaftPlan): RaftPlan {
  if (canoe) return canoePlan;
  if (modular) return { ...baseRaft, tops: Object.fromEntries(Object.entries(tops).filter(([cell, kind]) => moduleCells[kind]?.includes(Number(cell)))) };
  const sorted = (cells: readonly number[]) => [...new Set(cells)].sort((a, b) => a - b), next = sorted(deck), light = sorted(bamboo.filter((cell) => next.includes(cell))), boat = sorted(shell.filter((cell) => next.includes(cell) && !light.includes(cell)));
  // Wzmocnić da się tylko pokład z kłód. Kadłub łodzi jest mocny sam z siebie.
  return { deck: next, strong: sorted(strong.filter((cell) => next.includes(cell) && !light.includes(cell) && !boat.includes(cell))), tops: Object.fromEntries(Object.entries(tops).filter(([cell, kind]) => fits(next, Number(cell), kind))), ...(light.length && { bamboo: light }), ...(boat.length && { shell: boat }) };
}

/** Pola połączone z pierwszym, w kolejności od niego. */
function connected(cells: readonly number[]): number[] {
  const found = cells.length ? [cells.at(-1)!] : [];
  for (const cell of found) for (const next of around(cell)) if (next >= 0 && cells.includes(next) && !found.includes(next)) found.push(next);
  return found;
}

/** Z czego ma być pokład na tym polu i jak nazywa się ta część. */
export const floorKind = ({ bamboo, shell }: RaftPlan, cell: number): DeckKind => (bamboo?.includes(cell) ? "bamboo" : shell?.includes(cell) ? "shell" : "deck");
export const floorId = (plan: RaftPlan, cell: number) => `${floorKind(plan, cell)}:${cell}`;
/** Wszystkie części w kolejności budowania: pokład, napęd, reszta, a na końcu wzmocnienia. */
export function raftPieces(plan: RaftPlan): RaftPiece[] {
  const make = (kind: RaftPart, cell: number): RaftPiece => ({ id: `${kind}:${cell}`, kind, cell });
  if (plan.canoe) return canoeParts.map((kind) => make(kind, plan.deck[1]!));
  return [...connected(plan.deck).map((cell) => make(floorKind(plan, cell), cell)), ...topKinds.flatMap((kind) => Object.entries(plan.tops).filter(([, one]) => one === kind).map(([cell]) => make(kind, Number(cell)))), ...plan.strong.map((cell) => make("strong", cell))];
}
/** Części z dawnymi kosztami podaje tylko wczytywanie starych zapisów. */
type Parts = Record<RaftPart, PartType>;
export const raftCost = (pieces: readonly RaftPiece[], parts: Parts = raftParts) => total(pieces.map(({ kind }) => parts[kind]));

/** Najmniejsza tratwa, która utrzyma człowieka. */
export const MIN_DECK = 4;
export type RaftProblem = "tooSmall" | "apart" | "noDrive" | "noHelm";
const blocks = (kind: TopKind | undefined) => kind === "cabin" || kind === "sail" || kind === "palmSail" || kind === "chest" || kind === "bigChest";
export function raftProblem({ deck, tops, canoe, modular }: RaftPlan): RaftProblem | null {
  if (canoe) return deck.length === canoePlan.deck.length ? null : "tooSmall";
  if (modular) { const kinds = Object.values(tops); return deck.length < baseRaft.deck.length ? "tooSmall" : kinds.includes("scull") || (kinds.includes("rudder") && kinds.includes("sail")) ? null : "noDrive"; }
  if (deck.length < MIN_DECK) return "tooSmall";
  if (connected(deck).length < deck.length) return "apart";
  if (!Object.values(tops).some((kind) => kind === "oar" || kind === "sail" || kind === "palmSail")) return "noDrive";
  return deck.every((cell) => blocks(tops[cell])) ? "noHelm" : null;
}

/** To, co już stoi, jako osobny plan. */
export function builtPlan({ plan, built }: Pick<Raft, "plan" | "built">): RaftPlan {
  // Moduł stoi od razu gotowy, więc plan to to samo, co widać.
  if (plan.modular) return plan;
  // Dłubanka pływa dopiero w całości.
  if (plan.canoe) return built.length === canoeParts.length ? plan : { ...plan, deck: [] };
  const has = (kind: RaftPart, cell: number) => built.includes(`${kind}:${cell}`);
  const deck = plan.deck.filter((cell) => built.includes(floorId(plan, cell))), of = (cells: readonly number[] = []) => cells.filter((cell) => deck.includes(cell)), bamboo = of(plan.bamboo), shell = of(plan.shell);
  return { deck, ...(bamboo.length && { bamboo }), ...(shell.length && { shell }), strong: plan.strong.filter((cell) => has("strong", cell)), tops: Object.fromEntries(Object.entries(plan.tops).filter(([cell, kind]) => has(kind, Number(cell)))) };
}
/** Tratwa w budowie też pływa, gdy ma dość pokładu i napęd. */
export const seaworthy = (raft: Pick<Raft, "plan" | "built">) => raftProblem(builtPlan(raft)) === null;

export interface RaftTraits {
  /** Ile uszkodzeń wytrzyma kadłub. */
  hull: number;
  /** Metry na sekundę pełną mocą. */
  speed: number;
  /** Radiany na sekundę. */
  turning: number;
  /** Mniej więcej tyle metrów od środka jest do burty. */
  radius: number;
}
export const HULL = { deck: 15, bamboo: 10, shell: 30, strong: 20 };
/** Bambusowe pole waży tyle co ta część pola z kłód. */
const BAMBOO_WEIGHT = 0.6, SHELL_WEIGHT = 0.5;
const POWER: Partial<Record<TopKind, number>> = { oar: 3, sail: 12, palmSail: 7 }, WEIGHT: Partial<Record<TopKind, number>> = { sail: 0.4, palmSail: 0.4, cabin: 0.6, chest: 0.4 };
export const MAX_SPEED = 13;
const count = (plan: RaftPlan, kind: TopKind) => Object.values(plan.tops).filter((one) => one === kind).length;

/** Osiągi: napęd rozpędza, a każde pole i ładunek spowalniają i utrudniają skręt. */
export function traitsOf(plan: RaftPlan): RaftTraits {
  if (plan.canoe) return { ...CANOE.traits, hull: plan.deck.length ? CANOE.traits.hull : 0 };
  if (plan.modular) {
    const has = (kind: TopKind) => count(plan, kind) > 0, { width, length } = extent(plan);
    return { ...(has("sail") ? MODULAR.sail : MODULAR.scull), hull: plan.deck.length ? MODULAR.hull : 0, turning: has("rudder") ? MODULAR.rudder : MODULAR.scull.turning, radius: (width + length) / 4 + 0.1 };
  }
  const kinds = Object.values(plan.tops), light = plan.bamboo?.length ?? 0, smooth = plan.shell?.length ?? 0, weight = Math.max(1, plan.deck.length - light * (1 - BAMBOO_WEIGHT) - smooth * (1 - SHELL_WEIGHT) + plan.strong.length * 0.3 + kinds.reduce((sum, kind) => sum + (WEIGHT[kind] ?? 0), 0));
  const power = kinds.reduce((sum, kind) => sum + (POWER[kind] ?? 0), 0), { width, length } = extent(plan);
  return {
    hull: (plan.deck.length - light - smooth) * HULL.deck + light * HULL.bamboo + smooth * HULL.shell + plan.strong.length * HULL.strong,
    speed: Math.min(MAX_SPEED, 1.5 + 2.2 * Math.sqrt(power / weight ** 0.6)),
    turning: (0.8 + 0.12 * Math.min(4, count(plan, "oar")) + (count(plan, "rudder") ? 0.7 : 0)) * (MIN_DECK / Math.max(MIN_DECK, weight)) ** 0.35,
    radius: (width + length) / 4 + 0.1,
  };
}
export const builtTraits = (raft: Pick<Raft, "plan" | "built">) => traitsOf(builtPlan(raft));
export const hasCabin = (raft: Pick<Raft, "built">) => raft.built.some((id) => id.startsWith("cabin:"));

/** Ile miejsc na rzeczy mają razem gotowe skrzynie na pokładzie. */
export const cargoSlots = (raft: Pick<Raft, "built">) => raft.built.filter((id) => id.startsWith("chest:")).length * RAFT_CHEST + raft.built.filter((id) => id.startsWith("bigChest:")).length * BIG_CHEST;

/** Tyle wzmocnionych pól wytrzyma ocean. Liczy się też kadłub łodzi. */
export const OCEAN_DECK = 6;
/** Czego potrzebuje tratwa, żeby wrócić nią do domu. */
export function homeNeeds(raft: Pick<Raft, "plan" | "built">): { kind: RaftPart; have: number; wanted: number }[] {
  const plan = builtPlan(raft);
  return [...(plan.modular ? [] : [{ kind: "strong" as const, have: plan.strong.length + (plan.shell?.length ?? 0), wanted: OCEAN_DECK }]), ...(["sail", "rudder", "cabin"] as const).map((kind) => ({ kind, have: count(plan, kind), wanted: 1 }))];
}
export const oceanGoing = (raft: Pick<Raft, "plan" | "built">) => seaworthy(raft) && homeNeeds(raft).every(({ have, wanted }) => have >= wanted);

/** Środek pokładu na siatce, w polach. Wokół niego tratwa się obraca. */
function middle(deck: readonly number[]): { c: number; r: number } {
  if (deck.length === 0) return { c: (PAGE - 1) / 2, r: (ROWS - 1) / 2 };
  const cs = deck.map(column), rs = deck.map(rowOf);
  return { c: (Math.min(...cs) + Math.max(...cs)) / 2, r: (Math.min(...rs) + Math.max(...rs)) / 2 };
}
/** Szerokość i długość pokładu w metrach. */
export function extent({ deck }: RaftPlan): { width: number; length: number } {
  const cs = deck.map(column), rs = deck.map(rowOf), span = (all: number[]) => (all.length ? Math.max(...all) - Math.min(...all) + 1 : 0) * DECK;
  return { width: span(cs), length: span(rs) };
}
/** Środek pola względem środka tratwy. Dziób patrzy w stronę rosnącego z, a prawa strona planu to malejące x. */
export function deckCenter(plan: RaftPlan, cell: number): Position {
  const { c, r } = middle(plan.deck);
  return { x: (c - column(cell)) * DECK, z: (r - rowOf(cell)) * DECK };
}
/** Pole pod punktem względem środka tratwy albo -1. */
export function cellUnderDeck(plan: RaftPlan, { x, z }: Position): number {
  const { c, r } = middle(plan.deck);
  return deckAt(Math.round(c - x / DECK), Math.round(r - z / DECK));
}
type Spot = Position & { turn: number };
/** Środki pól na mapie świata. */
export const deckSpots = (plan: RaftPlan, place: Spot) => plan.deck.map((cell) => fromPlan(place, deckCenter(plan, cell)));
/** Pole, na którym stoi sternik: przy sterze, a bez niego możliwie z tyłu i pośrodku. */
export function helmCell(plan: RaftPlan): number {
  const free = plan.deck.filter((cell) => !blocks(plan.tops[cell])), { c } = middle(plan.deck);
  const score = (cell: number) => (plan.tops[cell] === "rudder" || plan.tops[cell] === "scull" ? 100 : 0) + rowOf(cell) * 10 - Math.abs(column(cell) - c) - (plan.tops[cell] === "oar" ? 5 : 0);
  return (free.length ? free : plan.deck).reduce((best, cell) => (score(cell) > score(best) ? cell : best));
}

/** Jedyny plan dłubanki. */
export const canoePlan: RaftPlan = { deck: [2, 3, 4].map((row) => deckAt(2, row)), strong: [], tops: {}, canoe: true };
/** Moduły, które dokłada się do tratwy, i pola, na których stają. Ster zastępuje wiosło na rufie. Prawa burta zostaje wolna, żeby przejść na dziób. */
export type RaftModule = "sail" | "rudder" | "cabin" | "bigChest";
export const raftModules = ["sail", "rudder", "cabin", "bigChest"] as const satisfies readonly RaftModule[];
export const moduleCells: Partial<Record<TopKind, readonly number[]>> = { scull: [deckAt(2, 5)], rudder: [deckAt(2, 5)], sail: [deckAt(2, 1)], cabin: [deckAt(2, 3), deckAt(2, 4)], bigChest: [deckAt(1, 5), deckAt(1, 4), deckAt(1, 1), deckAt(3, 1)] };
/** Osiągi tratwy z modułów: samo wiosło ledwo ją pcha, żagiel niesie, a ster ułatwia skręt. */
export const MODULAR = { hull: 400, scull: { speed: 3, turning: 0.7 }, sail: { speed: 5.4 }, rudder: 1 };
/** Tratwa na początek: pokład i jedno długie wiosło na rufie. */
export const baseRaft: RaftPlan = { deck: [1, 2, 3, 4, 5].flatMap((row) => [1, 2, 3].map((col) => deckAt(col, row))), strong: [], tops: { [deckAt(2, 5)]: "scull" }, modular: true };
/** Ile takich modułów już stoi i ile się zmieści. */
export const moduleCount = (plan: RaftPlan, kind: RaftModule) => (kind === "cabin" ? { have: count(plan, kind) / 2, room: 1 } : { have: count(plan, kind), room: moduleCells[kind]!.length });
/** Plan z dołożonym modułem albo null, gdy nie ma już dla niego miejsca. */
export function withModule(plan: RaftPlan, kind: RaftModule): RaftPlan | null {
  const { have, room } = moduleCount(plan, kind);
  if (!plan.modular || have >= room) return null;
  const cells = moduleCells[kind]!, taken = kind === "bigChest" ? [cells.find((cell) => !plan.tops[cell])!] : cells;
  return { ...plan, tops: { ...plan.tops, ...Object.fromEntries(taken.map((cell) => [cell, kind])) } };
}
/** Tratwa ze wszystkimi modułami. */
export const fullRaft: RaftPlan = (["sail", "rudder", "cabin", "bigChest", "bigChest", "bigChest", "bigChest"] as const).reduce((plan, kind) => withModule(plan, kind)!, baseRaft);
/** Dawna tratwa, od razu cała: z żaglem, kabiną, wiosłami, sterem i dwiema mniejszymi skrzyniami. Stoi jeszcze w starych zapisach. */
export const bigRaft: RaftPlan = (() => {
  const deck = [1, 2, 3, 4, 5].flatMap((row) => [1, 2, 3].map((col) => deckAt(col, row)));
  return { deck, strong: deck.filter((cell) => column(cell) !== 2), tops: { [deckAt(2, 1)]: "sail", [deckAt(1, 2)]: "oar", [deckAt(3, 2)]: "oar", [deckAt(2, 3)]: "cabin", [deckAt(2, 4)]: "cabin", [deckAt(1, 5)]: "chest", [deckAt(2, 5)]: "rudder", [deckAt(3, 5)]: "chest" } };
})();
/** Gotowa, sprawna tratwa według planu. */
export const finished = (plan: RaftPlan) => ({ plan, built: raftPieces(plan).map(({ id }) => id), hull: traitsOf(plan).hull, food: 0, cargo: [] as InventorySlot[] });
