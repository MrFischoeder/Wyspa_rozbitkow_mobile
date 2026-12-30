import { farms, isHome } from "../game/data/farm";
import type { GameState } from "../game/state";
import type { Spawn } from "./creatures";

// Oswojone zwierzęta przy domkach. Nie ma ich w zapisie: wynikają z tego, ile ich w domku mieszka.

/** Numery zwierząt z hodowli, z dala od dzikich i od napastników. */
const YARD = 20_000;
/** Jak daleko od środka domku chodzą: kury wokół kurnika, kozy w zagrodzie, a pszczoły tuż przy ulu. */
const rings = { coop: [1.4, 3], goatPen: [0.3, 1.45], hive: [0.45, 1.1] } as const;

export function yardOf({ buildings }: Pick<GameState, "buildings">): Spawn[] {
  return buildings.flatMap((one, index) => {
    const { id } = one;
    if (!isHome(id)) return [];
    const kind = farms[id].lives ?? "bees", count = id === "hive" ? (one.goods ? 1 : 0) : one.herd ?? 0;
    const kinds: Spawn["kind"][] = [...Array.from({ length: count }, () => kind), ...(one.rooster ? ["rooster" as const] : []), ...(one.chicks ?? []).map(() => "chick" as const)];
    return kinds.map((kind, n): Spawn => ({ id: YARD + index * 20 + n, kind, x: one.x, z: one.z, yard: rings[id] }));
  });
}
