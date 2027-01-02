import { crowdsWell } from "../src/game/wells";
import type { GameState } from "../src/game/state";
import { hoursToDrink, portionsIn, seep } from "../src/game/wells";
import { craftSeconds } from "../src/game/turn";
import { describe, expect, it } from "vitest";
import { craft, gather, wait } from "../src/game/actions";
import { CLOCK, PER_HOUR } from "../src/game/data/balance";
import { crops, GROWTH, GUTTER, SEEDS, sown, WELLS, type CropId } from "../src/game/data/crops";
import { items, type ItemId } from "../src/game/data/items";
import { buildings, recipes } from "../src/game/data/recipes";
import { zones } from "../src/game/data/zones";
import { gardenOffer } from "../src/game/chores";
import { canLead, clogGutters, irrigate, runsOf } from "../src/game/gutters";
import { barrelLevel, waterLevel, waterLook } from "../src/world/levels";
import { canInHand, clearGutter, drinkFromWell, emptyBed, harvest, layGutter, plant, waterBeds } from "../src/game/garden";
import { daysLeft, growGarden, isRipe, stageOf } from "../src/game/growth";
import { loadGame, SAVE_KEY, SAVE_VERSION } from "../src/game/save";
import type { Building, Crop } from "../src/game/state";
import { bagSlots, bagUsed, countItem } from "../src/game/turn";
import { worldOf } from "./world";
import { eventsOf, game, memoryStore, nearby, rejection, seeds, tools } from "./helpers";

const slot = (id: ItemId, quantity = 1) => ({ id, quantity });
const bed = (crop?: Partial<Crop>): Building => ({ ...nearby("bed"), ...(crop && { crop: { kind: "corn", grown: 0, watered: false, ...crop } as Crop }) });
const kinds = sown;

describe("grządki", () => {
  it("w obozie mieści się osiem, a dziewiąta już nie", () => {
    let state = game({ inventory: [...tools, slot("shovel"), slot("plank", 40), slot("leaf", 40)] });
    for (let i = 0; i < buildings.bed.many!; i++) state = craft(state, "bed").state;
    expect(state.buildings).toHaveLength(8);
    expect(rejection(craft(state, "bed"))).toBe("alreadyBuilt");
    expect(craft({ ...state, position: { x: 80, z: 0 } }, "bed").state.buildings).toHaveLength(9);
  });
  it("od sadzenia do zbiorów: podlewana roślina dojrzewa w podanym czasie", () => {
    for (const kind of kinds) {
      let state = plant(game({ buildings: [bed()], inventory: [slot(crops[kind].seed!)] }), 0, crops[kind].seed!).state;
      expect(countItem(state, crops[kind].seed!)).toBe(0);
      expect(rejection(plant({ ...state, inventory: [slot(crops[kind].seed!)] }, 0, crops[kind].seed!))).toBe("notHere");
      const promised = daysLeft(state.buildings[0]!.crop!);
      expect(promised).toBe(crops[kind].days);
      for (let day = 0; day < promised; day++) {
        expect(rejection(harvest(state, 0))).toBe("notHere");
        const [one] = state.buildings;
        one!.crop!.watered = true;
        growGarden(state.buildings, false);
      }
      expect(isRipe(state.buildings[0]!.crop!)).toBe(true);
      state = harvest(state, 0).state;
      expect(countItem(state, crops[kind].seed!)).toBe(SEEDS.bed);
      expect([countItem(state, kind), state.buildings[0]!.crop, emptyBed(state)]).toEqual([crops[kind].yields, undefined, 0]);
    }
  });
  it("z dzikich roślin wypadają nasiona, samego owocu nie da się posadzić, a przy pełnym plecaku nasiona spadają pod nogi", () => {
    const corn = gather(game({ inventory: [] }), { id: 3, kind: "wildCorn" }).state, old = gather(game({ inventory: [slot("hidePack")] }), { id: 4, kind: "wildGarden" }).state;
    expect(countItem(gather(game({ hand: "knife", inventory: [slot("knife")] }), { id: 5, kind: "bambooClump" }).state, "bambooShoot")).toBeGreaterThanOrEqual(SEEDS.bamboo[0]);
    expect(countItem(corn, "cornSeed")).toBeGreaterThanOrEqual(1);
    expect(["strawberryRunner", "tomatoSeed", "pumpkinSeed", "watermelonSeed", "sunflowerSeed"].map((id) => countItem(old, id as ItemId))).toEqual([1, 1, 1, 1, 1]);
    expect(rejection(plant(game({ buildings: [bed()], inventory: [slot("corn")] }), 0, "corn"))).toBe("missingItem");
    const ripe = bed({ grown: crops.corn.days }), names = (Object.keys(items) as ItemId[]).filter((id) => items[id].category === "material" && !items[id].heavy && id !== "corn" && id !== "cornSeed" && !(id in crops));
    let full = game({ buildings: [ripe], inventory: [slot("corn", 1)] });
    for (const id of names) if (bagUsed(full) < bagSlots(full)) full = { ...full, inventory: [...full.inventory, slot(id)] };
    const { state } = harvest(full, 0, { x: 1, y: 2, z: 3 });
    expect([countItem(state, "corn"), countItem(state, "cornSeed")]).toEqual([1 + crops.corn.yields, 0]);
    expect(state.dropped).toMatchObject([{ itemId: "cornSeed", quantity: SEEDS.bed, x: 1, y: 2, z: 3 }]);
  });
  it("sucha rośnie wolniej, kompost przyspiesza, a deszcz podlewa sam", () => {
    const grown = (crop: Partial<Crop>, rainy = false) => { const list = [bed(crop)]; growGarden(list, rainy); return list[0]!.crop!; };
    expect(grown({}).grown).toBe(GROWTH.dry);
    expect(grown({ watered: true }).grown).toBe(GROWTH.wet);
    expect(grown({ watered: true, compost: true }).grown).toBe(GROWTH.wet + GROWTH.compost);
    expect([grown({ watered: true }).watered, grown({}, true).watered]).toEqual([false, true]);
    expect([0, 2, 4].map((days) => stageOf({ kind: "corn", grown: days, watered: false }))).toEqual([0, 1, 2]);
    const { state } = plant(game({ buildings: [bed()], inventory: [slot("cornSeed"), slot("compost", 2)] }), 0, "cornSeed");
    expect([state.buildings[0]!.crop!.compost, countItem(state, "compost")]).toEqual([true, 1]);
  });
  it("podlewa naczynie z wodą trzymane w ręce: jedna porcja na wszystkie grządki obok", () => {
    const beds = [bed({}), bed({}), { ...bed({}), x: 90 }], bag = [slot("bucket"), slot("water", 3)];
    for (const hands of [{ hand: "bucket" as const }, { offhand: "bucket" as const }]) {
      const watered = waterBeds(game({ buildings: beds, inventory: bag, ...hands }));
      expect(watered.state.buildings.map(({ crop }) => crop!.watered)).toEqual([true, true, false]);
      expect(countItem(watered.state, "water")).toBe(2);
      expect(rejection(waterBeds(watered.state))).toBe("notHere");
    }
    // Puste wiadro i studnia obok nie wystarczą.
    expect([canInHand(game({ inventory: bag })), canInHand(game({ inventory: [slot("bucket")], hand: "bucket" })), canInHand(game({ inventory: bag, hand: "bucket" }))]).toEqual([null, null, "bucket"]);
    expect(rejection(waterBeds(game({ buildings: [...beds, { ...nearby("dugWell"), water: 2 }], inventory: [slot("bucket")], hand: "bucket" })))).toBe("needsWater");
  });
  it("deszcz podlewa sam, także świeżo posadzone", () => {
    const sowIn = (weather: "rain" | "storm" | "sunny") => plant(game({ weather, buildings: [bed()], inventory: [slot("cornSeed")] }), 0, "cornSeed").state.buildings[0]!.crop!.watered;
    expect([sowIn("rain"), sowIn("storm"), sowIn("sunny")]).toEqual([true, true, false]);
  });
  it("rosną same o świcie, a pełny ogród wykarmi rozbitka z zapasem", () => {
    const { state } = wait(game({ minute: 355, buildings: [bed({ watered: true })] }), 10);
    expect(state.buildings[0]!.crop!.grown).toBe(GROWTH.wet);
    const daily = (PER_HOUR.light.hunger * (CLOCK.dusk - CLOCK.dawn) + PER_HOUR.sleep.hunger * (24 * 60 - CLOCK.dusk + CLOCK.dawn)) / 60;
    for (const [kind, meal] of [["sweetPotato", "bakedPotato"], ["corn", "roastedCorn"], ["pineapple", "pineapple"], ["strawberry", "strawberry"], ["tomato", "tomato"], ["pumpkin", "pumpkin"], ["watermelon", "watermelon"], ["sunflower", "sunflower"]] as const) {
      const { days, yields } = crops[kind];
      expect((buildings.bed.many! * (yields - 1) * items[meal].restores!.hunger!) / days, kind).toBeLessThan(daily * 3.6);
    }
  });
});

describe("studnia", () => {
  it("poi, napełnia naczynia i opróżnia się", () => {
    const well = (water: number) => ({ ...nearby("dugWell"), water }), { state } = drinkFromWell(game({ thirst: 20, buildings: [well(4)], hand: "pot", inventory: [slot("pot")] }), 0);
    expect([state.thirst > 50, countItem(state, "water"), state.buildings[0]!.water]).toEqual([true, 2, 1]);
    const last = drinkFromWell(game({ thirst: 20, buildings: [well(1)], inventory: [slot("pot")] }), 0).state;
    expect([countItem(last, "water"), last.buildings[0]!.water]).toEqual([0, 0]);
    expect(rejection(drinkFromWell(last, 0))).toBe("wellEmpty");
  });
  it("dołek pogłębia się w studzienkę, a potem w studnię, i za każdym razem robi się głodno", () => {
    const bag = (id: "waterHole" | "dugWell" | "well") => [...tools, slot("shovel"), ...Object.entries(recipes[id].requirements).map(([one, count]) => slot(one as ItemId, count))], dig = (from: GameState, id: "waterHole" | "dugWell" | "well") => craft({ ...from, inventory: bag(id), stamina: 100, hunger: 80 }, id);
    const hole = dig(game({}), "waterHole").state, dug = dig(hole, "dugWell").state, deep = dig(dug, "well").state;
    expect(hole.buildings).toMatchObject([{ id: "waterHole", water: 0, dry: 120 }]);
    expect(dug.buildings).toMatchObject([{ id: "dugWell", water: WELLS.dugWell.start }]);
    expect(deep.buildings.map(({ id, water }) => [id, water])).toEqual([["well", WELLS.well.start]]);
    expect(80 - hole.hunger).toBeGreaterThan(8);
    expect(hole.hunger).toBeGreaterThan(dug.hunger);
    expect(dug.hunger).toBeGreaterThan(deep.hunger);
    expect(craftSeconds("waterHole", recipes.waterHole.work)).toBeGreaterThan(12);
    // Bez poprzedniego dołu nie ma czego pogłębiać.
    expect(rejection(dig(game({}), "dugWell"))).toBe("needsWaterHole");
    expect(rejection(dig(hole, "well"))).toBe("needsDugWell");
  });
  it("dołek napełnia się godzinami, w deszcz szybciej, także ta z wiadrem", () => {
    for (const id of ["waterHole", "dugWell", "well"] as const) {
      const { holds, fills } = WELLS[id], list: Building[] = [{ ...nearby(id), water: 0 }], wet: Building[] = [{ ...nearby(id), water: 0 }];
      expect(fills / 60).toBeGreaterThanOrEqual(6);
      for (let i = 0; i < fills / 20; i++) { seep(list, 10, false); seep(wet, 10, true); }
      expect([list[0]!.water! / holds, portionsIn(wet[0]!)]).toEqual([expect.closeTo(0.5, 5), holds]);
      expect(hoursToDrink({ ...nearby(id), water: 0 })).toBeCloseTo(fills / holds / 60);
    }
    let state = game({ thirst: 20, buildings: [{ ...nearby("well"), water: WELLS.well.holds }], hand: "pot", inventory: [slot("pot")] });
    for (let i = 0; i < 9 && portionsIn(state.buildings[0]!); i++) state = drinkFromWell({ ...state, thirst: 20, inventory: [slot("pot")] }, 0).state;
    expect([state.buildings[0]!.water! < 1, rejection(drinkFromWell(state, 0))]).toEqual([true, "wellEmpty"]);
    // Do świeżego dołka woda podchodzi dopiero po dwóch godzinach.
    const fresh: Building[] = [{ ...nearby("waterHole"), water: 0, dry: 120 }];
    seep(fresh, 119, true);
    expect([portionsIn(fresh[0]!), hoursToDrink(fresh[0]!)]).toEqual([0, expect.closeTo(1 / 60, 5)]);
    seep(fresh, 1, false);
    expect(fresh[0]).toMatchObject({ water: WELLS.waterHole.holds });
    expect(fresh[0]!.dry).toBeUndefined();
    // Zegar sam napełnia dołek.
    expect(wait(game({ buildings: [{ ...nearby("waterHole"), water: 0 }] }), 60).state.buildings[0]!.water).toBeGreaterThan(0.2);
  });
});

describe("rynienki", () => {
  const at = (one: Building, x: number, more: Partial<Building> = {}): Building => ({ ...one, x, z: 0, ...more }), well = (x: number, water: number) => at(nearby("well"), x, { water });
  it("prowadzą najkrótszą drogą od studni, także przez sąsiednią grządkę", () => {
    const list = [well(0, 10), at(bed(), 8, { gutter: true }), at(bed(), 16, { gutter: true }), at(bed(), 40, { gutter: true }), at(bed(), 8)];
    expect(runsOf(list)).toEqual([{ bed: 1, from: 0, well: 0 }, { bed: 2, from: 1, well: 0 }]);
    expect([canLead(list, 4), canLead(list, 1), canLead(list, 3), canLead([well(0, 10), at(bed(), 30)], 1)]).toEqual([true, false, false, false]);
  });
  it("podlewają same, a woda w studni opada, aż jej zabraknie", () => {
    const list = [well(0, 2), ...[4, 8, 12].map((x) => at(bed({}), x, { gutter: true }))];
    irrigate(list);
    expect([list.slice(1).map(({ crop }) => crop!.watered), list[0]!.water]).toEqual([[true, true, false], 0]);
    irrigate(list);
    expect(list[0]!.water).toBe(0);
  });
  it("zatkana nie puszcza wody dalej, a po oczyszczeniu znowu płynie", () => {
    const state = game({ buildings: [well(4, 10), at(bed({}), 0, { gutter: true, clogged: true }), at(bed({}), -8, { gutter: true })] });
    irrigate(state.buildings);
    expect(state.buildings.map(({ crop }) => crop?.watered)).toEqual([undefined, false, false]);
    expect(gardenOffer({ ...state, position: { x: 0, z: 0 } })?.chore).toEqual({ what: "unclog", index: 1 });
    const { state: after } = clearGutter({ ...state, position: { x: 0, z: 0 } }, 1);
    expect([after.buildings.map(({ crop }) => crop?.watered), after.buildings[0]!.water]).toEqual([[undefined, true, true], 8]);
  });
  it("jedno dotknięcie: bambus znika, a grządka dostaje wodę", () => {
    const state = game({ position: { x: 0, z: 0 }, buildings: [well(5, 10), at(bed({}), 0)], inventory: [slot("bamboo", GUTTER.count)] });
    expect(gardenOffer(state)?.chore).toEqual({ what: "gutter", index: 1 });
    const { state: after, events } = layGutter(state, 1);
    expect([countItem(after, "bamboo"), after.buildings[1]!.gutter, after.buildings[1]!.crop!.watered, events.some(({ type }) => type === "gutterLaid")]).toEqual([0, true, true, true]);
    expect(rejection(layGutter({ ...state, inventory: [] }, 1))).toBe("missingMaterials");
    expect(rejection(layGutter({ ...state, buildings: [at(bed({}), 0)] }, 0))).toBe("notHere");
  });
  it("burza czasem je zatyka", () => {
    const clogged = seeds(60).filter((rng) => { const turn = { state: structuredClone(game({ rng, buildings: [at(bed(), 0, { gutter: true }), at(bed(), 3)] })), events: [] }; clogGutters(turn); expect(turn.state.buildings[1]!.clogged).toBeUndefined(); return turn.state.buildings[0]!.clogged; }).length / 60;
    expect(clogged).toBeGreaterThan(0.15);
    expect(clogged).toBeLessThan(0.6);
  });
});

describe("poziom wody widać", () => {
  it("opada razem z wodą, a pusta studnia i beczka jej nie pokazują", () => {
    const levels = [0, 0.4, 1, 7, 14].map((water) => waterLevel({ ...nearby("well"), water }));
    expect(levels).toEqual([0, 0, 0.1, 0.5, 1]);
    const barrel = (items: { id: ItemId; quantity: number }[]) => barrelLevel({ kind: "woodBarrel", zone: 0, x: 0, z: 0, turn: 0, items });
    expect([barrel([]), barrel([slot("water", 20)]), barrel([slot("dirtyWater", 10)])]).toEqual([{ level: 0, dirty: false }, { level: 1, dirty: false }, { level: 0.5, dirty: true }]);
    const look = (water: number) => waterLook(game({ buildings: [{ ...nearby("dugWell"), water }] }));
    expect([look(5) !== look(3), look(0.2) === look(0.9)]).toEqual([true, true]);
  });
});

describe("świat i zapis", () => {
  it.each([1, 7, 42])("sadzonki są na każdym heksie (seed %i)", (seed) => {
    const { itemsOf } = worldOf(seed);
    for (const zone of zones.keys()) for (const kind of ["wildPotato", "wildCorn"]) expect(itemsOf(zone).filter((o) => o.kind === kind).length, `${kind} ${zone}`).toBeGreaterThanOrEqual(2);
  }, 60_000);
  it("stare ogródki stoją w dżungli, na wzgórzach i na sawannie, po jednym", () => {
    const { itemsOf } = worldOf(7);
    for (const zone of zones.keys()) expect(itemsOf(zone).filter((o) => o.kind === "wildGarden").length, zones[zone]!.name).toBe(["jungle", "hills", "savanna"].includes(zones[zone]!.biome) ? 1 : 0);
  }, 60_000);
  it("zapis pamięta uprawy i odrzuca zepsute", () => {
    const load = (one: unknown) => { const store = memoryStore(); store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: game({ buildings: [one as Building] }) })); return loadGame(store); };
    const good = bed({ kind: "pineapple", grown: 2.4, watered: true, compost: true });
    expect(load(good)?.buildings).toEqual([good]);
    expect(load({ ...nearby("dugWell"), water: 3.7 })).not.toBeNull();
    for (const bad of [bed({ kind: "wheat" as CropId }), bed({ grown: 99 }), bed({ grown: -1 }), bed({ watered: 1 as unknown as boolean }), { ...bed({}), id: "well" }, { ...nearby("dugWell"), gutter: true }, { ...nearby("waterHole"), water: 2.5 }]) expect(load(bad)).toBeNull();
  });
  it("podlewanie i sadzenie niczego nie psują w podanym stanie", () => {
    for (const rng of seeds(3)) {
      const state = game({ rng, buildings: [bed({})], hand: "bucket", inventory: [slot("bucket"), slot("water")] }), before = structuredClone(state);
      expect(eventsOf(waterBeds(state), "bedsWatered")).toEqual([{ type: "bedsWatered", count: 1 }]);
      expect(state).toEqual(before);
    }
  });
});

describe("odstęp między studniami", () => {
  const with1 = (id: "waterHole" | "dugWell" | "well", x: number) => game({ buildings: [{ ...nearby(id), x }], inventory: [{ id: "shovel", quantity: 1 }, { id: "stone", quantity: 3 }] });
  it("drugiego dołka nie da się wykopać bliżej niż 200 m od studni", () => {
    for (const id of ["waterHole", "dugWell", "well"] as const) expect(craft(with1(id, 150), "waterHole", { x: 0, z: 0, turn: 0 }).events).toContainEqual({ type: "actionRejected", reason: "nearWell" });
  });
  it("dalej niż 200 m wolno", () => {
    expect(craft(with1("well", 250), "waterHole", { x: 0, z: 0, turn: 0 }).state.buildings).toHaveLength(2);
    expect(crowdsWell([{ ...nearby("basin"), x: 0, z: 0 }], { x: 0, z: 0 })).toBe(false);
  });
});
