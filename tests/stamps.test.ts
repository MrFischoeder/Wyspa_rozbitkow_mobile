import { expect, test } from "vitest";
import { art, groundAt, islandStamps, stampAt, within } from "../src/ui/stamps";
import type { IslandOutline } from "../src/world/outline";

const square = (r: number) => [{ x: -r, z: -r }, { x: r, z: -r }, { x: r, z: r }, { x: -r, z: r }];
const island: IslandOutline = { coast: [square(600)], terrains: [{ biome: "jungle", areas: [square(300)] }], rivers: [] };

test("teren na mapie: plaża przy brzegu, dżungla w środku, dalej morze", () => {
  expect(within([square(10), square(4)], 0, 0)).toBe(false);
  expect(groundAt([island], 0, 0)).toBe("jungle");
  expect(groundAt([island], 450, 0)).toBe("beach");
  expect(groundAt([island], 900, 0)).toBe("sea");
});

test("stemple leżą zawsze w tym samym miejscu, na swoim terenie, i mają rysunki", () => {
  const stamps = islandStamps(island, 60);
  expect(stamps.length).toBeGreaterThan(20);
  expect(islandStamps(island, 60)).toEqual(stamps);
  for (const { name, x, z } of stamps) {
    expect(groundAt([island], x, z)).not.toBe("sea");
    if (name === "jungle") expect(groundAt([island], x, z)).toBe("jungle");
    expect(art(name)).toBeTruthy();
  }
  for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) {
    const one = stampAt([island], 60, i, j);
    if (one) expect(art(one.name)).toBeTruthy();
  }
});
