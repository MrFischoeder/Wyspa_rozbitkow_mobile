import { FARM, farms, homeOf, isFarmAnimal, isHome } from "./data/farm";
import type { ItemId } from "./data/items";
import { hasLight } from "./effects";
import type { Beast } from "./fight";
import type { GameState } from "./state";
import { addItem, countItem, damage, isNear, removeItem, takeTurn, type TurnResult } from "./turn";

// Hodowla: oswajanie, karmienie i zbieranie jajek, mleka i miodu. Co dzieje się o świcie, liczy `herd.ts`.

/** Czym gracz może teraz nakarmić zwierzęta z tego domku. */
export const foodFor = (state: GameState, id: string): ItemId | null => (isHome(id) ? farms[id].eats.find((one) => countItem(state, one) > 0) ?? null : null);
/** Domek z wolnym miejscem dla tego zwierzęcia: najbliższy gracza. */
export function freeHome(state: GameState, kind: string): number {
  if (!isFarmAnimal(kind)) return -1;
  const me = state.position ?? { x: 0, z: 0 };
  return state.buildings.map((one, index) => ({ one, index })).filter(({ one }) => one.id === homeOf[kind] && (one.herd ?? 0) < farms[homeOf[kind]].holds)
    .sort((a, b) => Math.hypot(a.one.x - me.x, a.one.z - me.z) - Math.hypot(b.one.x - me.x, b.one.z - me.z))[0]?.index ?? -1;
}

/** Kurę łapie się w ręce, a koza idzie za jedzeniem. Zwierzę samo trafia do wolnego domku. */
export function tame(state: GameState, beast: Beast): TurnResult {
  return takeTurn(state, { work: FARM.tame }, (turn) => {
    const { kind, id, zone = state.zone } = beast, home = freeHome(state, kind);
    if (!isFarmAnimal(kind) || state.sailing !== null || state.site !== null || isTamed(state, beast)) return "notHere";
    if (home < 0) return kind === "hen" ? "needsCoop" : "needsGoatPen";
    if (kind === "goat") {
      const treat = foodFor(state, "goatPen");
      if (!treat || !removeItem(turn, treat, 1)) return "needsTreat";
    }
    const house = turn.state.buildings[home]!;
    house.herd = (house.herd ?? 0) + 1;
    (turn.state.hunted[zone] ??= []).push({ id, hurt: 1, day: state.day + FARM.back });
    turn.events.push({ type: "tamed", kind });
  });
}

/** Czy to dzikie zwierzę już ktoś zabrał do domku. */
export const isTamed = (state: GameState, { id, zone = state.zone }: { id: number; zone?: number }): boolean => state.hunted[zone]?.some((one) => one.id === id) ?? false;

/** Jedna porcja jedzenia starcza całemu stadku do rana. */
export function feedHerd(state: GameState, index: number): TurnResult {
  return takeTurn(state, { work: FARM.feed }, (turn) => {
    const home = turn.state.buildings[index];
    if (state.sailing !== null || state.site !== null || !home || !isHome(home.id) || !home.herd || home.fed || !isNear(state, home)) return "notHere";
    const food = foodFor(state, home.id);
    if (!food || !removeItem(turn, food, 1)) return "missingItem";
    home.fed = true;
    turn.events.push({ type: "herdFed", kind: farms[home.id].lives! });
  });
}

/** Czy pszczoły użądlą kogoś, kto teraz sięgnie po miód. Dym je uspokaja. */
export const bitesBack = (state: GameState): boolean => !hasLight(state);
export function collectGoods(state: GameState, index: number): TurnResult {
  return takeTurn(state, { work: FARM.collect }, (turn) => {
    const home = turn.state.buildings[index];
    if (state.sailing !== null || state.site !== null || !home || !isHome(home.id) || !home.goods || !isNear(state, home)) return "notHere";
    const { gives } = farms[home.id], quantity = home.goods;
    delete home.goods;
    if (!addItem(turn, gives, quantity)) return "inventoryFull";
    turn.events.push({ type: "itemFound", itemId: gives, quantity });
    if (home.id !== "hive" || !bitesBack(state)) return;
    turn.events.push({ type: "stung" });
    damage(turn, FARM.sting, "animal");
  });
}
