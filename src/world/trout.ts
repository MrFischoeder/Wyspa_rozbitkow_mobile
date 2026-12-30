import { createRng } from "../game/rng";
import type { Land } from "./field";
import type { Point } from "./hex";
import { RIVER, type Bend } from "./river";

// Pstrągi w rzece blisko gracza. Stoją pod prąd, co chwilę podpływają gdzie indziej, a przed kimś w wodzie uciekają. Bez Three.js, nie ma ich w zapisie.

export const TROUT = { count: 14, /** Tak daleko od gracza jeszcze pływają. */ reach: 34, /** Rzeka dalej niż tyle metrów jest bez ryb. */ near: 45, shy: 2.6 } as const;
export interface Trout extends Point { y: number; turn: number; size: number; /** Jak mocno macha ogonem, od 0 do 1. */ hurry: number }
interface Swimmer extends Trout { along: number; side: number; goal: number; aside: number; rest: number }

export function createTrout(land: Pick<Land, "rivers" | "streamAt" | "inRiver">, seed: number) {
  const rng = createRng(seed * 7 + 31), shoal: Swimmer[] = Array.from({ length: TROUT.count }, () => ({ x: 0, y: 0, z: 0, turn: 0, size: 0.75 + rng() * 0.6, hurry: 0, along: NaN, side: 0, goal: 0, aside: 0, rest: 0 }));
  let river: readonly Bend[] | null = null, here = 0, look = 0;
  const spot = (along: number, side: number) => {
    const n = Math.max(0, Math.min(river!.length - 2, Math.floor(along / 5))), a = river![n]!, b = river![n + 1]!, t = along / 5 - n, long = Math.hypot(b.x - a.x, b.z - a.z) || 1, off = side * a.half;
    return { x: a.x + (b.x - a.x) * t - ((b.z - a.z) / long) * off, z: a.z + (b.z - a.z) * t + ((b.x - a.x) / long) * off, level: a.level + (b.level - a.level) * t, against: Math.atan2(a.x - b.x, a.z - b.z) };
  };
  const most = () => (river!.length - 2) * 5;
  return {
    /** Ryby po `dt` sekundach. Pusta lista, gdy w pobliżu nie ma rzeki. */
    update(player: Point, dt: number): readonly Trout[] {
      if ((look -= dt) <= 0) {
        look = 0.5;
        let best: number = TROUT.near, found: readonly Bend[] | null = null;
        for (const { bends } of land.rivers) bends.forEach((p, i) => { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < best) { best = d; found = bends; here = i * 5; } });
        if (found !== river) { river = found; for (const one of shoal) one.along = NaN; }
      }
      if (!river || river.length < 6) return [];
      for (const one of shoal) {
        if (Number.isNaN(one.along) || Math.abs(one.along - here) > TROUT.reach + 6) {
          one.along = one.goal = Math.max(RIVER.clean + 6, Math.min(most(), here + (rng() * 2 - 1) * TROUT.reach));
          one.side = one.aside = (rng() * 2 - 1) * 0.5;
          one.rest = rng() * 4;
          one.turn = spot(one.along, one.side).against;
        }
        const scared = Math.hypot(one.x - player.x, one.z - player.z) < TROUT.shy && land.inRiver(player.x, player.z);
        if (scared && one.hurry < 0.5) { one.goal = one.along + (one.along < here ? -1 : 1) * (5 + rng() * 5); one.rest = 3; }
        else if ((one.rest -= dt) <= 0) { one.rest = 2 + rng() * 6; one.goal = one.along + (rng() * 2 - 1) * 4; one.aside = (rng() * 2 - 1) * 0.55; }
        one.goal = Math.max(8, Math.min(most(), one.goal));
        const was = spot(one.along, one.side), pace = Math.min(1, dt * (scared || one.hurry > 0.5 ? 2.2 : 0.8));
        one.along += (one.goal - one.along) * pace;
        one.side += (one.aside - one.side) * pace;
        const now = spot(one.along, one.side), go = Math.hypot(now.x - was.x, now.z - was.z) / Math.max(dt, 1e-3);
        one.hurry += (Math.min(1, go / 2.5) - one.hurry) * Math.min(1, dt * 6);
        // Kto płynie, patrzy tam, dokąd płynie, a kto stoi, pod prąd.
        const want = go > 0.45 ? Math.atan2(now.x - was.x, now.z - was.z) : now.against, swing = Math.atan2(Math.sin(want - one.turn), Math.cos(want - one.turn));
        one.turn += swing * Math.min(1, dt * 5);
        one.x = now.x; one.z = now.z;
        one.y = now.level - (land.streamAt(now.x, now.z)?.deep ?? 0.5) * 0.3;
      }
      return shoal.filter((one) => land.inRiver(one.x, one.z));
    },
  };
}
