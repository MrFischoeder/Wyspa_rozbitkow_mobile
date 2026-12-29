import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { filterWater, scoopBog } from "../src/game/actions";
import { filterOffer } from "../src/game/chores";
import { islands, placeIslands, zones } from "../src/game/data/zones";
import { rollLayout } from "../src/game/layout";
import { castSpot } from "../src/world/angling";
import { createLand, floods, riverNear, type Land } from "../src/world/field";
import { idInZone, scatterField } from "../src/world/fieldItems";
import { FINDS } from "../src/game/tides";
import { countItem } from "../src/game/turn";
import { game, rejection } from "./helpers";

describe("rzeki", () => {
  let land: Land;
  beforeAll(() => { placeIslands(rollLayout(7)); land = createLand(7); });
  afterAll(() => placeIslands(null));

  it("każda wyspa ma jedną, która płynie w dół, poszerza się i wpada do morza", () => {
    expect(land.rivers.map(({ island }) => island).sort((a, b) => a - b)).toEqual(islands.map((_, i) => i));
    for (const { bends } of land.rivers) {
      const first = bends[0]!, last = bends.at(-1)!;
      expect(last.half).toBeGreaterThan(first.half * 1.5);
      for (let n = 1; n < bends.length; n++) expect(bends[n]!.level).toBeLessThanOrEqual(bends[n - 1]!.level + 1e-6);
      expect(land.shoreAt(last.x, last.z)).toBeLessThan(8);
      expect(last.level).toBeLessThan(0.5);
    }
  });
  it("w korycie jest płytka woda, a na brzegu sucho", () => {
    for (const { bends } of land.rivers) for (const at of bends.slice(2, -4)) {
      expect(land.inRiver(at.x, at.z)).toBe(true);
      const depth = land.waterAt!(at.x, at.z) - land.heightAt(at.x, at.z);
      expect(depth).toBeGreaterThan(0.1);
    }
  });
  it("w nurcie nie stoją drzewa ani rzeczy do zebrania, tylko kamienie i zarośla", () => {
    const zone = zones.findIndex((_, i) => land.fields[i]!.center && land.rivers[0]!.bends.some((b) => Math.hypot(b.x - land.fields[i]!.center.x, b.z - land.fields[i]!.center.z) < 120)), items = scatterField(land, zone);
    const inside = items.filter((o) => land.inRiver(o.x, o.z));
    expect(inside.length).toBeGreaterThan(0);
    expect(inside.filter(({ kind }) => !["rock", "stone", "bulrush", "grass", "bush"].includes(kind)).map(({ kind }) => kind)).toEqual([]);
    expect(Math.max(...items.map(({ id }) => idInZone(id)))).toBeLessThan(FINDS.fronds);
    expect(new Set(items.map(({ id }) => id)).size).toBe(items.length);
  });
  it("z brzegu nabiera się wodę i zarzuca wędkę, a budowla w korycie zatrzymuje rzekę w dawnym świecie", () => {
    const { bends } = land.rivers[0]!, at = bends[Math.floor(bends.length / 2)]!, next = bends[Math.floor(bends.length / 2) + 1]!, long = Math.hypot(next.x - at.x, next.z - at.z);
    const side = { x: -(next.z - at.z) / long, z: (next.x - at.x) / long }, me = { x: at.x + side.x * (at.half + 1.6), z: at.z + side.z * (at.half + 1.6) }, way = { x: -side.x, z: -side.z };
    expect(riverNear(land, me, way)).not.toBeNull();
    expect(riverNear(land, { x: at.x + side.x * 40, z: at.z + side.z * 40 }, way)).toBeNull();
    const spot = castSpot(land, "fishingRod", me, way);
    expect(spot && land.inRiver(spot.x, spot.z)).toBe(true);
    expect(floods(land, { buildings: [at], houses: [], stores: [] })).toBe(true);
    expect(floods(land, { buildings: [], houses: [], stores: [] })).toBe(false);
  });
});

describe("filtr do wody", () => {
  const filter = { id: "waterFilter" as const, zone: 0, x: 1, z: 0, turn: 0 }, dry = game({ thirst: 40, inventory: [{ id: "bucket", quantity: 1 }, { id: "bottle", quantity: 1 }], position: { x: 0, z: 0 } });
  it("z rzeki nabiera się brudną wodę do każdego naczynia, a filtr zamienia ją całą w pitną", () => {
    expect(rejection(scoopBog(dry))).toBe("notHere");
    const full = scoopBog(dry, true).state, clean = filterWater({ ...full, buildings: [filter] }, 0).state;
    expect([countItem(full, "dirtyWater"), countItem(full, "water")]).toEqual([7, 0]);
    expect([countItem(clean, "dirtyWater"), countItem(clean, "water")]).toEqual([0, 7]);
    expect(clean.inventory.some(({ foul }) => foul)).toBe(false);
  });
  it("proponuje się tylko temu, kto niesie brudną wodę i stoi obok", () => {
    const near = { ...dry, buildings: [filter] }, full = { ...scoopBog(near, true).state };
    expect(filterOffer(near)).toBeNull();
    expect(filterOffer(full)?.verb).toBe("Przefiltruj");
    expect(filterOffer({ ...full, position: { x: 30, z: 0 } })).toBeNull();
    expect(rejection(filterWater(near, 0))).toBe("needsDirtyWater");
  });
});
