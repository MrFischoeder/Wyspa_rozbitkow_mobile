import type { CreatureId } from "./data/creatures";
import { HIDES } from "./data/carcasses";
import { HANDS } from "./data/balance";
import { bagRoom, put, useTool, type TurnResult } from "./effects";
import { isHeld } from "./hands";
import { hasTool, takeTurn } from "./turn";
import type { GameState, Slain } from "./state";

// Ciała pokonanych, które nie zostawiają tuszy: łup leży przy nich, dopóki gracz go nie zabierze.

/** Ludzie i potwory, których się przeszukuje. Resztę oprawia się nożem. */
const SEARCHED: readonly CreatureId[] = ["cannibal", "cannibalBrute", "warrior", "skeleton", "zombie", "mummy"];
export const isSearched = (kind: CreatureId): boolean => SEARCHED.includes(kind);

export const REMAINS = {
  /** Najwięcej ciał naraz; najstarsze znika. */
  most: 16,
  /** Po tylu świtach nieruszone ciało przepada. */
  days: 2,
  /** Wysiłek przeszukania. */
  search: 8,
} as const;

/** Numer ciała pod nogami, albo -1. */
export function slainNear(state: GameState): number {
  const { position, slain = [], site, sailing, swimming, dive } = state;
  if (!position || sailing !== null || swimming || dive) return -1;
  let best = -1, away: number = HANDS.reach;
  slain.forEach((one, i) => {
    const d = Math.hypot(one.x - position.x, one.z - position.z);
    if (one.site === site && d <= away) { best = i; away = d; }
  });
  return best;
}

/** Przeszukuje ciało albo oprawia małe zwierzę. Czego nie zmieści plecak, to zostaje przy ciele. */
export function loot(state: GameState, index: number): TurnResult {
  const one = state.slain?.[index];
  const searched = one ? isSearched(one.kind) : true;
  return takeTurn(state, { work: searched ? REMAINS.search : HIDES.dress }, (turn) => {
    if (!one || one.site !== state.site) return "missingItem";
    if (state.carrying) return "handsFull";
    if (!searched && !isHeld(state, "knife") && !isHeld(state, "shellBlade")) return hasTool(state, "knife") ? "toolNotHeld" : "needsKnife";
    const left: Slain["loot"] = [];
    let took = false;
    for (const { id, quantity, wear } of one.loot) {
      const kept = Math.min(quantity, bagRoom(turn.state, id));
      if (kept > 0) { put(turn.state.inventory, id, kept); if (wear !== undefined) turn.state.inventory.at(-1)!.wear = wear; took = true; turn.events.push({ type: "itemFound", itemId: id, quantity: kept }); }
      if (quantity > kept) left.push({ id, quantity: quantity - kept, ...(wear !== undefined && { wear }) });
    }
    if (left.length && !took) return "noRoom";
    turn.state.slain = turn.state.slain!.flatMap((body, i) => (i !== index ? [body] : left.length ? [{ ...body, loot: left }] : []));
    if (!one.loot.length) turn.events.push({ type: "nothingFound" });
    else if (left.length) turn.events.push({ type: "lootLeft" });
    if (!searched) useTool(turn, "knife", HIDES.wear);
  });
}
