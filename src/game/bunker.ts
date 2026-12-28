import { siteAt, insideKey } from "./data/sites";
import { hasLight, type TurnResult } from "./effects";
import type { GameState } from "./state";
import { takeTurn } from "./turn";

// Dolny poziom bunkra: winda na ciężarki, które nakręca się korbą i drabina z włazem zaryglowanym od dołu.

/** Zapisane razem z zabranymi łupami tego bunkra, z numerami, których nie ma żadna rzecz. */
const RUNNING = 9001, UNBOLTED = 9002;
/** Uruchomienie generatora i odryglowanie włazu: ile to pracy. */
export const BUNKER_WORK = { generator: 20, hatch: 15 };

const has = ({ site, gathered }: GameState, mark: number) => site !== null && (gathered[insideKey(site)]?.includes(mark) ?? false);
export const isRunning = (state: GameState) => has(state, RUNNING);
export const isUnbolted = (state: GameState) => has(state, UNBOLTED);

const mark = ({ state }: TurnResult, id: number) => { const key = insideKey(state.site!); state.gathered[key] = [...(state.gathered[key] ?? []), id]; };
const inBunker = ({ site }: GameState) => site !== null && siteAt(site).kind === "bunker";

/** Kręci korbą i nakręca ciężarki windy. Mechanizm pracuje już do końca, więc winda nie uwięzi gracza na dole. */
export function startGenerator(state: GameState): TurnResult {
  return takeTurn(state, { work: BUNKER_WORK.generator, effort: "light" }, (turn) => {
    if (!inBunker(state) || isRunning(state)) return "notHere";
    if (!hasLight(state)) return "tooDark";
    mark(turn, RUNNING);
    turn.events.push({ type: "generatorStarted" });
  });
}
/** Odsuwa rygiel włazu. Że gracz stoi na dole, pilnuje świat, bo zasady nie znają poziomów bunkra. */
export function openHatch(state: GameState): TurnResult {
  return takeTurn(state, { work: BUNKER_WORK.hatch, effort: "light" }, (turn) => {
    if (!inBunker(state) || isUnbolted(state)) return "notHere";
    mark(turn, UNBOLTED);
    turn.events.push({ type: "hatchOpened" });
  });
}
