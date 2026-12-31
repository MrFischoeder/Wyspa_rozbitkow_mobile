import { canGrip as canHold } from "./effects";
import { items, type ItemId } from "./data/items";
import type { GameState } from "./state";

// Pasek szybkiego dostępu: pięć miejsc na narzędzia na dole ekranu, a szóste, stałe, to puste ręce (życzenie właściciela).

export const QUICK = 5;

/** Co samo wchodzi na pasek: broń, narzędzia, światło i tarcza. */
const tool = (id: ItemId) => items[id].hold !== undefined || items[id].block !== undefined;

/** Co jest na każdym miejscu. Miejsca bez wyboru gracza wypełniają się same tym, co ma przy sobie. */
export function quickSlots(state: GameState): (ItemId | null)[] {
  const chosen = state.quick ?? [], slots = Array.from({ length: QUICK }, (_, i) => { const id = chosen[i]; return id && canHold(state, id) ? id : null; });
  const spare = [...new Set(state.inventory.map(({ id }) => id))].filter((id) => tool(id) && !slots.includes(id) && canHold(state, id));
  return slots.map((id) => id ?? spare.shift() ?? null);
}

/** Kładzie rzecz na wskazanym miejscu. Jeśli była już na pasku, zamienia się miejscami z tym, co tam leżało. */
export function pinQuick(state: GameState, index: number, id: ItemId): GameState {
  if (index < 0 || index >= QUICK || !canHold(state, id)) return state;
  const slots = quickSlots(state), from = slots.indexOf(id);
  if (from >= 0) slots[from] = slots[index]!;
  slots[index] = id;
  return { ...state, quick: slots };
}
