import { MEND, RAID, SLINGER, toughness } from "./data/raid";
import { wound, type Beast } from "./fight";
import { needsList } from "./parts";
import { closeRaid, fallen, giveBackLoot, grab, add, isRaider, wreckLeft } from "./raid";
import { chance, countOwned, isNear, randomInt, spend, stow, takeTurn, type TurnResult } from "./turn";
import type { Building, GameState } from "./state";

// Skutki walki o bazę, którą widzi gracz: kradzieże, uderzenia w palisadę, pale, wieża i naprawy.

const ashore = (state: GameState) => state.raid?.phase === "ashore";
/** Gracz jest na miejscu, więc o wyniku zdecyduje walka. */
export const joinRaid = (state: GameState): TurnResult => takeTurn(state, {}, (turn) => { if (!ashore(state)) return "notHere"; turn.state.raid!.seen = true; });
/** Napastnik dobrał się do pojemnika. */
export function pillage(state: GameState, index: number): TurnResult {
  return takeTurn(state, {}, (turn) => {
    const box = turn.state.stores[index], one = ashore(state) && box ? grab(turn, box) : null;
    if (!one) return "notHere";
    add(turn.state.raid!.loot, one);
    turn.events.push({ type: "raidLoot", itemId: one.id, quantity: one.quantity });
  });
}
/** Uderzenie w palisadę albo bramę. */
export function batter(state: GameState, index: number): TurnResult {
  return takeTurn(state, {}, (turn) => {
    const one = turn.state.buildings[index], hits = one && toughness[one.id as "palisade"]?.hits;
    if (!one || !hits) return "notHere";
    // Po kilku wyrwach dają murom spokój: baza nie ma iść w ruinę.
    if ((one.hurt ?? 0) + 1 >= hits && state.raid && !wreckLeft(state)) return "notHere";
    one.hurt = (one.hurt ?? 0) + 1;
    if (one.hurt < hits) return;
    if (turn.state.raid) turn.state.raid.broken = (turn.state.raid.broken ?? 0) + 1;
    turn.state.buildings.splice(index, 1);
    turn.events.push({ type: "fenceBroken", id: one.id as "palisade" });
  });
}
/** Napastnik przebiegł przez grządkę. */
export function trample(state: GameState, index: number): TurnResult {
  return takeTurn(state, {}, (turn) => {
    const bed = turn.state.buildings[index];
    if (!ashore(state) || !bed?.crop || !wreckLeft(state)) return "notHere";
    delete bed.crop;
    turn.state.raid!.broken = (turn.state.raid!.broken ?? 0) + 1;
    turn.events.push({ type: "cropTrampled" });
  });
}
/** Napastnik wbiegł na pale. */
export const wing = (state: GameState, beast: Beast): TurnResult => takeTurn(state, {}, (turn) => {
  if (!isRaider(beast.id) || !wound(turn, beast, RAID.spikes)) return "alreadyGathered";
});
/** Ile kamieni zmieści się teraz w miotaczu. */
export const roomForStones = (state: GameState, { load = 0 }: Building): number => Math.max(0, Math.min(SLINGER.room - load, countOwned(state, "stone")));
/** Wkłada do miotacza tyle kamieni, ile się zmieści. */
export function loadSlinger(state: GameState, index: number): TurnResult {
  return takeTurn(state, { work: SLINGER.work }, (turn) => {
    const one = turn.state.buildings[index];
    if (!one || one.id !== "slinger" || state.site !== null || !isNear(state, one)) return "notHere";
    const count = roomForStones(turn.state, one);
    if (count < 1 || !spend(turn, "stone", count)) return "missingItem";
    one.load = (one.load ?? 0) + count;
    turn.events.push({ type: "slingerLoaded", quantity: one.load });
  });
}
/** Miotacz wyrzuca jeden kamień. */
export const sling = (state: GameState, index: number): TurnResult => takeTurn(state, {}, (turn) => {
  const one = turn.state.buildings[index];
  if (!one?.load || one.id !== "slinger") return "notHere";
  one.load -= 1;
  if (one.load) return;
  delete one.load;
  turn.events.push({ type: "slingerEmpty" });
});
/** Kamień z miotacza trafił. */
export const pelt = (state: GameState, beast: Beast): TurnResult => takeTurn(state, {}, (turn) => { if (!wound(turn, beast, SLINGER.hurts)) return "alreadyGathered"; });
/** Nikt już nie walczy: łodzie są porzucone albo odpływają z tym, co zabrały. */
export function endRaid(state: GameState): TurnResult {
  return takeTurn(state, {}, (turn) => {
    if (!ashore(state)) return "notHere";
    const { size, loot } = state.raid!, down = fallen(state).length, won = down >= Math.ceil(size * RAID.rout);
    // Kto ucieka w popłochu, ten rzuca zdobycz.
    if (won) giveBackLoot(turn);
    turn.events.push({ type: "raidOver", won, stolen: won ? [] : loot });
    closeRaid(turn);
    if (!won) return;
    const gold = stow(turn, "gold", randomInt(turn, RAID.gold[0], RAID.gold[1]));
    if (gold) turn.events.push({ type: "itemFound", itemId: "gold", quantity: gold });
    if (chance(turn, RAID.pearl) && stow(turn, "pearl", 1)) turn.events.push({ type: "itemFound", itemId: "pearl", quantity: 1 });
  });
}
export function mendFence(state: GameState, index: number): TurnResult {
  return takeTurn(state, { work: MEND }, (turn) => {
    const one = turn.state.buildings[index], needs = one && toughness[one.id as "palisade"]?.mend;
    if (!one?.hurt || !needs || !isNear(state, one)) return "notHere";
    if (needsList(needs).some(([id, count]) => countOwned(state, id) < count)) return "missingMaterials";
    for (const [id, count] of needsList(needs)) spend(turn, id, count);
    delete one.hurt;
    turn.events.push({ type: "fenceMended", id: one.id as "palisade" });
  });
}

/** Zapisuje znacznik palisady narysowany na ziemi. Pusty go usuwa. */
export function markFence(state: GameState, spots: readonly { x: number; z: number; turn: number }[]): GameState {
  const { fencePlan: _, ...rest } = state, plan = spots.slice(0, RAID.plan).map(({ x, z, turn }) => ({ x, z, turn }));
  return plan.length ? { ...rest, fencePlan: plan } : rest;
}
