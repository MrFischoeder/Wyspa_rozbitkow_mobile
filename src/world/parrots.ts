import type { CreatureId } from "../game/data/creatures";
import { boughsOf, stretchOf, TRUNK } from "./boughs";
import type { Animal, Surroundings } from "./creatures";
import type { FieldItem } from "./fieldItems";
import { crownOf } from "./finds";
import type { Point } from "./hex";
import type { Walker } from "./walker";

// Papugi mieszkają w koronach drzew: siedzą na gałęziach, całym stadkiem przelatują na następne drzewo, a czasem siadają na trawie i coś dziobią.
// Bez Three.js. Skrzydła rusza `strides.ts`, który sam widzi, że ptak leci, siada albo siedzi.

interface Place extends Point { /** Wysokość nad poziomem morza. */ y: number; facing: number; tree?: FieldItem | undefined }
export interface Perching { act: "sit" | "fly" | "peck"; time: number; /** Ile potrwa to zajęcie. */ span: number; from: Point & { y: number }; to: Place; /** O tyle metrów w bok wygina się tor lotu i o tyle wznosi się w połowie. */ bend: number; arc: number; look: number }

export const PERCH = {
  /** Z tylu metrów wybierają drzewa i tyle lecą najdalej. */
  range: 34, least: 6,
  /** Metry na sekundę: mała papużka jest najszybsza. */
  speed: { macaw: 6.2, parrot: 5.6, parakeet: 7 } as Partial<Record<CreatureId, number>>,
  /** Siedzące w koronie płoszą się dopiero, gdy ktoś podejdzie pod samo drzewo. */
  under: 2.4,
  /** Tak blisko siebie wykluły się papugi z jednego stadka. */
  flock: 9, ground: 0.24,
} as const;

/** Wysokość wierzchu korony, przy skali 1. Suche drzewo nie ma korony, tylko konary przy pniu. */
const TOPS: Partial<Record<string, number>> = { tree: TRUNK + 1.05, mahogany: 4.55, acacia: 2.9, mangrove: 2.85, copal: 2.88 };

/** Taka część papug siada na konarach pod liśćmi, gdzie widać je z ziemi. */
const BOUGH = 0.78;

/** Miejsce w koronie: na wierzchu albo na konarze pod liśćmi, a na palmie u nasady liści. */
export function perchOn(tree: FieldItem, pick: number, other: number): Place {
  const { x, y, z, scale, turn, kind, id } = tree, facing = other * Math.PI * 2;
  if (kind === "palm") { const crown = crownOf(tree), out = 0.2 * scale; return { x: crown.x + Math.sin(facing) * out, z: crown.z + Math.cos(facing) * out, y: crown.y + 0.12 * scale, facing, tree }; }
  if (kind === "tree" && pick < BOUGH) {
    const all = boughsOf(id), { height, length, angle, lean } = all[Math.floor((pick / BOUGH) * all.length) % all.length]!, way = angle + turn, out = Math.sin(lean) * length * 0.55 * scale;
    return { x: x + Math.sin(way) * out, z: z + Math.cos(way) * out, y: y + (height + Math.cos(lean) * length * 0.55) * scale * stretchOf(id) + 0.04, facing: way + (other - 0.5), tree };
  }
  const top = TOPS[kind], out = (top ? 0.2 + pick * 0.45 : 0.1) * scale;
  return { x: x + Math.sin(facing) * out, z: z + Math.cos(facing) * out, y: y + (top ?? 1.6) * scale * (kind === "tree" ? stretchOf(id) : 1), facing, tree };
}

export function createParrots(walker: Walker, dry: (p: Point) => boolean, rng: () => number, near: () => readonly Animal[], stroll: (one: Animal, dt: number, around: Surroundings) => void) {
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
  const mates = (one: Animal) => near().filter((o) => o !== one && o.spawn.kind === one.spawn.kind && o.mood !== "dead" && !o.spawn.yard && distance(o.spawn, one.spawn) < PERCH.flock);
  const put = (one: Animal, x: number, z: number, y: number) => { one.x = x; one.z = z; one.lift = Math.max(0, y - walker.footing(one)); };
  const treesBy = (p: Point, far: number) => walker.treesBy(p, far).filter((tree) => !walker.crowded(tree));
  const settle = (one: Animal, to: Place, act: "sit" | "peck", span: number) => { one.perch = { act, time: 0, span, from: { x: one.x, z: one.z, y: to.y }, to, bend: 0, arc: 0, look: one.heading }; one.mood = "calm"; one.time = 0; one.goal = null; };
  const fly = (one: Animal, to: Place) => {
    const away = distance(one, to);
    one.mood = "calm";
    one.perch = { act: "fly", time: 0, span: 0.5 + away / PERCH.speed[one.spawn.kind]!, from: { x: one.x, z: one.z, y: walker.footing(one) + one.lift }, to, bend: (rng() - 0.5) * away * 0.5, arc: 0.6 + Math.min(3, away * 0.09), look: 0 };
  };
  /** Wolne miejsce na trawie, na którym da się usiąść i skąd widać gracza z daleka. */
  const lawn = (one: Animal, player: Point): Place | null => {
    for (let tries = 0; tries < 8; tries++) {
      const angle = rng() * Math.PI * 2, out = 3 + rng() * 9, p = { x: one.x + Math.sin(angle) * out, z: one.z + Math.cos(angle) * out };
      if (dry(p) && distance(p, player) > 12 && !walker.stopsShot(p.x, walker.footing(p) + 0.4, p.z)) return { ...p, y: walker.footing(p), facing: angle };
    }
    return null;
  };
  /** Wylot: na inne drzewo, a spłoszona jak najdalej od gracza. Fałsz, gdy nie ma dokąd. */
  const leave = (one: Animal, player: Point, scared: boolean): boolean => {
    const here = one.perch?.to.tree, home = distance(one, one.spawn) > PERCH.range;
    let trees = treesBy(one, PERCH.range).filter((tree) => tree !== here && distance(tree, one) > PERCH.least && (!home || distance(tree, one.spawn) < distance(one, one.spawn)));
    if (scared) { const far = trees.filter((tree) => distance(tree, player) > 12); trees = far.length ? far : trees; }
    if (!trees.length) return false;
    const tree = trees[Math.floor(rng() * trees.length)]!;
    fly(one, perchOn(tree, rng(), rng()));
    // Stadko leci razem: na to samo drzewo albo na sąsiednie, każda papuga chwilę po drugiej.
    const close = [tree, ...treesBy(tree, 7)];
    for (const mate of mates(one)) if (mate.perch && mate.perch.act !== "fly" && distance(mate, one) < 16) {
      mate.follow = close[Math.floor(rng() * close.length)];
      mate.perch.span = mate.perch.time + (scared ? 0.05 + rng() * 0.35 : 0.3 + rng() * 1.8);
    }
    return true;
  };

  /** Prowadzi papugę. Fałsz oznacza, że nie ma tu drzew i papuga zachowuje się jak zwykłe płochliwe zwierzę. */
  return (one: Animal, dt: number, around: Surroundings, shy: number): boolean => {
    const { player } = around, away = distance(one, player);
    if (!one.perch) {
      const trees = treesBy(one, 26);
      if (!trees.length) return false;
      // Z daleka od razu siedzi na drzewie, a przy graczu zaczyna na ziemi, żeby nie znikała mu sprzed oczu.
      if (away < 12) settle(one, { x: one.x, z: one.z, y: walker.footing(one), facing: one.heading }, "peck", 5 + rng() * 9);
      else { const seat = perchOn(trees[one.spawn.id % Math.min(4, trees.length)]!, rng(), rng()); put(one, seat.x, seat.z, seat.y); one.heading = seat.facing; settle(one, seat, "sit", 3 + rng() * 14); }
    }
    const now = one.perch!, { from, to } = now, scare = shy * (around.sneaking ? 0.5 : around.running ? 1.3 : 1);
    now.time += dt;
    if (one.mood === "flee" && now.act !== "fly") { if (!leave(one, player, true)) { one.perch = undefined; return false; } return true; }
    if (now.act === "fly") {
      one.mood = "calm";
      // Rozpędza się, a przed samym lądowaniem hamuje.
      const t = Math.min(1, now.time / now.span), s = t * t * (3 - 2 * t) * 0.55 + t * 0.45, long = Math.max(0.1, distance(from, to)), side = Math.sin(s * Math.PI) * now.bend, dx = (to.x - from.x) / long, dz = (to.z - from.z) / long;
      const before = { x: one.x, z: one.z }, x = from.x + (to.x - from.x) * s + dz * side, z = from.z + (to.z - from.z) * s - dx * side;
      put(one, x, z, Math.max(from.y + (to.y - from.y) * s + Math.sin(s * Math.PI) * now.arc, walker.footing({ x, z })));
      one.speed = distance(before, one) / Math.max(dt, 0.001);
      if (one.speed > 0.3) { const turn = Math.atan2(one.x - before.x, one.z - before.z) - one.heading; one.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9); }
      if (t < 1) return true;
      // Drzewo ścięto w trakcie lotu: leci dalej.
      if (to.tree && walker.crowded(to.tree)) { if (!leave(one, player, false)) one.perch = undefined; return true; }
      settle(one, to, to.tree ? "sit" : "peck", to.tree ? 6 + rng() * 20 : 7 + rng() * 10);
      return true;
    }
    const startled = now.act === "peck" ? away < scare : (away < PERCH.under && !around.sneaking) || walker.crowded(to.tree!);
    if (startled || now.time > now.span) {
      const { follow } = one;
      one.follow = undefined;
      if (follow && !walker.crowded(follow)) { fly(one, perchOn(follow, rng(), rng())); return true; }
      const grass = !startled && now.act === "sit" && rng() < PERCH.ground ? lawn(one, player) : null;
      if (grass) fly(one, grass);
      else if (!leave(one, player, startled)) { if (startled) { one.perch = undefined; return false; } now.time = 0; }
      return true;
    }
    if (now.act === "peck") { one.lift = 0; stroll(one, dt, around); return true; }
    // Na gałęzi co jakiś czas przekręca się w inną stronę, a gdy ktoś stoi blisko, patrzy na niego.
    put(one, to.x, to.z, to.y);
    if (rng() < dt * 0.22) now.look = away < 14 && rng() < 0.6 ? Math.atan2(player.x - one.x, player.z - one.z) : now.look + (rng() - 0.5) * 2.4;
    const turn = now.look - one.heading;
    one.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 4);
    return true;
  };
}
