import { type Spot } from "./actions";
import { CANOE, WORK, SEA, VOYAGE } from "./data/balance";
import { items, type ItemId } from "./data/items";
import { weathers } from "./data/weather";
import { isCoastal, zoneAt, zones } from "./data/zones";
import { boatBills } from "./raising";
import { needsList } from "./parts";
import { isCanoe, builtTraits, oceanGoing, precious, seaworthy } from "./raftPlan";
import type { GameState, Raft } from "./state";
import { countItem, damage, isNear, spend, stow, takeTurn, type TurnResult } from "./turn";
import { chance } from "./effects";


/** Najbliższa tratwa, przy której stoi gracz, albo null. Z `home` szuka tylko takiej, która dopłynie do domu. */
export function boatNearby(state: GameState, home = false): { index: number; boat: Raft } | null {
  const { position } = state, near = state.boats.map((boat, index) => ({ index, boat })).filter(({ boat }) => isNear(state, boat) && (!home || oceanGoing(boat)));
  if (!position || near.length === 0) return null;
  const distance = ({ boat }: { boat: Raft }) => Math.hypot(boat.x - position.x, boat.z - position.z);
  return near.reduce((best, one) => (distance(one) < distance(best) ? one : best));
}

/** Rozbiera całą tratwę. Zapakowany zapas wraca jako kokosy. */
export function dismantleRaft(state: GameState): TurnResult {
  return takeTurn(state, { work: WORK.demolish }, (turn) => {
    const near = boatNearby(state);
    if (!near) return "farFromBoat";
    if (near.boat.cargo.length > 0 || near.boat.packs) return "storeNotEmpty";
    turn.state.boats.splice(near.index, 1);
    // Wraca połowa materiałów, a płótno na żagiel w całości.
    const returned: { id: ItemId; quantity: number }[] = [];
    for (const [id, count] of needsList(boatBills[isCanoe(near.boat) ? "canoe" : "raft"].needs)) {
      const rare = precious.includes(id), wanted = rare ? count : Math.floor(count / 2), quantity = stow(turn, id, wanted);
      if (quantity > 0) returned.push({ id, quantity });
      if (rare && quantity < wanted) return "inventoryFull";
    }
    turn.events.push({ type: "raftPiecesTaken", count: near.boat.built.length, returned });
    const coconuts = Math.floor(near.boat.food / items.coconut.restores!.hunger!);
    if (stow(turn, "coconut", coconuts) < coconuts) return "inventoryFull";
  });
}

/** Naprawia kadłub jedną kłodą. */
export function repairBoat(state: GameState): TurnResult {
  return takeTurn(state, { work: WORK.repair }, (turn) => {
    const near = boatNearby(state);
    if (!near) return "farFromBoat";
    const boat = turn.state.boats[near.index]!, { hull } = builtTraits(boat);
    if (boat.hull >= hull) return "boatHasEnough";
    if (!spend(turn, "wood", 1)) return "missingItem";
    boat.hull = Math.min(hull, boat.hull + SEA.repairPerWood);
    turn.events.push({ type: "boatRepaired", hull: boat.hull });
  });
}

/** Ile sytości trzeba odłożyć na powrót do domu. */
export const provisionsNeeded = (state: GameState) => (countItem(state, "compass") > 0 ? VOYAGE.foodWithCompass : VOYAGE.food);

/** Pakuje jedną sztukę trwałego jedzenia na łódź, która dopłynie do domu. */
export function packFood(state: GameState, itemId: ItemId): TurnResult {
  return takeTurn(state, { work: WORK.packFood }, (turn) => {
    const { restores, spoils, poisons } = items[itemId], near = boatNearby(state, true) ?? boatNearby(state);
    if (!restores?.hunger || poisons) return "notFood";
    if (spoils) return "foodWouldSpoil";
    if (!near) return "farFromBoat";
    if (!oceanGoing(near.boat)) return "notOceanGoing";
    if (near.boat.food >= provisionsNeeded(state)) return "boatHasEnough";
    if (!spend(turn, itemId, 1)) return "missingItem";
    turn.state.boats[near.index]!.food = Math.min(VOYAGE.food, near.boat.food + restores.hunger);
    turn.events.push({ type: "boatSupplied", itemId, quantity: 1 });
  });
}

/** Powrót do domu przez ocean, czyli wygrana. Kadłub musi być choć w połowie sprawny. */
export function sailHome(state: GameState): TurnResult {
  return takeTurn(state, {}, (turn) => {
    const near = boatNearby(state, true) ?? boatNearby(state);
    if (!near) return "farFromBoat";
    if (!oceanGoing(near.boat)) return "notOceanGoing";
    if (near.boat.food < provisionsNeeded(state)) return "needsProvisions";
    if (near.boat.hull < builtTraits(near.boat).hull / 2) return "boatDamaged";
    turn.state.status = "won";
    turn.events.push({ type: "gameWon", by: "raft" });
  });
}

/** Wypłynięcie z brzegu albo wejście z wody na tratwę na kotwicy. `at` to miejsce na mapie morza. */
export function embark(state: GameState, at: { x: number; z: number }): TurnResult {
  return takeTurn(state, { work: WORK.embark, underwater: state.swimming && !state.dive }, (turn) => {
    const near = boatNearby(state);
    if (state.carrying) return "handsFull";
    if (!near) return state.sailing !== null ? "atSea" : "farFromBoat";
    if (!seaworthy(near.boat)) return "raftUnfinished";
    turn.state.sailing = near.index;
    turn.state.swimming = false;
    turn.state.position = { x: at.x, z: at.z };
    turn.events.push({ type: "embarked" });
    if (isCanoe(near.boat) && state.weather === "storm") turn.events.push({ type: "canoeWobbles" });
  });
}

/** Przybicie do brzegu. Łódź zostaje tam, gdzie wylądowała. */
export function land(state: GameState, zone: number, spot: Spot): TurnResult {
  return takeTurn(state, { work: WORK.land }, (turn) => {
    if (state.sailing === null) return "notAtSea";
    if (!zones[zone] || !isCoastal(zone)) return "notOnBeach";
    const next = turn.state, { island } = zoneAt(zone);
    Object.assign(next.boats[state.sailing]!, { ...spot, zone });
    arrive(next, zone);
    next.stats.distanceTraveled++;
    turn.events.push({ type: "landed", zone, newIsland: !zones.some((other, id) => other.island === island && state.discovered[id]) });
  });
}

function arrive(next: GameState, zone: number): void {
  next.sailing = null;
  next.zone = zone;
  next.discovered[zone] = true;
}

/** Uszkadza kadłub. Gdy łódź zatonie, morze wyrzuca gracza na heks `shore`. */
function wear(turn: TurnResult, amount: number, shore: number): void {
  const next = turn.state, index = next.sailing!, boat = next.boats[index]!;
  boat.hull = Math.max(0, boat.hull - amount);
  if (boat.hull > 0) return;
  next.boats.splice(index, 1);
  arrive(next, shore);
  // Miejsce na brzegu wskaże dopiero świat.
  next.position = null;
  turn.events.push({ type: "boatSunk" });
  damage(turn, SEA.wreckDamage, "sea");
}

/** Fala wywraca dłubankę: gracz ląduje w wodzie, a łódka kołysze się obok i da się na nią wrócić. */
function capsize(turn: TurnResult, minutes: number): void {
  const next = turn.state, boat = next.sailing === null ? undefined : next.boats[next.sailing];
  if (!boat || !isCanoe(boat) || !next.position || !chance(turn, (1 - (1 - CANOE.tips / 100) ** minutes) * 100)) return;
  const { x, z } = next.position;
  Object.assign(boat, { x, z });
  next.sailing = null;
  next.swimming = true;
  next.position = { x: x + Math.cos(boat.turn) * CANOE.spill, z: z - Math.sin(boat.turn) * CANOE.spill };
  turn.events.push({ type: "capsized" });
}


/** Czas mijający podczas żeglugi. */
export function sail(state: GameState, minutes: number, shore: number): TurnResult {
  return takeTurn(state, { minutes, effort: "walk" }, (turn) => {
    if (state.sailing === null) return "notAtSea";
    if (weathers[state.weather].moveDamage > 0) wear(turn, SEA.stormPerMinute * minutes, shore);
    if (state.weather === "storm") capsize(turn, minutes);
  });
}

/** Uderzenie w skałę z podaną prędkością. */
export function hitRock(state: GameState, speed: number, shore: number): TurnResult {
  return takeTurn(state, {}, (turn) => {
    if (state.sailing === null) return "notAtSea";
    const amount = Math.round(SEA.minHit + (SEA.maxHit - SEA.minHit) * Math.min(1, Math.max(0, speed) / SEA.hitSpeed));
    turn.events.push({ type: "boatHit", amount, hull: Math.max(0, state.boats[state.sailing]!.hull - amount) });
    wear(turn, amount, shore);
  });
}
