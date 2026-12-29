import { BoxGeometry, type BufferGeometry, CylinderGeometry, IcosahedronGeometry, TorusGeometry } from "three";
import { palette as c } from "../world/palette";
import { PIER } from "../world/pier";
import { merge, part } from "./mesh";

/** Most nad rzeką: długi pokład z desek na belkach, pale w dnie i poręcze z liny. Pokład jest na wysokości 0, a most biegnie wzdłuż osi z. */
export function createBridge(span: number): BufferGeometry {
  const { wide } = PIER, planks = Math.round(span / 0.36), each = span / planks, posts = Math.max(2, Math.round((span - 1.4) / 2.6) + 1), gap = (span - 1.4) / (posts - 1), post = (i: number) => -span / 2 + 0.7 + i * gap;
  return merge([
    ...Array.from({ length: planks }, (_, i) => part(new BoxGeometry(wide + ((i * 7) % 3) * 0.07 - 0.07, 0.07, each - 0.035), [c.plank, c.plankLight, c.driftwood, c.plankDark][(i * 5) % 4]!, { at: [((i % 3) - 1) * 0.03, -0.035, -span / 2 + each * (i + 0.5)], rotate: [0, ((i % 2) - 0.5) * 0.03, 0] })),
    ...[-0.7, 0.7].map((x) => part(new CylinderGeometry(0.1, 0.1, span, 6), c.trunkDark, { at: [x, -0.16, 0], rotate: [Math.PI / 2, 0, 0] })),
    ...[-1, 1].flatMap((side) => Array.from({ length: posts }, (_, i) => part(new CylinderGeometry(0.075, 0.095, 2.9, 6), i % 2 ? c.trunk : c.trunkDark, { at: [side * (wide / 2 - 0.02), -0.55, post(i)] }))),
    // Każdy kawałek liny zwisa między słupkami.
    ...[-1, 1].flatMap((side) => Array.from({ length: posts - 1 }, (_, i) => [-1, 1].map((half) => part(new CylinderGeometry(0.028, 0.028, Math.hypot(gap / 2, 0.14), 5), c.straw, { at: [side * (wide / 2 - 0.02), 0.73, post(i) + gap / 2 + (half * gap) / 4], rotate: [Math.PI / 2 - half * Math.atan(0.28 / gap), 0, 0] }))).flat()),
    ...Array.from({ length: posts }, (_, i) => part(new CylinderGeometry(0.06, 0.06, wide, 5), c.trunk, { at: [0, -0.3, post(i)], rotate: [0, 0, Math.PI / 2] })),
  ]);
}

/** Odcinek pomostu: pokład z desek na wysokości 0, belki pod spodem, cztery pale w dnie i pachołek z liną. Biegnie wzdłuż osi z. */
export function createPier(): BufferGeometry {
  const { span, wide } = PIER, planks = 9, each = span / planks;
  return merge([
    ...Array.from({ length: planks }, (_, i) => part(new BoxGeometry(wide + ((i * 7) % 3) * 0.05 - 0.05, 0.07, each - 0.035), [c.plank, c.plankLight, c.driftwood, c.plankDark][(i * 5) % 4]!, { at: [((i % 3) - 1) * 0.02, -0.035, -span / 2 + each * (i + 0.5)], rotate: [0, ((i % 2) - 0.5) * 0.02, 0] })),
    ...[-0.7, 0.7].map((x) => part(new BoxGeometry(0.13, 0.14, span), c.trunkDark, { at: [x, -0.14, 0] })),
    ...[-1, 1].flatMap((side) => [-0.95, 0.95].map((z) => part(new CylinderGeometry(0.1, 0.12, 4.2, 6), c.trunkDark, { at: [side * (wide / 2 - 0.06), -2.1 + (z > 0 && side > 0 ? 0.5 : 0.09), z] }))),
    ...[-0.95, 0.95].map((z) => part(new CylinderGeometry(0.06, 0.06, wide, 5), c.trunk, { at: [0, -0.27, z], rotate: [0, 0, Math.PI / 2] })),
    // Lina owinięta wokół pachołka.
    ...[0.16, 0.24].map((y) => part(new TorusGeometry(0.115, 0.035, 4, 8), c.straw, { at: [wide / 2 - 0.06, y, 0.95], rotate: [Math.PI / 2, 0, 0] })),
  ]);
}

/** Zapora: kładka, a tuż za nią ściana z bali, przez którą woda przelewa się na kamienie. Prąd płynie w stronę +x. */
export function createDam(span: number): BufferGeometry {
  const logs = [c.trunk, c.driftwood, c.trunkDark, c.trunk, c.wreckWood], stones = Math.round(span / 0.62), stakes = Math.max(3, Math.round(span / 1.7)), wall = 1.2;
  return merge([
    createBridge(span),
    ...logs.map((color, i) => part(new CylinderGeometry(0.17, 0.17, span - (i % 2) * 0.3, 7), color, { at: [wall + (i % 2) * 0.05, -0.34 - i * 0.3, 0], rotate: [Math.PI / 2, 0, 0] })),
    // Grube pale podpierają ścianę od strony, na którą spada woda.
    ...Array.from({ length: stakes + 1 }, (_, i) => { const z = -span / 2 + 0.25 + ((span - 0.5) / stakes) * i; return [part(new CylinderGeometry(0.13, 0.13, 2.3, 6), i % 2 ? c.trunk : c.trunkDark, { at: [wall + 0.27, -0.85, z] }), part(new CylinderGeometry(0.08, 0.08, 1.5, 5), c.trunkDark, { at: [wall + 0.62, -0.72, z], rotate: [0, 0, 0.62] })]; }).flat(),
    ...Array.from({ length: stones }, (_, i) => part(new IcosahedronGeometry(0.34 + ((i * 7) % 5) * 0.06, 0), i % 3 ? c.rock : c.rockDark, { at: [wall + 0.95 + ((i * 5) % 3) * 0.3, -0.86 - (i % 2) * 0.1, -span / 2 + (span / stones) * (i + 0.5)], rotate: [i, i * 2, 0], scale: [1.15, 0.75, 1] })),
    // Kamienne przyczółki trzymają zaporę na obu brzegach.
    ...[-1, 1].flatMap((end) => [0, 1, 2, 3, 4].map((i) => part(new IcosahedronGeometry(0.55 - (i % 3) * 0.09, 0), i % 2 ? c.rockDark : c.rock, { at: [wall - 0.35 + (i % 3) * 0.55, -0.3 - (i > 2 ? 0.22 : 0), end * (span / 2 + 0.05 - (i > 2 ? 0.75 : 0))], rotate: [i, end, i * 2], scale: [1.1, 0.85, 1] }))),
  ]);
}
