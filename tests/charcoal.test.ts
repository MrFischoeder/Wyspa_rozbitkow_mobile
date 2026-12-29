import { describe, expect, it } from "vitest";
import { lightPile, pileStage, rakePile } from "../src/game/charcoal";
import { pileOffer } from "../src/game/chores";
import { craft } from "../src/game/actions";
import { CHARCOAL, HEARTH } from "../src/game/data/balance";
import type { ItemId } from "../src/game/data/items";
import { recipes } from "../src/game/data/recipes";
import { loadGame, saveGame } from "../src/game/save";
import type { Building } from "../src/game/state";
import { countItem, passTime } from "../src/game/turn";
import { game, memoryStore, rejection } from "./helpers";

const slot = (id: ItemId, quantity = 1) => ({ id, quantity });
const pile = (smoulders?: number): Building => ({ id: "charcoalPile", zone: 0, x: 1, z: 0, turn: 0, ...(smoulders !== undefined && { smoulders }) });
const at = (one: Building, more = {}) => game({ position: { x: 0, z: 0 }, buildings: [one], ...more });

describe("mielerz", () => {
  it("z dużej ilości drewna wychodzi mniej węgla, który razem pali się co najmniej tak długo", () => {
    const { requirements, or = [] } = recipes.charcoalPile;
    for (const { leaf: _leaf, ...needs } of [requirements, ...or]) {
      const pieces = Object.values(needs).reduce((a, b) => a + b, 0), burns = Object.entries(needs).reduce((sum, [log, count]) => sum + HEARTH.logs[log as "stick"] * count, 0);
      expect(pieces).toBeGreaterThan(CHARCOAL.gives);
      expect(CHARCOAL.gives * HEARTH.logs.charcoal).toBeGreaterThan(burns);
    }
    expect(HEARTH.logs.charcoal).toBe(Math.max(...Object.values(HEARTH.logs)));
  });
  it("układa się go z kłód, gałęzi albo patyków", () => {
    for (const wood of [slot("wood", 6), slot("branch", 12), slot("stick", 30)]) {
      const { state } = craft(game({ position: { x: 0, z: 0 }, inventory: [wood, slot("leaf", 3)] }), "charcoalPile", { x: 1, z: 0, turn: 0 });
      expect(state.buildings.map(({ id }) => id)).toEqual(["charcoalPile"]);
      expect(state.inventory).toEqual([]);
    }
  });
  it("podpalony tli się sam przez kilka godzin, a potem daje węgiel i znika", () => {
    const laid = at(pile());
    expect(pileOffer(laid)).toMatchObject({ verb: "Podpal", chore: { what: "char" } });
    const lit = lightPile(laid, 0).state;
    expect([pileStage(lit.buildings[0]!), pileOffer(lit)]).toEqual(["smoulders", null]);
    expect(rejection(rakePile(lit, 0))).toBe("notHere");
    const turn = { state: structuredClone({ ...lit, hunger: 100, thirst: 100 }), events: [] as ReturnType<typeof lightPile>["events"] };
    passTime(turn, CHARCOAL.hours * 60 + 1);
    expect(turn.events).toContainEqual({ type: "potReady", itemId: "charcoal", near: true });
    expect(pileOffer(turn.state)).toMatchObject({ verb: "Rozgarnij", chore: { what: "rake" } });
    const done = rakePile(turn.state, 0).state;
    expect([countItem(done, "charcoal"), done.buildings]).toEqual([CHARCOAL.gives, []]);
  });
  it("czego nie zmieści plecak, leży pod nogami", () => {
    const full = at(pile(0), { inventory: Array.from({ length: 8 }, () => slot("axe")) }), { state } = rakePile(full, 0, { x: 0, y: 1, z: 0 });
    expect(state.dropped).toMatchObject([{ itemId: "charcoal", quantity: CHARCOAL.gives }]);
  });
  it("zapis pamięta, ile jeszcze się tli", () => {
    const store = memoryStore(), state = at(pile(90));
    saveGame(store, state);
    expect(loadGame(store)!.buildings[0]!.smoulders).toBe(90);
  });
});
