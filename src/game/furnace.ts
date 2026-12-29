import { planCraft } from "./crafting";
import { makeOf } from "./data/upkeep";
import type { ItemId } from "./data/items";
import { recipes, type RecipeId } from "./data/recipes";
import { hasSlots, isFurnace, isNear } from "./effects";
import { fuelIn, logs, stoke } from "./hearth";
import type { PotJob } from "./kettle";
import { knows } from "./milestones";
import { needsList } from "./parts";
import { payFor } from "./pay";
import { handOver, type Feet } from "./shooting";
import type { Building, GameState } from "./state";
import { countOwned, takeTurn, type Rejection, type TurnResult } from "./turn";

// Piec gliniany, kamienny piec, kuźnia i suszarnia mają okienka: opał, materiał i gotowe. Wystarczy wybrać, co ma powstać: opał i materiał wkładają się same, a piec sam się rozpala.
// Robota idzie razem z zegarem gry (`burnHearths`), także gdy gracza nie ma obok, a wynik czeka w środku. Stan okienek trzyma `pot` budowli, tak jak garnek nad ogniskiem.

/** Czy tę rzecz robi się w okienkach. */
export const inSlots = (id: RecipeId): boolean => { const { station, result } = recipes[id]; return station !== undefined && hasSlots(station) && result.kind === "item"; };
/** Każda następna sztuka włożona naraz wydłuża robotę tylko o ćwierć. */
const MORE = 0.25;
export const slotMinutes = (work: number, times: number): number => Math.max(1, Math.round((work / times) * (1 + (times - 1) * MORE)));

/** Najbliższe stanowisko do tej roboty, najlepiej wolne, albo -1. */
export function slotFor(state: GameState, id: RecipeId): number {
  const { position, buildings } = state, away = ({ x, z }: Building) => Math.hypot(x - position!.x, z - position!.z);
  if (!position || !inSlots(id)) return -1;
  return buildings.map((one, index) => ({ one, index })).filter(({ one }) => one.id === recipes[id].station && isNear(state, one))
    .sort((a, b) => Number(Boolean(a.one.pot?.left)) - Number(Boolean(b.one.pot?.left)) || away(a.one) - away(b.one))[0]?.index ?? -1;
}
/** Co stoi na przeszkodzie, żeby zacząć. Null, gdy nic. */
export function slotProblem(state: GameState, one: Building, id: RecipeId, times = 1): Rejection | null {
  if (!inSlots(id) || recipes[id].station !== one.id || !isNear(state, one)) return "notHere";
  if (!knows(state, id)) return "unknownRecipe";
  if (one.pot?.left) return "slotBusy";
  const plan = planCraft(state, id, times);
  if (needsList(plan.missing).length) return "missingMaterials";
  if (plan.tools.length) return "missingTools";
  // Patyk na trzonek siekiery nie może spłonąć w piecu.
  return isFurnace(one.id) && fuelIn(one) <= 0 && !logs.some((log) => countOwned(state, log) > (plan.spent[log] ?? 0)) ? "needsFuel" : null;
}
/** Wyjmuje gotowe rzeczy. */
function unload(turn: TurnResult, one: Building, feet?: Feet): Rejection | undefined {
  const { dish } = one.pot!;
  if (!dish) return void delete one.pot;
  if (!handOver(turn, dish.id, dish.count, feet, dish.wear)) return "inventoryFull";
  delete one.pot;
  const make = makeOf(dish.id, dish.wear);
  turn.state.stats.itemsCrafted++;
  turn.events.push({ type: "itemCrafted", itemId: dish.id, ...(make && { make }), quantity: dish.count });
}
export function tendSlots(state: GameState, index: number, job: PotJob, feet?: Feet): TurnResult {
  return takeTurn(state, { work: 2 }, (turn) => {
    const one = turn.state.buildings[index];
    if (!one || !isNear(state, one) || !hasSlots(one.id)) return "notHere";
    if (job.do === "serve") return one.pot?.dish && !one.pot.left ? unload(turn, one, feet) : "slotBusy";
    if (job.do !== "cook") return "notHere";
    const { dish: id, times = 1 } = job, problem = slotProblem(state, one, id, times);
    if (problem) return problem;
    // Gotowe z poprzedniej roboty wraca do gracza samo.
    if (one.pot) { const no = unload(turn, one, feet); if (no) return no; }
    // Plan liczy się z podanego stanu, bo zapasy zapamiętuje dla każdego stanu osobno (`stockOf`).
    const plan = planCraft(state, id, times), no = payFor(turn, plan, feet), minutes = slotMinutes(plan.work, times), { result, count = 1, wear } = recipes[id];
    if (no) return no;
    if (isFurnace(one.id)) { stoke(turn, one, minutes); delete one.cold; }
    one.pot = { inside: needsList(plan.spent).map(([item, quantity]) => ({ id: item, quantity })), dish: { id: result.id as ItemId, count: count * times, ...(wear !== undefined && { wear }) }, left: minutes, whole: minutes };
  });
}
