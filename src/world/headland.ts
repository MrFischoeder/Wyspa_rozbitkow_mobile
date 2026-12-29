import { createRng } from "../game/rng";
import { createNoise } from "./noise";
import type { Point } from "./hex";

// Skaliste cyple: kamienne języki lądu, które wychodzą z plaży w morze. Rosną na nich małże. Bez Three.js.

/** Metry. `root` to część na plaży, `long` w morzu, a `wide` i `tip` połowa szerokości przy brzegu i na końcu. */
export const HEADLAND = { root: 9, long: 31, wide: 8, tip: 4.5, high: 2.3, rough: 1.3, /** Tak daleko od cypla nie ma już śladu. */ reach: 95, slabs: 12, cliffs: 5, mussels: 8 } as const;

/** Cypel zaczyna się w punkcie na brzegu i idzie w morze w kierunku `way`. */
export interface Headland extends Point { zone: number; way: Point }

interface Coast { zone: number; center: Point; /** Czy tu zaczyna się gra. */ home: Point | null; shoreAt(x: number, z: number): number; /** Miejsca, których cypel nie może zasłonić. */ keeps: readonly (Point & { r: number })[] }

/** Najwyżej jeden cypel na terenie. `openAt` to odległość od brzegu całej wyspy, a `wet` mówi, czy płynie tu rzeka. */
export function placeHeadlands(seed: number, coasts: readonly Coast[], openAt: (x: number, z: number) => number, wet: (p: Point) => boolean): Headland[] {
  return coasts.flatMap(({ zone, center, home, shoreAt, keeps }) => {
    const rng = createRng(seed * 31 + zone * 977 + 5), first = rng() * Math.PI * 2, spare = rng() > 0.8;
    if (spare && !home) return [];
    const found: Headland[] = [];
    for (let i = 0; i < 36 && (home || !found.length); i++) {
      const angle = first + (i / 36) * Math.PI * 2, x = Math.cos(angle), z = Math.sin(angle);
      let d = 60;
      while (d < 250 && shoreAt(center.x + x * d, center.z + z * d) > 4) d += 4;
      if (d >= 250 || d <= 60) continue;
      const p = { x: center.x + x * d, z: center.z + z * d }, sx = openAt(p.x - 6, p.z) - openAt(p.x + 6, p.z), sz = openAt(p.x, p.z - 6) - openAt(p.x, p.z + 6), slope = Math.hypot(sx, sz) || 1, way = { x: sx / slope, z: sz / slope };
      const along = (t: number) => ({ x: p.x + way.x * t, z: p.z + way.z * t }), end = along(HEADLAND.long);
      if (Math.abs(openAt(p.x, p.z)) > 14 || openAt(end.x, end.z) > -20) continue;
      if ([-HEADLAND.root, 8, HEADLAND.long].some((t) => { const at = along(t); return keeps.some((o) => Math.hypot(o.x - at.x, o.z - at.z) < o.r); })) continue;
      if ([-12, 0, 12].some((t) => [-18, -9, 0, 9, 18].some((s) => wet({ x: p.x + way.x * t - way.z * s, z: p.z + way.z * t + way.x * s })))) continue;
      found.push({ ...p, zone, way });
    }
    // Pierwszy cypel jest niedaleko miejsca, w którym budzi się rozbitek.
    return home ? found.sort((a, b) => Math.hypot(a.x - home.x, a.z - home.z) - Math.hypot(b.x - home.x, b.z - home.z)).slice(0, 1) : found;
  });
}

/** Jak głęboko w skale leży punkt: dodatnio na cyplu, ujemnie w metrach od niego. Daleko od wszystkich -Infinity. */
export function capeFinder(capes: readonly Headland[], seed: number): (x: number, z: number) => number {
  const ragged = createNoise(seed + 4_021), { root, long, wide, tip, reach } = HEADLAND;
  return (x, z) => {
    let best = -Infinity;
    for (const { x: cx, z: cz, way } of capes) {
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz > reach * reach) continue;
      const along = dx * way.x + dz * way.z, aside = dz * way.x - dx * way.z, t = Math.max(-root, Math.min(long, along)), share = (t + root) / (long + root);
      // Cypel lekko się wygina, a jego brzeg jest postrzępiony.
      const bend = Math.sin(share * 2.6) * 3 * (cx % 2 > 0 ? 1 : -1), half = wide + (tip - wide) * share;
      best = Math.max(best, half - Math.hypot(along - t, aside - bend) + ragged(x / 7, z / 7) * 2.2);
    }
    return best;
  };
}
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Wysokość skały w tym miejscu. Reszta terenu zostaje bez zmian. */
export function raised(ground: number, deep: number, bump: number): number {
  if (deep < -5) return ground;
  const top = Math.max(ground, HEADLAND.high + bump * HEADLAND.rough + Math.min(0.5, Math.max(0, deep) * 0.08));
  return ground + (top - ground) * smooth(-5, 2.2, deep);
}
/** Linia wody biegnie trochę za brzegiem skały. */
export const COVER = 1.6;

/** Czy cypel wyrósłby w miejscu, w którym gracz coś zbudował albo zostawił. */
export const buries = (capeAt: (x: number, z: number) => number, { buildings, houses, stores, boats }: { buildings: readonly Point[]; houses: readonly { place: Point }[]; stores: readonly Point[]; boats: readonly Point[] }): boolean =>
  [...buildings, ...stores, ...boats, ...houses.map(({ place }) => place)].some(({ x, z }) => capeAt(x, z) > -14);
