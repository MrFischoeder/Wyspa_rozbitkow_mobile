import { describe, expect, it } from "vitest";
import { recipes, type BuildingId } from "../src/game/data/recipes";
import { breakDown, losesLife, canFold, foldUp, foldWork, setUp } from "../src/game/moving";
import { razing } from "../src/game/effects";
import type { Building } from "../src/game/state";
import { eventsOf, game as plain, rejection } from "./helpers";
import { createWalker } from "../src/world/walker";
import { worldOf } from "./world";

const game = (changes: Parameters<typeof plain>[0] = {}) => plain({ hand: "hammer", inventory: [{ id: "hammer", quantity: 1 }], ...changes });
const rack = { id: "rack", zone: 0, x: 3, z: 0, turn: 0, hides: { count: 2, dried: 1 } } as Building, collector = { id: "collector", zone: 0, x: -3, z: 0, turn: 0, water: 4 } as Building;

describe("przenoszenie budowli", () => {
  it("złożona rzecz zostaje w zapisie na starym miejscu, dopóki nie stanie w nowym", () => {
    const state = game({ hand: "hammer", buildings: [rack, collector] }), packed = foldUp(state, 0);
    expect(eventsOf(packed, "buildingFolded")).toHaveLength(1);
    expect(packed.state.buildings).toEqual([rack, collector]);
    const moved = setUp(packed.state, 0, { x: 20, z: 5, turn: 1 });
    expect(moved.state.buildings).toEqual([{ ...rack, x: 20, z: 5, turn: 1 }, collector]);
    expect(setUp(state, 1, { x: 9, z: 9, turn: 0 }).state.buildings[1]!.water).toBe(4);
    expect(state.buildings[0]).toEqual(rack);
  });
  it("przeniesienie kosztuje mniej pracy niż budowa i żadnych materiałów", () => {
    for (const id of ["rack", "collector", "workshop"] as BuildingId[]) expect(foldWork(id) * 2).toBeLessThan(recipes[id].work);
    expect(setUp(game({ hand: "hammer", buildings: [rack], inventory: [] }), 0, { x: 5, z: 5, turn: 0 }).state.inventory).toEqual([]);
  });
  it("studni, pieca i wieży nie da się złożyć, a ognia dopóki się pali", () => {
    for (const id of ["dugWell", "well", "oven", "watchtower", "pier"] as BuildingId[]) expect(canFold(id)).toBe(false);
    for (const id of ["rack", "collector", "shelter", "workshop", "loom"] as BuildingId[]) expect(canFold(id)).toBe(true);
    const fire = { id: "campfire", zone: 0, x: 2, z: 0, turn: 0 } as Building;
    expect(rejection(foldUp(game({ hand: "hammer", buildings: [fire] }), 0))).toBe("stillBurning");
    expect(rejection(foldUp(game({ hand: "hammer", buildings: [{ ...fire, cold: true }] }), 0))).toBeUndefined();
    expect(rejection(foldUp(game(), 0))).toBe("notHere");
  });
});

it("składa się młotkiem trzymanym w ręce", () => {
  for (const id of ["spikes", "palisade", "gate", "rack", "workshop"] as BuildingId[]) for (const own of [true, false]) {
    const state = game({ buildings: [{ id, zone: 0, x: 2, z: 0, turn: 0 } as Building], hand: own ? "hammer" : "axe", inventory: own ? [{ id: "hammer", quantity: 1 }] : [{ id: "axe", quantity: 1 }] });
    expect(rejection(foldUp(state, 0))).toBe(own ? undefined : "missingTools");
  }
});

describe("rozbieranie", () => {
  const near = (id: BuildingId, more: Partial<Building> = {}) => ({ id, zone: 0, x: 2, z: 0, turn: 0, ...more }) as Building;
  const at = (thing: Building, tool: "crowbar" | "hammer" | "axe" = "hammer") => game({ buildings: [thing], hand: tool, inventory: [{ id: tool, quantity: 1 }] });
  it("młotek w ręce rozbiera wszystko, a wszystkie materiały wracają", () => {
    for (const id of ["palisade", "gate", "spikes", "workshop", "oven", "watchtower", "pier", "well", "waterHole", "pit", "bed", "windPump"] as BuildingId[]) {
      const done = breakDown(at(near(id, { cold: true })), 0), got = (item: string) => [...done.state.inventory, ...done.state.dropped.map((one) => ({ id: one.itemId, quantity: one.quantity ?? 1 }))].filter((one) => one.id === item).reduce((sum, { quantity }) => sum + quantity, 0);
      expect(rejection(done), id).toBeUndefined();
      expect(done.state.buildings).toEqual([]);
      for (const [item, count] of Object.entries(recipes[id].requirements)) expect(got(item), `${id} ${item}`).toBeGreaterThanOrEqual(count);
    }
  });
  it("ulepszona rzecz oddaje też to, z czego powstała, ale spalone patyki nie wracają", () => {
    const back = (thing: Building) => Object.fromEntries(eventsOf(breakDown(at(thing), 0), "buildingTaken")[0]!.returned.map(({ id, quantity }) => [id, quantity]));
    expect(back(near("dugWell"))).toEqual({ stone: 13 });
    expect(back(near("campfire", { cold: true }))).toEqual(recipes.campfire.requirements);
    expect(back(near("campfire", { cold: true, fuel: 0 }))).toEqual({});
    expect(back(near("spit", { cold: true, fuel: 0 }))).toEqual({ stone: 6, stick: 4 });
  });
  it("nie trzeba łomu, ale z nim idzie szybciej, a bez obu nic się nie rozbierze", () => {
    expect(rejection(breakDown(at(near("workshop"), "axe"), 0))).toBe("missingTools");
    expect([razing(at(near("workshop")), 20), razing(at(near("workshop"), "crowbar"), 20)]).toEqual([20, 10]);
    expect(breakDown(at(near("workshop"), "crowbar"), 0).state.inventory.find(({ id }) => id === "crowbar")!.wear).toBeGreaterThan(0);
  });
  it("czego nie uniesie plecak, to leży pod nogami", () => {
    const state = game({ buildings: [near("palisade")], inventory: [{ id: "hammer", quantity: 1 }, ...Array.from({ length: 60 }, () => ({ id: "axe" as const, quantity: 1 }))] }), done = breakDown(state, 0, { x: 1, y: 3, z: 1 }).state;
    expect(done.buildings).toEqual([]);
    expect(done.dropped.length).toBeGreaterThan(0);
    expect(done.dropped[0]).toMatchObject({ x: 1, y: 3, z: 1 });
  });
  it("nie rusza ognia, który się pali, ani pełnego stojaka, a o żywe rzeczy trzeba zapytać", () => {
    expect(rejection(breakDown(at(near("campfire")), 0))).toBe("stillBurning");
    expect(rejection(breakDown(at(near("rack", { hides: { count: 1, dried: 0 } })), 0))).toBe("storeNotEmpty");
    expect([losesLife(near("coop", { herd: 2 })), losesLife(near("coop")), losesLife(near("palisade"))]).toEqual([true, false, false]);
  });
});

it("cień mówi, dlaczego budowla nie stanie, a wolne miejsce jest wolne także dla dawnego sposobu", () => {
  const { land } = worldOf(0), walker = createWalker(land, []), from = { x: 0, z: 0 }, spot = walker.clearSpot(from, { x: 0, z: 1 }, 1)!;
  expect(walker.spotProblem(spot, 1)).toBeNull();
  walker.setBlocks([{ x: spot.x, z: spot.z, radius: 0.9 }]);
  expect(walker.spotProblem(spot, 1)).toBe("building");
  walker.setBlocks([]);
  expect(walker.spotProblem({ x: -5000, z: 0 }, 1)).not.toBeNull();
  expect(land.heightAt(spot.x, spot.z)).toBeGreaterThan(0.1);
});
