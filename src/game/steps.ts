import { craft, type Spot } from "./actions";
import { AT_ONCE, inBulk, planCraft } from "./crafting";
import { isStuck } from "./cooking";
import { buildings, recipes, type RecipeId } from "./data/recipes";
import { items, type ItemId } from "./data/items";
import { stores } from "./data/stores";
import type { HandMove, Meal } from "./data/meals";
import { countOwned } from "./effects";
import { needsList, type Needs } from "./parts";
import type { Feet } from "./shooting";
import type { GameState } from "./state";
import { craftSeconds } from "./turn";

// Wytwarzanie krok po kroku: jedno dotknięcie robi wszystko, ale każdy półprodukt powstaje osobno i widać go, zanim trafi do gotowej rzeczy.

/** Co postać robi i co ma przy tym w dłoniach. */
export interface Handwork { job: HandMove | "crank" | "shovel" | "saw" | "split" | "hammer"; food?: Meal }
export interface CraftStep { id: RecipeId; times: number; set?: number; seconds: number }

/** Nazwa receptury: własna albo tego, co z niej powstaje. */
export const recipeName = (id: RecipeId): string => { const { name, result } = recipes[id]; return name ?? (result.kind === "item" ? items[result.id] : result.kind === "building" ? buildings[result.id] : stores[result.id]).name; };

/** Najkrótszy krok, żeby zdążyć go zobaczyć, i ile z niego postać pokazuje gotową rzecz. */
export const STEP = { least: 1.8, skewer: 1.6, show: 0.75 };

/** Kolejne kroki, na końcu zlecona rzecz. Gdy półprodukt nie zmieściłby się po drodze w plecaku, wszystko powstaje za jednym razem. */
export function craftSteps(state: GameState, id: RecipeId, times = 1, set?: number, spot?: Spot, feet?: Feet): CraftStep[] {
  const plan = planCraft(state, id, times, set), time = Math.max(STEP.least, craftSeconds(id, plan.work)), last = { id, times, ...(set !== undefined && { set }) };
  const whole = [{ ...last, seconds: time }];
  if (plan.steps.length < 2) return whole;
  const share = (one: RecipeId, count: number) => Math.max(isStuck(one as ItemId) ? STEP.skewer : STEP.least, (time * recipes[one].work * count) / plan.work), steps: CraftStep[] = [];
  let now = state;
  for (const { id: part, times: count } of plan.steps.slice(0, -1)) {
    for (let left = count; left > 0; left -= AT_ONCE) {
      const some = inBulk(part) ? Math.min(left, AT_ONCE) : 1, { state: next, events } = craft(now, part, spot, some, undefined, feet);
      if (events.some(({ type }) => type === "actionRejected") || next.dropped.length !== now.dropped.length) return whole;
      now = next;
      steps.push({ id: part, times: some, seconds: share(part, some) });
    }
  }
  const rest = planCraft(now, id, times, set);
  return rest.steps.length > 1 || Object.keys(rest.missing).length || rest.tools.length ? whole : [...steps, { ...last, seconds: share(id, times) }];
}

const chipped: ReadonlySet<RecipeId> = new Set<RecipeId>(["blade", "obsidianBlade", "shellBlade"]);
const twisted: ReadonlySet<RecipeId> = new Set<RecipeId>(["twine", "rope", "weave", "thread"]);
/** Jak wygląda praca przy tej recepturze. Budowlę stawia się młotkiem, a rzecz powstaje w dłoniach i na końcu ją widać. */
export function handworkOf(state: GameState, id: RecipeId, set?: number, seconds?: number): Handwork {
  const { tools = [], requirements, or = [], result, dig } = recipes[id], sets: Needs[] = [requirements, ...or];
  if (id === "crankedFiber") return { job: "crank" };
  if (dig) return { job: "shovel" };
  if (result.kind !== "item") return { job: "hammer" };
  const show = { made: result.id, ...(seconds !== undefined && { until: seconds - STEP.show }) };
  const used = (set === undefined ? undefined : sets[set]) ?? sets.find((needs) => needsList(needs).every(([one, count]) => countOwned(state, one) >= count)) ?? requirements, parts = needsList(used).map(([one]) => one), first = parts[0]!;
  const timber = "trunk" in used || "wood" in used, hands = (job: HandMove, left: ItemId, right?: ItemId): Handwork => ({ job, food: { id: left, ...(right && { opener: right }), ...show } });
  if (chipped.has(id)) return hands("knap", first, tools[0] ?? first);
  if (timber && tools.includes("saw")) return { job: "saw", food: { id: first, ...show } };
  if (timber && tools.includes("axe")) return { job: "split", food: { id: first, ...show } };
  if (tools.includes("hammer")) return { job: "hammer", food: { id: first, ...show } };
  if (isStuck(result.id)) return hands("skewer", "sharpStick", parts.find((one) => one !== "sharpStick"));
  if (twisted.has(id)) return hands("twist", first, first);
  if (tools.includes("needle")) return hands("join", first, "needle");
  if (tools.includes("knife") && parts.length === 1) return hands("carve", first, "knife");
  // Trzonek jest w lewej dłoni, a to, co się do niego mocuje, w prawej.
  const base = parts.includes("stick") ? "stick" : first;
  return hands("join", base, parts.find((one) => one !== base));
}
