import { describe, expect, it } from "vitest";
import { zoneCenter } from "../src/game/data/zones";
import { coverAt, ladderAt } from "../src/game/joining";
import { cellAt, cellUnder, fromPlan, piecesOf, planProblem, STOREY, type Level } from "../src/game/plan";
import type { House, HousePlan, Position } from "../src/game/state";
import { setRoom, templates, toggleEdge, toggleRise } from "./fixtures";
import { createWalker } from "../src/world/walker";
import { worldOf } from "./world";

const [, , tall, tower] = templates.map(({ plan }) => plan) as [HousePlan, HousePlan, HousePlan, HousePlan];
const finished = (plan: HousePlan, place = { zone: 0, x: 0, z: 0, turn: 0 }): House => ({ place, plan, built: piecesOf(plan).map(({ id }) => id) });
describe("wieże i drabiny", () => {
  it("wieża ma trzy poziomy na jednym polu, a każda drabina stoi przy innej ścianie", () => {
    expect(tower.rooms.map((cells) => cells.length)).toEqual([1, 1, 1, 0]);
    expect(planProblem(tower)).toBeNull();
    expect(piecesOf(tower).filter(({ kind }) => kind === "roof")).toHaveLength(1);
    expect(piecesOf(tower).filter(({ kind }) => kind === "ladder")).toHaveLength(2);
    // Bez drabiny na górę nie ma jak wejść, a drzwi w jej ścianie ją usuwają.
    expect(planProblem({ ...tower, stairs: [tower.stairs[0], null, null, null] })).toBe("noStairs");
    expect(toggleEdge(tower, 0, "h2,2", "window").stairs[0]).toBeNull();
  });
  it("da się wejść aż na czwarty poziom, a schody mogą stać na każdym piętrze", () => {
    let plan = tall;
    for (let c = 1; c <= 3; c++) for (let r = 1; r <= 3; r++) for (const level of [0, 1, 2] as const) plan = setRoom(plan, level, cellAt(c, r), true);
    plan = toggleEdge(plan, 0, "h2,4", "door");
    expect(planProblem(plan)).toBe("noStairs");
    const cell = cellAt(2, 3), stepped = toggleRise(plan, 1, cell);
    expect(stepped.stairs[1]).toEqual({ cell, way: 1 });
    expect(planProblem(stepped)).toBeNull();
    const top = toggleRise(setRoom(tower, 3, cellAt(2, 2), true), 2, cellAt(2, 2), true);
    expect(top.stairs[2]).toBeNull();
    expect(planProblem(toggleRise(toggleEdge(setRoom(tower, 3, cellAt(2, 2), true), 2, "h2,2", "window"), 2, cellAt(2, 2), true))).toBeNull();
  });
  it("po drabinie wchodzi się przyciskiem, gdy stoi już podłoga nad nią", () => {
    const house = finished(tower), foot = fromPlan(house.place, { x: 0, z: -0.9 }), side: Position = { ...fromPlan(house.place, { x: 0.9, z: 0 }), level: 1 };
    expect(ladderAt(house, foot)).toMatchObject({ level: 1, up: true });
    expect(ladderAt(house, { ...foot, level: 1 })).toMatchObject({ level: 0, up: false });
    expect(ladderAt(house, side)).toMatchObject({ level: 2, up: true });
    expect(ladderAt(house, { x: 9, z: 0 })).toBeNull();
    expect(ladderAt({ ...house, built: house.built.filter((id) => id !== `floor1:${cellAt(2, 2)}`) }, foot)).toBeNull();
    expect(coverAt(house, 2, cellAt(2, 2))).toBe("closed");
    expect(coverAt({ ...house, built: house.built.filter((id) => !id.startsWith("door")) }, 2, cellAt(2, 2))).toBe("roofed");
  });
});

describe("chodzenie po wieży", () => {
  const { land: field, itemsOf } = worldOf(7), items = itemsOf(0), center = zoneCenter(0);
  const spotFor = (plan: HousePlan) => {
    const walker = createWalker(field, items);
    for (let x = center.x - 150; x < center.x + 150; x += 6) for (let z = center.z - 150; z < center.z + 150; z += 6) if (!walker.siteProblem(plan, { x, z, turn: 0.6 })) return { zone: 0, x, z, turn: 0.6 };
    throw new Error("Brak miejsca");
  };
  it("w wieży podłoga jest na każdym poziomie i z żadnego nie da się spaść", () => {
    const first = spotFor(tower), walker = createWalker(field, items), house = finished(tower, first);
    walker.setHouses([house]);
    const { base } = walker.homes()[0]!;
    for (const level of [0, 1, 2] as Level[]) for (let a = 0; a < 16; a++) {
      let p: Position = { x: first.x, z: first.z, ...(level && { level }) };
      expect(walker.footing(p)).toBeCloseTo(base + level * STOREY);
      // Na parterze są drzwi, więc tam sprawdzamy tylko wysokość.
      if (level === 0) continue;
      for (let i = 0; i < 80; i++) p = walker.step(p, { x: Math.sin(a * 0.4 + i / 30), z: Math.cos(a * 0.4 + i / 30) }, 0.05);
      expect(cellUnder(first, p)).toBe(cellAt(2, 2));
      expect(p.level).toBe(level);
    }
  });
});
