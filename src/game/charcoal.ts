import { CHARCOAL } from "./data/balance";
import { isNear, takeTurn, type TurnResult } from "./turn";
import { hearthSource, useUp } from "./fire";
import { giveBack, type Feet } from "./shooting";
import type { Building } from "./state";
import type { GameState } from "./state";

// Mielerz: kupa drewna przykryta liśćmi. Tli się kilka godzin bez dokładania i zostaje z niej węgiel drzewny.

const isPile = ({ id }: Building) => id === "charcoalPile";
export type PileStage = "laid" | "smoulders" | "done";
/** Ułożony, dymi albo gotowy do rozgarnięcia. */
export const pileStage = ({ smoulders }: Pick<Building, "smoulders">): PileStage => (smoulders === undefined ? "laid" : smoulders > 0 ? "smoulders" : "done");

const pileAt = (state: GameState, index: number, stage: PileStage): Building | null => {
  const one = state.buildings[index];
  return one && isPile(one) && pileStage(one) === stage && isNear(state, one) && state.sailing === null && state.site === null ? one : null;
};

/** Podpala mielerz tym, co gracz ma pod ręką. Dalej tli się sam. */
export function lightPile(state: GameState, index: number): TurnResult {
  return takeTurn(state, { work: CHARCOAL.light }, (turn) => {
    if (!pileAt(state, index, "laid")) return "notHere";
    const source = hearthSource(state);
    if (!source) return "tooWetForFire";
    // Dwa patyki do pocierania są w samej kupie drewna.
    if (source !== "sticks") useUp(turn, source);
    turn.state.buildings[index]!.smoulders = CHARCOAL.hours * 60;
    turn.events.push({ type: "pileLit" });
  });
}

/** Rozgarnia wypalony mielerz. Czego nie zmieści plecak ani skrzynie obok, leży pod nogami. */
export function rakePile(state: GameState, index: number, feet?: Feet): TurnResult {
  return takeTurn(state, { work: CHARCOAL.rake }, (turn) => {
    if (!pileAt(state, index, "done")) return "notHere";
    if (!giveBack(turn, [["charcoal", CHARCOAL.gives]], feet)) return "tooMuchLying";
    turn.state.buildings = turn.state.buildings.filter((_, i) => i !== index);
    turn.events.push({ type: "itemFound", itemId: "charcoal", quantity: CHARCOAL.gives });
  });
}
