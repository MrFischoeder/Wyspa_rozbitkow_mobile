import { isHeld } from "./hands";
import { handOver, type Feet } from "./shooting";
import { FARM, farms, homeOf, isBird, birdItem, isHeldBird, isFarmAnimal, isHome } from "./data/farm";
import type { ItemId } from "./data/items";
import { hasLight } from "./effects";
import type { Beast } from "./fight";
import type { Building, GameState } from "./state";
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
    // Kurę łapie się gołymi rękami i niesie. Kurnika do tego nie trzeba.
    if (isBird(kind)) {
      if (state.carrying || state.hand !== null || state.offhand !== null) return "needsEmptyHands";
      turn.state.carrying = birdItem[kind];
      turn.state.caught = { id, zone };
      (turn.state.hunted[zone] ??= []).push({ id, hurt: 1, day: state.day + FARM.back });
      return void turn.events.push({ type: "henCaught", kind });
    }
    if (home < 0) return "needsGoatPen";
    const treat = foodFor(state, "goatPen");
    if (!treat || !removeItem(turn, treat, 1)) return "needsTreat";
    const house = turn.state.buildings[home]!;
    house.herd = (house.herd ?? 0) + 1;
    (turn.state.hunted[zone] ??= []).push({ id, hurt: 1, day: state.day + FARM.back });
    turn.events.push({ type: "tamed", kind });
  });
}

/** Czy w tym kurniku jest jeszcze miejsce na ptaka, którego gracz niesie. Kogut wystarczy jeden. */
const takes = (one: Building, carried: ItemId | null) => one.id === "coop" && (carried === "liveRooster" ? !one.rooster : (one.herd ?? 0) < farms.coop.holds);
/** Kurnik z wolnym miejscem, przy którym stoi gracz z ptakiem w rękach. */
export const coopAtHand = (state: GameState): number => state.buildings.findIndex((one) => takes(one, state.carrying) && isNear(state, one));
/** Czy ptak w rękach wyrwie się sam: gracz doniósł go do obozu, w którym nie ma dla niego kurnika. */
export function breaksFree(state: GameState): boolean {
  const me = state.position;
  if (!isHeldBird(state.carrying) || !me || state.sailing !== null || state.site !== null) return false;
  const away = ({ x, z }: { x: number; z: number }) => Math.hypot(x - me.x, z - me.z);
  return state.buildings.some((one) => away(one) < FARM.camp) && !state.buildings.some((one) => takes(one, state.carrying) && away(one) < FARM.yard);
}
/** Wpuszcza niesionego ptaka do kurnika obok. */
export function houseHen(state: GameState): TurnResult {
  return takeTurn(state, { work: FARM.feed }, (turn) => {
    const index = coopAtHand(state), home = turn.state.buildings[index], cock = state.carrying === "liveRooster";
    if (!isHeldBird(state.carrying) || !home) return "needsCoop";
    if (cock) home.rooster = true;
    else home.herd = (home.herd ?? 0) + 1;
    turn.state.carrying = null;
    delete turn.state.caught;
    turn.events.push({ type: "tamed", kind: cock ? "rooster" : "hen" });
  });
}
/** Kura z kurnika idzie na mięso. Trzeba trzymać nóż. */
export function cullHen(state: GameState, index: number, feet?: Feet): TurnResult {
  return takeTurn(state, { work: FARM.collect }, (turn) => {
    const home = turn.state.buildings[index];
    if (state.sailing !== null || state.site !== null || home?.id !== "coop" || !home.herd || !isNear(state, home)) return "notHere";
    if (!isHeld(state, "knife") && !isHeld(state, "shellBlade")) return "needsKnife";
    if (!handOver(turn, "meat", FARM.meat, feet)) return "inventoryFull";
    if (home.herd > 1) home.herd--;
    else { delete home.herd; delete home.fed; }
    turn.events.push({ type: "itemFound", itemId: "meat", quantity: FARM.meat });
    if (handOver(turn, "feather", FARM.feathers, feet)) turn.events.push({ type: "itemFound", itemId: "feather", quantity: FARM.feathers });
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
