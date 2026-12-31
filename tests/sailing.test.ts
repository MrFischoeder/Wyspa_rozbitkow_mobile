import { needsList } from "../src/game/parts";
import { describe, expect, it } from "vitest";
import { craft, drink, enterSite, gather, enterZone } from "../src/game/actions";
import { SLOTS, SEA, VOYAGE } from "../src/game/data/balance";
import type { ItemId } from "../src/game/data/items";
import { hasCleanWater, isCoastal, islands, neighborOf, sides, zones } from "../src/game/data/zones";
import { nightRisk, sleepQuality } from "../src/game/night";
import { addModule, moduleProblem } from "../src/game/modules";
import { BIG_CHEST } from "../src/game/data/stores";
import { baseRaft, bigRaft, cargoSlots, fullRaft, canoePlan, moduleCells, raftModules, type RaftModule, deckAt, finished, helmCell, MAX_SPEED, oceanGoing, raftProblem, tidyRaft, traitsOf } from "../src/game/raftPlan";
import { boatNearby, dismantleRaft, embark, hitRock, land, packFood, provisionsNeeded, repairBoat, sail, sailHome } from "../src/game/sailing";
import type { GameState } from "../src/game/state";
import { isSheltered } from "../src/game/turn";
import { RAFT_CHEST } from "../src/game/data/stores";
import { walkable } from "../src/game/deckWalk";
import { boatBills, boatParts, moduleBills, raiseBoat, type BoatKind } from "../src/game/raising";
import { countItem } from "../src/game/turn";
import { loadGame, SAVE_KEY, saveGame } from "../src/game/save";
import { emptyRaft, raftTemplates, setDeck, setStrong, toggleTop } from "./fixtures";
import { eventsOf, game, nearby, raftOf, rejection, sleep, tools } from "./helpers";

const atSea = (name: "small" | "home" | "big" = "small", changes: Partial<GameState> = {}, hull = finished(raftTemplates[name].plan).hull) => game({ sailing: 0, boats: [raftOf(name, { hull })], position: { x: 300, z: 100 }, ...changes });

describe("archipelag", () => {
  it("na każdej wyspie jest brzeg i słodka woda", () => {
    islands.forEach((_, island) => {
      const mine = zones.flatMap((zone, id) => (zone.island === island ? [id] : []));
      expect(mine.some(isCoastal) && mine.some(hasCleanWater)).toBe(true);
    });
    expect(rejection(drink(game({ zone: 16, thirst: 20 })))).toBeUndefined();
  });
  it("każda wyspa jest jednym lądem, a wyspy się nie stykają", () => {
    islands.forEach((_, island) => {
      const mine = zones.flatMap((zone, id) => (zone.island === island ? [id] : [])), seen = new Set([mine[0]!]);
      for (const id of seen) sides.forEach((_, side) => { const next = neighborOf(id, side); if (next !== null) seen.add(next); });
      expect([...seen].sort((a, b) => a - b)).toEqual(mine);
    });
  });
});


describe("plan tratwy", () => {
  it("gotowe plany są poprawne, a tylko dwa większe nadają się na ocean", () => {
    for (const { plan } of Object.values(raftTemplates)) {
      expect(raftProblem(plan)).toBeNull();
      expect(tidyRaft(plan)).toEqual(plan);
    }
    expect(Object.values(raftTemplates).map(({ plan }) => oceanGoing(finished(plan)))).toEqual([false, true, true]);
  });
  it("plan musi być jednym kawałkiem z napędem i miejscem dla sternika", () => {
    const deck = [0, 1, 5, 6].reduce((plan, cell) => setDeck(plan, cell, true), emptyRaft());
    expect(raftProblem(emptyRaft())).toBe("tooSmall");
    expect(raftProblem(deck)).toBe("noDrive");
    expect(raftProblem(setDeck(toggleTop(deck, 0, "sail"), 24, true))).toBe("apart");
    expect(raftProblem([0, 1, 5, 6].reduce((plan, cell) => toggleTop(plan, cell, cell ? "cabin" : "sail"), deck))).toBe("noHelm");
    expect(raftProblem(toggleTop(deck, 0, "oar"))).toBeNull();
  });
  it("wiosła są przy burtach, a ster i silnik na rufie", () => {
    let plan = Array.from({ length: 9 }, (_, i) => deckAt(1 + (i % 3), Math.floor(i / 3))).reduce((one, cell) => setDeck(one, cell, true), emptyRaft());
    const middle = deckAt(2, 1);
    for (const kind of ["oar", "rudder"] as const) expect(toggleTop(plan, middle, kind)).toEqual(plan);
    plan = toggleTop(toggleTop(plan, deckAt(2, 2), "rudder"), deckAt(1, 1), "oar");
    expect(plan.tops).toEqual({ [deckAt(2, 2)]: "rudder", [deckAt(1, 1)]: "oar" });
    // Dobudowany pokład zabiera im miejsce.
    expect(setDeck(plan, deckAt(2, 3), true).tops).toEqual({ [deckAt(1, 1)]: "oar" });
    expect(setDeck(plan, deckAt(0, 1), true).tops).toEqual({ [deckAt(2, 2)]: "rudder" });
    expect(toggleTop(plan, deckAt(1, 1), "oar").tops).toEqual({ [deckAt(2, 2)]: "rudder" });
  });
  it("żagiel rozpędza, pokład spowalnia i wzmacnia, a ster pomaga skręcać", () => {
    const { small: { plan: small }, big: { plan: big } } = raftTemplates, base = traitsOf(small), free = deckAt(1, 4);
    expect(base.hull).toBe(60);
    expect(base.speed).toBeGreaterThan(4.5);
    const sail = traitsOf(toggleTop(small, free, "sail")), rudder = traitsOf(toggleTop(small, free, "rudder")), wide = traitsOf(setDeck(small, deckAt(1, 2), true)), strong = traitsOf(setStrong(small, free, true));
    expect(sail.speed).toBeGreaterThan(base.speed + 1.5);
    expect(rudder.turning).toBeGreaterThan(base.turning * 1.4);
    expect(wide.speed).toBeLessThan(base.speed);
    expect([wide.hull, strong.hull]).toEqual([75, 80]);
    for (const { speed, turning } of [traitsOf(big), sail]) { expect(speed).toBeLessThanOrEqual(MAX_SPEED); expect(turning).toBeGreaterThan(0.5); }
  });
  it("sternik stoi przy sterze, a bez niego na wolnym polu z tyłu", () => {
    expect(helmCell(raftTemplates.home.plan)).toBe(deckAt(2, 4));
    expect(Math.floor(helmCell(raftTemplates.small.plan) / 5)).toBe(4);
  });
});

/** Ta sama gra po zapisaniu i wczytaniu. */
const reloaded = (state: GameState): GameState => {
  const kept: Record<string, string> = {}, store = { getItem: (key: string) => kept[key] ?? null, setItem: (key: string, value: string) => { kept[key] = value; }, removeItem: (key: string) => { delete kept[key]; } };
  saveGame(store, state);
  expect(kept[SAVE_KEY]).toBeDefined();
  return loadGame(store)!;
};
describe("budowa tratwy", () => {
  const goods = (kind: BoatKind) => Object.entries(boatBills[kind].needs).map(([id, quantity]) => ({ id: id as ItemId, quantity: quantity! }));
  it("na początek staje pokład z jednym wiosłem, którym da się wypłynąć", () => {
    const built = raiseBoat(game({ inventory: [...tools, ...goods("raft")] }), "raft", { x: 4, z: 1, turn: 1 }), [raft] = built.state.boats;
    expect(eventsOf(built, "boatBuilt")).toEqual([{ type: "boatBuilt", canoe: false }]);
    expect(raft).toEqual({ zone: 0, x: 4, z: 1, turn: 1, ...finished(baseRaft) });
    expect(raftProblem(baseRaft)).toBeNull();
    expect([oceanGoing(raft!), walkable(raft!), cargoSlots(raft!)]).toEqual([false, true, 0]);
    expect(goods("raft").map(({ id }) => countItem(built.state, id))).toEqual(goods("raft").map(() => 0));
    expect(rejection(embark(built.state, { x: 0, z: 0 }))).toBeUndefined();
  });
  it("żagiel, ster, kabinę i cztery duże skrzynie dokłada się po kolei, a z całą tratwą wraca się do domu", () => {
    const kit = (kind: RaftModule) => needsList(moduleBills[kind].needs).map(([id, quantity]) => ({ id, quantity }));
    let state = game({ inventory: tools, boats: [{ ...raftOf(), ...finished(baseRaft), food: 40 }] });
    expect(moduleProblem(state, "rudder")).toBe("needsSail");
    expect(moduleProblem(state, "sail")).toBe("missingMaterials");
    expect(moduleProblem({ ...state, inventory: kit("sail") }, "sail")).toBe("needsHammer");
    expect(moduleProblem({ ...state, position: { x: 200, z: 200 } }, "sail")).toBe("farFromBoat");
    const oar = traitsOf(baseRaft);
    for (const kind of ["sail", "rudder", "cabin", "bigChest", "bigChest", "bigChest", "bigChest"] as const) {
      const done = addModule({ ...state, inventory: [...tools, ...kit(kind)] }, kind);
      expect(eventsOf(done, "moduleAdded")).toEqual([{ type: "moduleAdded", module: kind }]);
      expect(raftProblem(done.state.boats[0]!.plan)).toBeNull();
      state = done.state;
      // Tratwa po każdym kroku przechodzi przez zapis.
      expect(reloaded(state).boats).toEqual(state.boats);
    }
    const raft = state.boats[0]!;
    expect(raft).toEqual({ ...raftOf(), ...finished(fullRaft), food: 40 });
    // Dłubanka stojąca bliżej nie zasłania tratwy.
    const beside = { ...state, position: { x: 3, z: 0 }, inventory: [...tools, ...kit("sail")], boats: [{ ...raftOf(), ...finished(canoePlan), x: 3 }, { ...raftOf(), ...finished(baseRaft) }] };
    expect(addModule(beside, "sail").state.boats.map(({ plan }) => Object.values(plan.tops).includes("sail"))).toEqual([false, true]);
    expect([oceanGoing(raft), walkable(raft), cargoSlots(raft)]).toEqual([true, true, 4 * BIG_CHEST]);
    expect(traitsOf(fullRaft).speed).toBeGreaterThan(oar.speed * 1.5);
    for (const kind of raftModules) expect(moduleProblem({ ...state, inventory: [...tools, ...kit(kind)] }, kind)).toBe("alreadyBuilt");
    // Prawa burta za dziobem zostaje wolna, żeby przejść od steru do dziobu.
    for (const row of [2, 3, 4, 5]) expect(fullRaft.tops[deckAt(3, row)]).toBeUndefined();
  });
  it("nie da się podrobić planu: moduły stoją tylko na swoich miejscach", () => {
    expect(tidyRaft({ ...fullRaft, tops: { ...fullRaft.tops, [deckAt(3, 4)]: "bigChest" } })).toEqual(fullRaft);
    expect(moduleCells.bigChest).toHaveLength(4);
  });
  it("dawna tratwa ze starego zapisu działa dalej, razem z ładunkiem", () => {
    const old = { ...raftOf(), ...finished(bigRaft), cargo: [{ id: "wood" as const, quantity: 3 }] }, state = game({ boats: [old] });
    expect(raftProblem(bigRaft)).toBeNull();
    expect(tidyRaft(bigRaft)).toEqual(bigRaft);
    expect(reloaded(state).boats).toEqual([old]);
    expect([oceanGoing(old), cargoSlots(old)]).toEqual([true, 2 * RAFT_CHEST]);
    expect(moduleProblem(state, "sail")).toBe("farFromBoat");
  });
  it("tylko nad morzem, z młotkiem i materiałami", () => {
    const rich = game({ inventory: [...tools, ...goods("raft")] });
    expect(rejection(raiseBoat({ ...rich, zone: 1 }, "raft"))).toBe("notOnBeach");
    expect(rejection(raiseBoat({ ...rich, site: 0 }, "raft"))).toBe("notOnBeach");
    expect(rejection(raiseBoat({ ...rich, inventory: goods("raft") }, "raft"))).toBe("needsHammer");
    expect(rejection(raiseBoat(game({ inventory: tools }), "raft"))).toBe("missingMaterials");
  });
  it("z rozbiórki wracają wszystkie materiały, a nadmiar leży pod nogami", () => {
    const state = game({ inventory: tools, boats: [{ ...raftOf("small"), ...finished(fullRaft) }] }), apart = dismantleRaft(state).state, needs = boatParts({ plan: fullRaft });
    expect(needs.sailcloth).toBe(1);
    expect(needs.plank).toBe(needsList(boatBills.raft.needs).find(([id]) => id === "plank")![1] + moduleBills.rudder.needs.plank! + 4 * moduleBills.bigChest.needs.plank!);
    expect(apart.boats).toEqual([]);
    for (const [id, count] of needsList(needs)) expect(countItem(apart, id) + apart.dropped.reduce((sum, one) => sum + (one.itemId === id ? one.quantity ?? 1 : 0), 0), id).toBe(count);
    const crowded = dismantleRaft({ ...state, inventory: Array.from({ length: SLOTS.pockets }, () => ({ id: "axe" as const, quantity: 1 })) }).state;
    expect(crowded.dropped.find(({ itemId }) => itemId === "sailcloth")!.quantity).toBe(needs.sailcloth);
  });
  it("kajuta osłania na morzu i przy brzegu", () => {
    const camp = (name: "small" | "home", changes: Partial<GameState> = {}) => game({ boats: [raftOf(name)], ...changes });
    expect([isSheltered(camp("small")), isSheltered(camp("home")), isSheltered(camp("home", { position: { x: 40, z: 0 } }))]).toEqual([false, true, false]);
    expect([isSheltered(camp("small", { sailing: 0 })), isSheltered(camp("home", { sailing: 0 }))]).toEqual([false, true]);
    expect(sleepQuality(camp("home", { sailing: 0 })).sheltered).toBe(true);
  });
  it("naprawa zużywa drewno i nie przekracza pełnego kadłuba", () => {
    const state = game({ boats: [raftOf("small", { hull: 40 })], inventory: [{ id: "wood", quantity: 3 }] });
    const once = repairBoat(state).state, twice = repairBoat(once).state;
    expect([once.boats[0]!.hull, twice.boats[0]!.hull]).toEqual([40 + SEA.repairPerWood, 60]);
    expect(rejection(repairBoat(twice))).toBe("boatHasEnough");
    expect(rejection(repairBoat({ ...state, inventory: [] }))).toBe("missingItem");
  });
  it("twarde drewno daje tylko siekiera", () => {
    expect(rejection(gather(game({ zone: 7 }), { id: 1, kind: "mahogany" }))).toBe("needsAxe");
    expect(gather(game({ zone: 7, hand: "axe", inventory: tools }), { id: 1, kind: "mahogany" }).state.dropped.filter(({ itemId }) => itemId === "hardwood").length).toBeGreaterThanOrEqual(2);
  });
});

describe("żegluga", () => {
  it("wypływa się bliższą tratwą, a przybija na wybranym heksie razem z nią", () => {
    const state = game({ boats: [raftOf("small", { x: 9 }), raftOf("home", { x: -2 })] });
    expect(boatNearby(state)?.index).toBe(1);
    const out = embark(state, { x: 50, z: 60 }).state;
    expect(out).toMatchObject({ sailing: 1, position: { x: 50, z: 60 }, minute: 360 });
    const arrived = land(out, 8, { x: 100, z: 20, turn: 2 });
    expect(arrived.state).toMatchObject({ sailing: null, zone: 8, boats: [{ zone: 0 }, { hull: 255, zone: 8, x: 100, z: 20 }] });
    expect(arrived.state.discovered[8]).toBe(true);
    expect(eventsOf(arrived, "landed")).toEqual([{ type: "landed", zone: 8, newIsland: true }]);
    expect(rejection(land(out, 1, { x: 0, z: 0, turn: 0 }))).toBe("notOnBeach");
    expect(rejection(land(state, 8, { x: 0, z: 0, turn: 0 }))).toBe("notAtSea");
    expect(rejection(embark(game(), { x: 0, z: 0 }))).toBe("farFromBoat");
  });
  it("na wodzie nie da się robić tego co na lądzie", () => {
    const state = atSea("small", { zone: 1, inventory: [{ id: "wood", quantity: 20 }, { id: "stone", quantity: 9 }, ...tools], buildings: [nearby("campfire", 1)] });
    expect(rejection(enterZone(state, 0))).toBe("atSea");
    expect(rejection(drink(state))).toBe("noFreshWater");
    expect(rejection(enterSite(state, 2))).toBeDefined();
    expect(rejection(craft(state, "campfire"))).toBe("atSea");
    expect(rejection(gather(state, { id: 1, kind: "tree" }))).toBe("atSea");
    expect(rejection(raiseBoat(state, "raft"))).toBe("atSea");
  });
  it("mocniejsze uderzenie bardziej niszczy, a wzmocniona tratwa wytrzymuje więcej uderzeń", () => {
    const full = finished(raftTemplates.home.plan).hull, loss = (speed: number) => full - hitRock(atSea("home"), speed, 0).state.boats[0]!.hull;
    expect([loss(0), loss(SEA.hitSpeed), loss(99)]).toEqual([SEA.minHit, SEA.maxHit, SEA.maxHit]);
    expect(loss(6)).toBeLessThan(loss(9));
    const hits = (name: "small" | "home" | "big") => { let state = atSea(name), count = 0; while (state.sailing !== null) { state = hitRock(state, traitsOf(raftTemplates[name].plan).speed, 0).state; count++; } return count; };
    expect(hits("small")).toBeGreaterThanOrEqual(3);
    expect(hits("home")).toBeGreaterThan(hits("small") * 2);
    expect(hits("big")).toBeGreaterThan(hits("home"));
  });
  it("zatonięcie wyrzuca gracza na brzeg z ranami, ale z ekwipunkiem", () => {
    const state = atSea("small", { inventory: [{ id: "resin", quantity: 4 }] }, 5), result = hitRock(state, 13, 8);
    expect(result.state).toMatchObject({ boats: [], sailing: null, zone: 8, position: null, health: 100 - SEA.wreckDamage, inventory: [{ id: "resin", quantity: 4 }] });
    expect(eventsOf(result, "boatSunk")).toHaveLength(1);
    expect(hitRock({ ...state, health: 10 }, 13, 8).state.status).toBe("lost");
  });
  it("burza niszczy płynącą łódź, a na kotwicy nic jej nie robi", () => {
    expect(sail(atSea("small"), 60, 0).state.boats[0]!.hull).toBe(60);
    expect(sail(atSea("small", { weather: "storm" }), 60, 0).state.boats[0]!.hull).toBeCloseTo(60 - 60 * SEA.stormPerMinute);
    expect(sail(atSea("small", { weather: "storm" }, 5), 60, 3).state).toMatchObject({ zone: 3, sailing: null, boats: [] });
    expect(sleep(atSea("small", { weather: "storm", minute: 1200 }, 5)).state.boats[0]!.hull).toBe(5);
  });
  it("na morzu nie ma nocnych ataków, a schronienie na brzegu nie działa", () => {
    const state = atSea("small", { position: { x: 0, z: 0 }, buildings: [nearby("shelter")] });
    expect(nightRisk(state)).toMatchObject({ chance: 0, atSea: true, shelter: false });
    for (let rng = 1; rng < 60; rng++) expect(eventsOf(sleep({ ...state, rng, minute: 1200 }), "attacked")).toEqual([]);
  });
});

describe("powrót do domu", () => {
  const cans = { id: "cannedFood" as const, quantity: 9 };
  it("tylko tratwą na ocean, z zapasem i sprawnym kadłubem", () => {
    expect(rejection(sailHome(game()))).toBe("farFromBoat");
    const { hull } = finished(raftTemplates.home.plan);
    expect(rejection(sailHome(game({ boats: [raftOf()] })))).toBe("notOceanGoing");
    // Bez jednego wzmocnienia, żagla, steru albo kajuty ani rusz.
    for (const kind of ["strong", "sail", "rudder", "cabin"]) { const whole = raftOf("home", { food: VOYAGE.food }); expect(rejection(sailHome(game({ boats: [{ ...whole, built: whole.built.filter((id) => id !== whole.built.find((one) => one.startsWith(kind))) }] })))).toBe("notOceanGoing"); }
    expect(rejection(sailHome(game({ inventory: [], boats: [raftOf("home", { food: VOYAGE.food - 1 })] })))).toBe("needsProvisions");
    expect(rejection(sailHome(game({ boats: [raftOf("home", { food: VOYAGE.food, hull: hull / 2 - 1 })] })))).toBe("boatDamaged");
    const won = sailHome(game({ boats: [raftOf("home", { food: VOYAGE.food, hull: hull / 2 })] }));
    expect(won.state.status).toBe("won");
    expect(won.events).toEqual([{ type: "gameWon", by: "raft" }]);
  });
  it("na zapas nadaje się tylko trwałe jedzenie, a z kompasem wystarczy go mniej", () => {
    const state = game({ boats: [raftOf("home")], inventory: [cans, { id: "fish", quantity: 1 }, { id: "water", quantity: 1 }] });
    expect(packFood(state, "cannedFood").state).toMatchObject({ boats: [{ food: 50 }], inventory: [{ id: "cannedFood", quantity: 8 }, {}, {}] });
    expect(rejection(packFood(state, "fish"))).toBe("foodWouldSpoil");
    expect(rejection(packFood(state, "water"))).toBe("notFood");
    expect(rejection(packFood({ ...state, boats: [raftOf("small")] }, "cannedFood"))).toBe("notOceanGoing");
    // Tratwa stojąca bliżej nie przeszkadza.
    expect(packFood({ ...state, boats: [raftOf("small", { x: 1 }), raftOf("home")] }, "cannedFood").state.boats.map((one) => one.food)).toEqual([0, 50]);
    const full = { ...state, boats: [raftOf("home", { food: VOYAGE.food })] };
    expect(provisionsNeeded(full)).toBe(VOYAGE.food);
    expect(rejection(packFood(full, "cannedFood"))).toBe("boatHasEnough");
    expect(sailHome(full).state.status).toBe("won");
  });
});
