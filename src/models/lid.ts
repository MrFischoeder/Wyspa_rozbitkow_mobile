import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry } from "three";
import { palette as c } from "../world/palette";
import { merge, part } from "./mesh";
import { meshy, type MeshyId } from "./meshy";

/** Skrzynia z wiekiem na zawiasach z tyłu: zamknięta albo otwarta, z ciemnym wnętrzem i tym, co wystaje znad brzegu. */
export function lidded(body: BufferGeometry[], lid: BufferGeometry[], open: boolean, { y, z, wide, deep }: { y: number; z: number; wide: number; deep: number }): BufferGeometry {
  if (!open) return merge([...body, ...lid]);
  const things = [part(new BoxGeometry(wide, 0.02, deep), c.darkness, { at: [0, y + 0.012, 0] }), part(new BoxGeometry(wide * 0.36, 0.08, deep * 0.5), c.sail, { at: [-wide * 0.24, y + 0.05, 0], rotate: [0, 0.3, 0] }), part(new CylinderGeometry(0.05, 0.05, wide * 0.42, 6), c.vine, { at: [wide * 0.22, y + 0.05, deep * 0.12], rotate: [0, 0.4, Math.PI / 2] })];
  return merge([...body, ...things, merge(lid).translate(0, -y, -z).rotateX(-1.85).translate(0, y, z)]);
}

/** Model, wielkość, wysokość szpary pod wiekiem i kolor pudła w środku. */
export type ChestShape = readonly [id: MeshyId, size: [number, number, number], seam: number, inside: number];
/** Jaką część szerokości i głębokości zajmuje pudło w środku. Wzmocniona skrzynia i walizka mają w siatce z Meshy dziury, więc ich pudło sięga prawie do ścian. */
const filling = (id: MeshyId): number => (id === "chestSteel" || id === "suitcaseBrown" ? 0.95 : 0.84);
/** Prostsza wersja skrzyni z Meshy, dla stojących dalej. Zawsze zamknięta, a pudło w środku zasłania to, co zgubiło upraszczanie. */
export function plainChest(id: MeshyId, size: [number, number, number], seam: number, inside: number): BufferGeometry {
  const whole = meshy((id + "Low") as MeshyId, { scale: size });
  whole.computeBoundingBox();
  const { min, max } = whole.boundingBox!, y = max.y * seam;
  return merge([whole, part(new BoxGeometry((max.x - min.x) * filling(id), y - 0.03, (max.z - min.z) * (filling(id) - 0.14)), inside, { at: [0, (y + 0.03) / 2, 0] })]);
}
/** Skrzynia z Meshy w jednym kawałku: `seam` to wysokość szpary pod wiekiem (ułamek wysokości, taki sam jak `slice` w `modele.json`), a w środku stoi pudło, żeby nic nie prześwitywało. */
export function meshyChest(id: MeshyId, size: [number, number, number], seam: number, inside: number, open: boolean): BufferGeometry {
  const whole = meshy(id, { scale: size }), from = { position: whole.getAttribute("position"), color: whole.getAttribute("color") };
  whole.computeBoundingBox();
  const y = whole.boundingBox!.max.y * seam, kept = [{ position: [] as number[], color: [] as number[] }, { position: [] as number[], color: [] as number[] }], edge = { x: [] as number[], z: [] as number[] };
  for (let i = 0; i < from.position.count; i += 3) {
    const half = kept[(from.position.getY(i) + from.position.getY(i + 1) + from.position.getY(i + 2)) / 3 > y ? 1 : 0]!;
    for (let k = i; k < i + 3; k++) {
      for (const name of ["position", "color"] as const) half[name].push(from[name].getX(k), from[name].getY(k), from[name].getZ(k));
      if (Math.abs(from.position.getY(k) - y) < 0.004) { edge.x.push(from.position.getX(k)); edge.z.push(from.position.getZ(k)); }
    }
  }
  const [body, lid] = kept.map((half) => {
    const shape = new BufferGeometry();
    for (const name of ["position", "color"] as const) shape.setAttribute(name, new BufferAttribute(new Float32Array(half[name]), 3));
    shape.computeVertexNormals();
    return shape;
  }) as [BufferGeometry, BufferGeometry];
  // Obrys w miejscu cięcia, bez kłódki, która wystaje z przodu.
  const span = (list: number[]) => { const sorted = [...list].sort((a, b) => a - b), at = (share: number) => sorted[Math.floor((sorted.length - 1) * share)]!; return { from: at(0.06), to: at(0.9) }; };
  const x = span(edge.x), z = span(edge.z), wide = x.to - x.from, deep = z.to - z.from, mid = (z.from + z.to) / 2;
  const slab = (high: number, at: number, share: number) => part(new BoxGeometry(wide * share, high, deep * share), inside, { at: [(x.from + x.to) / 2, at, mid] });
  return lidded([body, slab(y - 0.05, y / 2, filling(id)), slab(0.02, y - 0.012, 0.98)], [lid, slab(0.02, y + 0.012, 0.98)], open, { y, z: z.from, wide: wide * 0.84, deep: deep * 0.8 });
}
