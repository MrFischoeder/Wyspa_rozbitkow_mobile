import { COLLECTOR } from "../game/data/balance";
import { WELLS } from "../game/data/crops";
import { stores } from "../game/data/stores";
import type { Building, GameState, Store } from "../game/state";
import { isWell } from "../game/wells";

// Poziom wody w studniach, zbieraczu i beczkach, tak jak go widać. Bez Three.js.

/** Na tyle kroków dzieli się wysokość wody, żeby obóz nie rysował się od nowa przy każdej kropli. */
const STEPS = 10;
/** Od 0 (sucho) do 1 (pełno). Ostatnia porcja jest zawsze widoczna. */
const stepped = (water: number, holds: number) => (water < 1 ? 0 : Math.max(1, Math.round((water / holds) * STEPS)) / STEPS);
export const waterLevel = ({ id, water = 0 }: Building): number => stepped(water, isWell(id) ? WELLS[id].holds : COLLECTOR.holds);
export function barrelLevel({ kind, items }: Store): { level: number; dirty: boolean } {
  const holds = stores[kind].holds ?? {}, slot = items.find(({ id }) => holds[id]);
  return { level: slot ? stepped(slot.quantity, holds[slot.id]!) : 0, dirty: slot?.id === "dirtyWater" };
}
/** Wszystko, od czego zależy, jak wygląda woda w obozie. Zmiana napisu to znak, żeby narysować obóz od nowa. */
export const waterLook = ({ buildings, stores: boxes }: GameState): string => [
  ...buildings.filter(({ id, gutter }) => isWell(id) || id === "collector" || gutter).map((one) => (one.gutter ? `g${one.clogged ? 1 : 0}` : waterLevel(one))),
  ...boxes.filter(({ kind }) => stores[kind].holds).map((one) => { const { level, dirty } = barrelLevel(one); return `${level}${dirty}`; }),
].join(",");
