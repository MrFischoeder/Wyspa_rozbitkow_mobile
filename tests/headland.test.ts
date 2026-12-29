import { beforeAll, describe, expect, it } from "vitest";
import { items } from "../src/game/data/items";
import { zones } from "../src/game/data/zones";
import { rollLayout } from "../src/game/layout";
import { placeIslands } from "../src/game/data/zones";
import { createLand, type Land } from "../src/world/field";
import { scatterField } from "../src/world/fieldItems";
import { buries, HEADLAND } from "../src/world/headland";
import { createSeaLife } from "../src/world/seaLife";
import { createTuna, TUNA } from "../src/world/tuna";
import { createWalker, isLoot, WALK_SPEED } from "../src/world/walker";

let land: Land, plain: Land;
beforeAll(() => {
  placeIslands(rollLayout(7, true, true, true, true, false)); plain = createLand(7);
  placeIslands(rollLayout(7)); land = createLand(7);
});

describe("skaliste cyple", () => {
  it("nie ma ich tam, gdzie leżą statki, a jeden niedaleko startu, i wychodzą daleko w morze", () => {
    expect(plain.capes).toEqual([]);
    expect(land.capes.length).toBeGreaterThan(12);
    expect(new Set(land.capes.map(({ zone }) => zones[zone]!.island)).size).toBeGreaterThan(6);
    const home = land.capes.find(({ zone }) => zone === 0)!;
    expect(Math.hypot(home.x - land.start.x, home.z - land.start.z)).toBeLessThan(260);
    for (const { x, z, way } of land.capes) {
      const tip = { x: x + way.x * (HEADLAND.long - 4), z: z + way.z * (HEADLAND.long - 4) };
      expect(land.dry.shoreAt(tip.x, tip.z)).toBeLessThan(-12);
      expect([-3, 0, 3].some((s) => land.heightAt(tip.x - way.z * s, tip.z + way.x * s) > 0.6)).toBe(true);
    }
  });

  it("nie zabierają łupów ani statków, a reszta rzeczy zachowuje numery", () => {
    for (const { zone } of land.capes) {
      placeIslands(rollLayout(7, true, true, true, true, false)); const before = scatterField(plain, zone);
      placeIslands(rollLayout(7)); const after = new Map(scatterField(land, zone).map((o) => [o.id, o]));
      const lost = before.filter((o) => !after.has(o.id));
      expect(lost.filter((o) => (isLoot(o) && !["stone", "stickPile", "boulder", "palm", "tree", "mangrove", "acacia", "copal", "mahogany", "deadTree", "coconut"].includes(o.kind)) || ["ship", "freighter", "container", "plane", "hull", "wreck", "spire"].includes(o.kind)).map((o) => `${zone} ${o.kind}`)).toEqual([]);
      for (const o of before) if (after.has(o.id)) expect(after.get(o.id)!.kind).toBe(o.kind);
    }
  }, 60_000);

  it("da się wejść na sam koniec i dojść do małży", () => {
    for (const { x, z, way, zone } of land.capes) {
      const things = scatterField(land, zone), beds = things.filter(({ kind }) => kind === "musselBed"), walker = createWalker(land, things);
      expect(beds.length).toBeGreaterThanOrEqual(4);
      // Zalewamy krokami wszystko, co jest dostępne z plaży.
      const step = 1, key = (i: number, j: number) => `${i},${j}`, seen = new Set([key(0, 0)]), from = { x: x - way.x * 12, z: z - way.z * 12 }, queue: [number, number][] = [[0, 0]];
      for (let q = queue.shift(); q; q = queue.shift()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const [i, j] = [q[0] + a, q[1] + b], p = { x: from.x + q[0] * step, z: from.z + q[1] * step };
        if (Math.hypot(i, j) > 62 || seen.has(key(i, j))) continue;
        const to = walker.step(p, { x: a, z: b }, step / WALK_SPEED);
        if (Math.hypot(to.x - p.x - a, to.z - p.z - b) < 0.3) { seen.add(key(i, j)); queue.push([i, j]); }
      }
      const open = beds.filter((bed) => [...seen].some((one) => { const [i, j] = one.split(",").map(Number); return Math.hypot(from.x + i! - bed.x, from.z + j! - bed.z) < 1.6; }));
      expect(open.length, `heks ${zone}`).toBeGreaterThanOrEqual(3);
    }
  }, 60_000);

  it("nie wyrastają pod budowlami z dawnego zapisu", () => {
    const { x, z } = land.capes[0]!, none = { buildings: [], houses: [], stores: [], boats: [] };
    expect(buries(land.capeAt, none)).toBe(false);
    expect(buries(land.capeAt, { ...none, boats: [{ x, z }] })).toBe(true);
    expect(buries(land.capeAt, { ...none, stores: [land.start] })).toBe(false);
  });

  it("surowych małży nie da się zjeść, a ugotowane sycą", () => {
    expect(items.mussels.restores).toBeUndefined();
    expect(items.cookedMussels.restores!.hunger).toBeGreaterThan(30);
  });
});

describe("tuńczyki i delfiny", () => {
  const sea = { shoreAt: (x: number) => -x, waveAt: () => 0 };
  it("ławica pływa tylko w głębokiej wodzie, a ryby czasem wyskakują", () => {
    const shoal = createTuna(sea, 3), player = { x: 5, z: 0 };
    let high = -9, seen = 0;
    for (let t = 0; t < 120; t += 0.05) for (const one of shoal.update(player, 0.05)) { seen++; high = Math.max(high, one.y); expect(sea.shoreAt(one.x)).toBeLessThan(TUNA.deep + 16); }
    expect(seen).toBeGreaterThan(1000);
    expect(high).toBeGreaterThan(1);
    expect(createTuna(sea, 3).update({ x: -200, z: 0 }, 0.05)).toEqual([]);
  });

  it("delfiny widać także z plaży", () => {
    const life = createSeaLife(5), at = { player: { x: -10, z: 0 }, swimming: false, ship: null, ...sea };
    let seen = 0, high = -9;
    for (let t = 0; t < 100; t += 0.05) { life.update(0.05, at); for (const one of life.near()) if (one.spawn.kind === "dolphin") { seen++; high = Math.max(high, one.y!); expect(sea.shoreAt(one.x)).toBeLessThan(-8); } }
    expect(seen).toBeGreaterThan(300);
    expect(high).toBeGreaterThan(1);
  });
});
