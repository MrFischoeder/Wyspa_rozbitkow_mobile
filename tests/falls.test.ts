import { afterAll, describe, expect, it } from "vitest";
import { drink } from "../src/game/actions";
import { placeIslands } from "../src/game/data/zones";
import { rollLayout } from "../src/game/layout";
import { atSource, createLand, WADE_DEPTH, type Land } from "../src/world/field";
import { createWalker, WALK_SPEED } from "../src/world/walker";
import { game, rejection } from "./helpers";

/** Czy da się dojść pieszo od miejsca startu w pobliże punktu: po kratkach co 3 m, jak chodzi postać. */
function reaches(land: Land, to: { x: number; z: number }): boolean {
  const step = 3.2, seen = new Set<string>(), queue = [{ x: land.start.x, z: land.start.z }], walker = createWalker(land, []);
  const score = (p: { x: number; z: number }) => Math.hypot(p.x - to.x, p.z - to.z);
  for (let n = 0; queue.length && n < 200_000; n++) {
    let best = 0;
    for (let i = 1; i < queue.length; i++) if (score(queue[i]!) < score(queue[best]!)) best = i;
    const at = queue.splice(best, 1)[0]!;
    if (score(at) < 5) return true;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const next = { x: at.x + dx * step, z: at.z + dz * step }, key = `${Math.round(next.x / step)},${Math.round(next.z / step)}`;
      if (seen.has(key) || land.shoreAt(next.x, next.z) < 2) continue;
      // Ten sam krok, którym chodzi postać: nie wejdzie na ścianę i nie skoczy z progu.
      const got = walker.step(at, { x: dx, z: dz }, step / WALK_SPEED);
      if (Math.hypot(got.x - next.x, got.z - next.z) > 1.6) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return false;
}

describe("wodospad i źródło", () => {
  afterAll(() => placeIslands(null));

  it("w każdym świecie rzeka dużej wyspy ma wysoki próg i płytkie oczko u źródła", () => {
    for (const seed of [1, 7, 17, 19, 39, 42, 60]) {
      placeIslands(rollLayout(seed));
      const land = createLand(seed), river = land.rivers.find(({ island }) => island === 0)!, { fall, bends } = river, spring = bends[0]!;
      expect(fall!.top - fall!.bottom, `świat ${seed}`).toBeGreaterThanOrEqual(8.9);
      expect(spring.level - land.heightAt(spring.x, spring.z), `świat ${seed}`).toBeLessThan(-WADE_DEPTH + 0.3);
      expect(land.inRiver(spring.x, spring.z)).toBe(true);
      expect(atSource(land, spring)).toBe(true);
      expect(atSource(land, bends.at(-1)!)).toBe(false);
    }
  });

  it("do źródła da się dojść pieszo z plaży, na której zaczyna się gra", () => {
    for (const seed of [1, 7, 39]) {
      placeIslands(rollLayout(seed));
      const land = createLand(seed);
      expect(reaches(land, land.rivers.find(({ island }) => island === 0)!.bends[0]!), `świat ${seed}`).toBe(true);
    }
  }, 120_000);

  it("u źródła pije się także tam, gdzie heks nie ma jeziora", () => {
    const dry = { ...game(), zone: 0, thirst: 20 };
    expect(rejection(drink(dry))).toBe("noFreshWater");
    expect(drink(dry, true).state.thirst).toBeGreaterThan(20);
  });
});
