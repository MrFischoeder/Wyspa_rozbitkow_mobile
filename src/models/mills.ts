import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from "three";
import type { MillId } from "../game/data/mills";
import { palette as c } from "../world/palette";
import { merge, part } from "./mesh";

// Wiatraki, słup akweduktu i kamienny zbiornik. Skrzydła są osobno, bo się kręcą. Przód jest od strony +z.

type Spot = [number, number, number];
const box = (w: number, h: number, d: number, color: number, at: Spot, rotate: Spot = [0, 0, 0]) => part(new BoxGeometry(w, h, d), color, { at, rotate });
const pole = (radius: number, length: number, color: number, at: Spot, rotate: Spot = [0, 0, 0], sides = 6) => part(new CylinderGeometry(radius, radius, length, sides), color, { at, rotate });
const drum = (top: number, bottom: number, high: number, color: number, at: Spot, sides = 10) => part(new CylinderGeometry(top, bottom, high, sides), color, { at });
type Parts = Parameters<typeof merge>[0];

/** Środek skrzydeł względem budowli. */
export const HUB = { y: 4.1, z: 0.95 } as const;

/** Wieża na czterech nogach z głowicą pod strzechą i osią skrzydeł. */
function tower(): Parts {
  const foot = 0.95, head = 0.42, high = 3.6, lean = Math.atan2(foot - head, high);
  const at = (y: number) => foot + ((head - foot) * y) / high;
  return [
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pole(0.075, high / Math.cos(lean) ** 2, c.trunkDark, [x * at(high / 2), high / 2, z * at(high / 2)], [-z * lean, 0, x * lean]))),
    ...[1.75, 2.9].flatMap((y) => [-1, 1].flatMap((side) => [box(at(y) * 2.1, 0.09, 0.08, c.plankDark, [0, y, side * at(y)]), box(0.08, 0.09, at(y) * 2.1, c.plankDark, [side * at(y), y, 0])])),
    // Głowica z deskami, daszek ze strzechy i oś.
    box(0.95, 0.95, 1.15, c.plank, [0, 4.05, 0]), ...[-0.3, 0, 0.3].map((x) => box(0.05, 0.96, 1.17, c.plankDark, [x, 4.05, 0])), box(1.1, 0.1, 1.3, c.plankDark, [0, 3.58, 0]),
    ...[-1, 1].map((x) => box(0.85, 0.12, 1.6, x > 0 ? c.thatch : c.straw, [x * 0.32, 4.72, 0], [0, 0, x * -0.72])), pole(0.06, 1.7, c.trunkDark, [0, 5.02, 0], [Math.PI / 2, 0, 0]),
    pole(0.08, 0.6, c.trunkDark, [0, HUB.y, 0.72], [Math.PI / 2, 0, 0], 8),
  ];
}
/** Połamane płótno leży pod wiatrakiem. */
const litter = (): Parts => [box(0.5, 0.03, 0.75, c.sail, [0.7, 0.05, 1.25], [0.05, 0.6, 0.08]), box(0.45, 0.03, 0.6, c.sail, [-0.6, 0.05, 1.45], [0.04, -0.5, 0]), box(0.07, 0.06, 1.3, c.trunk, [0.15, 0.06, 1.5], [0, 1.2, 0])];
const sack = (x: number, z: number, high: number, turn = 0): Parts => [part(new CylinderGeometry(0.14, 0.2, high, 7), c.sail, { at: [x, high / 2, z], rotate: [0, turn, 0] }), part(new ConeGeometry(0.15, 0.14, 7), c.sail, { at: [x, high + 0.05, z] }), pole(0.1, 0.04, c.vine, [x, high + 0.01, z])];

/** Pompa: beczka wysoko w wieży, z której woda spływa do rynienek, a pod nią tyczka i kran. */
function createPump(level = 0, broken = false): BufferGeometry {
  return merge([
    ...tower(), ...(broken ? litter() : []),
    // Beczka na podeście. Poziom wody widać po mokrych klepkach i lustrze.
    box(1.75, 0.08, 1.6, c.plankDark, [0, 1.82, 0]), part(new CylinderGeometry(0.62, 0.56, 0.85, 12, 1, true), c.plank, { at: [0, 2.28, 0] }), part(new CylinderGeometry(0.55, 0.5, 0.84, 12, 1, true).scale(-1, 1, 1), c.plankDark, { at: [0, 2.29, 0] }),
    ...[2.02, 2.58].map((y) => part(new CylinderGeometry(0.64, 0.62, 0.05, 12, 1, true), c.trunkDark, { at: [0, y, 0] })), drum(0.5, 0.5, 0.03, level > 0 ? c.pond : c.tar, [0, 1.9 + level * 0.7, 0], 12),
    ...(level > 0 ? [part(new CylinderGeometry(0.645, 0.6, 0.72 * level, 12, 1, true), c.wreckWoodDark, { at: [0, 1.9 + 0.36 * level, 0] })] : []),
    // Tyczka pompy w cembrowinie z kamieni i kran na wiadro.
    pole(0.035, 3.6, c.bamboo, [0, 1.9, 0]), ...Array.from({ length: 7 }, (_, i) => box(0.34, 0.24, 0.2, i % 3 ? c.rock : c.rockDark, [Math.sin((i / 7) * 6.283) * 0.42, 0.12, Math.cos((i / 7) * 6.283) * 0.42], [0, (i / 7) * 6.283, 0])),
    pole(0.05, 1.1, c.bambooDark, [0.62, 1.3, 0.62]), pole(0.045, 0.3, c.bamboo, [0.62, 0.8, 0.74], [Math.PI / 2.4, 0, 0]), drum(0.2, 0.15, 0.26, c.plankLight, [0.62, 0.13, 0.95], 8), ...(level > 0 ? [drum(0.17, 0.17, 0.02, c.pond, [0.62, 0.25, 0.95], 8)] : []),
  ]);
}
/** Młynek: dwa kamienie pod wieżą, lej na kukurydzę i worki z mąką. */
function createQuern(goods = 0, broken = false): BufferGeometry {
  return merge([
    ...tower(), ...(broken ? litter() : []),
    drum(0.72, 0.8, 0.5, c.rockDark, [0, 0.25, 0], 9), drum(0.62, 0.62, 0.18, c.rock, [0, 0.6, 0], 12), drum(0.58, 0.58, 0.16, c.foam, [0, 0.78, 0], 12), pole(0.06, 3, c.trunk, [0, 2.2, 0]),
    part(new CylinderGeometry(0.42, 0.12, 0.45, 4, 1, true), c.plank, { at: [0, 1.25, 0], rotate: [0, Math.PI / 4, 0] }), part(new CylinderGeometry(0.4, 0.1, 0.43, 4, 1, true).scale(-1, 1, 1), c.plankDark, { at: [0, 1.26, 0], rotate: [0, Math.PI / 4, 0] }),
    box(0.3, 0.05, 0.5, c.plankLight, [0, 0.52, 0.9], [0.35, 0, 0]),
    ...Array.from({ length: Math.min(4, goods) }, (_, i) => sack([0.05, 0.5, -0.45, 0.85][i]!, [1.25, 1.3, 1.35, 1.1][i]!, 0.4 + (i % 2) * 0.08, i)).flat(),
  ]);
}
/** Tartak: stół z piłą w szczelinie, kłoda na wózku i stos desek. */
function createSaw(goods = 0, broken = false): BufferGeometry {
  return merge([
    ...tower(), ...(broken ? litter() : []),
    ...[-1, 1].flatMap((x) => [-0.32, 0.32].map((z) => box(0.1, 0.72, 0.1, c.trunkDark, [x * 0.95, 0.36, z]))), ...[-0.22, 0.22].map((z) => box(2.3, 0.08, 0.38, c.plankLight, [0, 0.76, z])),
    // Piła chodzi w górę i w dół na ramie zawieszonej u głowicy.
    box(0.22, 1.3, 0.03, c.steel, [0.1, 1.1, 0]), ...Array.from({ length: 6 }, (_, i) => box(0.08, 0.08, 0.03, c.steel, [-0.01, 0.65 + i * 0.2, 0], [0, 0, Math.PI / 4])), pole(0.05, 2, c.trunk, [0.1, 2.75, 0]),
    part(new CylinderGeometry(0.19, 0.2, 1, 8), c.trunk, { at: [-0.62, 0.99, 0], rotate: [0, 0, Math.PI / 2] }), part(new CylinderGeometry(0.17, 0.17, 1.02, 8), c.plankLight, { at: [-0.62, 0.99, 0], rotate: [0, 0, Math.PI / 2] }),
    ...Array.from({ length: Math.min(4, goods) }, (_, i) => [0, 1].map((k) => box(1.5, 0.06, 0.24, (i + k) % 2 ? c.plank : c.plankLight, [0, 0.05 + i * 0.075, 1.15 + k * 0.27], [0, (i % 2) * 0.05, 0]))).flat(),
    part(new IcosahedronGeometry(0.34, 0), c.straw, { at: [0.55, 0.04, 0.1], scale: [1.4, 0.45, 1] }),
  ]);
}
/** Słup z widełkami, na których leży korytko. */
export const POST = 2.1;
export function createAqueduct(): BufferGeometry {
  return merge([
    ...[-1, 1].map((side) => pole(0.055, POST + 0.25, c.bamboo, [side * 0.16, POST / 2, 0], [0, 0, side * 0.12])), ...[0.5, 1.1, 1.7].map((y) => pole(0.035, 0.62 - y * 0.12, c.bambooDark, [0, y, 0], [0, 0, Math.PI / 2])),
    drum(0.2, 0.17, 0.2, c.bamboo, [0, POST - 0.02, 0], 8), drum(0.16, 0.16, 0.02, c.pond, [0, POST + 0.08, 0], 8),
    ...[0, 1, 2, 3].map((i) => part(new IcosahedronGeometry(0.16, 0), i % 2 ? c.rock : c.rockDark, { at: [Math.sin(i * 1.7) * 0.28, 0.06, Math.cos(i * 1.7) * 0.24], scale: [1, 0.7, 1] })),
  ]);
}
/** Okrągły zbiornik z kamieni z widocznym poziomem wody. */
export function createBasin(level = 0): BufferGeometry {
  return merge([
    ...[0, 1, 2].flatMap((row) => Array.from({ length: 13 }, (_, i) => { const angle = ((i + (row % 2) / 2) / 13) * Math.PI * 2; return box(0.5, 0.23, 0.24, (i + row) % 3 ? c.rock : c.rockDark, [Math.sin(angle) * 0.98, 0.12 + row * 0.22, Math.cos(angle) * 0.98], [0, angle, 0]); })),
    drum(0.95, 0.95, 0.04, level > 0 ? c.pond : c.rockDark, [0, 0.08 + level * 0.5, 0], 13), box(0.9, 0.06, 0.26, c.plank, [0, 0.7, 0.95]),
  ]);
}
export const millModels: Record<MillId, (stage?: number, broken?: boolean) => BufferGeometry> = { windPump: createPump, windQuern: createQuern, windSaw: createSaw };

/** Cztery skrzydła wokół osi z: rozwinięte płótno, zwinięte na drągach albo połamane. */
export function createSails(look: "open" | "furled" | "broken"): BufferGeometry {
  return merge([
    pole(0.16, 0.16, c.trunkDark, [0, 0, 0.02], [Math.PI / 2, 0, 0], 8), part(new ConeGeometry(0.13, 0.16, 8), c.trunk, { at: [0, 0, 0.16], rotate: [Math.PI / 2, 0, 0] }),
    ...[0, 1, 2, 3].flatMap((i) => {
      const long = look === "broken" ? [1.75, 0.75, 1.3, 0.55][i]! : 1.95, arm: Parts = [box(0.08, long, 0.07, c.trunkDark, [0, long / 2, 0])];
      if (look === "open") arm.push(box(0.56, 1.4, 0.025, i % 2 ? c.sail : c.foam, [0.33, 1.15, 0.03], [0, 0.22, 0]), ...[0.5, 0.97, 1.43, 1.85].map((y) => box(0.62, 0.04, 0.045, c.trunk, [0.32, y, 0.05], [0, 0.22, 0])), box(0.04, 1.4, 0.045, c.trunk, [0.6, 1.15, -0.01]));
      else if (look === "furled") arm.push(pole(0.085, 1.4, c.sail, [0.1, 1.15, 0.05]), ...[0.6, 1.1, 1.6].map((y) => pole(0.1, 0.05, c.vine, [0.09, y, 0.05])));
      else if (long > 1) arm.push(box(0.3, 0.55, 0.025, c.sail, [0.18, 0.8, 0.03], [0, 0.2, 0.15]));
      return arm.map((one) => one.rotateZ((i * Math.PI) / 2));
    }),
  ]);
}
