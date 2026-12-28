import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from "three";
import type { HomeId } from "../game/data/farm";
import { palette as c } from "../world/palette";
import { merge, part } from "./mesh";

// Hodowla: kurnik, zagroda i ul. To, co czeka na zebranie, widać z daleka. Przód jest od strony +z.

type Spot = [number, number, number];
const box = (w: number, h: number, d: number, color: number, at: Spot, rotate: Spot = [0, 0, 0]) => part(new BoxGeometry(w, h, d), color, { at, rotate });
const pole = (radius: number, length: number, color: number, at: Spot, rotate: Spot = [0, 0, 0], sides = 6) => part(new CylinderGeometry(radius, radius, length, sides), color, { at, rotate });
const ball = (r: number, color: number, at: Spot, scale: Spot = [1, 1, 1], detail = 1) => part(new IcosahedronGeometry(r, detail), color, { at, scale });
/** Kopka siana pod domkiem. */
const straw = (x: number, z: number, r: number) => part(new CylinderGeometry(r * 0.8, r, 0.1, 9), c.straw, { at: [x, 0.05, z] });

/** Domek na nóżkach pod strzechą, z trapem i gniazdem z boku, w którym leżą jajka. */
function createCoop(goods = 0): BufferGeometry {
  const eggs = Math.min(5, goods);
  return merge([
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pole(0.07, 0.6, c.trunkDark, [x * 0.68, 0.3, z * 0.5]))),
    box(1.6, 0.09, 1.25, c.plankDark, [0, 0.6, 0]),
    ...[-1, 1].map((x) => box(0.08, 0.85, 1.15, c.plank, [x * 0.74, 1.05, 0])), box(1.5, 0.85, 0.08, c.plankLight, [0, 1.05, -0.55]),
    box(0.5, 0.85, 0.08, c.plankLight, [-0.5, 1.05, 0.55]), box(0.5, 0.85, 0.08, c.plankLight, [0.5, 1.05, 0.55]), box(0.5, 0.25, 0.08, c.plankLight, [0, 1.35, 0.55]), box(0.5, 0.6, 0.02, c.tar, [0, 0.95, 0.5]),
    // Strzecha w dwóch warstwach i kalenica.
    ...[-1, 1].flatMap((x) => [box(1.15, 0.14, 1.75, c.thatch, [x * 0.5, 1.72, 0], [0, 0, x * -0.72]), box(0.75, 0.12, 1.6, c.straw, [x * 0.33, 1.95, 0], [0, 0, x * -0.72])]), pole(0.07, 1.85, c.trunkDark, [0, 2.17, 0], [Math.PI / 2, 0, 0]),
    ...[-0.55, 0.55].map((z) => part(new ConeGeometry(0.72, 0.6, 3), c.plank, { at: [0, 1.7, z], scale: [1.05, 1, 0.1] })),
    // Trap ze szczebelkami.
    box(0.42, 0.05, 1.05, c.plank, [0, 0.32, 1.02], [0.6, 0, 0]), ...[0, 1, 2, 3].map((i) => box(0.42, 0.05, 0.05, c.trunkDark, [0, 0.52 - i * 0.14, 0.74 + i * 0.205], [0.6, 0, 0])),
    // Gniazdo na jajka.
    part(new CylinderGeometry(0.34, 0.26, 0.2, 10), c.thatch, { at: [0.95, 0.1, 0.85] }), part(new CylinderGeometry(0.26, 0.26, 0.04, 10), c.straw, { at: [0.95, 0.2, 0.85] }),
    ...Array.from({ length: eggs }, (_, i) => ball(0.085, i % 2 ? c.sail : c.bone, [0.95 + Math.sin(i * 2.5) * (i ? 0.13 : 0), 0.28, 0.85 + Math.cos(i * 2.5) * (i ? 0.13 : 0)], [1, 1.25, 1])),
    straw(-0.9, 0.9, 0.35),
  ]);
}

/** Okrągły płot z patyków z furtką, żłób i wiadro na mleko. */
function createGoatPen(goods = 0): BufferGeometry {
  const posts = 14, R = 2.45, at = (i: number) => { const angle = ((i + 0.5) / posts) * Math.PI * 2; return { x: Math.sin(angle) * R, z: Math.cos(angle) * R }; };
  return merge([
    ...Array.from({ length: posts }, (_, i) => { const p = at(i); return pole(0.07, 1.15 + (i % 3) * 0.08, i % 2 ? c.trunk : c.trunkDark, [p.x, 0.5, p.z], [0.04 * ((i % 3) - 1), 0, 0.03 * ((i % 2) * 2 - 1)]); }),
    ...Array.from({ length: posts }, (_, i) => {
      const a = at(i), b = at(i + 1), long = Math.hypot(a.x - b.x, a.z - b.z) + 0.14, gate = i === posts - 1;
      return [0.42, 0.82].map((y, n) => box(gate ? long * 0.96 : long, gate ? 0.13 : 0.08, 0.06, gate ? c.plankLight : c.trunk, [(a.x + b.x) / 2, y + (n ? 0.02 : 0), (a.z + b.z) / 2], [0, Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2, (i % 2 ? 1 : -1) * (gate ? 0 : 0.05)]));
    }).flat(),
    // Żłób z sianem pod daszkiem.
    box(1.3, 0.3, 0.5, c.plank, [0, 0.35, -1.75]), box(1.15, 0.16, 0.38, c.straw, [0, 0.5, -1.75]), ...[-0.55, 0.55].map((x) => box(0.1, 0.35, 0.45, c.trunkDark, [x, 0.17, -1.75])),
    ...[-0.8, 0.8].map((x) => pole(0.06, 1.7, c.trunkDark, [x, 0.85, -2])), box(2, 0.1, 1.1, c.thatch, [0, 1.7, -1.8], [0.25, 0, 0]),
    straw(1.1, -0.9, 0.5),
    // Wiadro stoi przy furtce i napełnia się mlekiem.
    part(new CylinderGeometry(0.24, 0.19, 0.4, 10), c.plankDark, { at: [0.95, 0.2, 2.75] }), part(new CylinderGeometry(0.245, 0.235, 0.05, 10), c.iron, { at: [0.95, 0.3, 2.75] }),
    part(new CylinderGeometry(0.205, 0.205, 0.03, 10), goods > 0 ? c.foam : c.tar, { at: [0.95, 0.395, 2.75] }),
  ]);
}

/** Słomiany ul pod daszkiem, a gdy jest miód, wycieka z niego złota kropla. */
function createHive(goods = 0): BufferGeometry {
  return merge([
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pole(0.045, 0.6, c.trunkDark, [x * 0.24, 0.3, z * 0.2]))), box(0.75, 0.07, 0.65, c.plank, [0, 0.62, 0]),
    ...[0.33, 0.35, 0.34, 0.3, 0.24, 0.15].map((r, i) => part(new CylinderGeometry(r * 0.94, r, 0.13, 11), i % 2 ? c.straw : c.thatch, { at: [0, 0.72 + i * 0.12, 0] })), ball(0.09, c.thatch, [0, 1.42, 0]),
    ball(0.075, c.tar, [0, 0.8, 0.31], [1, 0.9, 0.4]),
    ...(goods > 0 ? [[-0.13, 0.98, 0.2], [0.12, 0.92, 0.26], [0.02, 1.12, 0.13]].slice(0, 1 + Math.min(2, goods >> 1)).map(([x, y, long]) => ball(0.05, c.mango, [x!, y!, 0.3], [0.9, 1 + long! * 6, 0.7])) : []),
    ...(goods > 0 ? [ball(0.09, c.banana, [0.2, 0.67, 0.27], [1.3, 0.35, 1])] : []),
    // Dwa kwiatki przy nóżkach.
    ...[[-0.42, 0.3, c.flag], [0.4, 0.24, c.banana]].flatMap(([x, z, color]) => [pole(0.012, 0.3, c.nutGreen, [x!, 0.15, z!]), ball(0.06, color!, [x!, 0.32, z!], [1, 0.5, 1])]),
  ]);
}
export const farmModels: Record<HomeId, (goods?: number) => BufferGeometry> = { coop: createCoop, goatPen: createGoatPen, hive: createHive };
