import { BoxGeometry, type BufferGeometry } from "three";
import { palette } from "../world/palette";
import { merge, part } from "./mesh";
import { meshy } from "./meshy";

// Plecaki na plecach figurki. `front` to odległość szelek od pleców, bo model z Meshy jest szczuplejszy.

const straps = (front: number, color: number) => [-0.15, 0.15].map((x) => part(new BoxGeometry(0.06, 0.62, 0.05), color, { at: [x, 1.08, front], rotate: [-0.08, 0, 0] }));
export const createDiveBag = (): BufferGeometry => meshy("packDive", { at: [0, 0.31, 0] });
/** Worek trzymany w dłoni: wisi na szyjce tuż pod palcami. */
export const inFist = (id: "sack" | "diveBag"): BufferGeometry[] => [meshy(id === "sack" ? "packSack" : "packDive", { at: [0, -0.88, 0.02], scale: 0.75 })];

export const packs = {
  sack: (front = 0.27) => [meshy("packSack", { at: [0, 1.06, -0.45] }), ...straps(front, palette.hideDark)],
  diveBag: (front = 0.27) => [meshy("packDive", { at: [0, 1.06, -0.34], scale: 1.1 }), ...straps(front, palette.rubber)],
  bigSack: (front = 0.27) => [meshy("packBigSack", { at: [0, 1.05, -0.4], rotate: [0, Math.PI, 0] }), ...straps(front, palette.hat)],
  palmBasket: (front = 0.27) => [meshy("packBasket", { at: [0, 1.06, -0.5] }), ...straps(front, palette.thatchDark)],
  backpack: (front = 0.27) => [meshy("packWoven", { at: [0, 0.7, -0.46], rotate: [0, Math.PI, 0], scale: [0.82, 0.86, 0.68] }), ...straps(front, palette.trunkDark)],
  hidePack: (front = 0.27) => [meshy("packHide", { at: [0, 0.6, -0.48], rotate: [0, Math.PI, 0], scale: [0.95, 1, 0.74] }), ...straps(front, palette.hideDark)],
};
/** Plecak zdjęty z pleców: ten sam kształt, tylko stoi na ziemi, klapą do gracza. */
export function createLaidPack(id: Exclude<keyof typeof packs, "sack" | "diveBag">): BufferGeometry {
  const geometry = merge(packs[id](-0.2)).rotateX(-0.12).rotateY(Math.PI);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  return geometry.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
}
/** Worek leżący na plaży. */
export const createSack = (): BufferGeometry => meshy("packSack", { at: [0, 0.29, 0], rotate: [-0.35, 0.4, 0.12] });
