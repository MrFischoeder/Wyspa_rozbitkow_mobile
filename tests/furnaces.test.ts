import { describe, expect, it } from "vitest";
import { craft, wait } from "../src/game/actions";
import { atWindow, madeAt, ownedNow } from "../src/game/crafting";
import { HEARTH } from "../src/game/data/balance";
import type { ItemId } from "../src/game/data/items";
import { recipes, type BuildingId, type RecipeId } from "../src/game/data/recipes";
import { feedHearth, isCold, lightHearth } from "../src/game/fire";
import { inSlots, slotFor, slotMinutes, slotProblem } from "../src/game/furnace";
import { tendPot } from "../src/game/kettle";
import { breakDown, foldUp } from "../src/game/moving";
import { loadGame, saveGame } from "../src/game/save";
import type { GameState } from "../src/game/state";
import { countItem } from "../src/game/turn";
import { eventsOf, game, memoryStore, nearby, rejection, tools } from "./helpers";

const slot = (id: ItemId, quantity = 1) => ({ id, quantity });
const furnaces = ["kiln", "oven", "forge"] as const;
const cold = (id: BuildingId, more = {}) => ({ ...nearby(id), cold: true as const, fuel: 0, ...more });
const at = (id: BuildingId, inventory: GameState["inventory"], more = {}) => game({ inventory, buildings: [id === "dryer" ? nearby(id) : cold(id, more)] });
const start = (state: GameState, dish: RecipeId, times = 1) => tendPot(state, 0, { do: "cook", dish, times });
const serve = (state: GameState) => tendPot(state, 0, { do: "serve" });
const has = (state: GameState, ...ids: ItemId[]) => ids.map((id) => countItem(state, id));

describe("okienka pieca, kuźni i suszarni", () => {
  it("nowy piec stoi pusty i zimny", () => {
    for (const id of furnaces) {
      const needs = Object.entries(recipes[id].requirements).map(([item, count]) => slot(item as ItemId, count));
      expect(craft(game({ inventory: [...tools, slot("shovel"), slot("wrench"), ...needs] }), id).state.buildings[0]).toMatchObject({ id, cold: true, fuel: 0 });
    }
  });
  it("jedno dotknięcie wkłada opał i materiał, rozpala piec, a gotowe czeka w środku", () => {
    const begun = start(at("kiln", [slot("clay", 5), slot("stick", 3)]), "brick"), kiln = begun.state.buildings[0]!;
    expect(rejection(begun)).toBeUndefined();
    expect([isCold(kiln), kiln.pot?.dish, kiln.pot?.inside, has(begun.state, "clay", "stick", "brick")]).toEqual([false, { id: "brick", count: 2 }, [{ id: "clay", quantity: 2 }], [3, 2, 0]]);
    expect([ownedNow(begun.state, "clay"), ownedNow(begun.state, "stick")]).toEqual([3, 2]);
    const store = memoryStore();
    saveGame(store, begun.state);
    expect(loadGame(store)?.buildings).toEqual(begun.state.buildings);
    expect(rejection(start(begun.state, "brick"))).toBe("slotBusy");
    expect(rejection(serve(begun.state))).toBe("slotBusy");
    const done = wait(begun.state, recipes.brick.work + 1);
    expect(eventsOf(done, "potReady")).toHaveLength(1);
    const out = serve(done.state);
    expect(eventsOf(out, "itemCrafted")[0]).toMatchObject({ itemId: "brick", quantity: 2 });
    expect([has(out.state, "brick"), out.state.buildings[0]!.pot]).toEqual([[2], undefined]);
  });
  it("wystarczą dwie rzeczy: opał i to, co ma się przetopić, wykuć albo uwędzić", () => {
    for (const [station, id, stuff] of [["kiln", "metal", slot("scrap", 2)], ["forge", "pliers", slot("metal", 2)], ["oven", "smokedMeat", slot("meat", 2)], ["oven", "smokedFish", slot("fish")]] as const) {
      for (const log of ["stick", "charcoal"] as const) expect(rejection(start(at(station, [stuff, slot(log, 2)]), id)), `${id} ${log}`).toBeUndefined();
      expect(rejection(start(at(station, [stuff]), id)), id).toBe("needsFuel");
      expect(rejection(start(at(station, [slot("stick", 5)]), id)), id).toBe("missingMaterials");
    }
    // Suszarni wystarczy wiatr.
    const dry = start(at("dryer", [slot("banana", 2)]), "driedFruit");
    expect(has(serve(wait(dry.state, 30).state).state, "driedFruit")).toEqual([2]);
  });
  it("żadna receptura z okienek nie chce narzędzi ani patyków na opał", () => {
    const all = (Object.keys(recipes) as RecipeId[]).filter(inSlots);
    expect(all.length).toBeGreaterThan(15);
    for (const id of all) expect(recipes[id].tools ?? [], id).toEqual([]);
    for (const id of madeAt("kiln").concat(madeAt("oven"))) expect(recipes[id].requirements.stick, id).toBeUndefined();
  });
  it("patyk na trzonek nie spłonie, a metalowe narzędzie wychodzi metalowe", () => {
    const one = [slot("metal", 2), slot("stick", 1)];
    expect(slotProblem(at("forge", one), at("forge", one).buildings[0]!, "metalAxe")).toBe("needsFuel");
    const { state } = start(at("forge", [slot("metal", 2), slot("stick", 3)]), "metalAxe"), axe = serve(wait(state, 60).state).state.inventory.find(({ id }) => id === "axe")!;
    expect([axe.make, axe.wear]).toEqual(["metal", -200]);
  });
  it("kilka sztuk naraz idzie szybciej, a poprzednia robota sama wraca do plecaka", () => {
    expect(slotMinutes(200, 10)).toBeLessThan(200 / 2);
    const { state } = start(at("kiln", [slot("clay", 20), slot("stick", 9)]), "brick", 4), next = start(wait(state, 60).state, "jar");
    expect([rejection(next), countItem(next.state, "brick"), next.state.buildings[0]!.pot?.dish?.id]).toEqual([undefined, 8, "jar"]);
  });
  it("gdy opał się skończy, robota czeka, a po dołożeniu rusza dalej", () => {
    const { state } = start(at("forge", [slot("metal", 10), slot("hide", 1), slot("twine", 6), slot("sheet", 3), slot("stick", 1)]), "plateArmor"), out = wait(state, 65);
    expect([out.state.buildings[0]!.cold, eventsOf(out, "fireOut").length, out.state.buildings[0]!.pot!.left! > 0]).toEqual([true, 1, true]);
    const fed = feedHearth({ ...out.state, inventory: [slot("stick", 2)] }, 0, "stick").state;
    expect(isCold(fed.buildings[0]!)).toBe(false);
    expect(eventsOf(wait(fed, 30), "potReady")).toHaveLength(1);
  });
  it("pusty piec przygasa sam i nie marnuje opału", () => {
    const idle = wait(game({ buildings: [{ ...nearby("kiln"), fuel: 300 }] }), 200);
    expect([idle.state.buildings[0]!.cold, idle.state.buildings[0]!.fuel, eventsOf(idle, "fireOut")]).toEqual([true, 300, []]);
  });
  it("suszarni z robotą w środku nie da się rozebrać, ale można ją przenieść", () => {
    const { state: started } = start(at("dryer", [slot("banana", 2), slot("hammer")]), "driedFruit"), state = { ...started, hand: "hammer" as const };
    expect(rejection(breakDown(state, 0))).toBe("storeNotEmpty");
    expect(rejection(foldUp(state, 0))).toBeUndefined();
  });
  it("wybiera najbliższy wolny piec, a w oknie jest wszystko, co się przy nim robi", () => {
    const busy = { ...cold("kiln"), pot: { inside: [], dish: { id: "jar" as const, count: 3 }, left: 5 } };
    expect(slotFor(game({ buildings: [busy, { ...cold("kiln"), x: 2 }] }), "brick")).toBe(1);
    expect(slotFor(game(), "brick")).toBe(-1);
    const stations = [...new Set((Object.keys(recipes) as RecipeId[]).filter(atWindow).map((id) => recipes[id].station!))] as BuildingId[];
    for (const id of [...furnaces, "workshop", "loom", "tailor", "dryer"] as const) expect(stations).toContain(id);
    for (const id of ["campfire", "fireRing", "spit", "tripod", "kitchen"] as const) expect(madeAt(id)).toEqual([]);
    expect(madeAt("kiln")).toEqual(expect.arrayContaining(["brick", "pot", "jar", "metal"]));
  });
  it("puste ognisko samo bierze patyki, gdy gracz je rozpala", () => {
    const { state } = lightHearth(game({ inventory: [slot("stick", 5)], buildings: [cold("campfire")] }), 0);
    expect([isCold(state.buildings[0]!), state.buildings[0]!.fuel, countItem(state, "stick")]).toEqual([false, HEARTH.logs.stick * 2, 3]);
  });
});
