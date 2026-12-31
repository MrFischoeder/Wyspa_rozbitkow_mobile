import { fromPlan, toPlan } from "../game/plan";
import type { Point } from "./hex";

// Ustawianie mebli i skrzyń pod kątem prostym, równo przy ścianie i przy sobie. Bez Three.js.

/** Prostokąt na ziemi: `w` wzdłuż własnej osi x, `d` wzdłuż z, a `turn` tak jak w budowlach i pojemnikach. */
export interface Rect extends Point { turn: number; w: number; d: number }

/** Z tylu metrów rzecz sama dosuwa się do ściany albo sąsiada. */
export const SNAP = 0.45;
/** Szczelina między meblami i od środka ściany, w metrach. */
const GAP = 0.03, FROM_WALL = 0.13;
const QUARTER = Math.PI / 2;

const spots = (r: Rect, list: readonly (readonly [number, number])[]) => list.map(([i, k]) => fromPlan(r, { x: (i * r.w) / 2, z: (k * r.d) / 2 }));
const corners = (r: Rect) => spots(r, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
/** Narożniki i środki boków: nimi sprawdza się, czy rzecz nie wchodzi w ścianę. */
export const outline = (r: Rect) => spots(r, [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]);

/** Czy dwa prostokąty zachodzą na siebie. Zetknięcie bokami to jeszcze nie zachodzenie. */
export function overlaps(a: Rect, b: Rect): boolean {
  const first = corners(a), second = corners(b);
  return [a.turn, a.turn + QUARTER, b.turn, b.turn + QUARTER].every((angle) => {
    const along = (p: Point) => p.x * Math.cos(angle) - p.z * Math.sin(angle), one = first.map(along), two = second.map(along);
    return Math.min(...one) < Math.max(...two) - 0.005 && Math.min(...two) < Math.max(...one) - 0.005;
  });
}

/** Obrót pod kątem prostym do `base`, najbliższy temu, jak patrzy gracz. `quarter` to dodatkowe ćwierć obrotu z przycisku. */
export const squareTurn = (facing: number, base: number, quarter = 0) => base + (Math.round((facing - base) / QUARTER) + quarter) * QUARTER;

/** Dosuwa rzecz do ścian i sąsiadów stojących pod tym samym kątem prostym. */
export function snap(wanted: Rect, others: readonly Rect[], walls: readonly (readonly [Point, Point])[]): Point {
  const frame = { x: 0, z: 0, turn: wanted.turn }, start = toPlan(frame, wanted), half = { x: wanted.w / 2, z: wanted.d / 2 };
  const near = others.filter((one) => Math.abs(Math.sin(2 * (one.turn - wanted.turn))) < 0.02).map((one) => {
    const across = Math.abs(Math.sin(one.turn - wanted.turn)) > 0.7;
    return { at: toPlan(frame, one), half: { x: (across ? one.d : one.w) / 2, z: (across ? one.w : one.d) / 2 } };
  });
  const lines = walls.map(([a, b]) => [toPlan(frame, a), toPlan(frame, b)] as const);
  const spot = { x: start.x, z: start.z };
  for (const [axis, side] of [["x", "z"], ["z", "x"]] as const) {
    const found: number[] = [];
    for (const one of near) {
      const along = Math.abs(one.at[axis] - start[axis]), aside = Math.abs(one.at[side] - spot[side]);
      // Obok sąsiada: bokiem do boku.
      if (aside < one.half[side] + half[side]) for (const way of [-1, 1]) found.push(one.at[axis] + way * (one.half[axis] + half[axis] + GAP));
      // Za albo przed sąsiadem: równo z jego środkiem albo krawędzią.
      else if (aside < one.half[side] + half[side] + SNAP && along < one.half[axis] + half[axis]) for (const way of [-1, 0, 1]) found.push(one.at[axis] + way * (one.half[axis] - half[axis]));
    }
    for (const [a, b] of lines) if (Math.abs(a[axis] - b[axis]) < 0.05 && Math.min(a[side], b[side]) < spot[side] + half[side] && Math.max(a[side], b[side]) > spot[side] - half[side]) found.push(a[axis] + (start[axis] < a[axis] ? -1 : 1) * (half[axis] + FROM_WALL));
    const best = found.filter((value) => Math.abs(value - start[axis]) <= SNAP).sort((a, b) => Math.abs(a - start[axis]) - Math.abs(b - start[axis]))[0];
    if (best !== undefined) spot[axis] = best;
  }
  return fromPlan(frame, spot);
}
