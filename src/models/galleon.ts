import { BoxGeometry, type BufferGeometry } from "three";
import { palette } from "../world/palette";
import { cutOut } from "./clip";
import { merge, part } from "./mesh";
import { meshy } from "./meshy";

/** Dziura w burcie, licząc od środka wraku na dnie. Musi być ta sama, co przerwa w ścianach w `underwater.ts`. */
const BREACH = [-6, 2, 2, 7.8, -3.6, 7] as const;
/** Połamane deski sterczące z brzegów dziury: miejsce, przechył i długość. */
const SPLINTERS: readonly [x: number, y: number, turn: number, long: number][] = [
  [-5.8, 2.6, 0.5, 1.9], [-5.9, 4.1, -0.2, 1.4], [-5.7, 5.6, -0.6, 1.7], [-3.9, 6.3, -1.4, 1.2], [-1.2, 6.25, -1.75, 1.6], [0.9, 6.1, -2.1, 1.1],
  [1.8, 4.9, 3.25, 1.6], [1.7, 3.3, 2.7, 2.1], [-2.6, 2.05, 1.35, 1],
];

/** Piracki galeon z Meshy z wyrwaną burtą, w punkcie `x`, `y`, `z` na dnie. */
export function createGalleon(x: number, y: number, z: number): BufferGeometry {
  const [x0, x1, y0, y1, z0, z1] = BREACH, hull = cutOut(meshy("galleon"), [[x0, x1, y0, y1, z0, z1]]);
  // Kadłub zaokrągla się ku dołowi, więc niskie deski siedzą bliżej środka. Każda wystaje z brzegu dziury tylko kawałek.
  const splinters = SPLINTERS.map(([sx, sy, turn, long], i) => part(new BoxGeometry(long * 0.6, 0.26, 0.14), i % 2 ? palette.wreckWoodDark : palette.wreckWood,
    { at: [sx + Math.cos(turn) * long * 0.12, sy + Math.sin(turn) * long * 0.12, Math.min(4.55, 2.3 + sy * 0.7)], rotate: [0, 0, turn] }));
  return merge([hull, ...splinters]).translate(x, y, z);
}
