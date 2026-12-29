import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from "three";
import type { StationId } from "../game/data/recipes";
import { palette as c } from "../world/palette";
import { merge, part, roughen } from "./mesh";
import { createRng } from "../game/rng";
import { farmModels } from "./farm";
import { createAqueduct, createBasin, millModels, createWaterMill } from "./mills";

// Stanowiska pracy. Przód jest od strony +z, tak jak w skrzyniach.

type Spot = [number, number, number];
const box = (w: number, h: number, d: number, color: number, at: Spot, rotate: Spot = [0, 0, 0]) => part(new BoxGeometry(w, h, d), color, { at, rotate });
const pole = (radius: number, length: number, color: number, at: Spot, rotate: Spot = [0, 0, 0]) => part(new CylinderGeometry(radius, radius, length, 6), color, { at, rotate });
const table = (width: number, deep: number, light: number): BufferGeometry[] => [
  ...[-1, 0, 1].map((i) => box(width, 0.09, deep / 3 - 0.02, i ? light : c.plank, [0, 0.85, (i * deep) / 3])),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.11, 0.82, 0.11, c.trunkDark, [x * (width / 2 - 0.12), 0.41, z * (deep / 2 - 0.1)]))),
  box(width - 0.2, 0.08, 0.08, c.trunkDark, [0, 0.3, 0]),
];

function createWorkshop(): BufferGeometry {
  return merge([
    ...table(1.9, 0.9, c.plankLight),
    // Tablica z narzędziami.
    ...[-0.85, 0.85].map((x) => box(0.1, 1.9, 0.1, c.trunkDark, [x, 0.95, -0.48])), box(1.8, 0.75, 0.06, c.plankDark, [0, 1.5, -0.48]),
    pole(0.03, 0.5, c.plankLight, [-0.5, 1.45, -0.42]), box(0.26, 0.13, 0.08, c.rockDark, [-0.5, 1.72, -0.42]), pole(0.03, 0.5, c.plankLight, [0, 1.45, -0.42], [0, 0, 0.25]), box(0.2, 0.2, 0.05, c.rock, [-0.1, 1.68, -0.42], [0, 0, 0.6]), box(0.09, 0.42, 0.04, c.iron, [0.5, 1.5, -0.42]),
    box(0.7, 0.05, 0.16, c.plankLight, [0.35, 0.93, 0.12], [0, 0.4, 0]), pole(0.11, 0.6, c.trunk, [-0.45, 1, 0.05], [0, 0.5, Math.PI / 2]),
  ]);
}

function createLoom(): BufferGeometry {
  return merge([
    ...[-0.75, 0.75].flatMap((x) => [pole(0.07, 2, c.bamboo, [x, 1, -0.1], [0.12, 0, 0]), pole(0.06, 0.9, c.bambooDark, [x, 0.08, 0.1], [Math.PI / 2, 0, 0])]),
    ...[0.55, 1.85].map((y, i) => pole(0.06, 1.7, i ? c.bambooDry : c.bambooDark, [0, y, i ? 0 : -0.16], [0, 0, Math.PI / 2])),
    ...Array.from({ length: 9 }, (_, i) => box(0.03, 1.3, 0.03, c.straw, [-0.56 + i * 0.14, 1.2, -0.08], [0.12, 0, 0])),
    box(1.25, 0.6, 0.05, c.sail, [0, 0.88, -0.1], [0.12, 0, 0]), box(1.25, 0.08, 0.055, c.flag, [0, 1, -0.085], [0.12, 0, 0]), pole(0.035, 1.5, c.trunk, [0, 1.25, 0.02], [0, 0, Math.PI / 2]),
  ]);
}

/** Skrobak na korbę: rama z desek, bęben z ostrzami, kamień, który dociska liść, i korba z prawej strony. */
function createDecorticator(): BufferGeometry {
  const high = 1.02, knives = 8;
  return merge([
    ...[-0.42, 0.42].flatMap((x) => [...[-0.32, 0.32].map((z) => box(0.09, 1.05, 0.09, c.trunkDark, [x, 0.52, z], [z * -0.25, 0, 0])), box(0.1, 0.1, 0.8, c.plank, [x, high, 0]), box(0.07, 0.07, 0.7, c.trunkDark, [x, 0.32, 0])]),
    box(0.9, 0.08, 0.08, c.plank, [0, 0.32, -0.28]), box(0.9, 0.08, 0.08, c.plank, [0, 0.32, 0.28]),
    pole(0.2, 0.7, c.trunk, [0, high, 0], [0, 0, Math.PI / 2]), ...[-0.36, 0.36].map((x) => pole(0.21, 0.03, c.plankLight, [x, high, 0], [0, 0, Math.PI / 2])),
    ...Array.from({ length: knives }, (_, i) => { const angle = (i / knives) * Math.PI * 2; return box(0.62, 0.09, 0.025, c.rockDark, [0, high + Math.cos(angle) * 0.22, Math.sin(angle) * 0.22], [angle, 0, 0]); }),
    // Podajnik z liściem, kamień pod bębnem i gotowe włókna z tyłu.
    box(0.62, 0.05, 0.55, c.plankLight, [0, high - 0.13, 0.5], [0.16, 0, 0]), box(0.13, 0.05, 0.8, c.agave, [0.08, high - 0.06, 0.5], [0.16, 0, 0]), box(0.13, 0.05, 0.7, c.agaveLight, [-0.13, high - 0.06, 0.52], [0.16, 0.08, 0]),
    part(roughen(new IcosahedronGeometry(0.22, 0), 0.12, 5), c.rock, { at: [0, high - 0.4, 0.02], scale: [1.4, 0.7, 0.9] }),
    ...Array.from({ length: 7 }, (_, i) => box(0.05, 0.5 + (i % 3) * 0.09, 0.03, i % 2 ? c.straw : c.sail, [-0.27 + i * 0.09, high - 0.32, -0.34], [0.1, 0, 0])),
    // Korba.
    pole(0.035, 0.34, c.trunkDark, [0.52, high, 0], [0, 0, Math.PI / 2]), box(0.05, 0.36, 0.06, c.plankDark, [0.66, high + 0.13, 0.05], [0.4, 0, 0]), pole(0.03, 0.24, c.trunk, [0.77, high + 0.27, 0.11], [0, 0, Math.PI / 2]),
  ]);
}

function createTailorTable(): BufferGeometry {
  return merge([
    ...table(1.8, 0.95, c.plank),
    box(1, 0.04, 0.99, c.sail, [0.2, 0.91, 0]), box(1, 0.42, 0.03, c.sail, [0.2, 0.7, 0.5]), box(1, 0.06, 0.035, c.flag, [0.2, 0.55, 0.502]),
    ...[[c.flag, -0.62, 0.2], [c.straw, -0.45, -0.1], [c.palmLeaf, -0.7, -0.2]].map(([color, x, z]) => pole(0.08, 0.2, color!, [x!, 0.99, z!])), pole(0.13, 0.95, c.thatch, [0.2, 1.04, -0.3], [0, 0, Math.PI / 2]),
  ]);
}

/** Stół z pochyłym blatem, a na nim plan domu, linijka i węgiel. */

function createKiln(): BufferGeometry {
  const stones = Array.from({ length: 10 }, (_, i) => { const angle = (i / 10) * Math.PI * 2; return part(roughen(new IcosahedronGeometry(0.25, 0), 0.08, 60 + i), i % 2 ? c.rock : c.rockDark, { at: [Math.cos(angle) * 0.82, 0.14, Math.sin(angle) * 0.82] }); });
  return merge([
    ...stones, part(roughen(new CylinderGeometry(0.62, 0.8, 1, 9, 1), 0.04, 71), c.clay, { at: [0, 0.55, 0] }), part(roughen(new ConeGeometry(0.66, 0.6, 9, 1), 0.03, 72), c.clayWet, { at: [0, 1.32, 0] }),
    part(new CylinderGeometry(0.17, 0.2, 0.5, 7), c.brickDark, { at: [0, 1.75, 0] }),
    box(0.56, 0.5, 0.2, c.tar, [0, 0.42, 0.68]), box(0.44, 0.16, 0.12, c.flame, [0, 0.27, 0.74]), box(0.22, 0.14, 0.13, c.flameCore, [0, 0.3, 0.75]), box(0.76, 0.12, 0.22, c.brickDark, [0, 0.72, 0.68]),
  ]);
}

/** Woda widoczna z góry: `level` od 0 do 1 mówi, jak wysoko sięga, a przy 0 widać tylko ciemne dno. */
const surface = (level: number, bottom: number, top: number, radius: number, color: number = c.pond): BufferGeometry[] => [part(new CylinderGeometry(radius, radius, 0.02, 10), c.pitWater, { at: [0, bottom, 0] }), ...(level > 0 ? [part(new CylinderGeometry(radius, radius, 0.02, 10), color, { at: [0, bottom + 0.05 + (top - bottom - 0.05) * level, 0] })] : [])];
/** Ścianka naczynia od środka. */
const lining = (radius: number, bottom: number, top: number, color: number) => part(new CylinderGeometry(radius, radius, top - bottom, 10, 1, true).scale(-1, 1, 1), color, { at: [0, (top + bottom) / 2, 0] });

function createCollector(level = 0): BufferGeometry {
  const legs = [-1, 1].flatMap((x) => [-1, 1].map((z) => pole(0.05, 1.8, c.bamboo, [x * 0.7, 0.9, z * 0.7])));
  const rim = [0, 1, 2, 3].map((i) => pole(0.04, 1.5, c.bambooDark, [Math.sin((i * Math.PI) / 2) * 0.7, 1.75, Math.cos((i * Math.PI) / 2) * 0.7], [0, (i * Math.PI) / 2, Math.PI / 2]));
  return merge([
    ...legs, ...rim,
    // Lejek z liści, a pod nim beczka z wodą.
    part(new CylinderGeometry(0.98, 0.14, 0.55, 4, 1, true), c.palmLeaf, { at: [0, 1.5, 0], rotate: [0, Math.PI / 4, 0] }), part(new CylinderGeometry(0.93, 0.1, 0.5, 4, 1, true).scale(-1, 1, 1), c.bigLeaf, { at: [0, 1.53, 0], rotate: [0, Math.PI / 4, 0] }),
    part(new CylinderGeometry(0.36, 0.32, 0.75, 9, 1, true), c.plank, { at: [0, 0.38, 0] }), lining(0.32, 0.02, 0.76, c.plankDark), part(new CylinderGeometry(0.375, 0.32, 0.02, 9, 1, true), c.plankLight, { at: [0, 0.76, 0] }), ...[0.16, 0.6].map((y) => part(new CylinderGeometry(0.375, 0.365, 0.06, 9, 1, true), c.plankDark, { at: [0, y, 0] })), ...surface(level, 0.06, 0.72, 0.315),
  ]);
}

/** Filtr z podręcznika: na trójnogu wisi lejek z warstwami płótna, żwiru, węgla i piasku, a pod nim stoi miska z czystą wodą. */
function createWaterFilter(): BufferGeometry {
  const layer = (y: number, high: number, wide: number, color: number) => part(new CylinderGeometry(wide, wide - high * 0.42, high, 9), color, { at: [0, y, 0] });
  return merge([
    ...[0, 1, 2].map((i) => pole(0.04, 1.75, c.bamboo, [0, 0.83, 0.29], [-0.254, 0, 0]).rotateY((i * Math.PI * 2) / 3)),
    part(new CylinderGeometry(0.09, 0.09, 0.12, 7), c.thatch, { at: [0, 1.6, 0] }),
    // Od góry: brudna woda, piasek, węgiel, żwir i płótno, przez które kapie.
    part(new CylinderGeometry(0.36, 0.34, 0.05, 9), c.bambooDark, { at: [0, 1.24, 0] }), layer(1.2, 0.1, 0.335, c.sand), layer(1.09, 0.12, 0.3, c.tar), layer(0.97, 0.13, 0.25, c.rock), layer(0.84, 0.14, 0.195, c.thatch),
    part(new CylinderGeometry(0.02, 0.02, 0.3, 5), c.pond, { at: [0, 0.62, 0] }),
    part(new CylinderGeometry(0.27, 0.19, 0.24, 9), c.clay, { at: [0, 0.12, 0] }), part(new CylinderGeometry(0.23, 0.23, 0.02, 9), c.pond, { at: [0, 0.235, 0] }),
    ...[0, 1, 2, 3, 4].map((i) => part(new IcosahedronGeometry(0.08 + (i % 2) * 0.03, 0), i % 2 ? c.rock : c.rockDark, { at: [Math.sin(i * 1.26) * 0.42, 0.05, Math.cos(i * 1.26) * 0.42] })),
  ]);
}

/** Mielerz: polana oparte o siebie w kopiec, pod czapą z liści i ziemi. Po wypaleniu zostaje niski kopczyk węgla. */
export function createCharcoalPile(stage: "laid" | "smoulders" | "done"): BufferGeometry {
  const ring = <T>(count: number, make: (angle: number, i: number) => T) => Array.from({ length: count }, (_, i) => make((i * Math.PI * 2) / count, i));
  const ash = ring(9, (a, i) => part(roughen(new IcosahedronGeometry(0.2 + (i % 3) * 0.03, 0), 0.05, 300 + i), i % 2 ? c.soilDark : c.soil, { at: [Math.sin(a) * 1.05, 0.03, Math.cos(a) * 1.05], scale: [1.3, 0.45, 1.3] }));
  if (stage === "done") return merge([...ash, part(roughen(new ConeGeometry(0.85, 0.4, 9), 0.06, 310), c.tar, { at: [0, 0.18, 0] }),
    ...ring(14, (a, i) => pole(0.075, 0.38, i % 3 ? c.tar : c.tarShine, [Math.sin(a * 2.4) * (0.2 + (i % 4) * 0.17), 0.36 - (i % 4) * 0.075, Math.cos(a * 2.4) * (0.2 + (i % 4) * 0.17)], [1.2 + (i % 3) * 0.25, a, 0.4])) ]);
  const lean = 0.52, logs = ring(16, (a, i) => part(new CylinderGeometry(0.095, 0.115, 1.5, 6), i % 2 ? c.trunk : c.trunkDark, { at: [0, 0, 0] }).translate(0, 0.72, 0).rotateX(-lean).translate(0, 0, 0.88 - (i % 2) * 0.06).rotateY(a));
  // Czapa zasłania górę, a dołem widać drewno.
  const cap = ring(12, (a, i) => part(new BoxGeometry(0.5, 0.05, 0.82), [c.palmLeaf, c.bigLeaf, c.jungleLeaf][i % 3]!, { at: [0, 0, 0] }).rotateX(0.98).translate(0, 0.98 + (i % 2) * 0.05, 0.46).rotateY(a + 0.13));
  const earth = part(roughen(new ConeGeometry(0.36, 0.3, 9), 0.04, 320), c.soil, { at: [0, 1.36, 0] });
  return merge([...ash, ...logs, ...cap, earth, ...(stage === "smoulders" ? ring(6, (a) => part(new IcosahedronGeometry(0.07, 0), c.flame, { at: [Math.sin(a + 0.2) * 0.8, 0.1, Math.cos(a + 0.2) * 0.8] })) : [])]);
}

function createKitchen(): BufferGeometry {
  return merge([
    box(1.9, 0.75, 0.85, c.rock, [0, 0.375, 0]), ...[-0.7, -0.1, 0.62].map((x, i) => part(roughen(new IcosahedronGeometry(0.24, 0), 0.06, 80 + i), c.rockDark, { at: [x, 0.16, 0.4], scale: [1.2, 0.8, 0.5] })),
    box(2, 0.09, 0.95, c.clay, [0, 0.79, 0]), box(0.8, 0.08, 0.9, c.plankLight, [0.58, 0.86, 0]),
    box(0.5, 0.36, 0.1, c.tar, [-0.45, 0.4, 0.42]), box(0.36, 0.14, 0.08, c.flame, [-0.45, 0.3, 0.46]), box(0.18, 0.1, 0.08, c.flameCore, [-0.45, 0.31, 0.48]),
    ...[0.2, 0.92].map((x) => pole(0.04, 1.2, c.trunkDark, [x, 1.45, -0.4])), pole(0.035, 0.85, c.trunkDark, [0.56, 1.95, -0.4], [0, 0, Math.PI / 2]), ...[0.38, 0.56, 0.74].map((x, i) => box(0.1, 0.3, 0.05, [c.palmLeaf, c.berry, c.straw][i]!, [x, 1.76, -0.4])),
    part(new CylinderGeometry(0.16, 0.1, 0.1, 8), c.thatch, { at: [0.6, 0.95, 0.12] }), part(new IcosahedronGeometry(0.08, 0), c.mango, { at: [0.57, 1.03, 0.12] }), part(new IcosahedronGeometry(0.07, 0), c.banana, { at: [0.67, 1.02, 0.14] }),
  ]);
}

function createDryer(): BufferGeometry {
  const colors = [c.mango, c.banana, c.berry];
  return merge([
    ...[-0.8, 0.8].flatMap((x) => [-1, 1].map((z) => pole(0.05, 1.8, c.trunk, [x, 0.87, z * 0.3], [z * -0.32, 0, 0]))), pole(0.045, 1.9, c.trunkDark, [0, 1.68, 0], [0, 0, Math.PI / 2]),
    ...[0.65, 1.15].flatMap((y, row) => [box(1.6, 0.05, row ? 0.5 : 0.8, c.thatch, [0, y, 0]), ...Array.from({ length: 12 }, (_, i) => box(0.15, 0.04, 0.11, colors[(i + row) % 3]!, [-0.62 + (i % 6) * 0.25, y + 0.045, (i < 6 ? -1 : 1) * (row ? 0.12 : 0.2)], [0, i, 0]))]),
  ]);
}

/** Dwie ramy oparte o siebie. Skóry wiszą na nich rozpięte: mokre są różowe, a suche brązowe. */
export function createRack(count = 0, dry = false): BufferGeometry {
  const frames = [-0.75, 0, 0.75].flatMap((x) => [-1, 1].map((side) => pole(0.04, 1.75, c.trunk, [x, 0.8, side * 0.33], [side * -0.4, 0, 0])));
  const rails = [pole(0.04, 1.8, c.trunkDark, [0, 1.58, 0], [0, 0, Math.PI / 2]), ...[-1, 1].map((side) => pole(0.03, 1.75, c.trunkDark, [0, 0.32, side * 0.56], [0, 0, Math.PI / 2]))];
  const hides = Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? -1 : 1, x = i < 2 ? -0.38 : 0.38, skin = dry ? c.hide : c.rawHide, at = (y: number, out = 0.05): [number, number, number] => [x, y, side * ((1.6 - y) * 0.42 + out)];
    return [box(0.5, 0.8, 0.03, skin, at(0.92), [side * -0.4, 0, 0]), ...[-1, 1].flatMap((end) => [0.58, 1.25].map((y) => box(0.18, 0.13, 0.03, dry ? c.hideDark : skin, [x + end * 0.29, y, side * ((1.6 - y) * 0.42 + 0.05)], [side * -0.4, 0, end * (y > 1 ? 0.5 : -0.5)])))];
  }).flat();
  return merge([...frames, ...rails, ...hides]);
}

/** Trzy żerdzie nad ogniskiem i garnek na lince. Płomienie rysuje osobno `campView.ts`. */
function createTripod(): BufferGeometry {
  const legs = [0, 1, 2].map((i) => { const turn = (i / 3) * Math.PI * 2 + 0.5; return part(new CylinderGeometry(0.035, 0.05, 2.05, 5).rotateX(-0.42).translate(0, 0.93, 0.4).rotateY(turn), i ? c.trunk : c.trunkDark); });
  return merge([
    ...Array.from({ length: 8 }, (_, i) => part(roughen(new IcosahedronGeometry(0.17, 0), 0.2, 120 + i), i % 2 ? c.rock : c.rockDark, { at: [Math.cos((i * Math.PI) / 4) * 0.56, 0.09, Math.sin((i * Math.PI) / 4) * 0.56] })),
    ...[0, 1, 2].map((i) => pole(0.06, 0.8, c.trunkDark, [0, 0.14, 0], [0, i * 2.1, 1.2])),
    ...legs, part(new IcosahedronGeometry(0.09, 0), c.straw, { at: [0, 1.8, 0] }), pole(0.015, 0.55, c.straw, [0, 1.52, 0]),
  ]);
}

/** Dno garnka nad ziemią: na kamieniach stoi, a z rusztu i trójnogu zwisa na lince. */
const kettleAt = { campfire: 0.3, fireRing: 0.42, spit: 0.5, tripod: 0.86, kitchen: 0.835 };
/** Garnek nad ogniem: pusty, z zupą albo z gotowym daniem i łyżką. Osobno od paleniska, bo gracz sam go stawia i zdejmuje. */
export function createKettle(id: keyof typeof kettleAt, full: boolean): BufferGeometry {
  const x = id === "kitchen" ? -0.45 : 0, y = kettleAt[id], hangs = id === "spit" || id === "tripod";
  return merge([
    part(new CylinderGeometry(0.27, 0.2, 0.32, 9), c.brickDark, { at: [x, y + 0.16, 0] }), part(new CylinderGeometry(0.3, 0.3, 0.05, 9), c.clay, { at: [x, y + 0.33, 0] }), part(new CylinderGeometry(0.24, 0.24, 0.02, 9), full ? c.mango : c.tar, { at: [x, y + 0.355, 0] }),
    // Na trzech kamieniach w ogniu, żeby garnek nie wisiał w powietrzu.
    ...(id === "fireRing" || id === "campfire" ? [0, 1, 2].map((i) => part(roughen(new IcosahedronGeometry(0.13, 0), 0.05, 170 + i), c.rock, { at: [Math.sin(i * 2.1) * 0.22, y - 0.17, Math.cos(i * 2.1) * 0.22], scale: [1, 1.7, 1] })) : []),
    ...(hangs ? [-1, 1].map((side) => pole(0.015, 0.3, c.trunkDark, [side * 0.14, y + 0.44, 0], [0, 0, side * 1.05])) : []),
    ...(full ? [pole(0.02, 0.5, c.trunkDark, [x + 0.12, y + 0.5, 0.04], [0, 0, -0.45])] : []),
  ]);
}

/** Kopuła z kamieni na podmurówce: w dole ogień, wyżej otwór na chleb i mięso. */
function createOven(): BufferGeometry {
  const ring = (count: number, radius: number, y: number, size: number, from: number) => Array.from({ length: count }, (_, i) => {
    const angle = ((i + (from % 2) / 2) / count) * Math.PI * 2, front = Math.cos(angle) > 0.86 && y > 0.45 && y < 0.95;
    return front ? [] : [part(roughen(new IcosahedronGeometry(size, 0), 0.06, from + i), (i + from) % 3 ? c.rock : c.rockDark, { at: [Math.sin(angle) * radius, y, Math.cos(angle) * radius] })];
  }).flat();
  return merge([
    ...ring(10, 0.72, 0.18, 0.27, 131), ...ring(9, 0.66, 0.55, 0.25, 142), ...ring(8, 0.55, 0.92, 0.24, 153), ...ring(5, 0.32, 1.2, 0.23, 164),
    part(new CylinderGeometry(0.45, 0.66, 1.15, 9), c.clay, { at: [0, 0.6, -0.04] }), part(new CylinderGeometry(0.15, 0.2, 0.6, 7), c.brickDark, { at: [0, 1.5, -0.2] }),
    box(0.46, 0.4, 0.2, c.tar, [0, 0.72, 0.6]), box(0.34, 0.12, 0.1, c.flame, [0, 0.58, 0.68]), box(0.17, 0.1, 0.1, c.flameCore, [0, 0.59, 0.7]), box(0.72, 0.09, 0.4, c.rockDark, [0, 0.46, 0.74]),
    // Drążek z rybami, które się wędzą.
    ...[-0.8, 0.8].map((x) => pole(0.04, 1.75, c.trunkDark, [x, 0.87, 0.1])), pole(0.03, 1.8, c.trunk, [0, 1.72, 0.1], [0, 0, Math.PI / 2]), ...[-0.5, 0.45, 0.62].map((x) => box(0.09, 0.3, 0.04, c.fish, [x, 1.54, 0.1])),
  ]);
}

function createBed(): BufferGeometry {
  // Ścianki sięgają w głąb ziemi, bo tak duża grządka na pochyłości miałaby z jednej strony szparę.
  return merge([
    box(3.3, 0.55, 2.9, c.soil, [0, -0.03, 0]), ...[-0.95, 0, 0.95].map((z) => box(3.2, 0.1, 0.42, c.soilDark, [0, 0.27, z])),
    ...[-1, 1].flatMap((side) => [box(3.46, 0.7, 0.09, c.plank, [0, -0.02, side * 1.48]), box(0.09, 0.7, 2.9, c.plankDark, [side * 1.68, -0.02, 0])]),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.14, 0.8, 0.14, c.trunkDark, [x * 1.68, 0.03, z * 1.48]))),
  ]);
}

/** Dołek i studzienka: wał z wykopanej ziemi z mokrym środkiem, a studzienka jest obłożona kamieniami i ma kij do schodzenia. */
function createHole(deep: boolean, level = 0): BufferGeometry {
  const around = 11, rings = deep ? [[1.15, -0.2], [0.95, 0.24], [0.68, 0.34], [0.6, 0.06]] : [[0.9, -0.2], [0.68, 0.17], [0.48, 0.2], [0.36, 0.05]], tones = [c.trodden, c.pitWall, c.clayWet], rng = createRng(deep ? 61 : 60);
  const wobble = rings.map(([r, y]) => Array.from({ length: around }, () => [r! * (1 + (rng() - 0.5) * 0.14), y! > 0.1 ? y! * (0.7 + rng() * 0.5) : y!] as const));
  const at = (ring: number, i: number) => { const angle = ((i % around) / around) * Math.PI * 2, [r, y] = wobble[ring]![i % around]!; return [Math.sin(angle) * r, y, Math.cos(angle) * r]; };
  const inner = rings[3]![0]!;
  return merge([
    ...tones.map((tone, ring) => {
      const points: number[] = [], band = new BufferGeometry();
      for (let i = 0; i < around; i++) points.push(...at(ring, i), ...at(ring, i + 1), ...at(ring + 1, i + 1), ...at(ring, i), ...at(ring + 1, i + 1), ...at(ring + 1, i));
      band.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
      return part(band, tone);
    }),
    // Dno jest z mokrej gliny, a kałuża maleje razem z wodą.
    part(new CylinderGeometry(inner * 1.05, inner * 1.05, 0.02, around), c.pitFloor, { at: [0, 0.055, 0] }),
    ...(level > 0 ? [part(new CylinderGeometry(1, 1, 0.02, around), c.pond, { at: [0, 0.07 + level * (deep ? 0.16 : 0.07), 0], scale: [inner * (0.5 + level * (deep ? 0.63 : 0.6)), 1, inner * (0.5 + level * (deep ? 0.63 : 0.6))] })] : []),
    ...Array.from({ length: deep ? 11 : 3 }, (_, i) => { const angle = (i / (deep ? 11 : 3)) * Math.PI * 2 + 0.3, r = deep ? 0.76 : 0.6; return part(roughen(new IcosahedronGeometry(deep ? 0.17 : 0.13, 0), 0.05, i + 3), i % 3 ? c.rock : c.rockDark, { at: [Math.sin(angle) * r, deep ? 0.32 : 0.2, Math.cos(angle) * r], rotate: [0, angle, 0], scale: [1.25, 0.75, 0.9] }); }),
    ...(deep ? [pole(0.035, 1.5, c.trunk, [0.35, 0.6, 0.1], [0, 0, -0.35])] : []),
  ]);
}

function createWell(level = 0): BufferGeometry {
  return merge([
    ...[0, 1, 2].flatMap((row) => Array.from({ length: 10 }, (_, i) => { const angle = ((i + (row % 2) / 2) / 10) * Math.PI * 2; return part(new BoxGeometry(0.5, 0.25, 0.26), (i + row) % 3 ? c.rock : c.rockDark, { at: [Math.sin(angle) * 0.78, 0.13 + row * 0.26, Math.cos(angle) * 0.78], rotate: [0, angle, 0] }); })),
    ...surface(level, 0.04, 0.66, 0.7),
    ...[-1, 1].map((x) => box(0.12, 2, 0.12, c.trunkDark, [x * 0.8, 1, 0])), pole(0.07, 1.7, c.trunk, [0, 1.45, 0], [0, 0, Math.PI / 2]), pole(0.12, 0.5, c.vine, [0, 1.45, 0], [0, 0, Math.PI / 2]), box(0.06, 0.32, 0.06, c.trunkDark, [0.98, 1.33, 0]),
    ...[-1, 1].map((side) => box(2, 0.07, 0.75, c.thatch, [0, 2.12, side * 0.3], [side * 0.6, 0, 0])),
    pole(0.015, 0.5, c.vine, [0.05, 1.2, 0]), part(new CylinderGeometry(0.16, 0.12, 0.24, 7), c.plank, { at: [0.05, 0.9, 0] }),
  ]);
}

function createComposter(): BufferGeometry {
  return merge([
    ...[0.18, 0.45, 0.72].flatMap((y, i) => [-1, 1].flatMap((side) => [box(1.3, 0.17, 0.06, i % 2 ? c.plank : c.plankDark, [0, y, side * 0.6]), box(0.06, 0.17, 1.2, i % 2 ? c.plankDark : c.plank, [side * 0.64, y, 0])])),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.1, 0.95, 0.1, c.trunkDark, [x * 0.62, 0.47, z * 0.58]))),
    part(roughen(new IcosahedronGeometry(0.6, 1), 0.08, 95), c.soil, { at: [0, 0.6, 0], scale: [0.95, 0.5, 0.88] }), ...[[0.2, 0.1], [-0.25, -0.12], [0, 0.32], [-0.1, 0.1]].map(([x, z], i) => box(0.24, 0.03, 0.12, i % 2 ? c.straw : c.palmLeaf, [x!, 0.89 - Math.hypot(x!, z!) * 0.3, z!], [0.2, i * 1.3, 0.2])),
  ]);
}

function createForge(): BufferGeometry {
  return merge([
    ...[0, 1, 2].flatMap((row) => [-0.45, 0, 0.45].map((x, i) => box(0.43, 0.25, 0.95, (row + i) % 2 ? c.clay : c.brickDark, [x - 0.3, 0.14 + row * 0.27, -0.2]))), box(1.5, 0.08, 1.05, c.rockDark, [-0.3, 0.84, -0.2]),
    box(0.75, 0.06, 0.5, c.tar, [-0.4, 0.89, -0.1]), ...[[-0.55, 0], [-0.3, -0.2], [-0.25, 0.05]].map(([x, z], i) => part(new IcosahedronGeometry(0.1, 0), i % 2 ? c.flameCore : c.flame, { at: [x!, 0.94, z!] })),
    ...[0, 1, 2, 3].map((i) => box(0.8 - i * 0.12, 0.3, 0.45 - i * 0.05, i % 2 ? c.brickDark : c.clay, [-0.3, 1.15 + i * 0.3, -0.5])),
    // Kowadło na pniu i młot.
    pole(0.24, 0.5, c.trunk, [0.8, 0.25, 0.35]), box(0.3, 0.14, 0.2, c.iron, [0.8, 0.57, 0.35]), box(0.62, 0.13, 0.24, c.iron, [0.8, 0.7, 0.35]), pole(0.025, 0.45, c.plankLight, [0.85, 0.81, 0.35], [0, 0.6, Math.PI / 2]), box(0.12, 0.1, 0.2, c.rockDark, [0.66, 0.83, 0.48], [0, 0.6, 0]),
  ]);
}



export const stationModels: Record<StationId, () => BufferGeometry> = { workshop: createWorkshop, loom: createLoom, decorticator: createDecorticator, tailor: createTailorTable, kiln: createKiln, collector: () => createCollector(), waterFilter: createWaterFilter, charcoalPile: () => createCharcoalPile("laid"), kitchen: createKitchen, dryer: createDryer, rack: () => createRack(), tripod: createTripod, oven: createOven, bed: createBed, waterHole: () => createHole(false), dugWell: () => createHole(true), well: () => createWell(), composter: createComposter, ...farmModels, windPump: () => millModels.windPump(), windQuern: () => millModels.windQuern(), windSaw: () => millModels.windSaw(), waterMill: () => createWaterMill(0, true), aqueduct: createAqueduct, basin: () => createBasin(), forge: createForge, };

/** Studnie i zbieracz z widocznym poziomem wody, od 0 do 1. */
export const waterModels = { waterHole: (level: number) => createHole(false, level), dugWell: (level: number) => createHole(true, level), well: createWell, collector: createCollector, basin: createBasin } as const;

/** Zimny piec: te same bryły, tylko płomienie i żar są czarne. */
export function quenched(geometry: BufferGeometry): BufferGeometry {
  const colors = geometry.getAttribute("color"), hot = [c.flame, c.flameCore].map((one) => new Color(one)), ash = new Color(c.tar);
  for (let i = 0; i < colors.count; i++) if (hot.some(({ r, g, b }) => Math.abs(colors.getX(i) - r) + Math.abs(colors.getY(i) - g) + Math.abs(colors.getZ(i) - b) < 0.01)) colors.setXYZ(i, ash.r, ash.g, ash.b);
  return geometry;
}
