import { describe, expect, it } from "vitest";
import { wrecks } from "../src/game/data/wrecks";
import { createDiver, createUnderwater, type Point3 } from "../src/world/underwater";
import { isNode } from "../src/world/walker";

const santaRosa = wrecks.findIndex((one) => one.kind === "galleon");

describe("galeon „Santa Rosa”", () => {
  const sea = createUnderwater(7, santaRosa), diver = createDiver(sea), { x: cx, z: cz } = sea.center, floor = -sea.depth + 2;
  /** Płynie w jedną stronę przez kilka sekund. */
  const swim = (from: Point3, x: number, z: number, seconds = 6) => { let at = from; for (let i = 0; i < seconds * 20; i++) at = diver.step(at, { x, z }, 0, 0.05, false); return at; };

  it("wpływa się do środka przez dziurę w burcie od strony łodzi", () => {
    const outside = { x: cx - 2, y: floor + 2, z: cz + 9 }, inside = swim(outside, 0, -1);
    expect(inside.z).toBeLessThan(cz + 1);
    expect(inside.z).toBeGreaterThan(cz - 4);
  });

  it("obok dziury burta zatrzymuje nurka", () => {
    for (const x of [-7.5, 3]) expect(swim({ x: cx + x, y: floor + 2, z: cz + 9 }, 0, -1).z, `x ${x}`).toBeGreaterThan(cz + 3.5);
  });

  it("do każdego łupu w środku da się dopłynąć", () => {
    const items = sea.items.filter(isNode).filter((o) => Math.abs(o.y - floor) < 0.1);
    expect(items.length).toBe(7);
    for (const item of items) {
      const p = { x: item.x, y: floor + 1, z: item.z };
      expect(diver.nearest(p)?.id, `${item.kind}`).toBeDefined();
      // Miejsce przy rzeczy nie leży w ścianie.
      expect(sea.solid(p.x, p.y, p.z), `${item.kind}`).toBe(false);
    }
  });
});
