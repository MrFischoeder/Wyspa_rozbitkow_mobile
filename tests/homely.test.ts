import { describe, expect, it } from "vitest";
import { placeIslands, zones } from "../src/game/data/zones";
import { rollLayout } from "../src/game/layout";
import { newGame } from "../src/game/state";
import { createLand } from "../src/world/field";
import { isAway, scatterField } from "../src/world/fieldItems";

describe("rzadkie surowce na głównej wyspie", () => {
  it("leżą na niej w nowych światach, a dawne zostają bez zmian", { timeout: 200_000 }, () => {
    expect(newGame(7).homely).toBe(true);
    const kindsOn = (homely: boolean) => {
      placeIslands(rollLayout(7, true, true, true, true, true, true, homely));
      const land = createLand(7);
      return zones.flatMap(({ island }, zone) => (island === 0 ? scatterField(land, zone).map(({ id, kind }) => `${id}:${kind}`) : []));
    };
    const old = kindsOn(false), now = kindsOn(true);
    for (const kind of ["clayPit", "oreVein", "obsidianRock", "agavePlant", "mahogany", "rubberTree", "sailRoll"] as const) {
      expect(isAway(kind)).toBe(true);
      expect(now.filter((one) => one.endsWith(`:${kind}`)).length, kind).toBeGreaterThan(0);
    }
    // Nowe rzeczy są dopisane na końcu, więc dawne numery się nie zmieniają.
    expect(old.filter((one) => !now.includes(one))).toEqual([]);
    placeIslands(null);
  });
});
