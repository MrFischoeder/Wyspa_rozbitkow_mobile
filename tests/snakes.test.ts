import { describe, expect, it } from "vitest";
import { creatures, SNAKES, type CreatureId } from "../src/game/data/creatures";
import { hitCreature } from "../src/game/fight";
import type { Position } from "../src/game/state";
import { createHerd, spawnLand, type Animal, type Herd, type Surroundings } from "../src/world/creatures";
import { HANGS, isSnake } from "../src/world/snakes";
import { game } from "./helpers";
import { worldOf } from "./world";

const { land, walkerOn } = worldOf(7), walker = walkerOn(1);
const dry = (p: { x: number; z: number }) => land.heightAt(p.x, p.z) > 0.2, spawns = spawnLand(land, 1), all = spawns.filter(({ kind }) => isSnake(kind));
const near = (player: Position, more: Partial<Surroundings> = {}): Surroundings => ({ player, prey: true, isSafe: () => false, caution: 1, ...more });
const meet = (kind: CreatureId, seed = 1) => { const spawn = all.find((one) => one.kind === kind)!, herd = createHerd(walker, dry, seed, [spawn]); return { spawn, herd, one: () => herd.near()[0]! }; };
const run = (herd: Herd, seconds: number, look: () => Surroundings, each?: () => void) => { let bites = 0; for (let t = 0; t < seconds; t += 0.05) { bites += herd.update(0.05, look()).length; each?.(); } return bites; };
const off = (one: Animal, away: number, angle = 0): Position => ({ x: one.x + Math.sin(angle) * away, z: one.z + Math.cos(angle) * away });
const gap = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z);

describe("węże", () => {
  it("w dżungli leżą i zwisają z drzew, a na plaży startowej nie ma żadnego", () => {
    for (const [kind, most] of [["snake", 9], ["treeSnake", 6]] as const) { const count = all.filter((one) => one.kind === kind).length; expect(count).toBeGreaterThan(most / 2); expect(count).toBeLessThanOrEqual(most); }
    expect(spawnLand(land, 0).some(({ kind }) => isSnake(kind))).toBe(false);
  });
  it("same przenoszą się z miejsca na miejsce", () => {
    const { herd, one, spawn } = meet("snake"), far = { x: spawn.x + 40, z: spawn.z };
    let furthest = 0;
    run(herd, 90, () => near(far), () => { furthest = Math.max(furthest, gap(one(), spawn)); });
    expect(furthest).toBeGreaterThan(3);
  });
  it("wąż najpierw syczy, a kąsa dopiero tego, kto zostaje w zasięgu", () => {
    const { herd, one } = meet("snake");
    run(herd, 0.05, () => near({ x: all[0]!.x, z: all[0]!.z }));
    const { herd: calm, one: other, spawn } = meet("snake"), player = off(spawn as unknown as Animal, 1.3);
    void herd; void one;
    expect(run(calm, 1, () => near(player))).toBe(0);
    expect(other().mood).toBe("alert");
    expect(run(calm, 2.5, () => near(player))).toBe(1);
    // Po ukąszeniu odpełza, a nie kąsa bez końca.
    expect(run(calm, 4, () => near(player))).toBe(0);
    expect(gap(other(), player)).toBeGreaterThan(5);
  });
  it("kto się cofnie albo odskoczy przed zamachem, tego nie dosięgnie", () => {
    const { herd, one, spawn } = meet("snake");
    let player = off(spawn as unknown as Animal, 1.3);
    const bites = run(herd, 5, () => near(player), () => { if (one().mood === "lunge") player = off(one(), 3.4); });
    expect(bites).toBe(0);
    const { herd: second, one: left, spawn: at } = meet("snake");
    player = off(at as unknown as Animal, 1.5);
    run(second, 1, () => near(player));
    player = off(left(), 7);
    expect(run(second, 6, () => near(player))).toBe(0);
    expect(left().mood).toBe("calm");
  });
  for (const kind of ["snake", "viper", "treeSnake"] as const) it(`${kind}: trafiony i niezabity odpełza i zostaje w nowym miejscu`, () => {
    const { herd, one, spawn } = meet(kind);
    const thrower = { x: spawn.x + 9, z: spawn.z };
    run(herd, 0.5, () => near(thrower));
    const from = { x: one().x, z: one().z };
    herd.stagger(one(), thrower);
    expect(one().mood).toBe("flee");
    expect(run(herd, SNAKES.flee + 1.5, () => near(thrower))).toBe(0);
    expect(gap(one(), from)).toBeGreaterThan(5);
    expect(one().lift).toBe(0);
    const home = { x: one().x, z: one().z };
    // Nawet po powrocie gracza z daleka jest tam, dokąd uciekł.
    run(herd, 1, () => near({ x: home.x + 300, z: home.z }));
    expect(herd.near()).toHaveLength(0);
    run(herd, 0.5, () => near({ x: home.x + 30, z: home.z }));
    expect(gap(one(), home)).toBeLessThan(1.5);
  });
  it("rzecz, która upadnie tuż obok, też go płoszy", () => {
    const { herd, one, spawn } = meet("snake"), far = { x: spawn.x + 12, z: spawn.z };
    run(herd, 0.3, () => near(far));
    herd.noise({ x: spawn.x + 1, z: spawn.z });
    expect(one().mood).toBe("flee");
  });
  it("zwisający z drzewa ma drzewo tuż obok, a trafiony spada", () => {
    const { herd, one, spawn } = meet("treeSnake"), far = { x: spawn.x + 25, z: spawn.z };
    run(herd, 0.3, () => near(far));
    expect(one().lift).toBe(HANGS);
    expect(walker.treesBy(one(), 2).length).toBeGreaterThan(0);
    herd.stagger(one(), far);
    run(herd, 0.6, () => near(far));
    expect(one().lift).toBe(0);
  });
  it("da się go zabić i nie jest przy tym groźniejszy od dzika", () => {
    for (const kind of ["snake", "treeSnake", "viper"] as const) {
      expect(creatures[kind].threat!.maxDamage).toBeLessThanOrEqual(14);
      let state = game({ zone: 1 }), blows = 0;
      while (!state.hunted[1]?.some(({ hurt }) => hurt >= creatures[kind].threat!.health) && blows++ < 12) state = hitCreature(state, { id: 3, kind, zone: 1 }).state;
      expect(blows).toBeLessThan(12);
    }
  });
});
