import { describe, expect, it } from "vitest";
import type { ItemId } from "../src/game/data/items";
import { stores, type StoreKind } from "../src/game/data/stores";
import { setStore, weightOf } from "../src/game/hauling";
import { loadGame, saveGame, type SaveStore } from "../src/game/save";
import { fitsShelf, freeShelf, heightOf, onShelves, pickShelf, shelfAhead, shelfAt } from "../src/game/shelving";
import type { GameState, Store } from "../src/game/state";
import { dismantleStore } from "../src/game/storage";
import { shelfScale, storeModels } from "../src/models/stores";
import { game, rejection } from "./helpers";

const slot = (id: ItemId, quantity = 1) => ({ id, quantity });
const rack: Store = { kind: "shelves", items: [], zone: 0, x: 0, z: 1.7, turn: Math.PI }, me = { x: 0, z: 0 }, way = { x: 0, z: 1 };
const box = (kind: StoreKind = "chest"): Store => ({ kind, items: [slot("wood", 2)], zone: 0, x: 9, z: 9, turn: 1 });
/** Zapisuje grę i od razu ją wczytuje. */
const again = (state: GameState): GameState | null => { const kept = new Map<string, string>(), store: SaveStore = { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) }; saveGame(store, state); return loadGame(store); };
/** Regał z tyloma skrzyniami, odłożonymi po kolei tak jak w grze. */
const filled = (count: number) => {
  let state = game({ position: me, stores: [rack, ...Array.from({ length: count }, () => box())], inventory: [slot("crowbar"), slot("hammer")] });
  for (let i = 1; i <= count; i++) state = setStore(state, i, { ...shelfAhead(state.stores.filter((_, n) => n !== i), "chest", me, way)!.spot!, zone: 0 });
  return state;
};

describe("regał na skrzynie", () => {
  it("skrzynie same wskakują na kolejne półki, równo z regałem", () => {
    const { stores: list } = filled(3);
    expect(list.slice(1).map(({ shelf }) => shelf)).toEqual([0, 1, 2]);
    for (const one of list.slice(1)) {
      expect(one.turn).toBe(rack.turn);
      expect(Math.hypot(one.x - rack.x, one.z - rack.z)).toBeLessThan(0.05);
      expect(one.items).toEqual([slot("wood", 2)]);
    }
    // Każda ma odrobinę inne miejsce, bo po nim gra poznaje skrzynie.
    expect(new Set(list.map(({ x, z }) => `${x.toFixed(2)}|${z.toFixed(2)}`)).size).toBe(4);
    expect(shelfAhead(list, "chest", me, way)).toEqual({ spot: null, full: true });
  });
  it("zdjęta skrzynia zwalnia swoją półkę, a odstawiona na ziemię nie ma już półki", () => {
    const state = setStore(filled(3), 2, { x: 5, z: 5, zone: 0, turn: 0 });
    expect(state.stores[2]!.shelf).toBeUndefined();
    expect(freeShelf(state.stores, rack)!.shelf).toBe(1);
    expect(onShelves(state.stores, rack)).toHaveLength(2);
  });
  it("działa tylko z przodu, blisko i na tym samym piętrze", () => {
    expect(shelfAhead([rack], "chest", me, { x: 0, z: -1 })).toBeNull();
    expect(shelfAhead([rack], "chest", { x: 0, z: -3 }, way)).toBeNull();
    expect(shelfAhead([rack], "chest", { ...me, level: 1 }, way)).toBeNull();
    expect(shelfAhead([{ ...rack, level: 1 }], "chest", { ...me, level: 1 }, way)!.spot!.level).toBe(1);
  });
  it("beczki, łóżka i plecaki stoją na podłodze", () => {
    expect((["woodBarrel", "metalBarrel", "bunk", "cot", "hidePack", "shelves", "cellar"] as const).some(fitsShelf)).toBe(false);
    expect((["basket", "chest", "strongChest", "oldChest", "crate", "suitcase"] as const).every(fitsShelf)).toBe(true);
    expect(shelfAhead([rack], "woodBarrel", me, way)).toBeNull();
  });
  it("wzrok wybiera skrzynię: w dół dolną, na wprost środkową, w górę najwyższą, a pustych półek nie ma", () => {
    const full = filled(3);
    expect([0.8, 0.24, -0.2].map((pitch) => pickShelf(full, 1, pitch))).toEqual([1, 2, 3]);
    expect([0.8, 0.24, -0.2].map((pitch) => pickShelf(filled(1), 1, pitch))).toEqual([1, 1, 1]);
    expect(pickShelf(full, 1, 0.24, (i) => i !== 2)).not.toBe(2);
  });
  it("serwer przyjmuje tylko prawdziwe miejsce na wolnej półce", () => {
    const spot = freeShelf([rack], rack)!;
    expect(shelfAt([rack], "chest", spot)?.shelf).toBe(0);
    expect(shelfAt([rack], "chest", { x: spot.x + 0.2, z: spot.z })).toBeNull();
    expect(shelfAt(filled(3).stores, "chest", spot)).toBeNull();
  });
  it("regału się nie pcha, a rozebrać da się tylko pusty", () => {
    expect(weightOf(game({ stores: [rack] }), { kind: "store", index: 0 })).toBeNull();
    expect(rejection(dismantleStore(filled(1), 0))).toBe("shelvesFull");
    expect(rejection(dismantleStore(filled(0), 0))).toBeUndefined();
  });
  it("zapis pamięta półkę i odrzuca bzdury", () => {
    const state = filled(2);
    expect(again(state)!.stores.map(({ shelf }) => shelf)).toEqual([undefined, 0, 1]);
    for (const wrong of [{ shelf: 6 }, { shelf: 0.5 }, { shelf: 0, kind: "woodBarrel" as const, items: [] }]) expect(again({ ...state, stores: [rack, { ...state.stores[1]!, ...wrong }] })).toBeNull();
  });
  it("cały regał mieści się pod sufitem, a skrzynie między półkami", () => {
    const height = (kind: StoreKind) => { const shape = storeModels[kind](); shape.computeBoundingBox(); return shape.boundingBox!; };
    expect(height("shelves").max.y).toBeLessThan(2.6);
    for (const kind of (Object.keys(stores) as StoreKind[]).filter(fitsShelf)) {
      const { max, min } = height(kind), k = shelfScale(kind);
      expect(k, kind).toBeGreaterThan(0.7);
      expect(max.y * k).toBeLessThan(heightOf(1) - heightOf(0) - 0.08);
      expect((max.x - min.x) * k).toBeLessThan(1.25);
    }
  });
});

describe("szeroki regał", () => {
  const wide: Store = { ...rack, kind: "wideShelves" };
  it("mieści sześć skrzyń w dwóch słupkach, a każda jest na swoim miejscu", () => {
    let state = game({ position: me, stores: [wide, ...Array.from({ length: 7 }, () => box())] });
    for (let i = 1; i <= 6; i++) state = setStore(state, i, { ...shelfAhead(state.stores.filter((_, n) => n !== i), "chest", me, way)!.spot!, zone: 0 });
    const list = state.stores.slice(1, 7);
    expect(list.map(({ shelf }) => shelf)).toEqual([0, 3, 1, 4, 2, 5]);
    expect(new Set(list.map(({ x, shelf }) => `${x.toFixed(2)}:${heightOf(shelf!)}`)).size).toBe(6);
    expect(onShelves(state.stores, wide)).toHaveLength(6);
    expect(shelfAhead(state.stores.slice(0, 7), "chest", me, way)!.full).toBe(true);
    expect(again(state)!.stores.length).toBe(8);
  });
});
