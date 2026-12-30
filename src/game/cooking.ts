import { COOKING, ROAST, STICK } from "./data/balance";
import { planCraft } from "./crafting";
import type { ItemId } from "./data/items";
import { recipes, type BuildingId, type RecipeId } from "./data/recipes";
import { burns, isHearth, isNear, standsIn, wearStick } from "./effects";
import { handOver, type Feet } from "./shooting";
import type { Building, GameState } from "./state";
import { atStation, countItem, spend, takeTurn, type Rejection, type TurnResult } from "./turn";

// Pieczenie na patyku: gracz trzyma w ręce patyk z nabitym jedzeniem, kuca przy ogniu i zdejmuje je w dobrej chwili. Ruch ognia to czyste liczenie, bez rysowania.
// Dania z garnka gotują się same i są w `kettle.ts`.

export type Quality = "good" | "best" | "burnt";

/** Rzecz na patyku i to, co jest na niego nabite. */
export const onStick = { fishOnStick: "fish", lobsterOnStick: "lobster", meatOnStick: "meat", potatoOnStick: "sweetPotato", cornOnStick: "corn", rawSkewer: "meat" } as const satisfies Partial<Record<ItemId, ItemId>>;
export type Stuck = keyof typeof onStick;
export const isStuck = (id: ItemId | null | undefined): id is Stuck => id !== null && id !== undefined && Object.hasOwn(onStick, id);
const roasts = (Object.keys(recipes) as RecipeId[]).filter((id) => recipes[id].station && isHearth(recipes[id].station!) && (Object.keys(recipes[id].requirements) as ItemId[]).some(isStuck));

/** Co upiecze się nad ogniem z tego, co jest na patyku. */
export const roastOf = (raw: ItemId | null | undefined): RecipeId | null => (isStuck(raw) ? roasts.find((id) => recipes[id].requirements[raw]) ?? null : null);
/** Rzecz na patyku, z której piecze się to danie. Null, gdy to nie jest pieczenie. */
export const rawOf = (id: RecipeId): Stuck | null => (roasts.includes(id) ? (Object.keys(recipes[id].requirements) as ItemId[]).find(isStuck) ?? null : null);
/** Patyk z jedzeniem, który gracz ma w ręce. */
export const toRoast = ({ hand, offhand, inventory }: Pick<GameState, "hand" | "offhand" | "inventory">): Stuck | null => [hand, offhand, ...inventory.map(({ id }) => id)].find(isStuck) ?? null;
/** Palące się ognisko, nad którym gracz może kucnąć: to najszybsze z tych, które są tuż obok. */
export function roastFire({ buildings, position }: Pick<GameState, "buildings" | "position">, slack = 0): Building | null {
  const near = buildings.filter((one) => burns(one) && position && Math.hypot(one.x - position.x, one.z - position.z) <= ROAST.near + slack);
  return near.sort((a, b) => roastSeconds(a.id) - roastSeconds(b.id))[0] ?? null;
}
export const roastSeconds = (id: BuildingId): number => ROAST.seconds[id as keyof typeof ROAST.seconds] ?? ROAST.seconds.campfire;

/** Co widać na patyku: surowe, upieczone albo spalone. */
export const roastLook = (now: Stove, raw: ItemId): ItemId => { const state = verdict(now), dish = roastOf(raw); return state === null || !dish ? (isStuck(raw) ? onStick[raw] : raw) : state === "burnt" ? "burntMeal" : (recipes[dish].result.id as ItemId); };

/** Czego brakuje, żeby upiec to nad ogniem. */
export function roastProblem(state: GameState, raw: ItemId): Rejection | null {
  const dish = roastOf(raw);
  if (!dish) return "needsSkewer";
  if (state.sailing !== null || state.site !== null) return "notHere";
  if (!atStation(state, recipes[dish].station!)) return recipes[dish].station === "spit" ? "needsSpit" : "needsCampfire";
  return countItem(state, raw) > 0 ? null : "needsSkewer";
}

/** Czy obok stoi takie palenisko, tylko wygasłe. */
export const isOut = (state: GameState, station: BuildingId): boolean => isHearth(station) && !atStation(state, station) && state.buildings.some((one) => one.cold && isNear(state, one) && standsIn([{ id: one.id }], station));
/** To samo, ale patyk z jedzeniem może dopiero powstać z tego, co gracz ma. */
export function bakeProblem(state: GameState, raw: Stuck): Rejection | null {
  const dish = roastOf(raw), problem = roastProblem(state, raw);
  if (dish && isOut(state, recipes[dish].station!)) return "needsFlame";
  if (!dish || (problem && problem !== "needsSkewer")) return problem;
  if (!roastFire(state)) return "needsFlame";
  if (!problem) return null;
  const { missing, tools } = planCraft(state, raw);
  return Object.keys(missing).length ? "missingMaterials" : tools.length ? "missingTools" : null;
}

/** Zdejmuje pieczeń z ognia. Patyk zostaje, a przypalonego jedzenia nie da się zjeść. */
export function roast(state: GameState, raw: ItemId, quality: Quality, feet?: Feet): TurnResult {
  const dish = roastOf(raw), recipe = dish && recipes[dish];
  return takeTurn(state, { work: recipe?.work ?? 0 }, (turn) => {
    const problem = roastProblem(state, raw);
    if (problem || !recipe) return problem ?? "needsSkewer";
    const inHand = state.hand === raw;
    if (!spend(turn, raw, 1)) return "missingMaterials";
    // Patyk starcza na wiele pieczeń, a zużywa się po trochu.
    if (!wearStick(turn, STICK.roast)) {
      if (!handOver(turn, "sharpStick", 1, feet)) return "inventoryFull";
      if (inHand && countItem(turn.state, "sharpStick") > 0) turn.state.hand = "sharpStick";
    }
    const made = quality === "burnt" ? "burntMeal" : (recipe.result.id as ItemId), count = recipe.count ?? 1;
    if (!handOver(turn, made, count, feet)) return "inventoryFull";
    // Z jednego kawałka na patyku jest zawsze jedna porcja, a idealna pieczeń dodaje sił.
    if (quality === "best") turn.state.hearty = Math.max(turn.state.hearty ?? 0, COOKING.treat);
    turn.state.stats.itemsCrafted++;
    turn.events.push({ type: "cooked", itemId: made, quantity: count, quality });
  });
}

type Rng = () => number;
export interface Stove { done: number; gust: number; left: number; /** Tempo pieczenia nad ogniem. */ pace: number }
const between = (rng: Rng, [from, to]: readonly number[]) => from! + rng() * (to! - from!);
/** `seconds`: po ilu sekundach pieczeń jest najlepsza. */
export const lightStove = (rng: Rng, seconds: number): Stove => ({ done: 0, gust: between(rng, COOKING.gust), left: between(rng, COOKING.change), pace: (COOKING.best[0] + COOKING.best[1]) / (COOKING.gust[0] + COOKING.gust[1]) / seconds });
export function stoveOn(from: Stove, dt: number, rng: Rng): Stove {
  const now = { ...from, done: from.done + dt * from.pace * from.gust, left: from.left - dt };
  return now.left > 0 ? now : { ...now, gust: between(rng, COOKING.gust), left: between(rng, COOKING.change) };
}
/** Co wyjdzie, gdy zdjąć danie teraz. Null, gdy jest jeszcze surowe. */
export const verdict = ({ done }: Stove): Quality | null => (done < COOKING.ready ? null : done >= COOKING.burnt ? "burnt" : done >= COOKING.best[0] && done <= COOKING.best[1] ? "best" : "good");
