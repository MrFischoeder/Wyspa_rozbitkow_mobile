import { raftTemplates, templates } from "./fixtures";
import { describe, expect, it } from "vitest";
import { enterZone } from "../src/game/actions";
import { newGame } from "../src/game/state";
import { loadGame, SAVE_KEY, SAVE_VERSION, saveGame, startNewGame, type SaveStore } from "../src/game/save";
import { piecesOf } from "../src/game/plan";
import { everyZone } from "../src/game/data/zones";
import { memoryStore, game as fresh, nearby, raftOf, sleep } from "./helpers";

/** Dawne zapisy nie znały siatki craftingu, więc po wczytaniu żadna rzecz nie jest jeszcze ułożona. */
const game: typeof fresh = (changes = {}) => fresh({ ...changes });

describe("zapis", () => {
  it("odtwarza grę co do joty, razem z losowością", () => {
    const store = memoryStore();
    const state = enterZone(game({ buildings: [nearby("campfire")], boats: [raftOf("home", { hull: 41.5, x: 9, z: 2, turn: 1 }), raftOf("big", { built: ["deck:28"], hull: 15 })] }), 1).state;
    expect(saveGame(store, state)).toBe(true);
    const loaded = loadGame(store);
    expect(loaded).toEqual(state);
    expect(sleep(loaded!)).toEqual(sleep(state));
  });
  it("zamienia smołę ze starego zapisu na żywicę", () => {
    const store = memoryStore(), old = { ...newGame(7), inventory: [{ id: "tar", quantity: 3 }] };
    store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: old }));
    expect(loadGame(store)!.inventory).toEqual([{ id: "resin", quantity: 6 }]);
  });
  it("zamienia w starym zapisie liny na sznurki, a nici na włókna, także ponad wielkość stosu", () => {
    const store = memoryStore(), state = newGame(7), old = { ...state, inventory: [{ id: "rope", quantity: 5 }, { id: "thread", quantity: 4 }, { id: "fiber", quantity: 3 }], dropped: [{ itemId: "rope", quantity: 2, site: null, x: 1, y: 0, z: 1 }] };
    store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: old }));
    const loaded = loadGame(store)!;
    expect(loaded.inventory).toEqual([{ id: "twine", quantity: 15 }, { id: "fiber", quantity: 4 }, { id: "fiber", quantity: 3 }]);
    expect(loaded.dropped[0]).toMatchObject({ itemId: "twine", quantity: 6 });
  });
  it("zapis sprzed 0.5 traci stół projektowy, a reszta gry zostaje", () => {
    const store = memoryStore(), state = newGame(7), old = { ...state, buildings: [{ id: "drafting", zone: 0, x: 1, z: 1, turn: 0 }], mastered: ["knife", "drafting"] };
    store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: old }));
    expect(loadGame(store)).toEqual(state);
  });
  it("w zapisie sprzed 0.12 rzeczy na wyspie tubylców leżą na nowo, a reszta mapy zostaje", () => {
    const store = memoryStore(), { green: _green, ...old } = { ...newGame(7), gathered: { 0: [5], 17: [3], 19: [8], 43: [1] }, regrowing: [{ zone: 0, id: 5, day: 9 }, { zone: 19, id: 8, day: 9 }] };
    store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: old }));
    const loaded = loadGame(store)!;
    expect(loaded).toMatchObject({ green: true, gathered: { 0: [5] }, regrowing: [{ zone: 0, id: 5, day: 9 }] });
    expect(Object.keys(loaded.gathered)).toEqual(["0"]);
    const again = { ...loaded, gathered: { 19: [4] } };
    saveGame(store, again);
    expect(loadGame(store)!.gathered).toEqual({ 19: [4] });
  });
  it("wczytanie nie losuje pogody i nie dolewa wody (błąd 5)", () => {
    const store = memoryStore();
    saveGame(store, game({ weather: "rain", thirst: 40 }));
    for (let i = 0; i < 5; i++) {
      const loaded = loadGame(store)!;
      expect(loaded).toMatchObject({ weather: "rain", thirst: 40 });
      saveGame(store, loaded);
    }
  });
  it("nowa gra zaczyna od dnia 1 także po zamknięciu strony (błąd 1)", () => {
    const store = memoryStore();
    let current = game({ day: 9 });
    saveGame(store, current);
    current = startNewGame(store, 5);
    expect(loadGame(store)?.day).toBe(1);
    saveGame(store, current); // zapis przy zamykaniu strony
    expect(loadGame(store)?.day).toBe(1);
  });
  it.each(["won", "lost"] as const)("po zakończeniu gry (%s) zapis znika i nie wraca (błąd 1)", (status) => {
    const store = memoryStore();
    saveGame(store, game());
    saveGame(store, game({ status }));
    expect(loadGame(store)).toBeNull();
    expect(store.getItem(SAVE_KEY)).toBeNull();
  });
  const load = (version: number, state: unknown) => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, JSON.stringify({ version, state }));
    return loadGame(store);
  };
  const place = { zone: 0, x: 4, z: 1, turn: 1 };
  it("pojemniki i ładunek tratwy zapisują się w całości", () => {
    const chest = { kind: "chest" as const, zone: 0, x: 2, z: 3, turn: 1, level: 1 as const, items: [{ id: "wood" as const, quantity: 160 }] }, state = game({ stores: [chest], boats: [raftOf("big", { cargo: [{ id: "gold", quantity: 70 }] })] }), store = memoryStore();
    saveGame(store, state);
    expect(loadGame(store)).toEqual(state);
    for (const broken of [{ kind: "szafa" }, { items: [{ id: "wood", quantity: 161 }] }, { items: [{ id: "laser", quantity: 1 }] }, { items: [{ id: "wood", quantity: 0 }] }, { items: undefined }, { zone: 50 }]) expect(load(SAVE_VERSION, { ...state, stores: [{ ...chest, ...broken }] })).toBeNull();
    expect(load(SAVE_VERSION, { ...state, boats: [raftOf("small", { cargo: [{ id: "wood", quantity: 1 }] })] })).toBeNull();
  });
  it("można zapisać grę na pełnym morzu", () => {
    const store = memoryStore(), boats = [raftOf("small", { ...place, hull: 12.7 })], state = game({ sailing: 0, boats, position: { x: 900, z: -870 } });
    saveGame(store, state);
    expect(loadGame(store)).toEqual(state);
    saveGame(store, game({ sailing: 1, boats }));
    expect(loadGame(store)).toBeNull();
    // Niedokończoną tratwą nie da się być na morzu.
    saveGame(store, game({ sailing: 0, boats: [{ ...boats[0]!, built: ["deck:16"], hull: 10 }] }));
    expect(loadGame(store)).toBeNull();
  });
  it("dom z graczem na piętrze zapisuje się w całości", () => {
    const { plan } = templates[2]!, house = { place: { zone: 0, x: 4, z: 1.5, turn: 0.3 }, plan, built: piecesOf(plan).slice(0, 9).map(({ id }) => id) };
    const state = game({ houses: [house], position: { x: 5, z: 2, level: 1 } }), store = memoryStore();
    saveGame(store, state);
    expect(loadGame(store)).toEqual(state);
    for (const broken of [{ built: ["roof0:99"] }, { built: [house.built[0], house.built[0]] }, { plan: { ...plan, rooms: [[1], [2]] } }, { plan: { ...plan, stairs: null } }, { plan: { ...plan, edges: [{ x: "wall" }, {}] } }, { place: { zone: 50, x: 0, z: 0, turn: 0 } }]) {
      expect(load(SAVE_VERSION, { ...state, houses: [{ ...house, ...broken }] })).toBeNull();
    }
  });
  it("można zapisać grę pod wodą", () => {
    const boats = [raftOf("small", { ...place, hull: 30 })], dive = { wreck: 3, y: -8.25, breath: 12.4 };
    const state = game({ swimming: true, boats, dive, air: 31, gathered: { 203: [0, 2] }, position: { x: -4, z: -9 } }), store = memoryStore();
    saveGame(store, state);
    expect(loadGame(store)).toEqual(state);
    for (const broken of [{ ...state, swimming: false }, { ...state, dive: { ...dive, wreck: 99 } }, { ...state, position: null }, { ...state, air: 900 }]) {
      saveGame(store, broken as typeof state);
      expect(loadGame(store)).toBeNull();
    }
  });
  it("można zapisać grę w środku jaskini", () => {
    const store = memoryStore(), state = game({ site: 0, light: 33.5, gathered: { 100: [2, 5] } });
    saveGame(store, state);
    expect(loadGame(store)).toEqual(state);
    // Jaskinia z innego heksu to uszkodzony zapis.
    saveGame(store, game({ site: 1 }));
    expect(loadGame(store)).toBeNull();
  });
  it("obcy, stary albo uszkodzony zapis nie wywala gry", () => {
    const store = memoryStore();
    const good = JSON.parse(JSON.stringify(game())) as Record<string, unknown>;
    const broken: unknown[] = [
      null, 5, "tekst", [], {},
      { version: SAVE_VERSION },
      { version: SAVE_VERSION + 1, state: good },
      { version: SAVE_VERSION, state: { ...good, zone: everyZone.length } },
      { version: SAVE_VERSION, state: { ...good, minute: null } },
      { version: SAVE_VERSION, state: { ...good, health: null } },
      { version: SAVE_VERSION, state: { ...good, weather: "toString" } },
      { version: SAVE_VERSION, state: { ...good, inventory: [{ id: "laser", quantity: 1 }] } },
      { version: SAVE_VERSION, state: { ...good, boats: undefined } },
      { version: SAVE_VERSION, state: { ...good, boats: [{ id: "ponton", hull: 1, food: 0, zone: 0, x: 0, z: 0, turn: 0 }] } },
      ...[{ hull: 61 }, { built: ["deck:0"] }, { built: ["oar:16", "oar:16"] }, { food: -1 }, { zone: everyZone.length }, { plan: { ...raftTemplates.small.plan, tops: { 16: "armata" } } }, { plan: { deck: [1, 2], strong: [], tops: {} } }, { plan: { ...raftTemplates.small.plan, strong: [0] } }, { plan: null }].map((changes) => ({ version: SAVE_VERSION, state: { ...good, boats: [{ ...raftOf(), ...changes }] } })),
      { version: SAVE_VERSION, state: { ...good, position: { x: "1", z: 0 } } },
      { version: SAVE_VERSION, state: { ...good, buildings: [{ id: "zamek", zone: 0, x: 0, z: 0, turn: 0 }] } },
    ];
    for (const data of broken) {
      store.setItem(SAVE_KEY, JSON.stringify(data));
      expect(loadGame(store)).toBeNull();
    }
    store.setItem(SAVE_KEY, "{uszkodzony");
    expect(loadGame(store)).toBeNull();
  });
  it("brak miejsca lub dostępu do pamięci nie wywala gry", () => {
    const fail = () => { throw new Error("brak dostępu"); };
    const store: SaveStore = { getItem: fail, setItem: fail, removeItem: fail };
    expect(saveGame(store, game())).toBe(false);
    expect(loadGame(store)).toBeNull();
    expect(startNewGame(store, 1).day).toBe(1);
  });
});
