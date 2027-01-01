import { describe, expect, it } from "vitest";
import { nibble } from "../src/game/actions";
import { PIRANHA } from "../src/game/data/hazards";
import { createBites, PIRANHAS, shoalsOf } from "../src/world/piranhas";
import { game, rejection, seeds } from "./helpers";

describe("piranie", () => {
  const bends = Array.from({ length: 20 }, (_, i) => ({ x: i * 20, z: 0, level: 1, half: 3, slope: 1, lift: 1, along: i * 20 }));
  it("ławice są na rzece, ale nie przy plaży, na której zaczyna się gra", () => {
    const shoals = shoalsOf([{ island: 0, bends }]);
    expect(shoals).toHaveLength(PIRANHAS.along.length);
    expect(shoalsOf([{ island: 0, bends }], shoals[0])).toHaveLength(shoals.length - 1);
  });
  it("gryzą tylko brodzącego obok, co chwilę", () => {
    const shoals = [{ x: 0, z: 0, level: 0 }], bites = createBites(), count = (x: number, wading: boolean) => Array.from({ length: 100 }, () => bites(0.1, shoals, { x, z: 0 }, wading)).filter(Boolean).length;
    expect(count(0, false)).toBe(0);
    expect(count(PIRANHAS.reach + 1, true)).toBe(0);
    const bitten = count(1, true);
    expect(bitten).toBeGreaterThan(5);
    expect(bitten).toBeLessThan(10);
  });
  it("ugryzienie rani w swoich granicach, a na tratwie nie sięga", () => {
    for (const rng of seeds(50)) {
      const wound = 100 - nibble(game({ rng })).state.health;
      expect(wound).toBeGreaterThanOrEqual(Math.round(PIRANHA.minDamage * 1.2));
      expect(wound).toBeLessThanOrEqual(Math.round(PIRANHA.maxDamage * 1.2));
    }
    expect(rejection(nibble(game({ sailing: 0 })))).toBe("notHere");
  });
});
