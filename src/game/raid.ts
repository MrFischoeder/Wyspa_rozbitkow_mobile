import { items, type ItemId } from "./data/items";
import { GUARD, isDefenceId, isFence, RAID, raiderKind, RATTLE, tooHeavy, toughness } from "./data/raid";
import { zoneAt } from "./data/zones";
import { creatures } from "./data/creatures";
import { countIn, isNight, put, randomInt, stow, takeFrom, type TurnResult } from "./effects";
import type { Building, GameState, InventorySlot, Position, Raid, Store } from "./state";

// Najazdy kanibali bez akcji gracza: kiedy przypływają, co robią, gdy nikogo nie ma, i jak silna jest obrona. Woła to zegar.
// Walkę, którą gracz widzi, prowadzi świat (`src/world/raiders.ts`), a jej skutki liczą akcje z `defence.ts`.

type Camp = Position & { zone: number };
/** Obozy gracza: najpierw domy, potem warsztaty i szałasy, potem reszta. Co stoi w zasięgu obozu, należy do niego. */
export function camps(state: Pick<GameState, "houses" | "buildings">): Camp[] {
  const built = state.buildings.filter((one) => !isDefence(one)), main = built.filter(({ id }) => id === "workshop" || id === "shelter");
  const found: Camp[] = [];
  for (const { x, z, zone } of [...state.houses.map(({ place }) => place), ...main, ...built]) if (!found.some((camp) => around(camp, { x, z }, REACH))) found.push({ x, z, zone });
  return found;
}
/** Jak bogaty jest obóz: budowle i domy, a do tego zapasy w pojemnikach. */
const wealth = (state: Pick<GameState, "stores" | "houses" | "buildings">, camp: Camp) =>
  state.houses.filter(({ place }) => around(camp, place, REACH)).length * 5 + state.buildings.filter((one) => !isDefence(one) && around(camp, one, REACH)).length +
  state.stores.filter((one) => one.kind !== "bundle" && around(camp, one, REACH)).reduce((sum, { items }) => sum + items.reduce((all, { quantity }) => all + quantity, 0), 0) / 20;
/**
 * Serce bazy, na które idą napastnicy: najbogatszy obóz (życzenie właściciela).
 * Trwający najazd trzyma się obozu, który wybrał, choćby po grabieży inny stał się bogatszy.
 */
export function baseHeart(state: Pick<GameState, "stores" | "houses" | "buildings" | "raid">): Camp | null {
  if (state.raid?.camp) return { ...state.raid.camp, zone: state.raid.zone };
  return camps(state).reduce<Camp | null>((best, camp) => (best && wealth(state, best) >= wealth(state, camp) ? best : camp), null);
}
const around = (heart: Position, p: Position, reach: number) => Math.hypot(heart.x - p.x, heart.z - p.z) <= reach;
const REACH = 40;
export const isDefence = ({ id }: Building) => id === "pier" || isDefenceId(id);
/** Z każdą kolejną falą jest ich trochę więcej. */
export const raidSize = ({ raids = 0 }: Pick<GameState, "raids">) => Math.min(RAID.size[1], RAID.size[0] + raids * RAID.grows);
const standing = (state: GameState, id: Building["id"], heart: Position) => state.buildings.filter((one) => one.id === id && around(heart, one, REACH)).length;

/** Numery napastników w `hunted` są inne w każdym najeździe. */
export const RAIDERS = 10_000;
export const raiderId = (raid: Raid, nth: number) => RAIDERS + raid.day * 10 + nth;
export const isRaider = (id: number) => id >= RAIDERS;
export const raiderKindOf = (id: number) => raiderKind(id % 10);
/** Ilu napastników już padło. */
export const fallen = (state: GameState): number[] => {
  const { raid } = state;
  if (!raid) return [];
  return Array.from({ length: raid.size }, (_, i) => i).filter((i) => (state.hunted[raid.zone]?.find(({ id }) => id === raiderId(raid, i))?.hurt ?? 0) >= creatures[raiderKind(i)].threat!.health);
};
/** Po takich stratach reszta ucieka do łodzi. */
export const isRouted = (state: GameState) => state.raid !== undefined && fallen(state).length >= Math.ceil(state.raid.size * RAID.rout);

/** Pojemniki, do których dobierają się napastnicy. */
export const loot = (state: GameState): Store[] => { const heart = baseHeart(state); return heart ? state.stores.filter((one) => one.kind !== "bundle" && !one.level && one.items.some(({ id }) => !tooHeavy.includes(id)) && around(heart, one, REACH)) : []; };
/** Napastnik wyjmuje coś z pojemnika. */
export function grab({ state }: TurnResult, box: Store): InventorySlot | null {
  const slot = box.items.filter(({ id }) => !tooHeavy.includes(id)).sort((a, b) => Number(items[b.id].category === "food") - Number(items[a.id].category === "food") || b.quantity - a.quantity)[0];
  if (!slot || !state.stores.includes(box)) return null;
  const quantity = takeFrom(box.items, slot.id, Math.min(RAID.grabs, countIn(box.items, slot.id)));
  return { id: slot.id, quantity };
}
export const add = (list: InventorySlot[], one: InventorySlot) => put(list, one.id, one.quantity);

/** Koniec najazdu: łodzie odpływają, a następne wrócą po kilku dniach. */
export function closeRaid(turn: TurnResult): void {
  delete turn.state.raid;
  turn.state.raids = (turn.state.raids ?? 0) + 1;
}
/** Ile jeszcze wolno im zniszczyć w tym najeździe. */
export const wreckLeft = ({ raid, raids = 0 }: GameState): number => Math.max(0, Math.min(RAID.wreck[1], RAID.wreck[0] + Math.floor(raids / 2)) - (raid?.broken ?? 0));
/** Gracz jest w wodzie albo na niej: tam za nim nie idą. */
export const isAfloat = (state: GameState) => Boolean(state.swimming) || state.dive !== null || state.sailing !== null;
const sameIsland = (state: GameState, zone: number) => zoneAt(state.zone).island === zoneAt(zone).island;
/** Czy po obozie ruszą za graczem. */
const willTrack = (state: GameState, heart: Position & { zone: number }) =>
  (state.raids ?? 0) >= RAID.tracksFrom && !isNight(state) && !isAfloat(state) && sameIsland(state, heart.zone) && state.position !== null && !around(heart, state.position, RAID.near);
/** Gracza nie było przy bazie: wynik zależy od obrony. */
function unseen(turn: TurnResult): void {
  const { state } = turn, raid = state.raid!, heart = baseHeart(state);
  if (heart) {
    const walls = state.buildings.filter((one) => isFence(one.id) && around(heart, one, REACH)).length, tower = standing(state, "watchtower", heart) > 0;
    // Miotacze rzucają same, dopóki mają kamienie.
    const slingers = state.buildings.filter((one) => one.id === "slinger" && one.load && around(heart, one, REACH)).slice(0, GUARD.most);
    for (const one of slingers) { one.load! -= GUARD.spends; if (one.load! <= 0) delete one.load; }
    const guard = Math.min(40, walls * 2) + (tower ? 12 : 0) + (standing(state, "bell", heart) || standing(state, "rattle", heart) ? 8 : 0) + Math.min(GUARD.most, standing(state, "scarecrow", heart)) * GUARD.scarecrow + slingers.length * GUARD.slinger, share = Math.max(0, 1 - guard / (raid.size * 13));
    const stolen: InventorySlot[] = [];
    for (let n = Math.round(raid.size * share); n > 0; n--) { const boxes = loot(state), box = boxes[randomInt(turn, 0, Math.max(0, boxes.length - 1))], one = box && grab(turn, box); if (one) add(stolen, one); }
    // Niszczą niewiele: najpierw odcinki muru, potem uprawy. Dom zostaje.
    let left = Math.ceil(wreckLeft(state) * share), fences = 0, crops = 0;
    for (; left > 0; left--) {
      const weak = state.buildings.filter((one) => toughness[one.id as "palisade"] && around(heart, one, REACH));
      if (!weak.length) break;
      state.buildings.splice(state.buildings.indexOf(weak[randomInt(turn, 0, weak.length - 1)]!), 1);
      fences++;
    }
    for (const bed of state.buildings) if (left > 0 && bed.crop && around(heart, bed, REACH)) { delete bed.crop; left--; crops++; }
    turn.events.push({ type: "raidReport", stolen, fences, crops });
    if (willTrack(state, heart)) {
      state.raid = { day: raid.day, zone: raid.zone, camp: { x: heart.x, z: heart.z }, phase: "ashore", size: RAID.trackers, left: RAID.trail, loot: stolen, hunt: true };
      turn.events.push({ type: "raidHunt" });
      return;
    }
  }
  closeRaid(turn);
}
/** Czy ktoś w porę zauważy łodzie: dzwon słychać na całej wyspie, kołatki trochę bliżej, a z bliska widać je samemu. */
export const isWarned = (state: GameState, heart: Position & { zone: number }): boolean => {
  const near = state.site === null && !state.dive && sameIsland(state, heart.zone);
  return near && (standing(state, "bell", heart) > 0 || (state.position !== null && around(heart, state.position, standing(state, "rattle", heart) ? RATTLE : RAID.near * 1.6)));
};

/** Przesuwa odliczanie i przebieg najazdu. */
export function stirRaid(turn: TurnResult, minutes: number): void {
  const { state } = turn, heart = baseHeart(state), { raid } = state;
  if (raid) {
    raid.left -= minutes;
    const engaged = raid.phase === "ashore" && (raid.seen || raid.hunt);
    // O zmroku rezygnują, a do wody za graczem nie wchodzą. Co już zabrali, przepada.
    if (engaged && (isNight(state) || isAfloat(state))) {
      turn.events.push({ type: "raidOver", won: false, stolen: raid.loot });
      return closeRaid(turn);
    }
    if (raid.hunt && !raid.seen) {
      // Idą za śladem. Pod ziemią gracza nie znajdą, więc czekają, aż wyjdzie.
      raid.left = Math.max(0, raid.left);
      if (raid.left > 0 || state.site !== null) return;
      raid.seen = true;
      raid.left = RAID.stays;
      turn.events.push({ type: "raidFound" });
      return;
    }
    if (heart && raid.phase === "ashore" && !raid.seen && raid.left <= RAID.stays - RAID.plunder && willTrack(state, heart)) return unseen(turn);
    if (raid.left > 0) return;
    if (!heart) return closeRaid(turn);
    if (raid.phase === "coming") {
      raid.phase = "ashore";
      raid.left = RAID.stays;
      if (isWarned(state, heart)) turn.events.push({ type: "raidLanded", size: raid.size });
      return;
    }
    if (!raid.seen) return unseen(turn);
    turn.events.push({ type: "raidOver", won: false, stolen: raid.loot });
    return closeRaid(turn);
  }
  // Dawne zapisy liczyły odstęp w minutach. Teraz liczą się dni od ostatniego najazdu.
  delete state.raidIn;
  const hour = state.minute / 60;
  if (state.day < (state.raidDay ?? 0) + RAID.every || !heart || hour < RAID.hours[0] || hour > RAID.hours[1] || state.weather === "storm") return;
  const lookout = standing(state, "watchtower", heart) > 0;
  state.raidDay = state.day;
  state.raid = { day: state.day, zone: heart.zone, camp: { x: heart.x, z: heart.z }, phase: "coming", size: raidSize(state), left: RAID.warning + (lookout ? RAID.lookout : 0), loot: [] };
  if (isWarned(state, heart)) turn.events.push({ type: "raidSighted", size: state.raid.size, wave: (state.raids ?? 0) + 1, minutes: state.raid.left });
}
/** Wyrzuca zdobycz pokonanych z powrotem do pojemników albo plecaka. */
export function giveBackLoot(turn: TurnResult): InventorySlot[] {
  const { raid } = turn.state, back: InventorySlot[] = [];
  for (const { id, quantity } of raid?.loot ?? []) {
    const box = turn.state.stores.find((one) => one.items.some((slot) => slot.id === id)), kept = stow(turn, id, quantity);
    if (kept < quantity && box) put(box.items, id, quantity - kept);
    put(back, id, quantity);
  }
  if (raid) raid.loot = [];
  return back;
}

const isSpot = (at: unknown) => typeof at === "object" && at !== null && Number.isFinite((at as Position).x) && Number.isFinite((at as Position).z);
const isCount = (n: unknown, most = Infinity) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= most;
/** Zapis: czy najazd ma sens. */
export function isGoodRaid(value: unknown): boolean {
  if (value === undefined) return true;
  if (typeof value !== "object" || value === null) return false;
  const { day, zone, phase, size, left, loot: taken, seen, hunt, broken, camp } = value as Record<string, unknown>;
  return Number.isInteger(day) && isCount(day) && Number.isInteger(zone) && isCount(zone) && (phase === "coming" || phase === "ashore") && Number.isInteger(size) && isCount(size, 10) && isCount(left, 1000) && (seen === undefined || seen === true) && (hunt === undefined || hunt === true) && (broken === undefined || isCount(broken, 100)) && (camp === undefined || isSpot(camp)) &&
    Array.isArray(taken) && taken.every((one: InventorySlot | null) => one && Object.hasOwn(items, one.id as ItemId) && one.quantity > 0);
}
