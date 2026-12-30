import { items, type ItemId } from "./data/items";
import { gatherNodes, type NodeKind } from "./data/nodes";
import { shooterFor, shooters } from "./data/ranged";
import { vessels } from "./data/liquids";
import { canGrip, countItem, fillings, holdable, type Water } from "./effects";
import type { GameState } from "./state";

// Czego postać teraz używa: `hand` to broń albo narzędzie, `offhand` światło albo tarcza. Gracz nie układa rzeczy w rękach: dotyka „Użyj” w plecaku, a w walce broń i tarcza wyjmują się same.
// Używana rzecz dalej leży w plecaku i zajmuje tam swoje miejsce. Obie ręce są zajęte tylko wtedy, gdy ktoś niesie pień, skrzynię albo plecak.

export type Side = "right" | "left";
const keys = { right: "hand", left: "offhand" } as const;
/** Światło i tarcza pasują tylko do lewej ręki, a broń i narzędzia tylko do prawej. Całą resztę, na przykład patyk albo owoc, trzyma dowolna ręka. */
export const fits = (id: ItemId, side: Side) => side === "left" ? items[id].hold === "light" || items[id].block !== undefined || eitherHand(id) : items[id].hold !== "light" && items[id].block === undefined;
export const eitherHand = (id: ItemId) => items[id].category !== "tool" || items[id].hold === undefined;
/** Czy w plecaku jest przy niej przycisk „Użyj”: broń, narzędzia, światło, tarcza i to, czym się rzuca. */
export const usable = (id: ItemId) => holdable(id) && (items[id].hold !== undefined || items[id].block !== undefined || vessels[id] !== undefined || Boolean(shooterFor(id)));
/** Ręka, do której rzecz trafia, gdy gracz sam jej nie wskaże. */
export const sideOf = (id: ItemId): Side => (fits(id, "right") ? "right" : "left");
/** Czy da się trzymać obie rzeczy naraz. */
export const together = (right: ItemId, left: ItemId) => !items[right].both || (items[right].both === "light" && items[left].hold === "light");
export const inHand = (state: GameState, side: Side): ItemId | null => state[keys[side]];
export const isHeld = (state: GameState, id: ItemId) => state.hand === id || state.offhand === id;

/** Zmienia to, czego postać używa. Rzeczy nie ruszają się przy tym z plecaka. */
export function setHand(state: GameState, side: Side, id: ItemId | null): void {
  const { hand, offhand } = state;
  state[keys[side]] = id;
  // Jedyna sztuka przechodzi z ręki do ręki.
  if (id && hand === id && side === "left" && countItem(state, id) < 2) state.hand = null;
  if (id && offhand === id && side === "right" && countItem(state, id) < 2) state.offhand = null;
  // Broń oburęczna potrzebuje obu dłoni. Obok łuku lewa ręka utrzyma jeszcze światło.
  if (state.hand && state.offhand && !together(state.hand, state.offhand)) state[side === "right" ? "offhand" : "hand"] = null;
}
/** Odkłada to, co zajmuje dłonie, zanim gracz weźmie coś w obie ręce. Zapalona pochodnia świeci dalej. */
export function emptyHands(state: GameState): void {
  state.hand = null;
  if (state.offhand !== "torch" || state.light <= 0) state.offhand = null;
}
/** Puszcza rzeczy, których gracz już nie ma. */
export function dropLost(state: GameState): void {
  for (const key of ["hand", "offhand"] as const) if (state[key] && !canGrip(state, state[key])) state[key] = null;
  // Po zużyciu jednej z dwóch takich samych rzeczy zostaje jedna, w prawej ręce.
  if (state.offhand && state.offhand === state.hand && countItem(state, state.hand) < 2) state[sideOf(state.hand) === "right" ? "offhand" : "hand"] = null;
}

/** Narzędzia, którymi da się pracować przy tej rzeczy, od najlepszego. Pusta lista to robota gołymi rękami. */
export const toolsFor = (kind: NodeKind): ItemId[] => {
  const { needs, orNeeds } = gatherNodes[kind];
  return !needs ? [] : [...(orNeeds ? [orNeeds] : []), needs, ...(needs === "knife" ? ["shellBlade" as const] : []), ...(needs === "pot" ? ["bucket" as const] : [])];
};
/** Narzędzie, które gracz ma w plecaku, a nie w ręce, choć bez niego w ręce ta praca nie ruszy. */
export const toTake = (state: GameState, kind: NodeKind): ItemId | null => {
  const tools = toolsFor(kind);
  return tools.some((id) => isHeld(state, id)) ? null : tools.find((id) => countItem(state, id) > 0) ?? null;
};
/** Ile porcji wejdzie jeszcze do naczyń tego rodzaju: do pustych i do niedopełnionych tą samą wodą. */
export function roomLeft(state: GameState, id: ItemId, kind: Water = "water"): number {
  const one = fillings(state.inventory).find((vessel) => vessel.id === id);
  return one ? (one.empty + (kind === "water" ? one.wet : one.foul)) * vessels[id]! - (one.inside[kind] ?? 0) : 0;
}
/** Naczynie z którejś ręki, do którego coś jeszcze wejdzie. */
export const vesselToFill = (state: GameState, kind: Water = "water"): ItemId | null => [state.hand, state.offhand].find((id) => id !== null && roomLeft(state, id, kind) > 0) ?? null;
/** Pierwsze takie naczynie z plecaka. */
export const emptyVessel = (state: GameState, kind: Water = "water"): ItemId | null => fillings(state.inventory).find(({ id }) => roomLeft(state, id, kind) > 0)?.id ?? null;

/** Czy przycisk ma w ogóle pomijać tę rzecz. Drzewa istnieją dla niego dopiero, gdy gracz ma siekierę, choćby w plecaku. */
export const ignores = (state: GameState, kind: NodeKind): boolean => gatherNodes[kind].needs === "axe" && countItem(state, "axe") === 0;
/** Czym da się walczyć: tym, co można wybrać na broń do walki. Kruche ostrze z muszli zostaje na robotę. */
export const isWeapon = (id: ItemId): boolean => (items[id].category === "tool" || id === "sharpStick") && id !== "shellBlade" && fits(id, "right") && ((items[id].strike ?? 0) > 0 || shooters[id] !== undefined);
/** Broń wybrana przez gracza, jeśli ma ją przy sobie. */
export const favourite = (state: GameState): ItemId | null => (state.weapon && countItem(state, state.weapon) > 0 ? state.weapon : null);
/** Wybrany łuk albo kusza, gdy jest z czego strzelać. Włócznię i harpun rzuca tylko sam gracz, bo zostają potem na ziemi. */
export function chosenBow(state: GameState): ItemId | null {
  const id = favourite(state), shooter = id && shooters[id];
  return id && shooter && shooter.ammo !== id && (countItem(state, shooter.ammo) > 0 || (shooter.best !== undefined && countItem(state, shooter.best.ammo) > 0)) ? id : null;
}
/** Broń, którą gracz bije: wybrana, a bez niej najsilniejsza, jaką ma przy sobie. Do walki wyjmuje się sama. Nie wypiera światła ani tarczy, a kruche ostrze z muszli zostaje na robotę. */
export function weaponOf(state: GameState): ItemId | null {
  const { hand, offhand, inventory } = state, power = (id: ItemId | null) => (id && items[id].strike) || 0, other = offhand === "torch" ? offhand : inventory.find(({ id }) => items[id].block !== undefined)?.id;
  const chosen = favourite(state);
  if (power(chosen) > 0) return chosen;
  const own = inventory.map(({ id }) => id).filter((id) => isWeapon(id) && power(id) > 0 && (!other || together(id, other)));
  return own.reduce<ItemId | null>((best, id) => (power(id) > power(best) ? id : best), hand);
}
/** Tarcza działa prosto z plecaka, chyba że broń zajmuje obie ręce. */
export function shieldOf(state: GameState): ItemId | null {
  const { hand, offhand, inventory } = state;
  if (offhand && items[offhand].block !== undefined) return offhand;
  return hand && items[hand].both ? null : inventory.find(({ id }) => items[id].block !== undefined)?.id ?? null;
}
/** Bierze tę broń do ręki. */
export function drawWeapon(state: GameState): void {
  const best = weaponOf(state);
  if (best && best !== state.hand) setHand(state, "right", best);
  const shield = shieldOf(state);
  if (shield && !state.offhand) state.offhand = shield;
}
