import type { BuildingId } from "./data/recipes";
import { recipes } from "./data/recipes";
import { isTribal } from "./data/tribe";
import type { ItemId } from "./data/items";
import { isHot, holdsHammer, razer, razing, useTool } from "./effects";
import { HEARTH } from "./data/balance";
import { fuelIn } from "./hearth";
import { needsList } from "./parts";
import { giveBack, type Feet } from "./shooting";
import type { Building, GameState, Place } from "./state";
import { takeTurn, type TurnResult } from "./turn";

// Przenoszenie postawionych rzeczy: składa się je, wybiera cieniem nowe miejsce i rozstawia.
// Dopóki rzecz nie stanie na nowo, w stanie gry jest na dawnym miejscu, więc zapis nigdy jej nie gubi.

/** Tego nie da się złożyć: dziury w ziemi, murowane piece, wieże i pomost. */
const rooted: ReadonlySet<BuildingId> = new Set(["pier", "bridge", "dam", "waterMill", "waterHole", "dugWell", "well", "pit", "bed", "coop", "goatPen", "kiln", "oven", "kitchen", "forge", "watchtower", "windPump", "windQuern", "windSaw", "basin", "charcoalPile"]);
export const canFold = (id: BuildingId) => !rooted.has(id);
/** Składa się młotkiem. Bez niego nie ma nawet przycisku. */
export const canFoldNow = (state: GameState, id: BuildingId) => canFold(id) && holdsHammer(state);
/** Złożenie i rozstawienie to razem mniej pracy niż budowa od nowa. */
export const foldWork = (id: BuildingId) => Math.max(8, Math.round(recipes[id].work / 3));

const one = (state: GameState, index: number): Building | undefined => state.buildings[index];
const refusal = (state: GameState, index: number) => {
  const thing = one(state, index);
  if (!thing || !canFold(thing.id)) return "notHere" as const;
  return state.sailing !== null ? "atSea" as const : state.site !== null ? "insideSite" as const : isHot(thing) ? "stillBurning" as const : null;
};
/** Składa rzecz. Samo miejsce zmienia dopiero `setUp`. */
export function foldUp(state: GameState, index: number): TurnResult {
  const thing = one(state, index);
  return takeTurn(state, { work: thing ? foldWork(thing.id) : 0, effort: "light" }, (turn) => refusal(state, index) ?? (canFoldNow(state, thing!.id) ? null : "missingTools" as const) ?? void turn.events.push({ type: "buildingFolded", buildingId: thing!.id }));
}
/** Na części da się rozebrać wszystko, co postawił gracz, także doły i płoty. */
export const canBreak = (state: GameState) => razer(state) !== null;
/** Co przepadnie razem z rzeczą, więc przycisk najpierw pyta: rosnąca roślina albo zwierzęta. */
export const losesLife = ({ crop, herd }: Building) => crop !== undefined || (herd ?? 0) > 0;
/** Z czego powstała rzecz, razem z tym, na czym stanęła: ruszt to też kamienie i patyki. Spalone drewno nie wraca. */
function partsOf(thing: Building): [ItemId, number][] {
  const sum: Partial<Record<ItemId, number>> = {};
  for (let id: BuildingId | undefined = thing.id; id; id = recipes[id].upgrades) if (id !== "campfire" || fuelIn(thing) >= HEARTH.holds) for (const [item, count] of needsList(recipes[id].requirements)) sum[item] = (sum[item] ?? 0) + count;
  for (const [item, count] of needsList(thing.added ?? {})) sum[item] = (sum[item] ?? 0) + count;
  return needsList(sum);
}
/** Rozbiera budowlę na części. Wracają wszystkie materiały, a czego nie zmieszczą plecak i skrzynie obok, to leży pod nogami. */
export function breakDown(state: GameState, index: number, feet?: Feet): TurnResult {
  const thing = one(state, index);
  return takeTurn(state, { work: thing ? razing(state, foldWork(thing.id)) : 0 }, (turn) => {
    if (!thing) return "notHere";
    if (state.sailing !== null) return "atSea";
    if (state.site !== null) return "insideSite";
    if (isHot(thing)) return "stillBurning";
    const tool = razer(state);
    if (!tool) return "missingTools";
    if ((thing.load && thing.id !== "slinger") || thing.goods || thing.hides?.count || thing.trap?.prey || thing.pot?.dish || thing.pot?.inside.length) return "storeNotEmpty";
    turn.state.buildings.splice(index, 1);
    const returned = giveBack(turn, [...partsOf(thing), ...(thing.pot ? [["pot", 1] as [ItemId, number]] : []), ...(thing.load ? [["stone", thing.load] as [ItemId, number]] : [])], feet);
    if (!returned) return "inventoryFull";
    useTool(turn, tool, 2);
    turn.events.push({ type: "buildingTaken", buildingId: thing.id, returned });
  });
}
/** Rozstawia złożoną rzecz w nowym miejscu razem z tym, co w niej było: wodą, skórami albo przynętą. */
export function setUp(state: GameState, index: number, spot: Omit<Place, "zone">): TurnResult {
  const thing = one(state, index);
  return takeTurn(state, { work: thing ? foldWork(thing.id) : 0, effort: "light" }, (turn) => {
    const no = refusal(state, index);
    if (no) return no;
    if (isTribal(state.zone)) return "tribalLand";
    const { x, z, turn: facing } = spot;
    Object.assign(turn.state.buildings[index]!, { x, z, turn: facing, zone: state.zone });
    turn.events.push({ type: "buildingMoved", buildingId: thing!.id });
  });
}
