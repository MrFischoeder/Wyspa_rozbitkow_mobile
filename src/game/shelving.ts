import { stores, type StoreKind, isFound } from "./data/stores";
import type { GameState, Place, Position, Store } from "./state";

// Regał: skrzynia odłożona przy nim sama wskakuje na wolną półkę, równo nad pozostałymi. Bez akcji.
// Skrzynia na półce to dalej zwykły pojemnik w `stores`, tylko z numerem półki. Każda leży o włos dalej od środka, żeby dało się je odróżnić po miejscu.

/** Ile jest półek, jak wysoko leży pierwsza i co ile następne, w metrach. Trzy mieszczą się pod sufitem domu. */
export const SHELVES = { count: 3, first: 0.14, step: 0.84, /** Tyle miejsca na skrzynię ma jedna półka. */ room: 0.72, reach: 1.25, apart: 0.03 };
export const heightOf = (shelf: number) => SHELVES.first + shelf * SHELVES.step;
/** Na półkę idą skrzynie, kosze i walizki. Beczki, plecaki i łóżka stoją na podłodze. */
export const fitsShelf = (kind: StoreKind) => ["basket", "chest", "strongChest"].includes(kind) || isFound(kind);
export const isShelves = ({ kind }: Pick<Store, "kind">) => kind === "shelves";

type Spot = Place & { shelf: number };
const spotOn = ({ x, z, turn, zone, level }: Place, shelf: number): Spot => {
  const out = (shelf - 0.5) * SHELVES.apart;
  return { x: x + Math.sin(turn) * out, z: z + Math.cos(turn) * out, turn, zone, ...(level && { level }), shelf };
};
/** Skrzynie, które stoją na tym regale. */
export const onShelves = (list: readonly Store[], rack: Place): Store[] => list.filter((one) => one.shelf !== undefined && (one.level ?? 0) === (rack.level ?? 0) && Math.hypot(one.x - rack.x, one.z - rack.z) < SHELVES.apart * 2);
/** Najniższa wolna półka. */
export function freeShelf(list: readonly Store[], rack: Place): Spot | null {
  const used = new Set(onShelves(list, rack).map(({ shelf }) => shelf));
  for (let shelf = 0; shelf < SHELVES.count; shelf++) if (!used.has(shelf)) return spotOn(rack, shelf);
  return null;
}
/** Regał tuż przed graczem i półka, na którą wskoczy niesiona skrzynia. `full` znaczy, że nie ma już miejsca. */
export function shelfAhead(list: readonly Store[], kind: StoreKind, player: Position, way: { x: number; z: number }): { spot: Spot | null; full: boolean } | null {
  if (!fitsShelf(kind)) return null;
  let best: Store | null = null, near = stores.shelves.size + SHELVES.reach;
  for (const one of list) {
    const dx = one.x - player.x, dz = one.z - player.z, away = Math.hypot(dx, dz);
    if (!isShelves(one) || (one.level ?? 0) !== (player.level ?? 0) || away >= near || dx * way.x + dz * way.z < away * 0.35) continue;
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
    const away = Math.abs(one.shelf - wanted) + one.shelf * 0.01;
    if (away < off) { best = i; off = away; }
  });
  return best;
}
