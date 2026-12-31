import { stores, type StoreKind, isFound } from "./data/stores";
import type { GameState, Place, Position, Store } from "./state";

// Regał: skrzynia odłożona przy nim sama wskakuje na wolną półkę, równo nad pozostałymi. Bez akcji.
// Skrzynia na półce to dalej zwykły pojemnik w `stores`, tylko z numerem półki. Każda leży o włos dalej od środka, żeby dało się je odróżnić po miejscu.

/** Ile jest półek, jak wysoko leży pierwsza i co ile następne, w metrach. Trzy mieszczą się pod sufitem domu. */
export const SHELVES = { count: 3, first: 0.14, step: 0.84, /** Tyle miejsca na skrzynię ma jedna półka. */ room: 0.72, reach: 1.25, apart: 0.03 };
export const heightOf = (shelf: number) => SHELVES.first + (shelf % SHELVES.count) * SHELVES.step;
/** Szeroki regał ma dwa takie słupki półek obok siebie, o tyle metrów od siebie. */
export const BAY = 1.38;
export const bays = ({ kind }: Pick<Store, "kind">) => (kind === "wideShelves" ? 2 : 1);
/** Ile skrzyń mieści regał. */
export const roomOn = (rack: Pick<Store, "kind">) => SHELVES.count * bays(rack);
/** Na półkę idą skrzynie, kosze i walizki. Beczki, plecaki i łóżka stoją na podłodze. */
export const fitsShelf = (kind: StoreKind) => ["basket", "chest", "strongChest"].includes(kind) || (isFound(kind) && !stores[kind].holds);
export const isShelves = ({ kind }: Pick<Store, "kind">) => kind === "shelves" || kind === "wideShelves";

type Spot = Place & { shelf: number };
type Rack = Place & Pick<Store, "kind">;
/** Miejsce półki. Numery 0-2 to pierwszy słupek od dołu, 3-5 drugi. */
const spotOn = (rack: Rack, shelf: number): Spot => {
  const { x, z, turn, zone, level } = rack, out = ((shelf % SHELVES.count) - 0.5) * SHELVES.apart, side = bays(rack) > 1 ? (Math.floor(shelf / SHELVES.count) - 0.5) * BAY : 0;
  return { x: x + Math.sin(turn) * out + Math.cos(turn) * side, z: z + Math.cos(turn) * out - Math.sin(turn) * side, turn, zone, ...(level && { level }), shelf };
};
/** Skrzynie, które stoją na tym regale. */
export const onShelves = (list: readonly Store[], rack: Rack): Store[] => list.filter((one) => {
  if (one.shelf === undefined || one.shelf >= roomOn(rack) || (one.level ?? 0) !== (rack.level ?? 0)) return false;
  const spot = spotOn(rack, one.shelf);
  return Math.hypot(one.x - spot.x, one.z - spot.z) < SHELVES.apart;
});
/** Najniższa wolna półka, w obu słupkach po kolei. */
export function freeShelf(list: readonly Store[], rack: Rack): Spot | null {
  const used = new Set(onShelves(list, rack).map(({ shelf }) => shelf));
  for (let height = 0; height < SHELVES.count; height++) for (let bay = 0; bay < bays(rack); bay++) if (!used.has(bay * SHELVES.count + height)) return spotOn(rack, bay * SHELVES.count + height);
  return null;
}
/** Regał tuż przed graczem i półka, na którą wskoczy niesiona skrzynia. `full` znaczy, że nie ma już miejsca. */
export function shelfAhead(list: readonly Store[], kind: StoreKind, player: Position, way: { x: number; z: number }): { spot: Spot | null; full: boolean } | null {
  if (!fitsShelf(kind)) return null;
  let best: Store | null = null, near = Infinity;
  for (const one of list) {
    const dx = one.x - player.x, dz = one.z - player.z, away = Math.hypot(dx, dz);
    if (!isShelves(one) || (one.level ?? 0) !== (player.level ?? 0) || away >= Math.min(near, stores[one.kind].size + SHELVES.reach) || dx * way.x + dz * way.z < away * 0.35) continue;
    best = one;
    near = away;
  }
  if (!best) return null;
  const spot = freeShelf(list, best);
  return { spot, full: spot === null };
}
/** Półka pod tym miejscem: tak serwer sprawdza, czy skrzynia naprawdę może na niej stanąć. */
export function shelfAt(list: readonly Store[], kind: StoreKind, { x, z, level }: Position): Spot | null {
  if (!fitsShelf(kind)) return null;
  for (const rack of list) {
    if (!isShelves(rack) || (rack.level ?? 0) !== (level ?? 0)) continue;
    const spot = freeShelf(list, rack);
    if (spot && Math.hypot(spot.x - x, spot.z - z) < 0.01) return spot;
  }
  return null;
}
/** Którą skrzynię z regału gracz ma na myśli: patrząc w dół, tę na dole, a patrząc w górę, tę najwyższą. */
export function pickShelf(state: Pick<GameState, "stores">, index: number, pitch: number, free: (index: number) => boolean = () => true): number {
  const first = state.stores[index]!;
  if (first.shelf === undefined) return index;
  const wanted = pitch > 0.42 ? 0 : pitch < 0.1 ? SHELVES.count - 1 : 1;
  let best = index, off = Infinity;
  state.stores.forEach((one, i) => {
    if (one.shelf === undefined || !free(i) || (one.level ?? 0) !== (first.level ?? 0) || Math.hypot(one.x - first.x, one.z - first.z) > SHELVES.apart * 2.5) return;
    const height = one.shelf % SHELVES.count, away = Math.abs(height - wanted) + height * 0.01;
    if (away < off) { best = i; off = away; }
  });
  return best;
}
