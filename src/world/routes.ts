import type { Point } from "./hex";
import { WALK_SPEED, type Walker } from "./walker";

// Szukanie drogi z omijaniem drzew, budowli i ścian. Bez Three.js.

const HOP = 0.5, LOOKED = 3500;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
/** Droga dla kogoś, kto chodzi jak gracz. Null, gdy nie da się dojść. */
export function createRoute(walker: Walker, dry: (p: Point) => boolean): (from: Point, to: Point) => Point[] | null {
  /** Czy da się przejść prosto między dwoma bliskimi punktami, tak jak chodzi gracz. */
  const passes = (from: Point, to: Point): boolean => {
    const away = distance(from, to), next = walker.step({ x: from.x, z: from.z }, { x: (to.x - from.x) / away, z: (to.z - from.z) / away }, away / WALK_SPEED);
    return distance(next, to) < 0.12 && !next.level && dry(next);
  };
  const straight = (from: Point, to: Point): boolean => {
    const steps = Math.ceil(distance(from, to) / HOP);
    for (let i = 0; i < steps; i++) {
      const at = (n: number) => ({ x: from.x + ((to.x - from.x) * n) / steps, z: from.z + ((to.z - from.z) * n) / steps });
      if (!passes(at(i), at(i + 1))) return false;
    }
    return true;
  };
  return (from: Point, to: Point): Point[] | null => {
    if (distance(from, to) < 0.05 || straight(from, to)) return [to];
    // Szukanie drogi po siatce co pół metra, zaczętej w miejscu, z którego ktoś rusza.
    const key = (i: number, j: number) => (i + 500) * 1000 + j + 500, spot = (i: number, j: number) => ({ x: from.x + i * HOP, z: from.z + j * HOP });
    const nodes = new Map<number, { i: number; j: number; cost: number; before: number; done: boolean }>([[key(0, 0), { i: 0, j: 0, cost: 0, before: -1, done: false }]]);
    // Kolejka w kubełkach co ćwierć metra, bo zwykłe szukanie najmniejszego byłoby za wolne.
    const queue: number[][] = [], push = (id: number, value: number) => { (queue[Math.floor(value * 4)] ??= []).push(id); };
    push(key(0, 0), distance(from, to) * 1.2);
    for (let level = 0, looked = 0; level < queue.length && looked < LOOKED;) {
      const id = queue[level]?.pop();
      if (id === undefined) { level++; continue; }
      const one = nodes.get(id)!;
      if (one.done) continue;
      one.done = true;
      looked++;
      const here = spot(one.i, one.j);
      if (distance(here, to) < HOP * 1.5 && (distance(here, to) < 0.05 || passes(here, to))) {
        const path = [to];
        for (let at = id; at >= 0; at = nodes.get(at)!.before) { const { i, j } = nodes.get(at)!; path.unshift(spot(i, j)); }
        // Zygzak po kratkach prostuje się tam, gdzie da się iść na wprost.
        const short = [path[0]!];
        for (let at = 0; at < path.length - 1;) { let next = Math.min(path.length - 1, at + 14); while (next > at + 1 && !straight(path[at]!, path[next]!)) next--; short.push(path[next]!); at = next; }
        return short.slice(1);
      }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const i = one.i + di, j = one.j + dj, next = key(i, j), cost = one.cost + Math.hypot(di, dj) * HOP, known = nodes.get(next);
        if (Math.abs(i) > 400 || Math.abs(j) > 400 || (known && (known.done || known.cost <= cost)) || !passes(here, spot(i, j))) continue;
        nodes.set(next, { i, j, cost, before: id, done: false });
        push(next, Math.max(level / 4, cost + distance(spot(i, j), to) * 1.2));
      }
    }
    return null;
  };
}
