import { burnsFor, fuelIn, lay, mostLogs, stoke, type Log, fits, isLog } from "./hearth";
import { addItem, atStation, countOwned, hasLight, isNear, houseCover, isNight, isSheltered, removeItem, spend, takesWood, takeTurn, useTool, isFurnace, type Rejection, type TurnResult } from "./turn";
import { HEARTH, LIGHT } from "./data/balance";
import { weathers } from "./data/weather";
import type { Building, GameState } from "./state";

// Skąd wziąć ogień: z ogniska obok, z palącej się pochodni, z zapalniczki, z krzesiwa i hubki albo wiórów, z zapałek albo z dwóch patyków.

export type FireSource = "hearth" | "torch" | "lighter" | "fireSteel" | "matches" | "sticks";
/** Wysiłek przy każdym sposobie. Pocieranie patyków trwa najdłużej i zabiera najwięcej sił. */
export const KINDLE = { work: { hearth: 3, torch: 3, lighter: 3, matches: 4, fireSteel: 10, sticks: 30 } satisfies Record<FireSource, number>, sticks: 2 } as const;

/** W burzy i ulewie pod gołym niebem dwa patyki są za mokre. */
export const tooWet = (state: GameState) => weathers[state.weather].wet === 2 && state.site === null && houseCover(state) === null && !isSheltered(state);
const ready: Record<FireSource, (state: GameState) => boolean> = {
  hearth: (state) => state.site === null && atStation(state, "campfire"),
  torch: (state) => state.light > 0,
  lighter: (state) => countOwned(state, "lighter") > 0,
  fireSteel: (state) => countOwned(state, "fireSteel") > 0 && (countOwned(state, "shavings") > 0 || countOwned(state, "tinder") > 0),
  matches: (state) => countOwned(state, "matches") > 0,
  sticks: (state) => countOwned(state, "stick") >= KINDLE.sticks && !tooWet(state),
};
/** Najwygodniejsze źródło ognia, jakie gracz ma teraz pod ręką. */
export const fireSource = (state: GameState): FireSource | null => (["hearth", "torch", "lighter", "fireSteel", "matches", "sticks"] as const).find((one) => ready[one](state)) ?? null;

export function useUp(turn: TurnResult, source: FireSource): void {
  if (source === "lighter") useTool(turn, "lighter", 5);
  if (source === "matches") spend(turn, "matches", 1);
  if (source === "sticks") spend(turn, "stick", KINDLE.sticks);
  if (source !== "fireSteel") return;
  spend(turn, countOwned(turn.state, "shavings") > 0 ? "shavings" : "tinder", 1);
  useTool(turn, "fireSteel", 4);
}
/** Ułożone, ale jeszcze zimne ognisko, trójnóg, kuchnia albo piec. */
export const isCold = ({ id, cold }: Building) => takesWood(id) && cold === true;

/** Od czego zapali się ognisko. Dwa patyki do pocierania zawsze znajdą się w samym ognisku, więc brakuje ognia tylko w burzy pod gołym niebem. */
export const hearthSource = (state: GameState): FireSource | null => fireSource(state) ?? (tooWet(state) ? null : "sticks");
/** Rozpala to, co leży w ognisku, a gdy jest puste, sam dokłada opału. Podpałki nie trzeba. */
export function kindle(turn: TurnResult, hearth: Building): Rejection | undefined {
  const source = hearthSource(turn.state);
  if (fuelIn(hearth) <= 0 && !stoke(turn, hearth, HEARTH.logs.stick * 2)) return "needsFuel";
  if (!source) return "tooWetForFire";
  if (source !== "sticks") useUp(turn, source);
  delete hearth.cold;
  turn.events.push({ type: "fireLit", source });
}
export function lightHearth(state: GameState, index: number): TurnResult {
  const source = hearthSource(state);
  return takeTurn(state, { work: source ? KINDLE.work[source] : 0, effort: source === "sticks" ? "hard" : "light" }, (turn) => {
    const hearth = turn.state.buildings[index];
    return !hearth || !isNear(state, hearth) || !isCold(hearth) ? "notHere" : kindle(turn, hearth);
  });
}
/** Dokłada do ognia tyle kawałków drewna, ile wybrał gracz. Do zimnego też można, na zapas. */
export function feedHearth(state: GameState, index: number, log: Log, count = 1): TurnResult {
  return takeTurn(state, { work: 2 }, (turn) => {
    const hearth = turn.state.buildings[index];
    if (!hearth || !isNear(state, hearth) || !takesWood(hearth.id)) return "notHere";
    if (!Number.isInteger(count) || count < 1 || mostLogs(hearth, log) < count) return "fireFull";
    if (!spend(turn, log, count)) return "missingMaterials";
    for (let i = 0; i < count; i++) lay(hearth, log);
    // Piec z robotą w środku od razu pali się dalej.
    if (isFurnace(hearth.id) && hearth.pot?.left) delete hearth.cold;
    turn.events.push({ type: "fireFed", itemId: log, minutes: Math.round(burnsFor(hearth)) });
  });
}
/** Z opałem w garści przy ogniu: które ognisko go przyjmie. */
export function handFeed(state: GameState): { index: number; log: Log } | null {
  const log = [state.hand, state.offhand].find((id): id is Log => id != null && isLog(id));
  if (!log || countOwned(state, log) === 0) return null;
  const index = state.buildings.findIndex((one) => takesWood(one.id) && isNear(state, one) && fits(one, log));
  return index < 0 ? null : { index, log };
}
function ignite(turn: TurnResult, source: FireSource): void {
  removeItem(turn, "torch", 1);
  turn.state.light = LIGHT.torch;
  useUp(turn, source);
  turn.events.push({ type: "torchLit", left: countOwned(turn.state, "torch"), source });
}
/** Zapala pochodnię trzymaną w ręce. */
export function lightTorch(state: GameState): TurnResult {
  const source = fireSource(state);
  return takeTurn(state, { work: source ? KINDLE.work[source] : 0, effort: source === "sticks" ? "hard" : "light" }, (turn) => {
    if (state.sailing !== null) return "atSea";
    if (state.swimming) return "swimming";
    if (state.offhand !== "torch" || state.light > 0 || !turn.state.inventory.some(({ id }) => id === "torch")) return "missingItem";
    if (!source) return tooWet(state) ? "tooWetForFire" : "needsFire";
    ignite(turn, source);
  });
}
/** Pochodnia wzięta do ręki w ciemności zapala się od razu, gdy jest od czego. Patyki trzeba już pocierać samemu. */
export function lightInDark(turn: TurnResult): void {
  const { state } = turn;
  if (state.offhand !== "torch" || state.light > 0 || state.swimming || state.sailing !== null || (state.site === null && !isNight(state))) return;
  const source = fireSource(state);
  if (source && source !== "sticks") ignite(turn, source);
  else if (!hasLight(state)) turn.events.push({ type: "torchCold" });
}
/** Czy pokazać przycisk zapalania. */
export const canKindle = (state: GameState): boolean => state.offhand === "torch" && state.light <= 0 && state.sailing === null && !state.swimming && state.inventory.some(({ id }) => id === "torch");

/** Uderza muszlą o skałę. Zostaje ostrze, od razu w ręce. Że skała jest obok, pilnuje świat. */
export function crackShell(state: GameState): TurnResult {
  return takeTurn(state, { work: 4 }, (turn) => {
    if (!removeItem(turn, "shell", 1)) return "missingItem";
    if (!addItem(turn, "shellBlade", 1)) return "inventoryFull";
    turn.state.hand = "shellBlade";
    turn.events.push({ type: "itemFound", itemId: "shellBlade", quantity: 1 });
  });
}
