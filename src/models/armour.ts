import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, Quaternion, Vector3, type BufferGeometry } from "three";
import { palette } from "../world/palette";
import { carve } from "./clip";
import { merge, part } from "./mesh";
import { meshy, type MeshyId } from "./meshy";

// Pancerze, hełmy i buty na postaci oraz te, które stoją w podziemiach.

/** Osłona tułowia: płaszcz nad koszulą, naramienniki i to, czym różni się materiał. */
const vest = (color: number, trim: number, extra: () => BufferGeometry[]) => () => [
  part(new CylinderGeometry(0.29, 0.34, 0.6, 8), color, { at: [0, 1.07, 0] }),
  part(new CylinderGeometry(0.345, 0.36, 0.08, 8), trim, { at: [0, 0.78, 0] }),
  ...[-0.3, 0.3].map((x) => part(new IcosahedronGeometry(0.15, 0), trim, { at: [x, 1.36, 0], scale: [1, 0.6, 1.1] })),
  ...extra(),
];
/** Osłony z Meshy stoją na tułowiu figurki, a do ciała dopasowuje je `fitted` i proporcje postaci. */
export const vests = {
  barkArmor: () => [meshy("vestBark", { at: [0, 1.09, 0], scale: [1.45, 1, 1.75] })],
  hideArmor: () => [meshy("vestHide", { at: [0, 1.09, 0], scale: [1.35, 1, 1.75] })],
  plateArmor: () => [meshy("vestPlate", { at: [0, 1.09, 0], scale: [1.25, 1, 1.5] })],
  hideJacket: () => [meshy("vestJacket", { at: [0, 1.09, 0], scale: [1.25, 1, 1.4] })],
  pocketJacket: () => [meshy("vestPocketJacket", { at: [0, 1.09, 0], scale: [1.42, 1, 1.75] })],
  pocketVest: () => [meshy("vestPockets", { at: [0, 1.08, 0], scale: [1.08, 1, 1.28] })],
  // Czarna, z płytami z przodu i z tyłu i taśmami na ładownice.
  kevlar: vest(palette.kevlar, palette.kevlarDark, () => [...[-0.28, 0.28].map((z) => part(new BoxGeometry(0.44, 0.46, 0.12), palette.kevlar, { at: [0, 1.12, z] })), ...[1, 1.12, 1.24].map((y) => part(new BoxGeometry(0.46, 0.035, 0.02), palette.kevlarDark, { at: [0, y, 0.35] })), part(new CylinderGeometry(0.2, 0.26, 0.1, 8), palette.kevlarDark, { at: [0, 1.4, 0] })]),
  // Wypukły napierśnik z ością i fartuchem z blachy.
  cuirass: vest(palette.steel, palette.brass, () => [part(new IcosahedronGeometry(0.3, 1), palette.steel, { at: [0, 1.12, 0.1], scale: [0.95, 0.95, 0.85] }), part(new BoxGeometry(0.03, 0.44, 0.04), palette.brass, { at: [0, 1.12, 0.35] }), part(new CylinderGeometry(0.36, 0.42, 0.18, 8), palette.plateDark, { at: [0, 0.7, 0] })]),
};
type P3 = readonly [number, number, number];
/** Kawałek ubrania z Meshy naciągnięty na kość: jego dół (y = 0) trafia w `a`, a góra (y = 1) w `b`. */
function pull(geometry: BufferGeometry, from: P3, to: P3, a: number, b: number, wide: number, back = 0): BufferGeometry {
  const at = (t: number) => new Vector3(...from).lerp(new Vector3(...to), t), start = at(a), way = at(b).sub(start);
  return geometry.scale(wide, way.length(), wide).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize())).translate(start.x, start.y, start.z - back);
}
/** Szerokość modelu na trzech wysokościach (dół, środek, góra), żeby ubranie przylegało do ręki i nogi. `off` prostuje jego oś. */
const tailored = (id: MeshyId, [low, middle, high]: P3, off: (y: number) => readonly [number, number]) => meshy(id, {}, (point) => {
  const { y } = point, wide = y < 0.5 ? low + (middle - low) * y * 2 : middle + (high - middle) * (y - 0.5) * 2, [x, z] = off(y);
  point.set((point.x + x) * wide, y, (point.z + z) * wide);
});
/** Część modelu między dwiema wysokościami, rozciągnięta na 0-1. */
const slice = (geometry: BufferGeometry, low: number, high: number): BufferGeometry => carve(geometry, [-9, 9, low, high, -9, 9]).inside.translate(0, -low, 0).scale(1, 1 / (high - low), 1);
const leg = () => tailored("legHide", [1.06, 1.27, 0.93], (y) => [0.02 * (1 - y), y < 0.5 ? 0.035 * (1 - 2 * y) : 0]);
/** Kawałek ubrania na jednej kończynie: jej początek i koniec, numer (2 i 3 to uda, 4 i 5 łydki) i tęgość postaci. */
type Sleeve = (from: P3, to: P3, at: number, wide: number) => BufferGeometry[];
/** Rękawice bez palców: mankiet na przedramieniu i dłoń. Odcinek to łokieć i nadgarstek, a kciuk wskazuje do przodu przy obu dłoniach. */
export const gloves: Record<"hideGloves", Sleeve> = {
  hideGloves: (from, to, _, wide) => [pull(tailored("gloveHide", [0.58, 0.8, 0.82], () => [0.03, 0]).rotateY(-Math.PI / 2), from, to, 0.4, 1.5, wide)],
};
export const trousers: Record<"hidePants", Sleeve> = {
  hidePants: (from, to, at, wide) => at < 4 ? [pull(slice(leg(), 0.45, 1), to, from, -0.06, 0.96, wide, 0.03)] : [pull(slice(leg(), 0, 0.47), to, from, 0.1, 1.05, wide, 0.03)],
};
export const caps = {
  /** Latarka na skórzanym pasku wokół głowy. */
  hideCap: () => [meshy("capHide", { at: [0, 1.76, -0.02] })],
  helmet: () => [meshy("capPlate", { at: [0, 1.8, -0.05], scale: 0.93 })],
  // Hełm z wysokim grzebieniem i rondem zadartym z przodu i z tyłu.
  morion: () => [
    part(new IcosahedronGeometry(0.31, 1), palette.steel, { at: [0, 1.76, -0.02], scale: [0.95, 0.85, 1.05] }),
    part(new CylinderGeometry(0.3, 0.3, 0.035, 10), palette.brass, { at: [0, 2, -0.02], rotate: [0, 0, Math.PI / 2], scale: [0.45, 1, 1] }),
    part(new CylinderGeometry(0.33, 0.33, 0.045, 10), palette.steel, { at: [0, 1.69, -0.02], scale: [1.05, 1, 1.25] }),
    ...[-1, 1].map((end) => part(new BoxGeometry(0.2, 0.04, 0.24), palette.steel, { at: [0, 1.74, -0.02 + end * 0.46], rotate: [end * -0.6, 0, 0] })),
  ],
};
/** Buty na stopach modelu: z cholewką albo same podeszwy z rzemieniami. Zero jest na ziemi, `side` to -1 albo 1. */
export const shoes = {
  hideBoots: (side: number) => [meshy("bootHide", { at: [side * 0.13, 0, 0.04], rotate: [0, -Math.PI / 2, 0], scale: [0.68, 0.95, 0.76] })],
  sandals: (side: number) => [meshy("sandalPalm", { at: [side * 0.13, 0, 0.06], scale: [1.12, 0.85, 0.97] })],
};

/** Pas na biodrach: zaczepy, kieszonki dookoła i pochwa z nożem na prawym boku. */
const strap = (color: number, pouches: number, knife = false) => () => [
  part(new CylinderGeometry(0.352, 0.362, 0.075, 12), color, { at: [0, 0.8, 0] }), part(new BoxGeometry(0.1, 0.095, 0.03), palette.brass, { at: [0, 0.8, 0.36] }),
  ...[0.55, -0.55, 0.95, -0.95, 2.4, -2.4].slice(0, pouches).flatMap((turn) => { const at = (away: number, y: number) => [Math.sin(turn) * away, y, Math.cos(turn) * away] as [number, number, number]; return [part(new BoxGeometry(0.13, 0.13, 0.08), palette.hide, { at: at(0.385, 0.765), rotate: [0, turn, 0] }), part(new BoxGeometry(0.14, 0.045, 0.095), palette.hideDark, { at: at(0.39, 0.82), rotate: [0, turn, 0] })]; }),
  ...(knife ? [part(new BoxGeometry(0.035, 0.27, 0.09), palette.hideDark, { at: [-0.4, 0.66, 0.02], rotate: [0.12, 0, 0] }), part(new CylinderGeometry(0.022, 0.026, 0.13, 6), palette.trunk, { at: [-0.4, 0.855, 0.045], rotate: [0.12, 0, 0] })] : []),
];
export const belts = {
  ropeBelt: strap(palette.thatch, 0), belt: strap(palette.hideDark, 0), knifeBelt: strap(palette.hideDark, 0, true), pouchBelt: strap(palette.hideDark, 2), pouchKnifeBelt: strap(palette.hideDark, 2, true), bigBelt: strap(palette.hideDark, 6), bigKnifeBelt: strap(palette.hideDark, 6, true),
};

/** Zbroja konkwistadora na drewnianym stojaku. */
export const createArmourStand = (): BufferGeometry => merge([
  ...vests.cuirass(), ...caps.morion(),
  part(new CylinderGeometry(0.04, 0.05, 1.6, 6), palette.trunk, { at: [0, 0.8, 0] }),
  ...[0, Math.PI / 2].map((turn) => part(new BoxGeometry(0.7, 0.07, 0.09), palette.trunkDark, { at: [0, 0.04, 0], rotate: [0, turn, 0] })),
]);
/** Wojskowa skrzynia z podniesionym wiekiem, a w niej złożona kamizelka. */
export const createVestCase = (): BufferGeometry => merge([
  part(new BoxGeometry(0.9, 0.34, 0.6), palette.army, { at: [0, 0.17, 0] }),
  part(new BoxGeometry(0.92, 0.06, 0.6), palette.army, { at: [0, 0.56, -0.38], rotate: [1.25, 0, 0] }),
  part(new BoxGeometry(0.6, 0.12, 0.4), palette.kevlar, { at: [0, 0.38, 0] }),
  ...[-0.08, 0.08].map((z) => part(new BoxGeometry(0.62, 0.02, 0.04), palette.kevlarDark, { at: [0, 0.445, z] })),
  ...[-0.3, 0.3].map((x) => part(new BoxGeometry(0.05, 0.36, 0.63), palette.plateDark, { at: [x, 0.17, 0] })),
]);

/** Otwarte blaszane pudełko z igielnikiem i szpulkami nici. */
export const createSewingBox = (): BufferGeometry => merge([
  part(new CylinderGeometry(0.27, 0.27, 0.13, 14), palette.flag, { at: [0, 0.07, 0] }), part(new CylinderGeometry(0.24, 0.24, 0.02, 14), palette.sail, { at: [0, 0.14, 0] }),
  part(new CylinderGeometry(0.28, 0.28, 0.05, 14), palette.gold, { at: [0.36, 0.13, 0.05], rotate: [0, 0, -1.05] }),
  ...([[-0.1, 0.06, palette.gold], [0.09, 0.09, palette.flag], [0.02, -0.11, palette.shell]] as const).flatMap(([x, z, color]) => [part(new CylinderGeometry(0.045, 0.045, 0.1, 8), color, { at: [x, 0.2, z] }), part(new CylinderGeometry(0.06, 0.06, 0.02, 8), palette.trunk, { at: [x, 0.26, z] })]),
]);
/** Biała skrzynka z czerwonym krzyżem na wieku. */
export const createFirstAidBox = (): BufferGeometry => merge([
  part(new BoxGeometry(0.62, 0.3, 0.42), palette.shell, { at: [0, 0.16, 0] }), part(new BoxGeometry(0.64, 0.03, 0.44), palette.plateDark, { at: [0, 0.24, 0] }),
  part(new BoxGeometry(0.24, 0.02, 0.08), palette.flag, { at: [0, 0.32, 0] }), part(new BoxGeometry(0.08, 0.02, 0.24), palette.flag, { at: [0, 0.32, 0] }),
  part(new BoxGeometry(0.16, 0.05, 0.01), palette.flag, { at: [0, 0.13, 0.215] }), part(new BoxGeometry(0.05, 0.16, 0.01), palette.flag, { at: [0, 0.13, 0.215] }), part(new BoxGeometry(0.2, 0.04, 0.05), palette.plateDark, { at: [0, 0.27, 0.23] }),
]);
