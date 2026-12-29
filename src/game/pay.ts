import { craftWear, type CraftPlan } from "./crafting";
import type { ItemId } from "./data/items";
import { recipes } from "./data/recipes";
import { spend, stow, useTool, type Rejection, type TurnResult } from "./effects";
import { needsList } from "./parts";
import { handOver, type Feet } from "./shooting";

// Wspólny koniec każdego wytwarzania: materiały znikają, narzędzia się zużywają, a resztki wracają do gracza.

export function payFor(turn: TurnResult, plan: CraftPlan, feet?: Feet): Rejection | undefined {
  for (const [id, quantity] of needsList(plan.spent)) if (!spend(turn, id, quantity)) return "missingMaterials";
  // Narzędzie może się złamać dopiero na końcu, więc zaczętą robotę zawsze da się skończyć.
  const wear = new Map<ItemId, number>();
  for (const step of plan.steps) for (const tool of recipes[step.id].tools ?? []) wear.set(tool, (wear.get(tool) ?? 0) + Math.ceil(craftWear(tool, step.times) * (recipes[step.id].ease ?? 1)));
  for (const [tool, points] of wear) useTool(turn, tool, points);
  // Przy struganiu patyka zostają wióry.
  for (const { id, times: done } of plan.steps) for (const [left, quantity] of needsList(recipes[id].also ?? {})) { const kept = stow(turn, left, quantity * done); if (kept < quantity * done) handOver(turn, left, quantity * done - kept, feet); }
  for (const [id, quantity] of needsList(plan.spare)) { const kept = stow(turn, id, quantity); if (kept < quantity && !handOver(turn, id, quantity - kept, feet)) return "inventoryFull"; }
}
