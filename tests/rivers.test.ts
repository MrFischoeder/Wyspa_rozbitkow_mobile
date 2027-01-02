import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { craft, filterWater, drink, scoopBog } from "../src/game/actions";
import { loadGame, saveGame } from "../src/game/save";
import { filterOffer } from "../src/game/chores";
import { islands, placeIslands, zones } from "../src/game/data/zones";
import { rollLayout } from "../src/game/layout";
import { castSpot } from "../src/world/angling";
import { createLand, floods, riverNear, type Land } from "../src/world/field";
import { idInZone, scatterField } from "../src/world/fieldItems";
import { FINDS } from "../src/game/tides";
import { bridgeSpot, decksOf, pierUnder, waterMillSpot, wheelOf } from "../src/world/pier";
import { backwater, ragged } from "../src/world/river";
import { createTrout } from "../src/world/trout";
import { createWalker } from "../src/world/walker";
import { countItem } from "../src/game/turn";
import { game, rejection } from "./helpers";

describe("rzeki", () => {
  let land: Land;
  beforeAll(() => { placeIslands(rollLayout(7)); land = createLand(7); });
  afterAll(() => placeIslands(null));

  it("każda wyspa ma dwie, z których każda płynie w dół, poszerza się i wpada do morza", () => {
    expect(islands.map((_, i) => land.rivers.filter(({ island }) => island === i).length)).toEqual(islands.map(() => 2));
    for (const { bends } of land.rivers) {
      const first = bends[0]!, last = bends.at(-1)!;
      expect(last.half).toBeGreaterThan(first.half * 1.5);
      for (let n = 1; n < bends.length; n++) expect(bends[n]!.level).toBeLessThanOrEqual(bends[n - 1]!.level + 1e-6);
      expect(land.shoreAt(last.x, last.z)).toBeLessThan(8);
      expect(last.level).toBeLessThan(0.5);
    }
  });
  it("druga ma własne źródło i nie schodzi się z pierwszą", () => {
    for (const second of land.rivers.filter(({ twin }) => twin)) {
      const first = land.rivers.find(({ island, twin }) => island === second.island && !twin)!;
      for (const a of second.bends) expect(Math.min(...first.bends.map((b) => Math.hypot(a.x - b.x, a.z - b.z)))).toBeGreaterThan(30);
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
    expect(inside.filter(({ kind }) => !["rock", "stone", "bulrush", "grass", "bush", "riverWeed", "fallenLog", "driftwood"].includes(kind)).map(({ kind }) => kind)).toEqual([]);
    expect(Math.max(...items.map(({ id }) => idInZone(id)))).toBeLessThan(FINDS.fronds);
    expect(new Set(items.map(({ id }) => id)).size).toBe(items.length);
  });
  it("koryto raz się zwęża, raz rozszerza, inaczej z każdej strony", () => {
    const wide = [1, -1].map((side) => land.rivers[0]!.bends.map(({ along }) => ragged(along, side)));
    for (const one of wide) { expect(Math.min(...one)).toBeLessThan(0.8); expect(Math.max(...one)).toBeGreaterThan(1.2); }
    expect(wide[0]!.some((one, i) => Math.abs(one - wide[1]![i]!) > 0.3)).toBe(true);
  });
  it("most stoi od brzegu do brzegu, wchodzi się na niego bez skoku i nie da się z niego spaść", () => {
    let built = 0, asked = 0;
    for (const { bends } of land.rivers) for (let n = 6; n < bends.length - 8; n += 9) {
      const a = bends[n]!, b = bends[n + 1]!, long = Math.hypot(b.x - a.x, b.z - a.z), side = { x: -(b.z - a.z) / long, z: (b.x - a.x) / long }, off = a.half * 1.4 + 1.8;
      const from = { x: a.x + side.x * off, z: a.z + side.z * off }, spot = bridgeSpot(land, from, { x: -side.x, z: -side.z }, []);
      asked++;
      if (!spot) continue;
      built++;
      const bridge = { id: "bridge" as const, zone: 0, ...spot }, walker = createWalker(land, []), way = { x: Math.sin(spot.turn), z: Math.cos(spot.turn) };
      walker.setPiers(decksOf([bridge]));
      let p = { x: spot.x - way.x * (spot.span / 2 + 0.6), z: spot.z - way.z * (spot.span / 2 + 0.6) };
      for (let i = 0; i < 2000 && (p.x - spot.x) * way.x + (p.z - spot.z) * way.z < spot.span / 2 + 0.4; i++) p = walker.step(p, way, 0.05);
      expect((p.x - spot.x) * way.x + (p.z - spot.z) * way.z, `most ${n}`).toBeGreaterThan(spot.span / 2 + 0.3);
      expect(walker.footing(spot)).toBeCloseTo(spot.deck);
      let edge = { x: spot.x, z: spot.z };
      for (let i = 0; i < 80; i++) edge = walker.step(edge, { x: way.z, z: -way.x }, 0.05);
      expect(pierUnder([bridge], edge)).not.toBeNull();
    }
    expect(built / asked).toBeGreaterThan(0.75);
    expect(bridgeSpot(land, { x: land.fields[0]!.start.x, z: land.fields[0]!.start.z }, { x: 0, z: 1 }, [])).toBeNull();
  });
  it("młyn wodny staje przodem do brzegu, a jego koło w nurcie; zapora spiętrza rzekę tylko przed sobą", () => {
    let built = 0, asked = 0;
    for (const { bends } of land.rivers) for (let n = 6; n < bends.length - 8; n += 9) for (const side of [1, -1]) {
      const a = bends[n]!, b = bends[n + 1]!, long = Math.hypot(b.x - a.x, b.z - a.z), out = { x: (-(b.z - a.z) / long) * side, z: ((b.x - a.x) / long) * side }, off = a.half * 1.4 + 1.8, from = { x: a.x + out.x * off, z: a.z + out.z * off };
      const spot = waterMillSpot(land, from, { x: -out.x, z: -out.z }, []);
      asked++;
      if (!spot) continue;
      built++;
      const home = { x: Math.sin(spot.turn), z: Math.cos(spot.turn) }, wheel = wheelOf(spot);
      expect(land.inRiver(wheel.x, wheel.z)).toBe(true);
      expect(home.x * out.x + home.z * out.z).toBeGreaterThan(0.2);
      expect(Math.hypot(spot.x - from.x, spot.z - from.z)).toBeLessThan(9);
      expect(spot.deck).toBeCloseTo(Math.max(0, land.streamAt(wheel.x, wheel.z)!.level));
    }
    expect(built / asked).toBeGreaterThan(0.75);
    expect(waterMillSpot(land, { x: land.fields[0]!.start.x, z: land.fields[0]!.start.z }, { x: 0, z: 1 }, [])).toBeNull();
    const { bends } = land.rivers[0]!, heap = backwater(land.rivers, bends[40]!)!;
    expect(heap.length).toBeGreaterThan(5);
    for (let i = 1; i < heap.length; i++) expect(heap[i]!.along).toBeGreaterThan(heap[i - 1]!.along);
    expect(heap.at(-5)!.level).toBeCloseTo(bends[40]!.level + 0.46);
    expect(heap.at(-1)!.level).toBeLessThan(bends[40]!.level + 0.05);
    expect(backwater(land.rivers, { x: 9e4, z: 0 })).toBeNull();
  });
  it("pstrągi trzymają się wody, także gdy gracz w nią wejdzie", () => {
    const shoal = createTrout(land, 7), { bends } = land.rivers[0]!, at = bends[30]!;
    let seen = 0;
    for (let i = 0; i < 400; i++) for (const one of shoal.update(at, 0.05)) {
      seen++;
      expect(land.inRiver(one.x, one.z)).toBe(true);
      expect(one.y).toBeLessThan(land.waterAt!(one.x, one.z));
      expect(one.y).toBeGreaterThan(land.heightAt(one.x, one.z) - 0.3);
    }
    expect(seen / 400).toBeGreaterThan(7);
    expect(shoal.update({ x: at.x + 900, z: at.z + 900 }, 1)).toEqual([]);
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

describe("budowa mostu", () => {
  const ready = game({ position: { x: 5, z: 5 }, inventory: [{ id: "axe", quantity: 1 }, { id: "hammer", quantity: 1 }, { id: "wood", quantity: 3 }, { id: "plank", quantity: 4 }, { id: "twine", quantity: 6 }] });
  it("powstaje od razu na całą długość i przechodzi przez zapis, a bez rzeki się nie da", () => {
    expect(rejection(craft(ready, "bridge"))).toBe("notHere");
    const spot = { x: 6, z: 7, turn: 1, span: 14.05, deck: 2.4 }, { state } = craft(ready, "bridge", spot);
    expect(state.buildings.at(-1)).toMatchObject({ id: "bridge", ...spot });
    let saved = "";
    const store = { getItem: () => saved, setItem: (_: string, v: string) => { saved = v; }, removeItem: () => {} };
    saveGame(store, state);
    expect(loadGame(store)).toEqual(state);
  });
});

describe("filtr do wody", () => {
  const filter = { id: "waterFilter" as const, zone: 0, x: 1, z: 0, turn: 0 }, dry = game({ thirst: 40, hand: "bucket", inventory: [{ id: "bucket", quantity: 1 }, { id: "bottle", quantity: 1 }], position: { x: 0, z: 0 } });
  it("woda z rzeki nadaje się do picia, a brudna jest tylko z bagna", () => {
    const full = drink(dry, true).state;
    expect([countItem(full, "dirtyWater"), countItem(full, "water") > 0]).toEqual([0, true]);
    expect(rejection(scoopBog(dry))).toBe("notHere");
  });
  it("proponuje się tylko temu, kto niesie brudną wodę i stoi obok", () => {
    const near = { ...dry, buildings: [filter] }, full = { ...near, inventory: [{ id: "bucket" as const, quantity: 1 }, { id: "dirtyWater" as const, quantity: 5 }] };
    expect(filterOffer(near)).toBeNull();
    expect(filterOffer(full)?.verb).toBe("Przefiltruj");
    expect(filterOffer({ ...full, position: { x: 30, z: 0 } })).toBeNull();
    expect(rejection(filterWater(near, 0))).toBe("needsDirtyWater");
  });
});
