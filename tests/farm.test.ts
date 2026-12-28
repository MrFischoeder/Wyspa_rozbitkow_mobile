import { expect, test } from "vitest";
import { FARM, farms } from "../src/game/data/farm";
import { farmOffer } from "../src/game/chores";
import { collectGoods, feedHerd, isTamed, tame } from "../src/game/farm";
import { farmMorning, flowersNear, isGoodHome, morningGift } from "../src/game/herd";
import { loadGame, SAVE_KEY, SAVE_VERSION } from "../src/game/save";
import type { Building, GameState } from "../src/game/state";
import { countItem } from "../src/game/turn";
import { spawnLand } from "../src/world/creatures";
import { yardOf } from "../src/world/yard";
import { zones } from "../src/game/data/zones";
import type { ItemId } from "../src/game/data/items";
import { worldOf } from "./world";
import { game, memoryStore, rejection } from "./helpers";

const at = (id: Building["id"], x = 0, z = 0, more: Partial<Building> = {}): Building => ({ id, zone: 0, x, z, turn: 0, ...more });
const farm = (...buildings: Building[]): GameState => ({ ...game(), position: { x: 0, z: 0 }, buildings });
const dawn = (state: GameState) => { const turn = { state: structuredClone(state), events: [] as never[] }; farmMorning(turn); return turn; };
const give = (state: GameState, id: ItemId, quantity: number): GameState => ({ ...state, inventory: [...state.inventory, { id, quantity }] });
const hen = { id: 7, kind: "hen" as const, zone: 0 }, goat = { id: 8, kind: "goat" as const, zone: 0 };

test("kura trafia do kurnika, a bez miejsca podpowiedź mówi, co zbudować", () => {
  expect(rejection(tame(farm(), hen))).toBe("needsCoop");
  expect(rejection(tame(farm(at("coop", 3, 0, { herd: farms.coop.holds })), hen))).toBe("needsCoop");
  const { state } = tame(farm(at("coop", 60, 0), at("coop", 5, 0)), hen);
  expect(state.buildings.map(({ herd }) => herd)).toEqual([undefined, 1]);
  expect(isTamed(state, hen)).toBe(true);
  expect(rejection(tame(state, hen))).toBe("notHere");
});

test("koza idzie za liściem albo warzywem", () => {
  const state = farm(at("goatPen", 5, 0));
  expect(rejection(tame(farm(), goat))).toBe("needsGoatPen");
  expect(rejection(tame({ ...state, inventory: [] }, goat))).toBe("needsTreat");
  const next = tame(give({ ...state, inventory: [] }, "leaf", 2), goat).state;
  expect([next.buildings[0]!.herd, countItem(next, "leaf")]).toEqual([1, 1]);
});

test("nakarmione zwierzęta dają więcej, a zapas ma granicę", () => {
  const coop = at("coop", 1, 0, { herd: 3 });
  expect([morningGift([coop], coop), morningGift([coop], { ...coop, fed: true })]).toEqual([2, 3]);
  let state = give({ ...farm(coop, at("campfire", 2, 2)), inventory: [] }, "corn", 1);
  expect(farmOffer(state)?.verb).toBe("Nakarm");
  state = feedHerd(state, 0).state;
  expect(rejection(feedHerd(state, 0))).toBe("notHere");
  expect(countItem(state, "corn")).toBe(0);
  state = dawn(state).state;
  expect(state.buildings[0]).toMatchObject({ goods: 3 });
  expect(state.buildings[0]!.fed).toBeUndefined();
  for (let i = 0; i < 9; i++) state = dawn(state).state;
  expect(state.buildings[0]!.goods).toBe(farms.coop.room);
  expect(farmOffer(state)?.verb).toBe("Zbierz");
  const taken = collectGoods(state, 0).state;
  expect([countItem(taken, "egg"), taken.buildings[0]!.goods]).toEqual([farms.coop.room, undefined]);
});

test("młode rodzą się tylko u nakarmionej pary i tylko, gdy jest miejsce", () => {
  const grown = (herd: number, fed: boolean) => { let most = herd; for (let seed = 1; seed < 60; seed++) most = Math.max(most, dawn({ ...farm(at("goatPen", 0, 0, { herd, ...(fed && { fed: true as const }) })), rng: seed * 7919 } as GameState).state.buildings[0]!.herd!); return most; };
  expect([grown(1, true), grown(2, false), grown(2, true), grown(3, true)]).toEqual([1, 2, 3, 3]);
});

test("waran porywa kury tylko z kurnika bez ognia i palisady", () => {
  const stolen = (...more: Building[]) => { let count = 0; for (let seed = 1; seed < 80; seed++) if (dawn({ ...farm(at("coop", 0, 0, { herd: 4 }), ...more), rng: seed * 104_729 } as GameState).state.buildings[0]!.herd === 3) count++; return count; };
  expect(stolen()).toBeGreaterThan(5);
  expect([stolen(at("campfire", 4, 0)), stolen(at("palisade", 6, 0))]).toEqual([0, 0]);
  expect(stolen(at("campfire", 4, 0, { cold: true }))).toBeGreaterThan(5);
});

test("pszczoły robią miód z roślin w pobliżu, a bez pochodni żądlą", () => {
  const crop = { kind: "corn" as const, grown: 1, watered: true, compost: false }, hive = at("hive", 0, 1), beds = [at("bed", 5, 0, { crop }), at("bed", 9, 0, { crop }), at("bed", 14, 0, { crop }), at("bed", 80, 0, { crop })];
  expect([flowersNear(beds, hive), morningGift([], hive), morningGift(beds.slice(0, 1), hive), morningGift(beds, hive)]).toEqual([3, 0, 1, 2]);
  const full = farm({ ...hive, goods: 2 }), bare = collectGoods(full, 0);
  expect(full.health - bare.state.health).toBeCloseTo(FARM.sting);
  expect(collectGoods({ ...full, offhand: "torch", light: 60 }, 0).state.health).toBe(full.health);
});

test("hodowla przechodzi przez zapis, a zły wpis go psuje", () => {
  const state = farm(at("coop", 1, 0, { herd: 2, goods: 3, fed: true }), at("hive", 3, 0, { goods: 1 }));
  const store = memoryStore();
  store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
  expect(loadGame(store)?.buildings).toEqual(state.buildings);
  expect([isGoodHome({ id: "bed", herd: 1 }), isGoodHome({ id: "coop", herd: 5 }), isGoodHome({ id: "coop", fed: true }), isGoodHome({ id: "goatPen" })]).toEqual([false, false, false, true]);
});

test("zwierzęta widać przy domkach, a na wyspie startowej są dzikie kury i kozy", () => {
  expect(yardOf(farm(at("coop", 1, 0, { herd: 2 }), at("goatPen", 9, 0, { herd: 1 }), at("hive", 3, 0, { goods: 1 }))).map(({ kind }) => kind)).toEqual(["hen", "hen", "goat", "bees"]);
  const { land } = worldOf(1), kinds = zones.filter(({ island }) => island === 0).flatMap((_, zone) => spawnLand(land, zone).map(({ kind }) => kind));
  expect(kinds.filter((kind) => kind === "hen").length).toBeGreaterThan(3);
  expect(kinds.filter((kind) => kind === "goat").length).toBeGreaterThan(1);
});
