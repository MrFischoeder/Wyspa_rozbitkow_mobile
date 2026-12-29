import { STEPS, TURNS, VOLCANO_SHAPE } from "./volcanoShape";

// Kształt i kolory wulkanu z Meshy, odczytywane w dowolnym miejscu zbocza. Bez Three.js: z tego samego wzoru korzysta teren, chodzenie i kolor ziemi.

/** Stożek wulkanu: promień podnóża i krawędzi krateru, wysokość i jezioro lawy. */
export const VOLCANO = { foot: 205, rim: 31, height: 77, lava: 13, level: 61 };

const table = Uint8Array.from(atob(VOLCANO_SHAPE), (one) => one.charCodeAt(0));

/** Zbocze w tym miejscu, licząc od środka krateru: wysokość (1 to krawędź, 0 to podnóże) i kolor od 0 do 1. W kraterze jak na jego krawędzi. */
export function coneAt(x: number, z: number): { high: number; r: number; g: number; b: number } {
  const turn = ((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * TURNS, i = Math.floor(turn), s = turn - i;
  const away = Math.min(1, Math.max(0, (Math.hypot(x, z) - VOLCANO.rim) / (VOLCANO.foot - VOLCANO.rim))) * (STEPS - 1), j = Math.min(STEPS - 2, Math.floor(away)), t = away - j;
  const at = (di: number, dj: number, part: number) => table[(((i + di) % TURNS) * STEPS + j + dj) * 4 + part]!;
  const mixed = (part: number) => ((at(0, 0, part) * (1 - s) + at(1, 0, part) * s) * (1 - t) + (at(0, 1, part) * (1 - s) + at(1, 1, part) * s) * t) / 255;
  return { high: mixed(0) * 1.25, r: mixed(1), g: mixed(2), b: mixed(3) };
}
