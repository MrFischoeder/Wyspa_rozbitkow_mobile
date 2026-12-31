import { describe, expect, it } from "vitest";
import { overlaps, snap, squareTurn, type Rect } from "../src/world/furnish";

const chest = (x: number, z: number, turn = 0): Rect => ({ x, z, turn, w: 1.08, d: 0.72 });

describe("ustawianie mebli", () => {
  it("obraca pod kątem prostym do ściany, a przycisk dokłada ćwierć obrotu", () => {
    expect(squareTurn(0.5, 0.4)).toBeCloseTo(0.4);
    expect(squareTurn(1.9, 0.4)).toBeCloseTo(0.4 + Math.PI / 2);
    expect(squareTurn(0.5, 0.4, 1)).toBeCloseTo(0.4 + Math.PI / 2);
  });
  it("dosuwa bokiem do sąsiada i równa z nim", () => {
    const spot = snap(chest(1.35, 0.2), [chest(0, 0)], []);
    expect(spot.x).toBeCloseTo(1.11);
    expect(spot.z).toBeCloseTo(0);
  });
  it("dosuwa do ściany, także pod obrotem", () => {
    const turn = 0.7, along = { x: Math.cos(turn), z: -Math.sin(turn) }, into = { x: Math.sin(turn), z: Math.cos(turn) };
    const at = (u: number, v: number) => ({ x: along.x * u + into.x * v, z: along.z * u + into.z * v });
    const spot = snap(chest(at(0, 0.7).x, at(0, 0.7).z, turn), [], [[at(-3, 0), at(3, 0)]]);
    expect(spot.x).toBeCloseTo(at(0, 0.49).x);
    expect(spot.z).toBeCloseTo(at(0, 0.49).z);
  });
  it("stojące bok w bok nie zachodzą na siebie, a nasunięte tak", () => {
    expect(overlaps(chest(0, 0), chest(1.11, 0))).toBe(false);
    expect(overlaps(chest(0, 0), chest(0.9, 0))).toBe(true);
    expect(overlaps(chest(0, 0), chest(0, 0.95, Math.PI / 2))).toBe(false);
  });
});
