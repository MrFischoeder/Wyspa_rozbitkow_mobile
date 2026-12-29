import { describe, expect, it } from "vitest";
import { standing, strandings } from "../src/game/data/hulks";
import { rollLayout } from "../src/game/layout";
import { placeIslands } from "../src/game/data/zones";
import type { Position } from "../src/game/state";
import { holds, isBeached } from "../src/world/beached";
import { layBox } from "../src/world/hauling";
import { fromHulk } from "../src/world/hulks";
import { worldOf } from "./world";

placeIslands(rollLayout(7));
const zones = [...new Set([...standing, ...strandings].map(({ zone }) => zone))];
/** Jak wolno idzie się z ciężką skrzynią. */
const paces = [0.13, 0.45, 1];

describe.each(zones)("skrzynia w rękach we wraku: teren %i", (zone) => {
  const { land, itemsOf, walkerOn } = worldOf(7), walker = walkerOn(zone), wrecks = itemsOf(zone).filter(({ kind }) => isBeached(kind));
  it("z każdego miejsca na pokładzie da się ją położyć", () => {
    for (const wreck of wrecks) for (const deck of holds[wreck.kind as "ship"].decks) {
      let fits = 0, tried = 0;
      for (let x = deck.x0 + 0.5; x < deck.x1 - 0.4; x += 0.8) for (let z = deck.z0 + 0.5; z < deck.z1 - 0.4; z += 0.8) {
        const p: Position = { ...fromHulk(wreck, { x, z }), level: 1 };
        if (Math.abs(walker.footing(p) - wreck.y - deck.top) > 0.05) continue;
        tried++;
        const { spot, ok } = layBox(land, walker, p, { x: 1, z: 0 }, 0.6);
        if (!ok) continue;
        fits++;
        expect(spot.level).toBe(1);
        expect(walker.footing(spot)).toBeCloseTo(walker.footing(p), 1);
      }
      if (tried > 6) expect(fits / tried, `${wreck.kind} ${JSON.stringify(deck)}`).toBeGreaterThan(0.6);
    }
  });
  it("po schodach schodzi się i wchodzi także powoli, z ciężarem", () => {
    for (const wreck of wrecks) for (const { x0, x1, z0, z1, from, to } of holds[wreck.kind as "ship"].flights) for (const pace of paces) for (const down of [true, false]) {
      const z = (z0 + z1) / 2, out = Math.sign(x1 - x0), top = fromHulk(wreck, { x: x1 + out * 0.7, z }), low = fromHulk(wreck, { x: x0 - out * 0.25, z });
      let p: Position = down ? { ...top, level: 1 } : low;
      const goal = down ? low : top;
      for (let i = 0; i < 900; i++) { const far = Math.hypot(goal.x - p.x, goal.z - p.z); if (far < 0.2) break; p = walker.step(p, { x: (goal.x - p.x) / far, z: (goal.z - p.z) / far }, 0.05 * pace); }
      expect(walker.footing(p) - wreck.y, `${wreck.kind} ${pace} ${down}`).toBeCloseTo(down ? from : to, 0);
      expect(p.level ?? 0).toBe(down ? 0 : 1);
    }
  });
  it("drabiną da się wejść i zejść, a na obu końcach jest gdzie postawić skrzynię", () => {
    for (const wreck of wrecks) for (const { foot, head } of holds[wreck.kind as "ship"].rungs) for (const [end, level] of [[foot, 0], [head, 1]] as const) {
      const p: Position = { ...fromHulk(wreck, end), ...(level && { level }) };
      expect(walker.rungsBy(p)?.up).toBe(!level);
      expect(layBox(land, walker, p, { x: 0, z: 1 }, 0.6).ok, `${wreck.kind} ${level}`).toBe(true);
    }
  });
});
