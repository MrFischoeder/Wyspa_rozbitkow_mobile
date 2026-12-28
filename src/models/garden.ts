import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from "three";
import type { CropId } from "../game/data/crops";
import { createRng } from "../game/rng";
import { palette as c } from "../world/palette";
import { merge, part } from "./mesh";
import { createAgave, createAloe, createCornPlant, createGourdVine, createPineapple, createPotatoPlant } from "./plants";

// Rośliny z grządek i ze starych ogródków oraz bambusowe rynienki.

type Parts = BufferGeometry[];
const ball = (r: number, color: number, at: [number, number, number], scale: [number, number, number] = [1, 1, 1], fine = 0) => part(new IcosahedronGeometry(r, fine), color, { at, scale });
/** Szerokie liście płożące się wokół środka. */
const leaves = (count: number, out: number, size: number, y: number, seed: number): Parts => {
  const rng = createRng(seed);
  return Array.from({ length: count }, (_, i) => { const angle = (i / count) * Math.PI * 2 + rng() * 0.4, far = out * (0.7 + rng() * 0.5); return part(new CylinderGeometry(size, size * 0.2, 0.05, 6), i % 3 ? c.bigLeaf : c.jungleLeafLight, { at: [Math.sin(angle) * far, y + rng() * 0.08, Math.cos(angle) * far], rotate: [0.3 * Math.cos(angle), 0, -0.3 * Math.sin(angle)] }); });
};
const bloom = (x: number, y: number, z: number, color: number, r = 0.05) => part(new ConeGeometry(r, r * 1.2, 5), color, { at: [x, y, z], rotate: [Math.PI, 0, 0] });

const strawberries = (): Parts => [...leaves(8, 0.18, 0.11, 0.1, 71), ...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.26 + 0.4; return part(new ConeGeometry(0.055, 0.12, 6), c.flag, { at: [Math.sin(a) * 0.27, 0.1, Math.cos(a) * 0.27], rotate: [Math.PI, 0, 0] }); }), bloom(0.05, 0.24, 0.04, c.sail), bloom(-0.1, 0.22, -0.08, c.sail)];
/** Krzak przywiązany do kijka. */
const tomatoes = (): Parts => [part(new CylinderGeometry(0.02, 0.025, 1, 4), c.trunk, { at: [0, 0.5, 0] }), ...[0.2, 0.42, 0.64, 0.84].map((y, i) => ball(0.2 - i * 0.025, i % 2 ? c.jungleLeafLight : c.palmLeaf, [i % 2 ? 0.06 : -0.06, y, 0.03 * i], [1.1, 0.75, 1])), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 2.2; return ball(0.07, i === 4 ? c.mango : c.flag, [Math.sin(a) * 0.19, 0.22 + i * 0.1, Math.cos(a) * 0.19]); })];
const vineWith = (seed: number, fruit: () => Parts): Parts => [...leaves(7, 0.32, 0.15, 0.14, seed), ...fruit(), bloom(-0.2, 0.24, 0.12, c.banana, 0.07)];
/** Dynia z żeber: pięć spłaszczonych kul wokół ogonka. */
export const pumpkinAt = (x: number, y: number, z: number, size: number): Parts => [...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return ball(0.14 * size, i % 2 ? c.mango : c.rust, [x + Math.sin(a) * 0.09 * size, y, z + Math.cos(a) * 0.09 * size], [1, 0.95, 1]); }), part(new CylinderGeometry(0.02 * size, 0.035 * size, 0.1 * size, 5), c.palmLeaf, { at: [x, y + 0.16 * size, z] })];
/** Arbuz: ciemne i jasne pasy. */
export const melonAt = (x: number, y: number, z: number, size: number): Parts => [ball(0.19 * size, c.jungleLeaf, [x, y, z], [1, 0.95, 1.3], 1), ...[-1, 0, 1].map((i) => part(new CylinderGeometry(0.195 * size, 0.195 * size, 0.035 * size, 9), c.jungleLeafLight, { at: [x, y, z + i * 0.1 * size], rotate: [Math.PI / 2, 0, 0], scale: [i ? 0.88 : 1.01, i ? 0.84 : 0.96, 1] }))];
/** Kwiat zwrócony w stronę +z. */
export const sunflowerAt = (x: number, y: number, z: number, size: number): Parts => [...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return part(new ConeGeometry(0.05 * size, 0.16 * size, 3), i % 2 ? c.banana : c.mango, { at: [x + Math.sin(a) * 0.17 * size, y + Math.cos(a) * 0.17 * size, z], rotate: [0, 0, -a], scale: [1, 1, 0.4] }); }), part(new CylinderGeometry(0.12 * size, 0.12 * size, 0.05 * size, 9), c.trunkDark, { at: [x, y, z + 0.01], rotate: [Math.PI / 2, 0, 0] })];
const sunflower = (): Parts => [part(new CylinderGeometry(0.025, 0.04, 1.3, 5), c.palmLeaf, { at: [0, 0.65, 0] }), ...[0.35, 0.6, 0.85].map((y, i) => part(new ConeGeometry(0.1, 0.32, 4), i % 2 ? c.bigLeaf : c.palmLeaf, { at: [i % 2 ? 0.14 : -0.14, y, 0.02], rotate: [0, 0, i % 2 ? -1.1 : 1.1], scale: [1, 1, 0.3] })), ...sunflowerAt(0, 1.32, 0.05, 1.15)];

/** Trzy cienkie pędy z kolankami i pióropuszem liści. */
const bambooStalks = (): Parts => [[0, 0, 1.5], [0.13, 0.07, 1.15], [-0.11, 0.1, 0.9]].flatMap(([x, z, high], i) => [part(new CylinderGeometry(0.028, 0.036, high!, 5), i ? c.bambooDark : c.bamboo, { at: [x!, high! / 2, z!] }), ...[0.55, 0.78, 1].map((up, j) => part(new ConeGeometry(0.05, 0.36, 4), j % 2 ? c.palmLeaf : c.jungleLeafLight, { at: [x! + Math.sin(i * 2 + j * 2.4) * 0.12, high! * up, z! + Math.cos(i * 2 + j * 2.4) * 0.12], rotate: [Math.cos(i * 2 + j * 2.4) * 1.1, 0, -Math.sin(i * 2 + j * 2.4) * 1.1], scale: [1, 1, 0.35] }))]);

const grown: Record<CropId, () => BufferGeometry> = {
  sweetPotato: () => createPotatoPlant({ seed: 40 }), corn: () => createCornPlant({ seed: 40 }), pineapple: () => createPineapple({ seed: 40 }), agave: () => createAgave({ seed: 40 }),
  aloe: () => createAloe({ seed: 40 }).scale(0.8, 0.8, 0.8), gourd: () => createGourdVine({ seed: 40 }).scale(0.5, 0.75, 0.4),
  bamboo: () => merge(bambooStalks()), strawberry: () => merge(strawberries()), tomato: () => merge(tomatoes()), sunflower: () => merge(sunflower()),
  pumpkin: () => merge(vineWith(72, () => pumpkinAt(0.05, 0.13, 0.1, 1))), watermelon: () => merge(vineWith(73, () => melonAt(0.05, 0.16, 0.08, 1))),
};
/** Roślina w grządce na każdym etapie: rządki sadzonek, podrośnięte i dojrzałe. */
export function createCropRows(kind: CropId, stage: number): BufferGeometry {
  const one = stage === 0 ? merge([0, 1].map((i) => part(new ConeGeometry(0.05, 0.24, 3), c.jungleLeafLight, { at: [i ? 0.05 : -0.05, 0.1, 0], rotate: [0, 0, i ? -0.5 : 0.5] }))) : grown[kind]();
  const size = stage === 0 ? 1.4 : (stage === 1 ? 0.6 : 1) * (kind === "corn" ? 0.9 : 1.05), facing = kind === "sunflower" ? 0.4 : 1;
  return merge([-1.2, -0.4, 0.4, 1.2].flatMap((x) => [-0.95, 0, 0.95].map((z) => one.clone().scale(size, size, size).rotateY((x * 7 + z * 3) * facing).translate(x, 0.27, z))));
}

/** Zdziczały ogródek: resztki płotka, a w nim wszystko, co się samo wysiało. */
export function createWildGarden(): BufferGeometry {
  const put = (parts: Parts, x: number, z: number, size: number, turn: number) => merge(parts).scale(size, size, size).rotateY(turn).translate(x, 0.05, z);
  const post = (x: number, z: number, tilt: number, height = 0.7) => part(new BoxGeometry(0.09, height, 0.09), c.wreckWoodDark, { at: [x, height / 2, z], rotate: [0, 0, tilt] });
  return merge([
    part(new CylinderGeometry(1.45, 1.6, 0.1, 9), c.soil, { at: [0, 0.03, 0], scale: [1.1, 1, 0.9] }),
    put(sunflower(), -0.85, -0.75, 1, 0.2), put(sunflower(), -0.4, -0.95, 0.85, -0.2), put(tomatoes(), 0.45, -0.75, 1, 0), put(tomatoes(), 0.95, -0.4, 0.9, 1),
    put(vineWith(72, () => pumpkinAt(0, 0.14, 0.1, 1.1)), -0.75, 0.25, 1.1, 0.6), put(vineWith(73, () => melonAt(0, 0.17, 0.1, 1.1)), 0.55, 0.4, 1.1, 2.4), put(strawberries(), -0.1, 0.85, 1.1, 0),
    post(-1.5, 0.7, 0.12), post(-1.55, -0.3, -0.1), post(1.5, 0.3, -0.2, 0.6), post(0.9, 1.15, 0.08), part(new BoxGeometry(0.06, 0.08, 1.15), c.wreckWood, { at: [-1.54, 0.45, 0.2], rotate: [0.12, 0, 0] }), part(new BoxGeometry(0.95, 0.08, 0.06), c.wreckWood, { at: [1.2, 0.38, 0.75], rotate: [0, 0.95, 0.15] }),
  ]);
}

interface End { x: number; y: number; z: number }
/** Rynienka z połówek bambusa na skrzyżowanych patykach, z lekkim spadkiem. `flows`: czy płynie nią woda. Punkty są już na mapie, a wysokość podpórek mówi `ground`. */
export function createGutter(from: End, to: End, flows: boolean, clogged: boolean, ground: (x: number, z: number) => number): BufferGeometry {
  const length = Math.hypot(to.x - from.x, to.z - from.z), turn = Math.atan2(to.x - from.x, to.z - from.z), drop = Math.atan2(from.y - to.y, length), middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2 };
  const long = Math.hypot(length, from.y - to.y) + 0.25, half = Math.PI, along = (t: number) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t });
  // Rura leży wzdłuż +z: walec otwarty od góry, w środku druga strona ścianki.
  const shell = (r: number, inside: boolean) => { const one = new CylinderGeometry(r, r, long, 6, 1, true, Math.PI / 2 + Math.PI, half).rotateX(Math.PI / 2); return inside ? one.scale(-1, 1, 1) : one; };
  const rings = Math.max(1, Math.round(long / 1.6)), stands = Math.max(1, Math.round(length / 2.4));
  const pipe: Parts = [part(shell(0.12, false), c.bamboo), part(shell(0.105, true), c.bambooDark), ...Array.from({ length: rings }, (_, i) => part(shell(0.135, false).scale(1, 1, 0.07 / long), c.bambooDark, { at: [0, 0, ((i + 0.5) / rings - 0.5) * long] }))];
  if (flows) pipe.push(part(new BoxGeometry(0.17, 0.02, long * 0.99), c.pond, { at: [0, -0.035, 0] }));
  if (clogged) for (let i = 0; i < 9; i++) pipe.push(part(new BoxGeometry(0.16, 0.03, 0.12), i % 3 ? c.straw : c.trunkDark, { at: [((i % 3) - 1) * 0.05, 0.02 + (i % 2) * 0.035, (i - 4) * 0.075], rotate: [0.4 - (i % 3) * 0.3, i * 1.3, 0.3] }));
  const props = Array.from({ length: stands }, (_, i) => along((i + 0.5) / stands)).flatMap(({ x, y, z }) => {
    const foot = ground(x, z), tall = Math.max(0.15, y - foot);
    return [-1, 1].map((side) => part(new CylinderGeometry(0.025, 0.03, Math.hypot(tall + 0.12, 0.34), 4), c.trunk).rotateZ(side * Math.atan2(0.34, tall + 0.12)).rotateY(turn).translate(x, foot + tall / 2, z));
  });
  return merge([merge(pipe).rotateX(drop).rotateY(turn).translate(middle.x, middle.y, middle.z), ...props]);
}
