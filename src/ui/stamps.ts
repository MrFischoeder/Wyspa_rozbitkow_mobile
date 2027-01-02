import type { BiomeId } from "../game/data/zones";
import type { Point } from "../world/hex";
import type { IslandOutline } from "../world/outline";

// Malowane kawałki mapy (Recraft, wycina je tools/icons/map.py). Układ wynika tylko z miejsca na mapie,
// więc nie ma go w zapisie, a to samo miejsce zawsze wygląda tak samo.

const files = import.meta.glob("./img/map/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const art = (name: string): string => files[`./img/map/${name}.webp`]!;

export interface Stamp { name: string; x: number; z: number; size: number }

/** Co rysuje się na jakim terenie: rysunek, jego wielkość względem oczka siatki i jak często. */
const growth: Record<BiomeId | "sea", readonly [name: string, size: number, share: number][]> = {
  jungle: [["jungle", 1.05, 0.62], ["palms", 1.05, 0.14]],
  beach: [["palms", 1.1, 0.28]],
  swamp: [["swamp", 1, 0.65]],
  savanna: [["savanna", 1.1, 0.5]],
  hills: [["hills", 1.15, 0.6], ["jungle", 0.8, 0.1]],
  mountains: [["mountain", 1.3, 0.62]],
  volcano: [["mountain", 0.95, 0.35]],
  sea: [["waves", 0.8, 0.09], ["serpent", 1.5, 0.006], ["whale", 1.4, 0.004], ["ship", 1.5, 0.006]],
};

/** Czy punkt leży wewnątrz zamkniętych linii (liczy się parzystość przecięć, więc dziury też działają). */
export function within(lines: readonly (readonly Point[])[], x: number, z: number): boolean {
  let inside = false;
  for (const line of lines) for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const a = line[i]!, b = line[j]!;
    if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) inside = !inside;
  }
  return inside;
}

/** Liczba od 0 do 1 z pary liczb całkowitych. */
const mix = (i: number, j: number, salt: number) => {
  let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(salt, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Teren w punkcie: plaża to ląd bez innej plamy, a poza brzegiem jest morze. */
export function groundAt(outlines: readonly IslandOutline[], x: number, z: number): BiomeId | "sea" {
  for (const { coast, terrains } of outlines) if (within(coast, x, z)) return terrains.find(({ areas }) => within(areas, x, z))?.biome ?? "beach";
  return "sea";
}

/** Stempel w oczku siatki o boku `step`, jeśli tam jakiś jest. */
export function stampAt(outlines: readonly IslandOutline[], step: number, i: number, j: number): Stamp | null {
  // Co drugi rząd przesunięty o pół oczka, żeby nie było widać kratki.
  const x = (i + (j & 1 ? 0.5 : 0) + (mix(i, j, 1) - 0.5) * 0.4) * step, z = (j + (mix(i, j, 2) - 0.5) * 0.4) * step;
  const ground = groundAt(outlines, x, z);
  let roll = mix(i, j, 3);
  for (const [name, size, share] of growth[ground]) {
    if (roll >= share) { roll -= share; continue; }
    const wide = size * step * (0.9 + mix(i, j, 4) * 0.2), reach = wide * 0.55;
    // Ląd nie wchodzi na wodę ani w rzekę, a morskie rysunki nie włażą na brzeg.
    const clear = ([[-reach, 0], [reach, 0], [0, -reach * 0.6], [0, reach * 0.6]] as const).every(([dx, dz]) => (groundAt(outlines, x + dx, z + dz) === "sea") === (ground === "sea"));
    if (!clear || outlines.some(({ rivers }) => rivers.flat().some((p) => Math.hypot(p.x - x, p.z - z) < reach))) return null;
    return { name, x, z, size: wide };
  }
  return null;
}

/** Stemple jednej wyspy, rzędami od północy. */
export function islandStamps(outline: IslandOutline, step: number): Stamp[] {
  const points = outline.coast.flat();
  if (!points.length) return [];
  const xs = points.map(({ x }) => x), zs = points.map(({ z }) => z), found: Stamp[] = [];
  for (let j = Math.floor(Math.min(...zs) / step); j <= Math.ceil(Math.max(...zs) / step); j++) for (let i = Math.floor(Math.min(...xs) / step) - 1; i <= Math.ceil(Math.max(...xs) / step); i++) {
    const one = stampAt([outline], step, i, j);
    if (one && groundAt([outline], one.x, one.z) !== "sea") found.push(one);
  }
  return found;
}
