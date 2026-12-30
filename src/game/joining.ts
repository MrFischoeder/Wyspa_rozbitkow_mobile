import { cellCenter, cellUnder, edgeEnds, edgeKind, edgeOf, edgeParts, fromPlan, GRID, holeAt, isJoint, LEVELS, madeOf, neighbour, onward, ROOM, toPlan, ways, wallsOf, type Level } from "./plan";
import type { House, HousePlan, Place, Position } from "./state";

// Miejsce na nową chatkę, osłona, którą daje dom, i drabiny.

type Spot = Omit<Place, "zone">;
type Standing = Pick<House, "place" | "plan">;
/** Tyle może się różnić ustawienie, żeby dalej liczyło się jako równe. */
const CLOSE = 0.05;
const QUARTER = Math.PI / 2;

/** Czy oba domy leżą na tej samej siatce pól. */
export function aligned(a: Spot, b: Spot): boolean {
  const turned = (a.turn - b.turn) / QUARTER, off = toPlan(a, b);
  return Math.hypot(off.x, off.z) < GRID * ROOM * 1.5 && Math.abs(turned - Math.round(turned)) < 0.01 && [off.x, off.z].every((v) => Math.abs(v / ROOM - Math.round(v / ROOM)) < CLOSE);
}
/** Czy domy zachodzą na siebie. */
export const overlaps = (a: Standing, b: Standing) => a.plan.rooms[0].some((cell) => b.plan.rooms[0].includes(cellUnder(b.place, fromPlan(a.place, cellCenter(cell)))));

export interface Beside<T extends Standing> { house: T; cell: number; way: number; edge: string }
/** Pokój sąsiedniego domu za daną ścianą. Null, gdy jest tam dwór. */
export function beside<T extends Standing>(houses: readonly T[], from: Standing, level: Level, cell: number, way: number): Beside<T> | null {
  const o = cellCenter(cell), step = ways[way]!, here = fromPlan(from.place, o), there = fromPlan(from.place, { x: o.x + step[0] * ROOM, z: o.z + step[1] * ROOM });
  for (const house of houses) {
    if (house === from || !aligned(from.place, house.place)) continue;
    const next = cellUnder(house.place, there);
    if (!house.plan.rooms[level].includes(next)) continue;
    const p = toPlan(house.place, here), q = cellCenter(next), back = ways.findIndex(([dx, dz]) => Math.hypot(q.x + dx * ROOM - p.x, q.z + dz * ROOM - p.z) < 0.5);
    if (back >= 0) return { house, cell: next, way: back, edge: edgeOf(next, back) };
  }
  return null;
}
/** Miejsce nowego domu przed graczem, który patrzy w stronę `way`: drzwiami do niego. */
export function plotOf(plan: HousePlan): (from: Position, way: Position, quarter: number) => Spot {
  const cells = plan.rooms[0].map(cellCenter), middle = { x: cells.reduce((sum, o) => sum + o.x, 0) / cells.length, z: cells.reduce((sum, o) => sum + o.z, 0) / cells.length };
  const reach = Math.max(...cells.map((o) => Math.hypot(o.x - middle.x, o.z - middle.z))) + 5.5;
  const door = wallsOf(plan, 0).find(({ edge, kind }) => kind === "door" && plan.rooms[0].includes(edgeParts(edge).before) !== plan.rooms[0].includes(edgeParts(edge).after));
  const across = !door || edgeParts(door.edge).across, inner = door && plan.rooms[0].includes(edgeParts(door.edge).before) ? 1 : -1, front = !door ? 0 : across ? Math.atan2(0, inner) : Math.atan2(inner, 0);
  // Drzwi stają dokładnie na wprost gracza, żeby mógł wejść prosto przed siebie.
  if (door) { const [a, b] = edgeEnds(door.edge); if (across) middle.x = (a.x + b.x) / 2; else middle.z = (a.z + b.z) / 2; }
  return (from, way, quarter) => {
    const turn = Math.atan2(-way.x, -way.z) - front + (quarter * Math.PI) / 2, off = fromPlan({ x: 0, z: 0, turn }, middle);
    return { x: from.x + way.x * reach - off.x, z: from.z + way.z * reach - off.z, turn };
  };
}

/** Jak dobrze dom osłania miejsce: `closed` to pokój z dachem, do którego zwierzę nie wejdzie, `frail` to taki sam ze ścianą z liści, a `roofed` to sam dach nad głową. */
export type Cover = "closed" | "frail" | "roofed";
interface Room { house: House; level: Level; cell: number }
export function coverAt(from: House, level: Level, cell: number, houses: readonly House[] = [from]): Cover | null {
  const sets = new Map<House, Set<string>>(), has = (house: House, id: string) => { let set = sets.get(house); if (!set) sets.set(house, (set = new Set(house.built))); return set.has(id); };
  const roofed = ({ house, level, cell }: Room) => LEVELS.some((one) => (one >= level && has(house, `roof${one}:${cell}`)) || (one > level && has(house, `floor${one}:${cell}`)));
  const start = { house: from, level, cell };
  if (!from.plan.rooms[level].includes(cell) || !roofed(start)) return null;
  /** Gotowa ściana albo drzwi na krawędzi. */
  const barrier = (house: House, level: Level, edge: string) => { const kind = edgeKind(house.plan, level, edge); return kind !== null && kind !== "open" && has(house, `${kind}${level}:${edge}`); };
  const next = ({ house, level, cell }: Room, way: number) => (house.plan.joints && isJoint(house.plan, level, edgeOf(cell, way)) ? beside(houses, house, level, cell, way) : null);
  const rooms: Room[] = [start], add = (room: Room) => { if (!rooms.some((one) => one.house === room.house && one.level === room.level && one.cell === room.cell)) rooms.push(room); };
  for (const room of rooms) {
    const { house, level } = room;
    for (const spot of onward(house.plan, room, (level, edge) => !barrier(house, level, edge))) add({ house, ...spot });
    for (let way = 0; way < 4; way++) {
      const other = next(room, way);
      if (other && !barrier(house, level, edgeOf(room.cell, way)) && !barrier(other.house, level, other.edge)) add({ house: other.house, level, cell: other.cell });
    }
  }
  /** Ściany parteru, za którymi jest dwór. Na piętro i tak nic nie wskoczy. */
  const outside = (room: Room) => (room.level > 0 ? [] : [0, 1, 2, 3].filter((way) => !room.house.plan.rooms[0].includes(neighbour(room.cell, way)) && !next(room, way)).map((way) => edgeOf(room.cell, way)));
  if (!rooms.every((room) => roofed(room) && outside(room).every((edge) => barrier(room.house, 0, edge)))) return "roofed";
  return rooms.some((room) => outside(room).some((edge) => madeOf(room.house, `${edgeKind(room.house.plan, 0, edge)}0:${edge}`) === "palm")) ? "frail" : "closed";
}

/** Drabina w zasięgu ręki i poziom, na który prowadzi. Szczebli i podłogi nad nimi musi już nie brakować. */
export function ladderAt(house: House, p: Position): { level: Level; up: boolean; away: number; cell: number; way: number } | null {
  const level = (p.level ?? 0) as Level, local = toPlan(house.place, p);
  const options = [level, level - 1].flatMap((from) => {
    const rise = from >= 0 ? house.plan.stairs[from as Level] : null, top = (from + 1) as Level;
    if (!rise?.ladder || !house.built.includes(`ladder${rise.way}:${rise.cell}${from ? `@${from}` : ""}`) || !house.built.includes(`floor${top}:${rise.cell}`) || holeAt(house.plan, top)?.cell === rise.cell) return [];
    const o = cellCenter(rise.cell), [dx, dz] = ways[rise.way]!, away = Math.hypot(o.x + dx * 0.95 - local.x, o.z + dz * 0.95 - local.z);
    return away < 1.15 && cellUnder(house.place, p) === rise.cell ? [{ level: (from === level ? top : from) as Level, up: from === level, away, cell: rise.cell, way: rise.way }] : [];
  });
  return options.sort((a, b) => a.away - b.away)[0] ?? null;
}
