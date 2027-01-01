import { describe, expect, it } from "vitest";
import { consume, gather } from "../src/game/actions";
import { STAMINA } from "../src/game/data/balance";
import { newGame } from "../src/game/state";
import { passTime, takeTurn } from "../src/game/turn";
import { game } from "./helpers";

const tired = (more = {}) => game({ ...newGame(7), stamina: 20, minute: 600, inventory: [{ id: "coffee", quantity: 2 }], ...more });

describe("kawa", () => {
  it("od razu oddaje siły", () => {
    const after = consume(tired(), "coffee").state;
    expect(after.stamina).toBe(70);
    expect(after.coffee).toBe(360);
  });
  it("sprawia, że siły ubywają wolniej, i w końcu przestaje działać", () => {
    const run = (more: object) => takeTurn(tired({ stamina: 90, ...more }), {}, (turn) => passTime(turn, 10, "run")).state;
    expect(90 - run({ coffee: 100 }).stamina).toBeCloseTo((-STAMINA.perMinute.run * 10) / 2);
    expect(90 - run({}).stamina).toBeCloseTo(-STAMINA.perMinute.run * 10);
    expect(run({ coffee: 5 }).coffee).toBeUndefined();
  });
  it("ziarna zbiera się z krzewu i kiedyś wracają", () => {
    const turn = gather(game(newGame(7)), { id: 5, kind: "coffeeBush" });
    expect(turn.state.inventory.find(({ id }) => id === "greenCoffee")!.quantity).toBeGreaterThanOrEqual(3);
    expect(turn.state.regrowing.some(({ id }) => id === 5)).toBe(true);
  });
});

describe("krzewy kawy na mapie", () => {
  it("rosną na wzgórzach, a ziarna wiszą dokładnie na krzewie", async () => {
    const { createLand } = await import("../src/world/field");
    const { scatterField } = await import("../src/world/fieldItems");
    const { zones } = await import("../src/game/data/zones");
    const land = createLand(7), hills = zones.map((_, i) => i).filter((i) => zones[i]!.biome === "hills");
    let found = 0;
    for (const zone of hills) {
      const items = scatterField(land, zone), bushes = items.filter((o) => o.kind === "coffeePlant"), beans = items.filter((o) => o.kind === "coffeeBush");
      expect(beans.map(({ x, z }) => [x, z])).toEqual(bushes.map(({ x, z }) => [x, z]));
      expect(bushes.length).toBeLessThanOrEqual(2);
      found += bushes.length;
    }
    expect(found).toBeGreaterThanOrEqual(hills.length);
  });
});
