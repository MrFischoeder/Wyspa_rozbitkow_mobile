import { recipes, type RecipeId } from "./data/recipes";
import { SIZE } from "./data/sizes";
import { addedTo, upgradeBase } from "./crafting";
import { needsList } from "./parts";
import { handOver, type Feet } from "./shooting";
import type { GameState } from "./state";
import { takeTurn, type TurnResult } from "./turn";

// Rozbudowa tego, co już stoi (dołek na studzienkę i studnię, ognisko z kamieniami i rusztem), i dokładanie do niej ciężkich pni.

/** Tak blisko trzeba stać, żeby przycisk rozbudowy dotyczył właśnie tej rzeczy. */
const AT = 2.2;
const next = (id: string): RecipeId | undefined => (Object.keys(recipes) as RecipeId[]).find((one) => recipes[one].upgrades === id);

export interface Upgrade { index: number; recipe: RecipeId }
/** Rzecz przy graczu, którą da się rozbudować. */
export function upgradeNear(state: GameState): Upgrade | null {
  const me = state.position;
  if (!me || state.sailing !== null || state.site !== null) return null;
  const found = state.buildings.flatMap((one, index) => {
    const recipe = next(one.id), away = Math.hypot(one.x - me.x, one.z - me.z);
    return recipe && away < SIZE[one.id] + AT ? [{ index, recipe, away }] : [];
  }).sort((a, b) => a.away - b.away)[0];
  return found ? { index: found.index, recipe: found.recipe } : null;
}

/** Z jednego pnia są dwie kłody. */
export const PER_TRUNK = recipes.splitLog.count!;
/** Ile kłód brakuje jeszcze w budowie, do której można dołożyć pień. */
function woodWanted(state: GameState, { recipe }: Upgrade): number {
  return Math.max(0, (recipes[recipe].requirements.wood ?? 0) - (addedTo(state, recipe).wood ?? 0));
}
/** Budowa, do której pasuje pień niesiony w rękach. */
export function trunkGoesTo(state: GameState): Upgrade | null {
  const near = state.carrying === "trunk" ? upgradeNear(state) : null;
  return near && woodWanted(state, near) > 0 ? near : null;
}
/** Dokłada niesiony pień do budowy. Zostaje przy niej, a rozbudowa weźmie o tyle mniej kłód. Nadmiar wraca do plecaka albo pod nogi. */
export function addTrunk(state: GameState, feet?: Feet): TurnResult {
  return takeTurn(state, { work: 8, effort: "light" }, (turn) => {
    const near = trunkGoesTo(state);
    if (!near) return "notHere";
    const used = Math.min(PER_TRUNK, woodWanted(state, near)), one = turn.state.buildings[upgradeBase(state, near.recipe)]!;
    turn.state.carrying = null;
    one.added = { ...one.added, wood: (one.added?.wood ?? 0) + used };
    if (used < PER_TRUNK) handOver(turn, "wood", PER_TRUNK - used, feet);
    turn.events.push({ type: "trunkAdded", left: woodWanted(turn.state, near) });
  });
}
/** Czego rozbudowa jeszcze potrzebuje: cena bez tego, co już dołożone. */
export const stillNeeded = (state: GameState, recipe: RecipeId) => needsList(recipes[recipe].requirements).map(([id, count]) => [id, count - (addedTo(state, recipe)[id] ?? 0)] as const).filter(([, count]) => count > 0);
