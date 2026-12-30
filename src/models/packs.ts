import { BoxGeometry, type BufferGeometry, Quaternion, Vector3 } from "three";
import { palette } from "../world/palette";
import { merge, part } from "./mesh";
import { meshy } from "./meshy";

// Plecaki na plecach figurki. Każde ciało ma plecy i klatkę gdzie indziej (`torso` w `builds`),
// więc plecak przylega do pleców, a szelki idą górą przez ramiona, po klatce i pod pachami z powrotem.

/** Jak głęboko sięga tułów: plecy i przód klatki, we współrzędnych stojącej postaci. */
export interface Torso { back: number; front: number; top: number }
const BROAD: Torso = { back: -0.18, front: 0.185, top: 1.48 };
const UP = new Vector3(0, 1, 0);

const straps = ({ back, front, top }: Torso, color: number) => [-1, 1].flatMap((side) => {
  const way = ([[0.11, 1.34, back - 0.03], [0.12, top - 0.07, back], [0.125, top + 0.012, -0.04], [0.13, top - 0.03, 0.06], [0.135, 1.44, front + 0.008], [0.14, 1.25, front + 0.008], [0.165, 1.12, front - 0.005], [0.215, 1.03, 0], [0.17, 0.99, back - 0.02]] as const)
    .map(([x, y, z]) => new Vector3(x * side, y, z));
  return way.slice(1).map((to, i) => {
    const from = way[i]!, along = to.clone().sub(from), box = new BoxGeometry(0.055, along.length() + 0.02, 0.028);
    box.applyQuaternion(new Quaternion().setFromUnitVectors(UP, along.normalize()));
    const middle = from.clone().add(to).multiplyScalar(0.5);
    return part(box, color, { at: [middle.x, middle.y, middle.z] });
  });
});
/** Worek plecaka dosunięty do pleców. `face` to głębokość, na której zaczyna się sam worek, bez pętli z projektu. */
const against = (face: number, { back }: Torso) => back + 0.02 - face;
export const createDiveBag = (): BufferGeometry => meshy("packDive", { at: [0, 0.31, 0] });
/** Worek trzymany w dłoni: wisi na szyjce tuż pod palcami. */
export const inFist = (id: "sack" | "diveBag"): BufferGeometry[] => [meshy(id === "sack" ? "packSack" : "packDive", { at: [0, -0.88, 0.02], scale: 0.75 })];

export const packs = {
  sack: (on = BROAD) => [meshy("packSack", { at: [0, 1.06, -0.45 + against(-0.34, on)] }), ...straps(on, palette.hideDark)],
  diveBag: (on = BROAD) => [meshy("packDive", { at: [0, 1.06, -0.34 + against(-0.3, on)], scale: 1.1 }), ...straps(on, palette.rubber)],
  bigSack: (on = BROAD) => [meshy("packBigSack", { at: [0, 1.05, -0.4 + against(-0.32, on)], rotate: [0, Math.PI, 0] }), ...straps(on, palette.hat)],
  palmBasket: (on = BROAD) => [meshy("packBasket", { at: [0, 1.06, -0.5 + against(-0.36, on)] }), ...straps(on, palette.thatchDark)],
  backpack: (on = BROAD) => [meshy("packWoven", { at: [0, 0.7, -0.46 + against(-0.38, on)], rotate: [0, Math.PI, 0], scale: [0.82, 0.86, 0.68] }), ...straps(on, palette.trunkDark)],
  hidePack: (on = BROAD) => [meshy("packHide", { at: [0, 0.6, -0.48 + against(-0.43, on)], rotate: [0, Math.PI, 0], scale: [0.95, 1, 0.74] }), ...straps(on, palette.hideDark)],
};
/** Plecak zdjęty z pleców: ten sam kształt, tylko stoi na ziemi, klapą do gracza. */
export function createLaidPack(id: Exclude<keyof typeof packs, "sack" | "diveBag">): BufferGeometry {
  const geometry = merge(packs[id]().slice(0, 1)).rotateX(-0.12).rotateY(Math.PI);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  return geometry.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
}
/** Worek leżący na plaży. */
export const createSack = (): BufferGeometry => meshy("packSack", { at: [0, 0.29, 0], rotate: [-0.35, 0.4, 0.12] });
