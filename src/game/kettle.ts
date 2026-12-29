import { KETTLE } from "./data/balance";
import { items, type ItemId } from "./data/items";
import { recipes, type BuildingId, type RecipeId } from "./data/recipes";
import { rawOf } from "./cooking";
import { isCold, kindle } from "./fire";
import { stoke } from "./hearth";
import { tendSlots } from "./furnace";
import { containersNearby, hasSlots, hasTool, isHearth, isNear, pourAlong, put, standsIn, takeFrom, waterAlong, waterRoom } from "./effects";
import { needsList, type Needs } from "./parts";
import { handOver, type Feet } from "./shooting";
import type { Building, GameState, Kettle } from "./state";
import { countOwned, spend, takeTurn, useTool, type Rejection, type TurnResult } from "./turn";

// Garnek na ogniu: gracz stawia go na kamieniach albo wiesza na trójnogu, wrzuca składniki i czeka. Danie dochodzi razem z zegarem gry (`simmer` w `hearth.ts`), także gdy gracza nie ma obok.

/** Na samych patykach garnek by się przewrócił. */
export const holdsPot = (id: BuildingId): boolean => isHearth(id) && id !== "campfire";
/** Tego nie wrzuca się do garnka: słoik gracz trzyma obok i napełnia na końcu. */
const aside = (id: ItemId) => id === "jar";
/** Dania i leki, które gotuje się w garnku. */
export const potDishes = (Object.keys(recipes) as RecipeId[]).filter((id) => { const { category, station } = recipes[id]; return (category === "food" || category === "medicine") && station !== undefined && isHearth(station) && station !== "campfire" && rawOf(id) === null; });
const known: ReadonlySet<RecipeId> = new Set(potDishes);
export const inPot = (id: RecipeId): boolean => known.has(id);
const sets = potDishes.flatMap((id) => [recipes[id].requirements, ...(recipes[id].or ?? [])].map((needs) => ({ id, needs, inside: needsList(needs).filter(([item]) => !aside(item)) })));
/** Co w ogóle można włożyć do garnka. */
export const ingredients: readonly ItemId[] = [...new Set(sets.flatMap(({ inside }) => inside.map(([id]) => id)))];

export const potSize = ({ inside }: Pick<Kettle, "inside">): number => inside.reduce((sum, { quantity }) => sum + quantity, 0);
/** Które danie wychodzi z tych składników. Null, gdy żadne. */
export function dishOf(inside: Kettle["inside"]): { id: RecipeId; needs: Needs } | null {
  return sets.find((one) => one.inside.length === inside.length && one.inside.every(([id, count]) => inside.find((slot) => slot.id === id)?.quantity === count)) ?? null;
}
/** Dania, do których pasuje to, co już jest w garnku, i co trzeba do nich dołożyć. */
export const nextFor = (inside: Kettle["inside"]) => sets.filter((one) => inside.every(({ id, quantity }) => one.inside.some(([item, count]) => item === id && count >= quantity)))
  .map(({ id, inside: all }) => ({ id, needs: all, missing: all.map(([item, count]): [ItemId, number] => [item, count - (inside.find((slot) => slot.id === item)?.quantity ?? 0)]).filter(([, count]) => count > 0) }));

const lacks: Partial<Record<BuildingId, Rejection>> = { campfire: "needsCampfire", fireRing: "needsRing", spit: "needsSpit", tripod: "needsTripod", kitchen: "needsKitchen" };
/** Czego brakuje, żeby zacząć gotować to, co jest w garnku. Ogień można rozpalić później. */
export function potProblem(state: GameState, { id, pot }: Building): Rejection | null {
  if (!pot) return "noKettle";
  if (pot.dish) return "potBusy";
  const dish = dishOf(pot.inside), recipe = dish && recipes[dish.id];
  if (!dish || !recipe) return potSize(pot) > 1 ? null : "missingMaterials";
  if (!standsIn([{ id }], recipe.station!)) return lacks[recipe.station!] ?? "notHere";
  if ((recipe.tools ?? []).some((tool) => tool !== "pot" && !hasTool(state, tool))) return "missingTools";
  return needsList(dish.needs).some(([item, count]) => aside(item) && countOwned(state, item) < count) ? "missingMaterials" : null;
}
/** Ile minut gry będzie się to gotować. */
export const potMinutes = (dish: RecipeId | null, id: BuildingId): number => Math.round((dish ? recipes[dish].work : KETTLE.mush) / (id === "kitchen" ? KETTLE.kitchen : 1));

/** Co gracz robi z garnkiem. */
export type PotJob = { do: "hang" } | { do: "take" } | { do: "fill"; item: ItemId; count: number } | { do: "empty"; item: ItemId } | { do: "start" } | { do: "serve" } | { /** Całe danie jednym przyciskiem: garnek na ogień, składniki do środka i gotowanie. */ do: "cook"; dish: RecipeId; /** Ile razy naraz, tylko w piecu, kuźni i suszarni. */ times?: number };

/** Zestaw składników, z którego to danie da się od razu ugotować przy tym ogniu. Null, gdy czegoś brakuje. */
export function potSet(state: GameState, { id, pot }: Building, dish: RecipeId): Needs | null {
  const { station, tools = [] } = recipes[dish];
  if (!inPot(dish) || !holdsPot(id) || pot?.dish || !standsIn([{ id }], station!) || (!pot && countOwned(state, "pot") < 1) || tools.some((tool) => tool !== "pot" && !hasTool(state, tool))) return null;
  return sets.find((one) => one.id === dish && needsList(one.needs).every(([item, count]) => countOwned(state, item) + (pot?.inside.find((slot) => slot.id === item)?.quantity ?? 0) >= count))?.needs ?? null;
}
/** Najbliższy ogień, przy którym to danie da się od razu ugotować, albo -1. */
export const hearthFor = (state: GameState, dish: RecipeId): number => { const { position } = state; return position ? state.buildings.map((one, index) => ({ one, index, away: Math.hypot(one.x - position.x, one.z - position.z) })).filter(({ one }) => isNear(state, one) && potSet(state, one, dish)).sort((a, b) => a.away - b.away)[0]?.index ?? -1 : -1; };

export function tendPot(state: GameState, index: number, job: PotJob, feet?: Feet): TurnResult {
  if (state.buildings[index] && hasSlots(state.buildings[index]!.id)) return tendSlots(state, index, job, feet);
  return takeTurn(state, { work: 2 }, (turn) => {
    const hearth = turn.state.buildings[index], pot = hearth?.pot;
    if (!hearth || !isNear(state, hearth) || !holdsPot(hearth.id)) return "notHere";
    if (job.do === "hang") return pot ? "potBusy" : hang(turn, hearth);
    if (job.do === "cook") return cookAll(turn, hearth, job.dish, feet);
    if (!pot) return "noKettle";
    if (job.do === "serve") {
      if (!pot.dish || pot.left) return "potBusy";
      const { id, count } = pot.dish;
      if (!handOver(turn, id, count, feet)) return "inventoryFull";
      hearth.pot = { inside: [] };
      turn.state.stats.itemsCrafted++;
      turn.events.push({ type: "cooked", itemId: id, quantity: count, quality: "good" });
      return;
    }
    if (pot.dish) return "potBusy";
    switch (job.do) {
      case "fill": {
        const { item, count } = job;
        if (!ingredients.includes(item) || !Number.isInteger(count) || count < 1) return "missingMaterials";
        if (potSize(pot) + count > KETTLE.holds) return "potFull";
        if (!spend(turn, item, count)) return "missingMaterials";
        const slot = pot.inside.find(({ id }) => id === item);
        if (slot) slot.quantity += count; else pot.inside.push({ id: item, quantity: count });
        return;
      }
      case "empty": {
        const slot = pot.inside.find(({ id }) => id === job.item);
        if (!slot) return "missingItem";
        if (slot.id === "water" && waterRoom(turn.state) < slot.quantity) return "needsVessel";
        if (!handOver(turn, slot.id, slot.quantity, feet)) return "inventoryFull";
        pot.inside = pot.inside.filter((one) => one !== slot);
        return;
      }
      case "start": {
        const problem = potProblem(turn.state, hearth), dish = dishOf(pot.inside), recipe = dish && recipes[dish.id];
        if (problem) return problem;
        for (const [item, count] of needsList(dish?.needs ?? {})) if (aside(item) && !spend(turn, item, count)) return "missingMaterials";
        for (const tool of recipe?.tools ?? []) if (tool !== "pot") useTool(turn, tool, items[tool].wear?.craft ?? 0);
        hearth.pot = { inside: [], dish: recipe ? { id: recipe.result.id as ItemId, count: recipe.count ?? 1 } : { id: "mush", count: 1 }, left: potMinutes(dish?.id ?? null, hearth.id) };
        return;
      }
      case "take": {
        // Garnek wraca z tym, co w nim jest. Woda, na którą nie ma naczynia, się wylewa.
        if (!handOver(turn, "pot", 1, feet)) return "inventoryFull";
        for (const { id, quantity } of pot.inside) {
          const kept = id === "water" ? Math.min(quantity, waterRoom(turn.state)) : quantity;
          if (kept > 0 && !handOver(turn, id, kept, feet)) return "inventoryFull";
        }
        delete hearth.pot;
      }
    }
  });
}
/** Wrzuca do garnka wszystko, czego trzeba, i zaczyna gotować. Czego danie nie potrzebuje, wraca do gracza. */
function cookAll(turn: TurnResult, hearth: Building, dish: RecipeId, feet?: Feet): Rejection | undefined {
  if (hearth.pot?.dish) return "potBusy";
  const needs = potSet(turn.state, hearth, dish);
  if (!needs) return "missingMaterials";
  if (!hearth.pot) { const no = hang(turn, hearth); if (no) return no; }
  const { inside } = hearth.pot!, { result, count = 1, tools = [] } = recipes[dish];
  for (const { id, quantity } of inside) {
    const spare = quantity - (needs[id] ?? 0), kept = id === "water" ? Math.min(spare, waterRoom(turn.state)) : spare;
    if (kept > 0 && !handOver(turn, id, kept, feet)) return "inventoryFull";
  }
  for (const [item, wanted] of needsList(needs)) {
    const rest = wanted - (inside.find(({ id }) => id === item)?.quantity ?? 0);
    if (rest > 0 && !spend(turn, item, rest)) return "missingMaterials";
  }
  for (const tool of tools) if (tool !== "pot") useTool(turn, tool, items[tool].wear?.craft ?? 0);
  hearth.pot = { inside: [], dish: { id: result.id as ItemId, count }, left: potMinutes(dish, hearth.id) };
  // Opał dokłada się sam, a zimne ognisko od razu się rozpala. Gdy się nie da, danie czeka na ogień.
  if (stoke(turn, hearth, hearth.pot.left!) && isCold(hearth)) kindle(turn, hearth);
}
/** Bierze garnek z plecaka albo z pojemnika obok. Czysta woda, na którą nie starcza już innych naczyń, zostaje w nim. */
function hang({ state }: TurnResult, hearth: Building): Rejection | undefined {
  for (const list of [state.inventory, ...containersNearby(state).filter(({ holds }) => !holds).map((box) => box.items)]) {
    if (!list.some(({ id }) => id === "pot")) continue;
    const along = waterAlong(list, "pot", 1, false), inside: Kettle["inside"] = [];
    takeFrom(list, "pot", 1);
    pourAlong(list, along, (id, quantity) => { if (id === "water") put(inside as Parameters<typeof put>[0], id, quantity); return true; });
    hearth.pot = { inside };
    return;
  }
  return "noKettle";
}
/** Zapis: czy garnek ma sens. */
export const isGoodPot = (id: BuildingId, pot: unknown): boolean => {
  if (pot === undefined) return true;
  if ((!holdsPot(id) && !hasSlots(id)) || typeof pot !== "object" || pot === null) return false;
  const { inside, dish, left, whole: all } = pot as Partial<Kettle>, isPiece = (one: unknown): one is ItemId => typeof one === "string" && Object.hasOwn(items, one), whole = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
  return Array.isArray(inside) && inside.every((one) => one && isPiece(one.id) && whole(one.quantity)) && (hasSlots(id) || potSize({ inside }) <= KETTLE.holds + 8) && (all === undefined || whole(all)) &&
    (dish === undefined ? left === undefined : typeof dish === "object" && dish !== null && isPiece(dish.id) && whole(dish.count) && (dish.wear === undefined || Number.isInteger(dish.wear)) && typeof left === "number" && left >= 0 && left < 1000);
};
