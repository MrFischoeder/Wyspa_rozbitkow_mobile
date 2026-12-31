import { BoxGeometry, type BufferGeometry, CylinderGeometry, TorusGeometry } from "three";
import { BAY, SHELVES } from "../game/shelving";
import { createDiveBag, createLaidPack, createSack } from "./packs";
import type { StoreKind } from "../game/data/stores";
import { palette as c } from "../world/palette";
import { createFirstAidBox } from "./armour";
import { cargo, createShipBox, createSuitcase, createToolbox, suitcase } from "./hulks";
import { meshyChest, plainChest, type ChestShape } from "./lid";
import { merge, part } from "./mesh";
import { meshy, type MeshyId } from "./meshy";
import { createChest, oldShape } from "./objects";
import { army, captain, createCrate, createStrongbox } from "./sites";

/** Skrzynia z desek z płaskim wiekiem. Przód jest od strony +z. */
const planks: ChestShape = ["chestPlank", [1.08, 1.18, 0.98], 0.79, c.plank];
export const createStoreChest = (open = false): BufferGeometry => meshyChest(...planks, open);

/** Kosz pleciony z liści palmy, z pokrywą i uszami ze sznura. */
export const createBasket = (plain = false): BufferGeometry => meshy(plain ? "basketWovenLow" : "basketWoven", { scale: [0.94, 0.84, 0.94] });

/** Beczka z Meshy jest pusta w środku. Niesiona ma wieko, a stojąca jest otwarta (`level` od 0 do 1) i widać, ile w niej wody. */
const barrel = (id: "barrelWood" | "barrelMetal", at: number, radius: number, [lid, knob]: readonly [number, number], level: number | undefined, color: number, plain: boolean): BufferGeometry => merge([
  meshy(plain ? (id + "Low") as MeshyId : id, { at: [0, 0, at], scale: 0.96 }),
  ...(level === undefined ? [part(new CylinderGeometry(radius, radius, 0.05, 10), lid, { at: [0, 0.92, 0] }), part(new CylinderGeometry(0.05, 0.06, 0.06, 7), knob, { at: [0, 0.97, 0] })] : [part(new CylinderGeometry(radius, radius, 0.02, 10), level > 0 ? color : c.trunkDark, { at: [0, level > 0 ? 0.14 + 0.72 * level : 0.06, 0] })]),
]);
/** Beczka z klepek, spięta obręczami. */
export const createWoodBarrel = (level?: number, color: number = c.pond, plain = false): BufferGeometry => barrel("barrelWood", 0.093, 0.285, [c.plankLight, c.trunk], level, color, plain);
/** Zardzewiała beczka z blachy. */
export const createMetalBarrel = (level?: number, color: number = c.pond, plain = false): BufferGeometry => barrel("barrelMetal", 0, 0.32, [c.plate, c.iron], level, color, plain);
/** Stojąca beczka z tym, co w niej jest. `plain` to prostsza wersja dla stojących dalej. */
export const barrelModels: Partial<Record<StoreKind, (level: number, dirty: boolean, plain: boolean) => BufferGeometry>> = { woodBarrel: (level, dirty, plain) => createWoodBarrel(level, dirty ? c.bogPond : c.pond, plain), metalBarrel: (level, dirty, plain) => createMetalBarrel(level, dirty ? c.bogPond : c.pond, plain), oldBarrel: (level, dirty, plain) => createWoodBarrel(level, dirty ? c.bogPond : c.pond, plain) };

/** Większa skrzynia okuta blachą. */
const steel: ChestShape = ["chestSteel", [1.26, 1.3, 1.2], 0.757, c.maroon];
export const createStrongChest = (open = false): BufferGeometry => meshyChest(...steel, open);

/** Plecak, który został po poprzednim rozbitku, z kapeluszem na wierzchu. */
export function createBundle(): BufferGeometry {
  return merge([
    part(new BoxGeometry(0.62, 0.5, 0.4), c.wreckWoodDark, { at: [0, 0.26, 0], rotate: [-0.12, 0, 0.05] }), part(new BoxGeometry(0.66, 0.16, 0.44), c.trunk, { at: [0, 0.52, 0], rotate: [-0.12, 0, 0.05] }), part(new BoxGeometry(0.34, 0.22, 0.1), c.trunkDark, { at: [0, 0.2, 0.24] }),
    part(new CylinderGeometry(0.1, 0.1, 0.72, 7), c.flag, { at: [0, 0.66, -0.04], rotate: [0, 0, Math.PI / 2] }),
    part(new CylinderGeometry(0.34, 0.38, 0.05, 9), c.thatch, { at: [0.5, 0.05, 0.28], rotate: [0.1, 0, 0.08] }), part(new CylinderGeometry(0.16, 0.2, 0.2, 9), c.thatch, { at: [0.5, 0.16, 0.28] }),
  ]);
}

/** Prycza z siennikiem i kocem. Głowa jest od strony -x. */
export function createBunk(): BufferGeometry {
  const parts = [part(new BoxGeometry(1.9, 0.1, 0.9), c.plank, { at: [0, 0.34, 0] }), part(new BoxGeometry(1.8, 0.14, 0.8), c.thatch, { at: [0, 0.45, 0] }), part(new BoxGeometry(1.15, 0.07, 0.86), c.flag, { at: [0.32, 0.54, 0] }), part(new BoxGeometry(0.34, 0.12, 0.6), c.sail, { at: [-0.68, 0.56, 0] })];
  for (const x of [-0.92, 0.92]) for (const z of [-0.42, 0.42]) parts.push(part(new BoxGeometry(0.1, x < 0 ? 0.85 : 0.6, 0.1), c.trunkDark, { at: [x, x < 0 ? 0.42 : 0.3, z] }));
  parts.push(part(new BoxGeometry(0.06, 0.3, 0.8), c.plankDark, { at: [-0.92, 0.66, 0] }));
  return merge(parts);
}

/** Legowisko: wymoszczone liśćmi leże między dwiema żerdziami, ze zwiniętą wiązką pod głowę. */
export function createCot(): BufferGeometry {
  const parts = [part(new BoxGeometry(1.8, 0.08, 0.76), c.thatch, { at: [0, 0.05, 0] }), part(new CylinderGeometry(0.11, 0.11, 0.62, 6), c.thatchDark, { at: [-0.72, 0.16, 0], rotate: [Math.PI / 2, 0, 0] })];
  for (const z of [-0.43, 0.43]) parts.push(part(new CylinderGeometry(0.06, 0.07, 1.95, 6), c.trunk, { at: [0, 0.07, z], rotate: [0, 0, Math.PI / 2] }));
  // Liście leżą na zakładkę, trochę krzywo, i wystają poza żerdzie.
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1, x = -0.55 + (i >> 1) * 0.23;
    parts.push(part(new BoxGeometry(0.2, 0.025, 0.6), i % 3 ? c.jungleLeafLight : c.jungleLeaf, { at: [x, 0.1 + (i % 4) * 0.008, side * 0.22], rotate: [0, side * (0.35 + (i % 3) * 0.12), 0] }));
  }
  return merge(parts);
}

/** Regał: trzy półki z desek na czterech słupach, z zastrzałami z tyłu. Przód jest od strony +z. */
export function createShelves(wide = false): BufferGeometry {
  const { count, first, step } = SHELVES, tall = first + (count - 1) * step + 0.62, parts = [];
  const half = wide ? 0.68 + BAY / 2 : 0.68, posts = wide ? [-half, 0, half] : [-half, half];
  for (const x of posts) for (const z of [-0.36, 0.36]) parts.push(part(new CylinderGeometry(0.05, 0.06, tall, 6), c.trunkDark, { at: [x, tall / 2, z] }));
  for (let i = 0; i < count; i++) {
    const y = first + i * step;
    for (const [n, z] of [-0.25, 0, 0.25].entries()) parts.push(part(new BoxGeometry(half * 2 - 0.02, 0.05, 0.24), (i + n) % 2 ? c.plank : c.plankLight, { at: [0, y - 0.025, z] }));
    for (const z of [-0.36, 0.36]) parts.push(part(new BoxGeometry(half * 2 + 0.06, 0.08, 0.05), c.plankDark, { at: [0, y - 0.05, z] }));
    for (const x of posts) parts.push(part(new TorusGeometry(0.065, 0.018, 4, 7), c.vine, { at: [x, y - 0.05, 0.36], rotate: [Math.PI / 2, 0, 0] }));
  }
  for (const side of [-1, 1]) parts.push(part(new BoxGeometry(0.05, Math.hypot(half * 2 - 0.06, tall - 0.3), 0.03), c.trunk, { at: [0, tall / 2, -0.4], rotate: [0, 0, side * Math.atan2(half * 2 - 0.06, tall - 0.3)] }));
  return merge(parts);
}
const shrunk: Partial<Record<StoreKind, number>> = {};
/** Ile razy mniejsza jest skrzynia na półce, żeby zmieściła się między słupami i pod następną deską. */
export const shelfScale = (kind: StoreKind): number => (shrunk[kind] ??= (() => {
  const shape = storeModels[kind]();
  shape.computeBoundingBox();
  const { min, max } = shape.boundingBox!;
  shape.dispose();
  return Math.min(1, SHELVES.room / max.y, 1.2 / (max.x - min.x), 0.78 / (max.z - min.z));
})());

/** Piwniczka: krąg kamieni i uchylona klapa z desek. */
export function createCellar(): BufferGeometry {
  const parts = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return part(new BoxGeometry(0.44, 0.26 + (i % 3) * 0.05, 0.3), i % 2 ? c.rock : c.rockDark, { at: [Math.cos(a) * 0.68, 0.13, Math.sin(a) * 0.68], rotate: [0, -a + Math.PI / 2, 0] }); });
  parts.push(part(new CylinderGeometry(0.6, 0.6, 0.04, 10), c.trunkDark, { at: [0, 0.05, 0] }));
  for (const x of [-0.36, -0.12, 0.12, 0.36]) parts.push(part(new BoxGeometry(0.22, 0.05, 1.1), x < 0 === Math.abs(x) > 0.2 ? c.plank : c.plankLight, { at: [x, 0.34, -0.1], rotate: [0.22, 0, 0] }));
  parts.push(part(new BoxGeometry(0.9, 0.05, 0.12), c.plankDark, { at: [0, 0.4, -0.06], rotate: [0.22, 0, 0] }), part(new TorusGeometry(0.09, 0.02, 4, 7), c.vine, { at: [0, 0.44, 0.34] }));
  return merge(parts);
}
/** Stalowa kratownica: cztery kątowniki spięte zastrzałami. Leży wzdłuż osi x. */
export function createGirder(): BufferGeometry {
  const long = 3, half = 0.26, parts = [];
  const bar = (from: readonly [number, number, number], to: readonly [number, number, number], thick: number, color: number) => {
    const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const, length = Math.hypot(...d);
    return part(new BoxGeometry(length, thick, thick), color, { at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], rotate: [0, -Math.atan2(d[2], d[0]), Math.asin(d[1] / length)], });
  };
  const y = (side: number) => 0.34 + side * half;
  for (const up of [-1, 1]) for (const side of [-1, 1]) parts.push(bar([-long / 2, y(up), side * half], [long / 2, y(up), side * half], 0.09, up > 0 ? c.wreckSteel : c.rust));
  for (let i = 0; i < 4; i++) {
    const a = -long / 2 + (i * long) / 4, b = a + long / 4, flip = i % 2 ? 1 : -1;
    for (const side of [-1, 1]) parts.push(bar([a, y(flip), side * half], [b, y(-flip), side * half], 0.05, c.wreckSteelDark), bar([a, y(side), flip * half], [b, y(side), -flip * half], 0.05, c.wreckSteelDark));
  }
  for (const x of [-long / 2, long / 2]) parts.push(part(new BoxGeometry(0.06, 0.66, 0.66), c.rust, { at: [x, 0.34, 0] }));
  return merge(parts);
}

/** Spichlerz na palach, z drabinką i strzechą, żeby nie dostały się do niego gryzonie. */
export function createGranary(): BufferGeometry {
  const parts = [part(new BoxGeometry(1.9, 0.12, 1.6), c.plankDark, { at: [0, 0.72, 0] }), part(new BoxGeometry(1.6, 1.05, 1.3), c.plank, { at: [0, 1.28, 0] }), part(new BoxGeometry(0.56, 0.7, 0.06), c.trunkDark, { at: [0, 1.18, 0.66] }), part(new BoxGeometry(0.46, 0.6, 0.08), c.plankLight, { at: [0, 1.18, 0.67] })];
  for (const x of [-0.75, 0.75]) for (const z of [-0.6, 0.6]) parts.push(part(new CylinderGeometry(0.08, 0.1, 0.72, 6), c.trunk, { at: [x, 0.36, z] }), part(new CylinderGeometry(0.2, 0.2, 0.05, 7), c.rock, { at: [x, 0.6, z] }));
  for (const y of [0.95, 1.25, 1.55]) for (const z of [-0.66, 0.66]) if (z < 0 || y > 1.5) parts.push(part(new BoxGeometry(1.64, 0.04, 0.05), c.plankDark, { at: [0, y, z] }));
  for (const side of [-1, 1]) parts.push(part(new BoxGeometry(1.3, 0.12, 2), side > 0 ? c.thatch : c.thatchDark, { at: [side * 0.5, 2.08, 0], rotate: [0, 0, side * -0.62] }), part(new BoxGeometry(0.05, 0.8, 0.06), c.trunkDark, { at: [side * 0.2, 0.36, 0.98], rotate: [-0.35, 0, 0] }));
  for (const y of [0.18, 0.4, 0.62]) parts.push(part(new BoxGeometry(0.42, 0.05, 0.05), c.trunk, { at: [0, y, 1.06 - y * 0.36] }));
  parts.push(part(new CylinderGeometry(0.09, 0.09, 2.1, 6), c.thatchDark, { at: [0, 2.42, 0], rotate: [Math.PI / 2, 0, 0] }));
  return merge(parts);
}
/** Składzik: daszek na słupach, a pod nim ułożone kłody i skrzynka. */
export function createWoodshed(): BufferGeometry {
  const parts = [part(new BoxGeometry(2, 0.09, 1.5), c.thatch, { at: [0, 1.72, 0], rotate: [0.2, 0, 0] }), part(new BoxGeometry(1.8, 0.08, 1.1), c.plankDark, { at: [0, 0.1, -0.05] })];
  for (const x of [-0.85, 0.85]) parts.push(part(new CylinderGeometry(0.06, 0.07, 1.85, 6), c.trunk, { at: [x, 0.92, -0.6] }), part(new CylinderGeometry(0.06, 0.07, 1.55, 6), c.trunk, { at: [x, 0.78, 0.6] }));
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - (row % 2); i++) parts.push(part(new CylinderGeometry(0.12, 0.12, 0.95, 7), (i + row) % 3 ? c.trunk : c.trunkDark, { at: [-0.62 + i * 0.25 + (row % 2) * 0.12, 0.27 + row * 0.21, -0.05], rotate: [Math.PI / 2, 0, 0] }), part(new CylinderGeometry(0.085, 0.085, 0.97, 7), c.plankLight, { at: [-0.62 + i * 0.25 + (row % 2) * 0.12, 0.27 + row * 0.21, -0.05], rotate: [Math.PI / 2, 0, 0] }));
  parts.push(part(new BoxGeometry(0.4, 0.34, 0.6), c.plank, { at: [0.66, 0.31, 0] }), part(new BoxGeometry(0.44, 0.05, 0.64), c.plankLight, { at: [0.66, 0.5, 0] }));
  return merge(parts);
}

export const storeModels: Record<StoreKind, () => BufferGeometry> = { basket: () => createBasket(), chest: () => createStoreChest(), strongChest: () => createStrongChest(), bunk: createBunk, cot: createCot, cellar: createCellar, shelves: () => createShelves(), wideShelves: () => createShelves(true), bundle: createBundle, woodBarrel: () => createWoodBarrel(), metalBarrel: () => createMetalBarrel(), woodshed: createWoodshed,
  oldChest: () => createChest(), suitcase: () => createSuitcase(), shipBox: () => createShipBox(), crate: () => createCrate(), strongbox: () => createStrongbox(), toolbox: () => createToolbox(), firstAidBox: createFirstAidBox, oldBarrel: () => createWoodBarrel(),
  sack: createSack, palmBasket: () => createLaidPack("palmBasket"), backpack: () => createLaidPack("backpack"), bigSack: () => createLaidPack("bigSack"), hidePack: () => createLaidPack("hidePack"), diveBag: () => createDiveBag() };
/** Pojemniki z wiekiem, otwarte i zamknięte. Zamknięte to te same modele co w `storeModels`. */
export const openModels: Partial<Record<StoreKind, () => BufferGeometry>> = { chest: () => createStoreChest(true), strongChest: () => createStrongChest(true), oldChest: () => createChest(true), suitcase: () => createSuitcase(true), shipBox: () => createShipBox(true), crate: () => createCrate(true),
  strongbox: () => createStrongbox(true), toolbox: () => createToolbox(true) };
export const closedModels: Partial<Record<StoreKind, () => BufferGeometry>> = Object.fromEntries(Object.keys(openModels).map((kind) => [kind, storeModels[kind as StoreKind]]));
/** Te same skrzynie z mniejszą liczbą ścianek. Rysuje się nimi wszystkie poza najbliższymi. */
export const plainModels: Partial<Record<StoreKind, () => BufferGeometry>> = {
  chest: () => plainChest(...planks), strongChest: () => plainChest(...steel), oldChest: () => plainChest(...oldShape), strongbox: () => plainChest(...captain), crate: () => plainChest(...army), shipBox: () => plainChest(...cargo), suitcase: () => plainChest(...suitcase), basket: () => createBasket(true),
};
