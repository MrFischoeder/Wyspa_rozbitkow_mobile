import { expect, test } from "vitest";
import { PACE, createPace } from "../src/world/pace";

const play = (pace: ReturnType<typeof createPace>, fps: number, seconds: number) => { let ratio = 0; for (let i = 0; i < fps * seconds; i++) ratio = pace.next(1 / fps); return ratio; };

test("płynna gra zostaje w pełnej ostrości, a zwykły monitor nigdy jej nie zmienia", () => {
  expect(play(createPace(3), 60, 60)).toBe(PACE.most);
  expect(play(createPace(1), 10, 60)).toBe(1);
});
test("na wolnym telefonie ostrość spada, ale nie poniżej granicy, a potem wraca", () => {
  const pace = createPace(3);
  expect(play(pace, 20, 3)).toBeCloseTo(PACE.most - PACE.step);
  expect(play(pace, 20, 60)).toBe(PACE.least);
  expect(play(pace, 40, 60)).toBe(PACE.least);
  expect(play(pace, 60, 120)).toBe(PACE.most);
});
test("przerwa w grze to nie wolny telefon", () => {
  const pace = createPace(3);
  for (let i = 0; i < 50; i++) expect(pace.next(2)).toBe(PACE.most);
});
test("ostrość nie faluje bez końca", () => {
  const pace = createPace(3);
  let changes = 0, last = PACE.most as number;
  for (let round = 0; round < 40; round++) for (const fps of [20, 60]) { const now = play(pace, fps, 30); if (now !== last) changes++; last = now; }
  expect(changes).toBeLessThanOrEqual(6);
  expect(last).toBeLessThan(PACE.most);
});
