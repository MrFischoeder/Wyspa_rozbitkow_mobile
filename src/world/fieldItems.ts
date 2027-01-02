import { pages } from "../game/data/story";
import type { HazardKind } from "../game/data/hazards";
import { hulks, isHulk, isStranded, strandings, type Hulk, type HulkKind } from "../game/data/hulks";
import type { NodeKind } from "../game/data/nodes";
import { biomes, currentLayout, isCoastal, isSplit, yields, OLD_ZONES, zoneAt, zones, type BiomeId } from "../game/data/zones";
import { siteAt, type SiteKind } from "../game/data/sites";
import { createRng } from "../game/rng";
import { barkOf, VINE_ARM } from "./boughs";
import type { Mushroom } from "../game/tides";
import { ENTRANCE, POND, type Land } from "./field";
import { HEADLAND } from "./headland";
import { holds, isBeached } from "./beached";
import { fromHulk, hulkShapes } from "./hulks";
import { gaugeOf, onPath, ruinShape, type Outpost } from "./ruins";
import { CORNER, nearestSide, type Point } from "./hex";

export type ItemKind = "fish"
  // Dawne miejsca węży. Na mapę nie trafiają, bo węże to dziś stworzenia, ale trzymają numery i odstępy pozostałych rzeczy.
  | "snake" | "treeSnake"
  | NodeKind | HazardKind | SiteKind | HulkKind | "station" | "village" | "coffeePlant" | "villageFire" | "seismograph" | "water" | "grass" | "flowers" | "rock" | "spire" | "wreck"
  // Część wraku na lądzie, której nie widać, bo rysuje ją jeden model. Tylko zatrzymuje postać.
  | "hull"
  // Jezioro lawy: zatrzymuje postać, a rysuje je `landMesh.ts`.
  | "lava"
  // Posągi ludu wysp. Na razie tylko ozdoba.
  | "tiki" | "moai"
  // Rośliny na wodzie bagien: tylko ozdoba.
  | "bulrush" | "lilyPads"
  // Wodorosty w rzece, wygięte z prądem: tylko ozdoba.
  | "riverWeed"
  // Skały na cyplu: płaskie i wysokie.
  | "seaSlab" | "seaCliff"
  // Kontener ze sztormu i jego ściany, przez które nie da się przejść.
  | "seaCrate" | "crateWall"
  // Tylko we wnętrzach.
  | "exit" | "bones" | "stalagmite" | "stalactite" | "caveRock" | "statue" | "cannon" | "pipes"
  // Na dnie morza oraz to, co z wraków wystaje nad wodę.
  | "kelp" | "coral" | "seaBoulder" | "reefRock" | "seaFan" | "tubeSponge" | "seaGrass" | "starfish" | "urchin" | "octopus" | "mast" | "mastRock" | "bowRock" | "sternRock" | "tailRock" | "noseRock" | "towerRock";
export interface FieldItem extends Point {
  id: number;
  kind: ItemKind;
  y: number;
  scale: number;
  turn: number;
  tint: number;
  /** Promień przeszkody. 0 oznacza, że można przejść. */
  radius: number;
  /** Miejsce, do którego prowadzi to wejście. */
  site?: number;
  /** Rzecz w kontenerze: sięga się po nią tylko ze środka. */
  inside?: Point & { turn: number };
}

/** Te rzeczy da się podnieść, więc wrak nie może ich przykryć. */
const solidNodes: ReadonlySet<ItemKind> = new Set(["driftwood", "shell", "stone", "coconut", "fish", "leafPlant", "berryBush", "vine", "chest"]);

interface Rule { count: number; /** Odstęp od wszystkiego. */ gap: number; /** Odstęp od rzeczy tego samego rodzaju. */ apart?: number; radius: number; scale: [number, number]; y?: number; fits(p: Point): boolean }

/** Tyle numerów ma na swoje rzeczy każdy heks. */
const PER_ZONE = 20_000;
/** Numer rzeczy na mapie świata z numeru w jej heksie, zapisywanego w `gathered`, i z powrotem. */
export const worldId = (zone: number, id: number) => zone * PER_ZONE + id;
export const zoneOf = (id: number) => Math.floor(id / PER_ZONE);
export const idInZone = (id: number) => id % PER_ZONE;

/** Co rośnie w miejsce zwykłych drzew i palm: rodzaj, ile sztuk, jak daleko od siebie, grubość i wielkość. */
interface Flora { /** Jaka część zwykłych drzew i palm zostaje. */ trees: number; palms: number; bushes: number; grass: number; rocks: number; own?: { kind: ItemKind; count: number; gap: number; radius: number; scale: [number, number]; shore: number; /** Tylko niżej niż tyle metrów. */ below?: number } }
const flora: Record<BiomeId, Flora> = {
  beach: { trees: 1, palms: 1, bushes: 1, grass: 1, rocks: 1 },
  jungle: { trees: 1, palms: 1, bushes: 1, grass: 1, rocks: 1 },
  savanna: { trees: 0.08, palms: 0.45, bushes: 0.5, grass: 1.1, rocks: 0.7, own: { kind: "acacia", count: 170, gap: 9, radius: 0.35, scale: [2, 3.1], shore: 40 } },
  swamp: { trees: 0.24, palms: 0.4, bushes: 0.8, grass: 0.8, rocks: 0.4, own: { kind: "mangrove", count: 620, gap: 4.6, radius: 0.5, scale: [2, 3.3], shore: 24 } },
  hills: { trees: 0.3, palms: 0.8, bushes: 0.5, grass: 1.1, rocks: 0.9, own: { kind: "copal", count: 150, gap: 5.5, radius: 0.35, scale: [2, 3.2], shore: 55 } },
  mountains: { trees: 0.14, palms: 0.6, bushes: 0.35, grass: 0.55, rocks: 1.9, own: { kind: "copal", count: 520, gap: 4.6, radius: 0.35, scale: [1.9, 3.4], shore: 30, below: 27 } },
  volcano: { trees: 0.08, palms: 0.4, bushes: 0.4, grass: 0.45, rocks: 0.8, own: { kind: "copal", count: 105, gap: 8, radius: 0.35, scale: [1.9, 3.1], shore: 40, below: 24 } },
};

/** Rozstawia wszystko, co stoi na heksie. Numery rzeczy są stałe dla danego seeda. */
/** Tereny dużej wyspy, na których jest dół z gliną: w każdym świecie od `BIG_CLAY[0]` do `BIG_CLAY[1]`. */
function bigClay(seed: number): Set<number> {
  const rng = createRng(seed * 131 + 17), spots = zones.flatMap(({ island }, id) => (island === 0 ? [id] : [])), count = BIG_CLAY[0] + Math.floor(rng() * (BIG_CLAY[1] - BIG_CLAY[0] + 1));
  const chosen = new Set<number>();
  while (chosen.size < Math.min(count, spots.length)) chosen.add(spots[Math.floor(rng() * spots.length)]!);
  return chosen;
}
export const BIG_CLAY = [3, 5] as const;
/** Co w „Na luzie” leży na każdym terenie głównej wyspy: rodzaj, ile sztuk i promień. */
const HOMELY = [["oreVein", 2, 0.7], ["obsidianRock", 1, 0.7], ["agavePlant", 2, 0.3], ["mahogany", 3, 0.55], ["rubberTree", 2, 0.38], ["sailRoll", 1, 0]] as const;
/** W trudniejszych trybach po to trzeba popłynąć, więc na głównej wyspie znika. */
const AWAY: ReadonlySet<ItemKind> = new Set(["clayPit", ...HOMELY.map(([kind]) => kind)]);
export const isAway = (kind: ItemKind): boolean => AWAY.has(kind);

export function scatterField(land: Land, zone: number): FieldItem[] {
  const field = { ...land.fields[zone]!, heightAt: land.dry.heightAt, shoreAt: land.dry.shoreAt, groveAt: land.groveAt }, { center } = field;
  /** Czy to miejsce leży poza korytem i skarpami rzeki. */
  const offStream = (p: Point) => land.streamAt(p.x, p.z) === null;
  const rng = createRng(field.seed * 7919 + 3);
  const items: FieldItem[] = [];
  const size = 6, buckets = new Map<string, FieldItem[]>();
  const near = (p: Point, reach: number) => {
    const found: FieldItem[] = [], r = Math.ceil(reach / size), cx = Math.floor(p.x / size), cz = Math.floor(p.z / size);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const o of buckets.get(`${cx + i},${cz + j}`) ?? []) if (Math.hypot(o.x - p.x, o.z - p.z) < reach) found.push(o);
    return found;
  };
  const add = (kind: ItemKind, p: Point, scale: number, radius: number, y = field.heightAt(p.x, p.z)) => {
    const item: FieldItem = { id: worldId(zone, items.length), kind, x: p.x, z: p.z, y, scale, turn: rng() * Math.PI * 2, tint: rng(), radius: radius * scale };
    items.push(item);
    const key = `${Math.floor(p.x / size)},${Math.floor(p.z / size)}`;
    buckets.set(key, [...(buckets.get(key) ?? []), item]);
  };
  const ring = (center: Point, distance: number, count: number, gap: number, kind: ItemKind, scale: number, radius: number) => {
    for (let i = 0; i < count; i++) {
      const angle = gap + (i / count) * (Math.PI * 2 - 0.9);
      add(kind, { x: center.x + Math.cos(angle) * distance, z: center.z + Math.sin(angle) * distance }, scale * (0.8 + rng() * 0.4), radius);
    }
  };

  const lush = biomes[field.biome].lush, plants = flora[field.biome];
  if (field.lava) add("lava", field.lava, 1, field.lava.radius + 3, field.lava.level);
  if (field.wreck) {
    add("wreck", field.wreck, 2.6, 0);
    // Dziób wjechał na plażę trochę na ukos.
    const { x, z } = field.wreck, inland = (dx: number, dz: number) => field.shoreAt(x + dx, z + dz) - field.shoreAt(x - dx, z - dz);
    items.at(-1)!.turn = Math.atan2(inland(4, 0), inland(0, 4)) + 0.55;
  }
  for (const { site, turn, ...p } of field.entrances) {
    add(siteAt(site).kind, p, 1, ENTRANCE);
    Object.assign(items.at(-1)!, { site, turn });
  }
  // W ruinach leży trochę rzeczy, do których trzeba się wspiąć albo znaleźć drogę.
  for (const ruin of field.ruins) for (const [kind, x, z] of ruinShape(ruin.kind).loot) {
    const p = ruin.toWorld(x, z);
    add(kind, p, 1, kind === "chest" ? 0.7 : 0.5, ruin.topAt(p) ?? field.heightAt(p.x, p.z));
  }
  const structures = [...field.ruins, ...field.stations];
  for (const { x, z, y, turn, kind } of field.stations) { add(kind as Outpost, { x, z }, 1, 0, y); items.at(-1)!.turn = turn; if (kind === "village") { add("villageFire", { x, z }, 1, 0, y); items.at(-1)!.turn = turn; } }
  // Trzy kryjówki ze skrzyniami, widoczne z daleka dzięki skałom.
  ring(field.stoneRing, 11, 11, 0.8, "spire", 2.4, 0.9);
  if (field.cape) ring(field.cape, 8, 7, 0.2, "spire", 1.9, 0.9);
  for (const p of [field.stoneRing, field.cape, field.hill]) if (p) add("chest", p, 1, 0.7);
  // Wokół jeziorka można pić z każdej strony.
  if (field.pond) for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2;
    add("water", { x: field.pond.x + Math.cos(angle) * (POND.radius - 0.5), z: field.pond.z + Math.sin(angle) * (POND.radius - 0.5) }, 1, 0, POND.level);
  }
  const insideHex = (p: Point, margin: number) => nearestSide({ x: p.x - center.x, z: p.z - center.z }).distance >= margin;
  const far = (p: Point, from: Point | null, distance: number) => !from || Math.hypot(p.x - from.x, p.z - from.z) > distance;
  /** W ruinach rosną tylko trawa, krzaki i kwiaty. */
  const clear = (p: Point, wild: boolean) => far(p, field.wreck && field.start, 5) && far(p, field.wreck, 9) && far(p, field.pond, POND.radius + 2) && structures.every((o) => !onPath(o, p) && (!o.within(p, 3) || (wild && o.distance(p) > 0.4 && o.kind !== "village"))) && field.entrances.every((o) => far(p, o, 9.5));
  const open = (p: Point) => far(p, field.stoneRing, 16) && far(p, field.hill, 9) && far(p, field.cape, 12);
  const shore = (p: Point) => field.shoreAt(p.x, p.z);
  const grove = (p: Point) => field.groveAt(p.x, p.z);
  /** Na bagnach drobne rzeczy leżą tylko tam, gdzie jest sucho, a na wulkanie nic nie leży w kraterze. */
  const dry = (p: Point) => (field.biome !== "swamp" || shore(p) < 24 || field.heightAt(p.x, p.z) > 0.3) && far(p, field.lava, 36);
  const place = (kind: ItemKind, { count, gap, apart = 0, radius, scale, y, fits }: Rule) => {
    let placed = 0;
    for (let attempt = 0; attempt < Math.max(count * 40, 24000) && placed < count; attempt++) {
      const p = { x: center.x + (rng() * 2 - 1) * CORNER, z: center.z + (rng() * 2 - 1) * CORNER };
      // Na granicy każda rzecz należy do jednego heksu, więc nic nie stoi podwójnie.
      if (!insideHex(p, 1) || !(kind === "mangrove" || dry(p)) || !clear(p, kind === "grass" || kind === "bush" || kind === "flowers") || !fits(p) || near(p, gap).length > 0 || (apart > 0 && near(p, apart).some((o) => o.kind === kind))) continue;
      add(kind, p, scale[0] + rng() * (scale[1] - scale[0]), radius, y);
      placed++;
    }
  };

  place("rock", { count: 170 * plants.rocks, gap: 5, radius: 0.75, scale: [1.2, 3.6], fits: (p) => open(p) && shore(p) > -4 && grove(p) < 0.15 });
  place("spire", { count: 40, gap: 9, radius: 0.9, scale: [1.6, 3], fits: (p) => open(p) && shore(p) > 60 && grove(p) < -0.3 });
  if (plants.own) { const { kind, shore: from, below = Infinity, ...rest } = plants.own; place(kind, { ...rest, fits: (p) => open(p) && shore(p) > from && field.heightAt(p.x, p.z) < below && (grove(p) > -0.25 || rng() < 0.3) }); }
  const food = field.rich === "food", hardwood = field.rich === "hardwood";
  const by = (p: Point, reach: number, ...kinds: ItemKind[]) => near(p, reach).some((o) => kinds.includes(o.kind));
  if (!lush) {
    place("palm", { count: 620 * plants.palms, gap: 4.2, radius: 0.35, scale: [1.8, 2.7], fits: (p) => open(p) && shore(p) > 14 && shore(p) < 170 && (grove(p) > 0.08 || rng() < 0.06) });
    place("tree", { count: 560 * plants.trees, gap: 4.4, radius: 0.4, scale: [1.9, 3], fits: (p) => open(p) && shore(p) > 110 && (grove(p) > 0 || rng() < 0.05) });
    // Rzeczy do znalezienia. Morze wyrzuca mało drewna, więc na tratwę trzeba też rąbać.
    place("driftwood", { count: 6, gap: 1.4, apart: 12, radius: 0, scale: [0.9, 1.4], fits: (p) => shore(p) > 1 && shore(p) < 16 });
    place("shell", { count: 60, gap: 2, radius: 0, scale: [0.9, 1.4], fits: (p) => shore(p) > -3 && shore(p) < 14 });
    place("stone", { count: 45, gap: 2, radius: 0, scale: [0.9, 1.3], fits: (p) => shore(p) > 20 && by(p, 9, "rock", "spire") });
    // Jedzenia jest mało i wolno odrasta. Kokosy leżą przy brzegu, żeby dało się je znaleźć, idąc wzdłuż plaży.
    place("coconut", { count: food ? 10 : 7, gap: 1.4, apart: food ? 22 : 35, radius: 0, scale: [1.3, 1.6], fits: (p) => shore(p) < 60 && by(p, 4.5, "palm") });
    place("fish", { count: food ? 5 : 4, gap: 1.4, apart: food ? 40 : 60, radius: 0, scale: [1, 1.3], y: 0, fits: (p) => shore(p) < -4 && shore(p) > -7.5 });
    place("leafPlant", { count: 5, gap: 1.4, apart: 14, radius: 0, scale: [1, 1.4], fits: (p) => open(p) && shore(p) > 60 && grove(p) > 0 });
    // Na końcu to, co może rosnąć w pozostałych miejscach.
    place("bush", { count: 520 * plants.bushes, gap: 2.6, radius: 0, scale: [1, 2.2], fits: (p) => open(p) && shore(p) > 30 && grove(p) > -0.1 });
    place("grass", { count: 9000 * plants.grass, gap: 1, radius: 0, scale: field.biome === "savanna" ? [1.3, 2.5] : [0.9, 1.7], fits: (p) => shore(p) > 24 + rng() * 25 && (field.biome !== "volcano" || field.heightAt(p.x, p.z) < 40) });
  } else {
    if (hardwood) place("mahogany", { count: 46, gap: 6, apart: 22, radius: 0.55, scale: [2.6, 3.6], fits: (p) => open(p) && shore(p) > 28 });
    place("tree", { count: 1450 * plants.trees, gap: 4, radius: 0.4, scale: [2.2, 3.9], fits: (p) => open(p) && shore(p) > 22 && (grove(p) > -0.22 || rng() < 0.12) });
    place("palm", { count: 130 * plants.palms, gap: 4.2, radius: 0.35, scale: [1.8, 2.7], fits: (p) => open(p) && (shore(p) < 45 ? shore(p) > 12 : !far(p, field.pond, 42)) });
    // Materiałów jest tu więcej niż na plaży, a jagód pilnują węże.
    place("berryBush", { count: 8, gap: 1.4, apart: 55, radius: 0, scale: [1.2, 1.6], fits: (p) => open(p) && shore(p) > 30 });
    place("leafPlant", { count: 14, gap: 1.4, apart: 20, radius: 0, scale: [1.1, 1.7], fits: (p) => open(p) && shore(p) > 25 });
    place("vine", { count: 10, gap: 1.4, apart: 20, radius: 0, scale: [1, 1.2], fits: (p) => by(p, 4, "tree") && shore(p) > 30 });
    place("stone", { count: 40, gap: 2, radius: 0, scale: [0.9, 1.3], fits: (p) => shore(p) > 20 && by(p, 9, "rock", "spire") });
    place("snake", { count: 8, gap: 1.6, apart: 14, radius: 0, scale: [1, 1.3], fits: (p) => by(p, 4, "berryBush") && insideHex(p, 25) });
    place("snake", { count: 18, gap: 1.6, apart: 30, radius: 0, scale: [1, 1.3], fits: (p) => open(p) && shore(p) > 30 && insideHex(p, 25) });
    // Na końcu to, co może rosnąć w pozostałych miejscach.
    place("bush", { count: 1500 * plants.bushes, gap: 2.2, radius: 0, scale: [1.1, 2.7], fits: (p) => open(p) && shore(p) > 22 && grove(p) > -0.35 });
    place("flowers", { count: 500, gap: 1.5, radius: 0, scale: [1, 1.7], fits: (p) => shore(p) > 25 && grove(p) < 0 });
    place("grass", { count: 8000 * plants.grass, gap: 1, radius: 0, scale: [1, 2], fits: (p) => shore(p) > 18 + rng() * 15 });
  }
  // Liany zwisają z najbliższego drzewa, od tej strony, po której wyrosły. Przesuwamy je na końcu, żeby nie zmienić miejsc innych rzeczy.
  for (const vine of items) {
    const tree = vine.kind === "vine" ? hostOf(vine, near(vine, 5)) : null;
    if (!tree) continue;
    const away = Math.hypot(vine.x - tree.x, vine.z - tree.z), arm = VINE_ARM * vine.scale;
    vine.turn = Math.atan2(vine.x - tree.x, vine.z - tree.z);
    vine.x = tree.x + ((vine.x - tree.x) / away) * arm;
    vine.z = tree.z + ((vine.z - tree.z) / away) * arm;
    vine.y = field.heightAt(vine.x, vine.z);
  }
  // Wraki na lądzie są ostatnie, więc numery wcześniejszych rzeczy się nie zmieniają. Leżą tam, gdzie jest dość wolnego miejsca.
  const lots = createRng(field.seed * 31 + 17), laid: Point[] = [], wrecked: { kind: HulkKind; at: Point & { turn: number } }[] = [];
  // Dawne kontenery z całym dobytkiem na końcu znikają: teraz przynosi je sztorm. Zostają po nich tylko segmenty masztu.
  const cleared = new Set<FieldItem>(), clearAfter = (kind: HulkKind, before: number) => { if (kind === "container") for (const o of items.slice(before)) cleared.add(o); };
  /** Kładzie wrak na heksie. `late` mówi, że wszystko inne już tam stoi, więc nic nie może znaleźć się w kadłubie. */
  // Obrys dawnych statków. Zmiana przesunęłaby wraki w zapisanych grach.
  const SHOAL = { ship: { x: -1, w: 21.5 }, freighter: { x: -1, w: 32 } };
  const strand = ({ kind, loot }: Hulk, lots: () => number, late: boolean) => {
    const before = items.length;
    const { hull, spots, trail = [] } = hulkShapes[kind], inland = kind === "plane" || !isCoastal(zone), stranded = isStranded(kind);
    const free = (p: Point, room: number) => !near(p, room + 3.5).some((o) => (o.radius > 0 || solidNodes.has(o.kind) || o.kind === "snake" || o.kind === "water") && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + room) && !(late && near(p, room).some((o) => o.kind !== "grass" && o.kind !== "flowers"));
    // Gdy nie ma idealnego miejsca, w nowych światach wystarczy trochę ciaśniejsze. Bez statku brakowałoby części masztu.
    for (let attempt = 0; attempt < (zones.length > OLD_ZONES ? 150_000 : 30_000); attempt++) {
      const ease = attempt < 30_000 ? 1 : 0.7, p = { x: center.x + (lots() * 2 - 1) * CORNER, z: center.z + (lots() * 2 - 1) * CORNER, turn: lots() * Math.PI * 2 }, sea = shore(p);
      if (!insideHex(p, 16) || (inland ? sea < 40 : stranded ? sea < -1 / ease || sea > 7 / ease : sea < 7 || sea > 26)) continue;
      // Statek leży burtą do morza, a łupy wypadły od strony lądu.
      if (stranded) p.turn = Math.atan2(shore({ x: p.x + 2, z: p.z }) - shore({ x: p.x - 2, z: p.z }), shore({ x: p.x, z: p.z + 2 }) - shore({ x: p.x, z: p.z - 2 }));
      if (!far(p, field.start, 60) || !far(p, field.wreck, 60) || !far(p, field.pond, POND.radius + 16) || !far(p, field.stoneRing, 30 * ease) || !far(p, field.hill, 30 * ease) || !far(p, field.cape, 24 * ease) || structures.some((o) => o.within(p, 16)) || !field.entrances.every((o) => far(p, o, 24)) || !laid.every((o) => far(p, o, 60))) continue;
      const y = field.heightAt(p.x, p.z), at = (o: Point) => fromHulk(p, o), level = (o: Point, step: number) => Math.abs(field.heightAt(o.x, o.z) - y) < step;
      if (!hull.every((o) => level(at(o), (stranded ? 1.9 : 0.8) / ease) && free(at(o), o.radius + ease)) || !spots.every((o) => { const spot = at(o); return level(spot, 1.9 / ease) && shore(spot) > 1.5 && field.heightAt(spot.x, spot.z) > 0.36 && free(spot, 2.2 * ease); })) continue;
      if (![p, ...hull, ...spots, ...trail].every((o, i) => offStream(i ? at(o) : o))) continue;
      if (!trail.every((o) => level(at(o), 1.6) && free(at(o), o.radius))) continue;
      // Wydma nie może wystawać przez podłogę ładowni.
      if (late && isBeached(kind)) {
        const bounds = SHOAL[kind as keyof typeof SHOAL], floor = Math.min(y, 0.3) + 0.45;
        if (Array.from({ length: 65 }, (_, i) => at({ x: bounds.x + ((i % 13) / 12 - 0.5) * bounds.w, z: (Math.floor(i / 13) / 4 - 0.5) * 6 })).some((o) => field.heightAt(o.x, o.z) > floor)) continue;
      }
      laid.push(p);
      wrecked.push({ kind, at: p });
      // Statek jest do połowy zasypany piaskiem i zalany wodą.
      add(kind, p, 1, 0, stranded ? Math.min(y, 0.3) - 0.35 : y);
      items.at(-1)!.turn = p.turn;
      for (const o of hull) add("hull", at(o), 1, o.radius);
      loot.forEach((one, i) => add(one, at(spots[i]!), 1, one === "sailRoll" || one === "suitcase" ? 0 : 0.5));
      clearAfter(kind, before);
      break;
    }
  };
  for (const hulk of hulks) if (hulk.zone === zone) strand(hulk, lots, false);
  // Patyki i włóknista trawa. Przy miejscu startu zawsze leży ich dość na pierwsze narzędzia.
  const loose = createRng(field.seed * 53 + 29);
  const litter = (kind: "obsidianRock" | "oreVein" | "vent" | "stickPile" | "fiberPlant" | "stone" | "bambooClump" | "reedBed" | "fallenLog" | "resinStump" | "clayPit" | "boulder" | "bananaPlant" | "mangoTree" | "pineapplePlant" | "wildPotato" | "wildCorn", count: number, apart: number, spot: () => Point, fits = (_: Point) => true, radius = 0) => {
    for (let attempt = 0, placed = 0; attempt < 6000 && placed < count; attempt++) {
      const p = spot();
      if (!insideHex(p, 2) || !(kind === "reedBed" || dry(p)) || wrecked.some((o) => !far(p, o.at, hulkShapes[o.kind].room)) || !clear(p, false) || shore(p) < (kind === "reedBed" ? 3 : 9) || !fits(p) || near(p, 1.6 + radius).some((o) => o.kind !== "grass" && o.kind !== "flowers") || near(p, 4).some((o) => o.radius > 0 && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + 0.9 + radius) || near(p, apart).some((o) => o.kind === kind)) continue;
      add(kind, p, 0.9 + loose() * 0.35, radius);
      placed++;
    }
  };
  const { start } = field;
  if (start) for (const [kind, count] of [["stickPile", 3], ["fiberPlant", 4], ["stone", 6]] as const) litter(kind, count, 5, () => {
    const angle = loose() * Math.PI * 2, away = 8 + loose() * 34;
    return { x: start.x + Math.cos(angle) * away, z: start.z + Math.sin(angle) * away };
  });
  const anywhere = () => ({ x: center.x + (loose() * 2 - 1) * CORNER, z: center.z + (loose() * 2 - 1) * CORNER });
  litter("stickPile", 16, 20, anywhere);
  litter("fiberPlant", 18, 18, anywhere);
  // Do tego potrzebny jest już nóż. Bambus i żywica są głównie w dżungli, a trzcina przy wodzie.
  const wild = lush, wet = (p: Point) => field.heightAt(p.x, p.z) > 0.25 && (shore(p) < 14 || !far(p, field.pond, POND.radius + 9));
  litter("bambooClump", wild ? 12 : 4, 20, anywhere, (p) => shore(p) > 24, 0.55);
  litter("reedBed", wild ? 9 : 6, 14, anywhere, wet);
  litter("fallenLog", wild ? 8 : 5, 30, anywhere, (p) => shore(p) > 24 && by(p, 9, "tree", "palm"), 0.5);
  litter("resinStump", wild ? 6 : 2, 40, anywhere, (p) => shore(p) > 40, 0.35);
  litter("clayPit", !yields("clay", zone) ? 0 : currentLayout()?.wide && !currentLayout()?.shared ? 14 : wild ? 8 : 4, 30, anywhere, (p) => shore(p) > 16 && (!far(p, field.pond, POND.radius + 45) || shore(p) < 80));
  litter("boulder", wild ? 7 : 9, 26, anywhere, (p) => shore(p) > 20, 0.6);
  // Owoców jest mało: żaden heks nie może sam wyżywić gracza.
  if (wild) litter("bananaPlant", 3, 60, anywhere, (p) => shore(p) > 24, 0.35);
  if (wild) litter("mangoTree", 3, 60, anywhere, (p) => shore(p) > 24, 0.4);
  litter("pineapplePlant", wild ? 2 : 3, 50, anywhere, (p) => shore(p) > 18);
  // Sadzonki. W dżungli są bataty, na plaży kukurydza, a po trochu jest wszędzie.
  litter("wildPotato", wild ? 4 : 2, 45, anywhere, (p) => shore(p) > 20);
  litter("wildCorn", wild ? 2 : 4, 45, anywhere, (p) => shore(p) > 24);
  // Bogactwa i pułapki terenów, których nie ma gdzie indziej.
  if (field.biome === "volcano") {
    const high = (p: Point) => field.heightAt(p.x, p.z) > 14;
    litter("obsidianRock", 8, 24, anywhere, high, 0.7);
    // Gorące szczeliny są tylko wysoko, już na gołej skale.
    litter("vent", 16, 13, anywhere, (p) => field.heightAt(p.x, p.z) > 40);
  }
  if (field.biome === "mountains" && yields("ore", zone)) litter("oreVein", 10, 26, anywhere, (p) => field.heightAt(p.x, p.z) > 12, 0.7);
  // Odzysk z wraków: tuż przy kadłubie, na samym końcu, żeby nie zmienić numerów reszty. Skrzynka z narzędziami jest przy każdym wraku.
  const salvage = createRng(field.seed * 71 + 11);
  const beside = (rng: () => number, kind: HulkKind, at: Point & { turn: number }, one: NodeKind, radius: number) => {
    const { hull } = hulkShapes[kind];
    for (let attempt = 0; attempt < 900; attempt++) {
      const side = hull[Math.floor(rng() * hull.length)]!, angle = rng() * Math.PI * 2, away = side.radius + 1 + rng() * (attempt < 300 ? 2 : 6);
      const p = fromHulk(at, { x: side.x + Math.cos(angle) * away, z: side.z + Math.sin(angle) * away });
      if (!insideHex(p, 3) || shore(p) < 1.5 || field.heightAt(p.x, p.z) < 0.36 || near(p, 5).some((o) => o.kind !== "grass" && o.kind !== "flowers" && !isHulk(o.kind) && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + radius + 1.3)) continue;
      return add(one, p, 1, radius);
    }
  };
  // Każda rzecz ma swoje miejsce. Gdy akurat jest tam woda albo skała, szukamy wolnego obok kadłuba.
  const strip = ({ kind, at }: (typeof wrecked)[number], rng: () => number) => {
    const { salvage: places } = hulkShapes[kind], [scrap, plates] = SALVAGE[kind], used = new Map<NodeKind, number>();
    const parts: NodeKind[] = ["toolbox", ...Array<NodeKind>(scrap).fill(kind === "container" ? "scrapPile" : "tornPlate"), ...Array<NodeKind>(plates).fill("plating")];
    const before = items.length, wreck = items.find((o) => o.kind === kind && o.x === at.x && o.z === at.z)!;
    for (const one of parts) {
      const n = used.get(one) ?? 0, radius = 0, own = places[one]?.[n], p = own && fromHulk(at, own);
      used.set(one, n + 1);
      const hung = hulkShapes[kind].parts?.[one]?.[n];
      // Wisi na samym wraku, więc nie potrzebuje wolnej ziemi.
      if (hung) { add(one, fromHulk(at, hung), 1, 0, wreck.y + hung.y); items.at(-1)!.turn = at.turn + hung.turn; continue; }
      if (p && insideHex(p, 3) && shore(p) > 1.2 && field.heightAt(p.x, p.z) > 0.3 && !near(p, 5).some((o) => o.radius > 0 && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + radius + 0.6)) add(one, p, 1, radius);
      else beside(rng, kind, at, one, radius);
    }
    clearAfter(kind, before);
  };
  for (const one of wrecked) strip(one, salvage);
  // To, co wyrzuciło morze, też na końcu.
  const sea = createRng(field.seed * 79 + 41), late = (kind: ItemKind, count: number, apart: number, radius: number, room: number, fits: (p: Point) => boolean) => {
    for (let attempt = 0, placed = 0; attempt < 20_000 && placed < count; attempt++) {
      const p = { x: center.x + (sea() * 2 - 1) * CORNER, z: center.z + (sea() * 2 - 1) * CORNER };
      if (!insideHex(p, 3) || !fits(p) || !clear(p, false) || !offStream(p) || wrecked.some((o) => !far(p, o.at, hulkShapes[o.kind].room)) || near(p, room + 4).some((o) => o.kind !== "grass" && o.kind !== "flowers" && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + room) || near(p, apart).some((o) => o.kind === kind)) continue;
      add(kind, p, 1, radius);
      placed++;
    }
  };
  const flat = (p: Point) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([x, z]) => Math.abs(field.heightAt(p.x + x!, p.z + z!) - field.heightAt(p.x, p.z)) < 0.35);
  const ashore = (p: Point) => shore(p) > 1.5 && shore(p) < 12 && field.heightAt(p.x, p.z) > 0.3;
  late("washedPlank", 1, 0, 0, 1.4, ashore);
  // Posągi patrzą w głąb wyspy, plecami do morza.
  const facing = (p: Point) => Math.atan2(shore({ x: p.x + 4, z: p.z }) - shore({ x: p.x - 4, z: p.z }), shore({ x: p.x, z: p.z + 4 }) - shore({ x: p.x, z: p.z - 4 }));
  const { statues } = zoneAt(zone), roomy = (p: Point) => far(p, field.start, 40) && open(p) && dry(p) && flat(p);
  if (statues === "tiki") {
    late("tiki", 1, 0, 1, 2.6, (p) => roomy(p) && shore(p) > 26 && shore(p) < 75);
    const last = items.at(-1)!;
    if (last.kind === "tiki") last.turn = facing(last);
  }
  if (statues === "moai") for (let attempt = 0; attempt < 20_000; attempt++) {
    // Rząd pięciu głów wzdłuż brzegu, każda innej wielkości.
    const p = { x: center.x + (sea() * 2 - 1) * CORNER, z: center.z + (sea() * 2 - 1) * CORNER }, turn = facing(p), spots = [-2, -1, 0, 1, 2].map((i) => ({ x: p.x + Math.cos(turn) * i * 4.6, z: p.z - Math.sin(turn) * i * 4.6 }));
    if (!spots.every((o) => insideHex(o, 6) && shore(o) > 14 && shore(o) < 60 && roomy(o) && clear(o, false) && Math.abs(field.heightAt(o.x, o.z) - field.heightAt(p.x, p.z)) < 1 && !near(o, 6).some((one) => one.kind !== "grass" && one.kind !== "flowers" && one.kind !== "bush" && Math.hypot(one.x - o.x, one.z - o.z) < one.radius + 1.9))) continue;
    for (const o of spots) { add("moai", o, 0.95 + sea() * 0.4, 0.85); items.at(-1)!.turn = turn + (sea() - 0.5) * 0.16; }
    break;
  }
  // Fabuła: walizka Heleny leży na plaży, a jej obozy stoją w górach i u stóp wulkanu.
  for (const { kind, zone: home } of Object.values(pages)) if (home === zone && kind !== "stationLog") late(kind, 1, 0, kind === "fieldNotes" ? 0.9 : 0.4, 2.4, kind === "helenaCase" ? ashore : (p) => roomy(p) && shore(p) > 24 && shore(p) < 90);
  // Rzeczy w stacji badawczej: papiery, przyrządy i to, czego nie zdążono zabrać.
  for (const ruin of field.stations) {
    const lay = (kind: ItemKind, p: Point, radius: number) => { add(kind, p, 1, radius, ruin.topAt(p) ?? field.heightAt(p.x, p.z)); items.at(-1)!.turn = ruin.turn; };
    for (const [kind, x, z] of ruinShape(ruin.kind).loot) lay(kind, ruin.toWorld(x, z), kind === "locker" || kind === "crate" ? 0.45 : 0);
    const gauge = gaugeOf(ruin);
    if (gauge) lay("seismograph", gauge, 0.45);
  }
  // Węże na drzewach dopisujemy na samym końcu. Wiszą tam, gdzie nie ma lian ani innych przeszkód.
  if (wild) {
    const trees = items.filter((o) => o.kind === "tree" && insideHex(o, 25)), hung: Point[] = [];
    for (let tries = 0; tries < 400 && hung.length < TREE_SNAKES && trees.length; tries++) {
      const tree = trees[Math.floor(rng() * trees.length)]!, turn = rng() * Math.PI * 2, scale = 1 + rng() * 0.2, arm = VINE_ARM * scale;
      const p = { x: tree.x + Math.sin(turn) * arm, z: tree.z + Math.cos(turn) * arm };
      if (hung.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 45) || !dry(p) || near(p, 6).some((o) => o !== tree && (o.kind === "vine" || o.site !== undefined || (o.radius > 0 && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + 1.2)))) continue;
      add("treeSnake", p, scale, 0);
      items.at(-1)!.turn = turn;
      hung.push(p);
    }
  }
  // Zapasowe części przy wrakach.
  const more = createRng(field.seed * 101 + 17);
  for (const { kind, at } of wrecked) for (const one of hulks.find((hulk) => hulk.zone === zone && hulk.kind === kind)?.spare ?? []) { const before = items.length; beside(more, kind, at, one, 0); clearAfter(kind, before); }
  // Kadłub statku, z którego wypadł rozbitek. Na samym końcu, bo dawniej dało się przez niego przejść.
  const ship = items.find(({ kind }) => kind === "wreck");
  if (ship) for (const [along, radius] of WRECK_HULL) add("hull", { x: ship.x + Math.sin(ship.turn) * along, z: ship.z + Math.cos(ship.turn) * along }, 1, radius);
  // Agawa lubi słońce, więc rośnie na plażach, sawannie i zboczach. Też dopisana na końcu. W nowym świecie jej miejsca losuje `agave.ts`.
  if (!isSplit()) late("agavePlant", AGAVE[field.biome] ?? 0, 24, 0.3, 1.2, (p) => open(p) && shore(p) > 16 && dry(p));
  // Worek, który fale wyrzuciły obok statku.
  for (let i = 0; ship && i < 24; i++) {
    const angle = ship.turn + (i % 2 ? -1 : 1) * i * 0.13, away = 7.5 + (i % 3), p = { x: ship.x + Math.sin(angle) * away, z: ship.z + Math.cos(angle) * away };
    if (!dry(p) || near(p, 1.4).length) continue;
    add("oldSack", p, 1, 0);
    break;
  }
  // Zioła na leki i skrzynki z lekami przy wrakach.
  const [herb, clumps] = HERBS[field.biome] ?? ["aloePlant", 0];
  late(herb, clumps, 30, 0.15, 1, (p) => (herb === "guacoPlant" || open(p)) && shore(p) > 16 && dry(p));
  for (const { kind, at } of wrecked) if (kind !== "container") beside(more, kind, at, "firstAidBox", 0.3);
  // Dawniej leżały tu kompasy i mapa. Teraz ma je każdy, a puste numery zostają, żeby nie przesunąć następnych rzeczy.
  const gone = new Set<number>();
  for (const { kind, at } of wrecked) if (kind !== "container") { const before = items.length; beside(more, kind, at, "stone", 0.2); if (items.length > before) gone.add(before); }
  if (ship) for (const side of [1, -1]) for (let i = 0; i < 40; i++) {
    const angle = ship.turn + side * (0.55 + i * 0.07), away = 7 + (i % 4), p = { x: ship.x + Math.sin(angle) * away, z: ship.z + Math.cos(angle) * away };
    if (!dry(p) || near(p, 1.4).length) continue;
    add("stone", p, 1, 0);
    gone.add(items.length - 1);
    break;
  }
  // Sztorm, który rozbił statek, postrącał też kokosy, więc pierwsze dni są łatwiejsze. Te już nie wracają.
  if (ship) {
    const palms = items.filter(({ kind }) => kind === "palm").map((palm) => ({ palm, away: Math.hypot(palm.x - ship.x, palm.z - ship.z) })).filter(({ away }) => away > 9).sort((a, b) => a.away - b.away);
    let left = WINDFALL;
    for (let i = 0; i < palms.length && left > 0; i += 2) {
      const { palm } = palms[i]!, angle = rng() * Math.PI * 2, p = { x: palm.x + Math.sin(angle) * (palm.radius + 1.5), z: palm.z + Math.cos(angle) * (palm.radius + 1.5) };
      if (!dry(p) || near(p, 1.4).length) continue;
      add("coconut", p, 1.4, 0);
      left--;
    }
  }
  // Koryto i brzegi rzeki: pojedyncze kamienie w nurcie, a dookoła krzaki, pałki, trawa i kwiaty. Woła się to na samym końcu.
  const banks = (second: boolean) => {
    const wet = createRng(field.seed * 223 + 7), below = (p: Point) => land.heightAt(p.x, p.z);
    for (const { bends, twin } of land.rivers) if (Boolean(twin) === second) for (let n = 2; n + 1 < bends.length; n++) {
      const a = bends[n]!, b = bends[n + 1]!, long = Math.hypot(b.x - a.x, b.z - a.z) || 1, across = { x: -(b.z - a.z) / long, z: (b.x - a.x) / long };
      const put = (kind: ItemKind, off: number, scale: number, radius: number, gap: number) => {
        const slide = wet(), p = { x: a.x + (b.x - a.x) * slide + across.x * off, z: a.z + (b.z - a.z) * slide + across.z * off };
        if (!insideHex(p, 1) || shore(p) < 6 || !clear(p, true) || near(p, gap + 1.5).some((o) => !washed.has(o) && o.kind !== "grass" && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + gap)) return;
        // Zakręt mógłby zawrócić, więc pytamy o prawdziwą odległość od nurtu.
        const stream = land.streamAt(p.x, p.z);
        if (stream && (Math.abs(off) < a.half ? stream.off < stream.half : stream.off > stream.half - 0.2)) add(kind, p, scale, radius, below(p));
      };
      if (wet() < RIVERBANK.rocks) put("rock", (wet() * 2 - 1) * a.half * 0.8, 0.35 + wet() * wet() * 0.9, 0.7, 1.1);
      // Kłoda, którą przyniósł nurt, utknęła przy brzegu.
      if (wet() < RIVERBANK.logs) put("fallenLog", (wet() < 0.5 ? -1 : 1) * a.half * (0.6 + wet() * 0.3), 0.9 + wet() * 0.4, 0.5, 1.2);
      // Kępy wodorostów między kamykami, położone z prądem.
      for (let i = 0; i < 2; i++) if (wet() < RIVERBANK.weeds) { put("riverWeed", (wet() < 0.5 ? -1 : 1) * a.half * (0.15 + wet() * 0.75), 0.75 + wet() * 0.6, 0, 0.7); const last = items.at(-1)!; if (last.kind === "riverWeed") last.turn = Math.atan2(b.x - a.x, b.z - a.z) + (wet() - 0.5) * 0.5; }
      if (wet() < RIVERBANK.stones) put("stone", (wet() < 0.5 ? -1 : 1) * a.half * (0.6 + wet() * 0.35), 0.9 + wet() * 0.3, 0, 0.6);
      for (const side of [-1, 1]) {
        if (wet() < RIVERBANK.bushes) put("bush", side * (a.half + 1.7 + wet() * 3), 0.8 + wet() * 1.1, 0, 1.6);
        if (wet() < RIVERBANK.rushes) for (let i = 0; i < 2; i++) put("bulrush", side * (a.half + wet() * 1.1), 0.7 + wet() * 0.6, 0, 0.5);
        if (wet() < RIVERBANK.flowers) put("flowers", side * (a.half + 1.6 + wet() * 2.6), 1 + wet() * 0.6, 0, 0.8);
        for (let i = 0; i < 2; i++) put("grass", side * (a.half + 1.1 + wet() * 3.4), 1 + wet() * 0.9, 0, 0.7);
      }
    }
  };
  // Cypel: płaskie głazy wzdłuż brzegu, wysokie skały na końcu i kępy małży tuż nad wodą.
  const headland = () => {
    const rough = createRng(field.seed * 229 + 11), { x, z, way } = land.capes.find((cape) => cape.zone === zone)!, stood: Point[] = [];
    const put = (kind: ItemKind, count: number, deep: readonly [number, number], gap: number, scale: readonly [number, number], radius: number, sunk: number, from = -4) => {
      for (let attempt = 0, placed = 0; attempt < 3000 && placed < count; attempt++) {
        const t = from + rough() * (HEADLAND.long + 8 - from), s = (rough() * 2 - 1) * 15, p = { x: x + way.x * t - way.z * s, z: z + way.z * t + way.x * s }, in_ = land.capeAt(p.x, p.z);
        if (in_ < deep[0] || in_ > deep[1] || stood.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < gap)) continue;
        const size = scale[0] + rough() * (scale[1] - scale[0]);
        add(kind, p, size, radius, land.heightAt(p.x, p.z) - sunk * size);
        stood.push(p);
        placed++;
      }
    };
    put("seaCliff", HEADLAND.cliffs, [0.2, 3.2], 5, [2, 4.2], 0.5, 0.12, 12);
    put("seaSlab", HEADLAND.slabs, [-2.2, 0.2], 3.6, [2, 3.4], 0.5, 0.12);
    put("musselBed", HEADLAND.mussels, [-1.7, 1.2], 1.9, [1.2, 1.6], 0, 0.06, 2);
  };
  // Mokradła: pałki i lilie na rozlewiskach i wokół bagiennego jeziorka oraz martwe drzewa. Dopisane po jagodach, więc nie zmieniają numerów.
  const bog = () => {
    const wet = createRng(field.seed * 211 + 9), pool = (p: Point) => shore(p) > 38 && field.heightAt(p.x, p.z) < -0.05, spare = (p: Point, gap: number) => insideHex(p, 2) && clear(p, true) && near(p, gap).length === 0;
    const scatter = (kind: ItemKind, count: number, gap: number, scale: readonly [number, number], radius: number, y: (p: Point) => number, fits: (p: Point) => boolean) => {
      for (let attempt = 0, placed = 0; attempt < 40_000 && placed < count; attempt++) {
        const p = { x: center.x + (wet() * 2 - 1) * CORNER, z: center.z + (wet() * 2 - 1) * CORNER };
        if (!fits(p) || !spare(p, gap)) continue;
        add(kind, p, scale[0] + wet() * (scale[1] - scale[0]), radius, y(p));
        placed++;
      }
    };
    const ground = (p: Point) => field.heightAt(p.x, p.z);
    // Pałki rosną najgęściej na brzegu rozlewisk.
    scatter("bulrush", 1300, 1.1, [0.9, 1.7], 0, ground, (p) => shore(p) > 36 && ground(p) < 0.3 && ground(p) > -0.3);
    scatter("lilyPads", 330, 2, [0.8, 1.5], 0, () => 0.03, (p) => pool(p) && ground(p) < -0.18);
    scatter("deadTree", 46, 7, [1.6, 2.6], 0.3, ground, (p) => open(p) && shore(p) > 40 && ground(p) < 0.7);
    if (field.pond) for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2 + wet() * 0.2, away = POND.radius + (i % 3 ? 1.2 : -4), p = { x: field.pond.x + Math.cos(angle) * away, z: field.pond.z + Math.sin(angle) * away };
      if (i % 3) { if (near(p, 1.2).every(({ kind }) => kind === "water")) add("bulrush", p, 1 + wet() * 0.5, 0); } else add("lilyPads", p, 1 + wet() * 0.4, 0, POND.level + 0.03);
    }
  };
  // Jagody, listki i grzyby na leki. Na każdym terenie rośnie co innego, żeby po pełny zestaw trzeba było wędrować.
  for (const [kind, count] of FORAGE[field.biome] ?? []) late(kind, count, 26, 0, 1, (p) => shore(p) > 14 && dry(p));
  if (field.biome === "swamp") bog();
  if (field.biome === "beach") for (const [kind, count, apart] of STRAND.finds) late(kind, count, apart, 0, 1, (p) => shore(p) > 9 && shore(p) < STRAND.wide && dry(p));
  // Więcej włókna, lian i skał. Dopisane na samym końcu, więc numery wcześniejszych rzeczy się nie zmieniają.
  if (field.start) {
    const { start } = field;
    late("fiberPlant", BOUNTY.start, 7, 0, 0.8, (p) => shore(p) > 9 && !far(p, start, 70) && far(p, start, 8) && dry(p));
  }
  for (const [kind, count, apart] of BOUNTY[lush ? "lush" : "open"]) late(kind, count, apart, kind === "boulder" ? 0.6 : 0, 1, (p) => shore(p) > 9 && (kind === "fiberPlant" ? lush || field.biome !== "beach" || shore(p) < STRAND.wide * 1.6 : shore(p) > 20 && open(p)) && dry(p));
  late("oreVein", yields("ore", zone) ? ORE[field.biome] ?? 0 : 0, 26, 0.7, 1.2, (p) => open(p) && shore(p) > 40 && dry(p));
  if (lush) {
    const trees = items.filter((o) => o.kind === "tree" && insideHex(o, 6) && o.y > 0.3);
    for (let tries = 0, hung = 0; tries < 3000 && hung < BOUNTY.vines && trees.length; tries++) {
      const tree = trees[Math.floor(sea() * trees.length)]!, turn = sea() * Math.PI * 2, scale = 1 + sea() * 0.2, arm = VINE_ARM * scale;
      const p = { x: tree.x + Math.sin(turn) * arm, z: tree.z + Math.cos(turn) * arm };
      if (hostOf(p, near(p, 5)) !== tree || near(p, 11).some((o) => o.kind === "vine" || o.kind === "treeSnake") || near(p, 3).some((o) => o !== tree && o.radius > 0 && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + 1)) continue;
      add("vine", p, scale, 0);
      items.at(-1)!.turn = turn;
      hung++;
    }
  }
  // Deski z rozbitych statków: rzadkie, ale na pierwszą łopatę starczą, zanim znajdzie się piła.
  late("washedPlank", field.wreck ? PLANKS.start : PLANKS.beach, 30, 0, 1.2, ashore);
  // Kauczukowce w wilgotnych lasach.
  const trees = RUBBER[field.biome] ?? 0;
  late("rubberTree", !isSplit() ? trees : yields("rubber", zone) ? Math.round(trees * 1.5) : zoneAt(zone).island === 0 && field.biome === "jungle" ? 2 : 0, 22, 0.38, 1, (p) => shore(p) > 24 && dry(p) && far(p, field.start, 14));
  // Przybory do szycia z walizek rozbitków: bez nich nikt by nie szył, zanim dopłynie po agawę.
  if (isSplit() && !yields("agave", zone)) late("sewingBox", 1, 0, 0, 1, (p) => shore(p) > 5 && shore(p) < STRAND.wide && dry(p));
  // Więcej statków, do których się wchodzi.
  if (isSplit()) for (const hulk of strandings) if (hulk.zone === zone) {
    const rng = createRng(field.seed * 107 + zone), before = wrecked.length;
    strand(hulk, rng, true);
    for (const one of wrecked.slice(before)) strip(one, rng);
  }
  // Tykwy płożą się po ziemi w dżungli.
  if (field.biome === "jungle") late("gourdVine", GOURDS, 40, 0, 1, (p) => shore(p) > 14 && dry(p) && far(p, field.start, 10));
  if (field.biome === "beach") late("stone", STRAND.pebbles, 6, 0, 1, (p) => shore(p) > 6 && shore(p) < STRAND.wide && dry(p));
  // Grzyby lubią wilgoć: przybywa ich przy rozlewiskach i w głębi dżungli, a na pniach rosną lakownice.
  const { rings, trunks } = FUNGI[field.biome] ?? { rings: [], trunks: 0 };
  for (const [kind, count] of rings) late(kind, count, 14, 0, 0.8, (p) => dry(p) && isDamp(field, field.biome, p));
  if (trunks) {
    const hosts = items.filter((o) => o.kind === "tree" && insideHex(o, 6) && o.y > 0.3 && shore(o) > 30);
    for (let tries = 0, grown = 0; tries < 3000 && grown < trunks && hosts.length; tries++) {
      const tree = hosts[Math.floor(sea() * hosts.length)]!, p = barkOf(tree, Math.floor(sea() * 16));
      if (!p || near(p, 30).some((o) => o.kind === "treeFungus") || near(p, 3).some((o) => o !== tree && o.radius > 0)) continue;
      add("treeFungus", p, 1, 0, tree.y);
      items.at(-1)!.turn = p.turn;
      grown++;
    }
  }
  // Zdziczały ogródek z sadzonkami: jeden na heksie, trochę w głębi lądu.
  if (GARDENS.has(field.biome)) late("wildGarden", 1, 0, 0, 2.6, (p) => shore(p) > 14 && dry(p) && open(p) && far(p, field.start, 14));
  for (const o of cleared) { o.kind = "hull"; o.radius = 0; }
  // Ładunek statków leży w ich wnętrzu. Przenosi się dopiero na końcu, więc numery i miejsca reszty się nie zmieniają.
  for (const { kind, at } of wrecked) if (isBeached(kind)) {
    const ship = items.find((o) => o.kind === kind && o.x === at.x && o.z === at.z)!, cargo = items.filter((o) => STOWED.has(o.kind) && !far(o, at, hulkShapes[kind].room));
    holds[kind].berths.forEach((berth, i) => { const one = cargo[i]; if (one) Object.assign(one, fromHulk(at, berth), { y: ship.y + berth.y, turn: at.turn + berth.turn }); });
  }
  // Na dużej wyspie też jest glina, ale mało: kilka dołów na całą wyspę.
  if (currentLayout()?.wide && !currentLayout()?.shared && bigClay(land.seed).has(zone)) litter("clayPit", 1, 30, anywhere, (p) => {
    const stream = land.streamAt(p.x, p.z);
    return shore(p) > 16 && (!stream || stream.off > stream.half + 3) && land.capeAt(p.x, p.z) < -5;
  });
  // Rzeka zabiera to, co stało w korycie, razem z lianami i grzybami na zabranych drzewach. Reszta przy brzegu opada na nowy grunt.
  const washed = new Set<FieldItem>();
  if (land.rivers.length) {
    for (const o of items) { const stream = land.streamAt(o.x, o.z); if (stream && stream.off < stream.half + 1.3) washed.add(o); }
    for (const o of items) if (clings(o)) { const host = hostOf(o, near(o, 5)); if (host && washed.has(host)) washed.add(o); }
    for (const o of items) if (!washed.has(o) && !offStream(o)) o.y += land.heightAt(o.x, o.z) - field.heightAt(o.x, o.z);
    banks(false);
  }
  // To, co stałoby w skalnym cyplu, znika, a reszta na jego skraju staje na nowym gruncie.
  if (land.capes.some((cape) => cape.zone === zone)) {
    for (const o of items) { const deep = land.capeAt(o.x, o.z); if (deep > -5) { if (o.radius > 0 || deep > -1 || clings(o)) washed.add(o); else o.y = land.heightAt(o.x, o.z); } }
    headland();
  }
  // Rzadkie surowce na głównej wyspie, dla trybu „Na luzie”. Na samym końcu, po rzece i cyplach, więc numery reszty się nie zmieniają.
  if (currentLayout()?.homely && zoneAt(zone).island === 0) for (const [kind, count, radius] of HOMELY) {
    const before = items.length;
    late(kind, count, 18, radius, 1, (p) => {
      const stream = land.streamAt(p.x, p.z);
      return shore(p) > 14 && dry(p) && open(p) && far(p, field.start, 14) && (!stream || stream.off > stream.half + 3) && land.capeAt(p.x, p.z) < -5;
    });
    for (const o of items.slice(before)) o.y = land.heightAt(o.x, o.z);
  }
  // Skalny przylądek bywa tuż przy osadzie. Skały, które stanęłyby w środku, znikają, a numery reszty się nie zmieniają.
  const village = field.stations.find(({ kind }) => kind === "village");
  // Dzikie krzewy kawy, rzadkie i tylko na wzgórzach. Na samym końcu, żeby nie zmienić numerów innych rzeczy.
  // Krzew zostaje zawsze, a same ziarna (`coffeeBush`) znikają po zebraniu i z czasem wracają w tym samym miejscu.
  if (field.biome === "hills") {
    const before = items.length;
    late("coffeePlant", COFFEE_BUSHES, 9, 0, 1.6, (p) => {
      const stream = land.streamAt(p.x, p.z);
      return shore(p) > 24 && dry(p) && open(p) && far(p, field.start, 14) && (!stream || stream.off > stream.half + 3) && land.capeAt(p.x, p.z) < -5;
    });
    // Numery mają własne, stałe, więc nie zależą od tego, ile rzeczy stoi na heksie przed nimi.
    for (const [n, bush] of items.slice(before).entries()) {
      bush.y = land.heightAt(bush.x, bush.z);
      bush.id = worldId(zone, COFFEE_IDS + n * 2);
      add("coffeeBush", bush, bush.scale, 0, bush.y);
      Object.assign(items.at(-1)!, { id: worldId(zone, COFFEE_IDS + n * 2 + 1), turn: bush.turn, tint: bush.tint });
    }
  }
  // Brzegi drugiej rzeki na samym końcu i z własnymi numerami, więc numery reszty są jak w świecie bez niej.
  if (land.rivers.length) {
    const before = items.length;
    banks(true);
    for (const [n, one] of items.slice(before).entries()) one.id = worldId(zone, TWIN_IDS + n);
  }
  // Ławic przy brzegu już nie ma (ryby pływają po całym morzu, `fishing.ts`), ale ich numery zostają zajęte.
  return items.filter((o) => !washed.has(o)).filter(({ kind, id, ...p }) => !gone.has(idInZone(id)) && kind !== "fish" && kind !== "snake" && kind !== "treeSnake" && ((kind !== "spire" && kind !== "chest") || !village?.within(p, 1)));
}

/** To z ładunku i sprzętu statku stoi w jego wnętrzu. */
const STOWED: ReadonlySet<string> = new Set(["shipBox", "crate", "barrel", "suitcase", "toolbox", "wreckPanel"]);
/** Dodatkowe rośliny na sznurki i liny oraz głazy na budowę: rodzaj, ile sztuk i jak daleko od siebie. `start` to włóknista trawa przy statku. */
const BOUNTY = {
  start: 8,
  vines: 34,
  open: [["fiberPlant", 26, 12], ["boulder", 12, 20]],
  lush: [["fiberPlant", 22, 14], ["boulder", 14, 20]],
} as const satisfies { start: number; vines: number; open: readonly (readonly [NodeKind, number, number])[]; lush: readonly (readonly [NodeKind, number, number])[] };
/** Ile krzewów kawy rośnie na wzgórzach jednego heksu. */
const COFFEE_BUSHES = 2;
/** Od tego numeru na heksie liczą się krzewy kawy i ich ziarna. */
const COFFEE_IDS = 15_800;
const TWIN_IDS = 13_000;
/** Ile pędów z tykwami rośnie na heksie dżungli. */
const GOURDS = 4;
/** Na jakich terenach zostały stare ogródki. */
const GARDENS: ReadonlySet<BiomeId> = new Set(["jungle", "hills", "savanna"]);
/** Ile kauczukowców rośnie na heksie. */
const RUBBER: Partial<Record<BiomeId, number>> = { jungle: 12, swamp: 4 };
/** Ile razy na plaży leżą deski wyrzucone przez morze (po jednej albo dwie). */
const PLANKS = { start: 3, beach: 1 } as const;
/** Żyły rudy poza szczytami gór. Każda wyspa ma dzięki nim własny metal. */
const ORE: Partial<Record<BiomeId, number>> = { jungle: 3, savanna: 3, hills: 7, swamp: 2, mountains: 8, volcano: 5 };

/**
 * Na przetrwanie wystarcza pas wzdłuż plaży: patyki, kamienie i włókno na pierwsze narzędzia, ogień i szałas oraz trochę jedzenia.
 * Kłody, głazy, bambus i żywica na większą bazę leżą głównie w głębi wyspy.
 */
export const STRAND = {
  wide: 58,
  /** Dodatkowe kamienie na piasku, bo na nóż, siekierę i obłożenie ogniska idzie ich najwięcej. */
  pebbles: 12,
  finds: [["stickPile", 12, 13], ["fiberPlant", 10, 13], ["stone", 14, 8], ["redBerryBush", 4, 26], ["wildPotato", 2, 40], ["pineapplePlant", 2, 40], ["leafPlant", 3, 26]],
} as const satisfies { wide: number; pebbles: number; finds: readonly (readonly [NodeKind, number, number])[] };
/** Co dziko rośnie na heksie i ile tego jest. */
const FORAGE: Partial<Record<BiomeId, readonly (readonly ["redBerryBush" | "wolfBerryBush" | "mintPatch" | "plantainPatch" | "boleteRing" | "amanitaRing", number])[]>> = {
  beach: [["plantainPatch", 5], ["redBerryBush", 3], ["mintPatch", 2]],
  jungle: [["redBerryBush", 3], ["wolfBerryBush", 4], ["mintPatch", 4], ["boleteRing", 2]],
  savanna: [["plantainPatch", 5], ["redBerryBush", 4]],
  swamp: [["mintPatch", 5], ["amanitaRing", 5], ["wolfBerryBush", 4]],
  hills: [["plantainPatch", 4], ["mintPatch", 3], ["boleteRing", 4]],
  mountains: [["boleteRing", 4], ["amanitaRing", 4], ["plantainPatch", 3]],
};

/** Jak często, co kilka metrów rzeki, trafia się kamień w nurcie i roślina na każdym z brzegów. */
const RIVERBANK = { rocks: 0.5, logs: 0.09, weeds: 0.55, stones: 0.1, bushes: 0.42, rushes: 0.3, flowers: 0.2 };
/** Tyle kokosów leży na początku gry pod palmami przy statku. */
const WINDFALL = 10;
/** Ile kęp aloesu i guako jest na heksie. */
const HERBS: Partial<Record<BiomeId, readonly ["aloePlant" | "guacoPlant", number]>> = { beach: ["aloePlant", 4], savanna: ["aloePlant", 4], hills: ["aloePlant", 4], jungle: ["guacoPlant", 5], swamp: ["guacoPlant", 4] };
/** Ile kęp agawy jest na heksie. */
const AGAVE: Partial<Record<BiomeId, number>> = { savanna: 7, beach: 4, hills: 3, mountains: 3 };
/** Tyle węży zwisa z drzew na jednym heksie dżungli. */
const TREE_SNAKES = 7;
/** Ile złomu i blach leży przy wraku. */
const SALVAGE: Record<HulkKind, readonly [number, number]> = { plane: [5, 3], ship: [6, 3], freighter: [6, 3], container: [3, 2] };

/** Kadłub statku ze startu: odległość od środka w stronę dziobu i promień. */
const WRECK_HULL: readonly (readonly [number, number])[] = [[-5, 1.4], [-2.8, 2.1], [0, 2.3], [2.8, 2.1], [5, 1.4]];

/** Ile dodatkowych grzybów rośnie w wilgotnych miejscach, w tym na pniach drzew. */
const FUNGI: Partial<Record<BiomeId, { rings: readonly (readonly [Mushroom, number])[]; trunks: number }>> = {
  jungle: { rings: [["boleteRing", 7]], trunks: 6 },
  swamp: { rings: [["amanitaRing", 8], ["boleteRing", 8]], trunks: 3 },
};
/** Czy grzyby lubią to miejsce: brzeg rozlewiska na bagnach, a w dżungli jej głąb. */
export const isDamp = (land: Pick<Land, "heightAt" | "shoreAt">, biome: BiomeId, { x, z }: Point): boolean =>
  biome === "swamp" ? land.shoreAt(x, z) > 30 && [[3, 0], [-3, 0], [0, 3], [0, -3]].some(([i, j]) => land.heightAt(x + i!, z + j!) < -0.05) : land.shoreAt(x, z) > (biomes[biome].lush ? 60 : 24);
/** Czy ta rzecz trzyma się drzewa: liana zwisa z konara, a grzyb rośnie na pniu. */
export const clings = ({ kind }: { kind: ItemKind }) => kind === "vine" || kind === "treeFungus";
/** Grzyby na pniu tego drzewa. */
export const fungiOn = (tree: FieldItem, among: readonly FieldItem[]): FieldItem[] => (tree.kind === "tree" ? among.filter((o) => o.kind === "treeFungus" && Math.hypot(o.x - tree.x, o.z - tree.z) < 3 && hostOf(o, among) === tree) : []);

/** Drzewo, z którego zwisa liana. */
export function hostOf(vine: Point, among: readonly FieldItem[]): FieldItem | null {
  let best: FieldItem | null = null, distance = 5;
  for (const o of among) {
    const d = o.kind === "tree" ? Math.hypot(o.x - vine.x, o.z - vine.z) : Infinity;
    if (d < distance) { distance = d; best = o; }
  }
  return best;
}

const kinds: readonly ItemKind[] = [
  "palm", "tree", "mahogany", "acacia", "mangrove", "copal", "deadTree", "obsidianRock", "oreVein", "vent", "lava", "bush", "grass", "flowers", "rock", "spire", "wreck", "water", "cave", "temple", "fort", "bunker", "chest", "driftwood", "shell", "stone",
  "coconut", "fish", "leafPlant", "berryBush", "vine", "snake", "urn", "barrel", "crate",
  "plane", "ship", "freighter", "container", "hull", "suitcase", "shipBox", "sailRoll", "stickPile", "fallenFrond", "fiberPlant", "bambooClump", "reedBed", "fallenLog", "resinStump", "clayPit", "boulder", "bananaPlant", "mangoTree", "pineapplePlant", "wildPotato", "wildCorn", "toolbox", "scrapPile", "plating", "tiki", "moai", "helenaCase", "fieldNotes", "station", "seismograph", "stationLog", "village", "villageFire", "treeSnake", "fallenObsidian", "agavePlant", "aloePlant", "guacoPlant", "firstAidBox", "oldSack", "vestCase", "armourStand", "washedPlank", "rubberTree",
  "redBerryBush", "wolfBerryBush", "mintPatch", "plantainPatch", "boleteRing", "amanitaRing", "bulrush", "lilyPads", "sewingBox",
  "tornPlate", "cratePlate", "crateDoor", "seaCrate", "crateWall", "gourdVine", "treeFungus", "mooncapRing", "wildGarden", "riverWeed", "driftLog", "seaSlab", "seaCliff", "musselBed", "coffeePlant", "coffeeBush"
];
/** Tyle liczb opisuje jedną rzecz po spakowaniu. */
const SIZE = 10;
/** Pakuje rzeczy z heksu w jedną tablicę, żeby szybko przeszły z procesu w tle. Numer idzie razem z rzeczą, bo niektóre wypadają z listy. */
export function packItems(items: readonly FieldItem[]): Float32Array {
  const data = new Float32Array(items.length * SIZE);
  items.forEach((o, i) => data.set([kinds.indexOf(o.kind), o.x, o.y, o.z, o.scale, o.turn, o.tint, o.radius, o.site ?? -1, idInZone(o.id)], i * SIZE));
  return data;
}
export function unpackItems(zone: number, data: Float32Array): FieldItem[] {
  return Array.from({ length: data.length / SIZE }, (_, i) => {
    const [kind, x, y, z, scale, turn, tint, radius, site, id] = data.subarray(i * SIZE, i * SIZE + SIZE) as unknown as [number, number, number, number, number, number, number, number, number, number];
    return { id: worldId(zone, id), kind: kinds[kind]!, x, y, z, scale, turn, tint, radius, ...(site >= 0 && { site }) };
  });
}
