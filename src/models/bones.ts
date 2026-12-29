// Szkielet stworzeń, bez Three.js. Każda kość w spoczynku ma obrót zerowy, a poza to macierz 3 na 4 dla każdej kości.
// Róg siatki idzie za jedną kością albo za dwiema sąsiednimi naraz, dzięki czemu stawy się zginają, a nie łamią.

export type V3 = readonly [number, number, number];
/** Kość: od `at` (staw, wokół którego się obraca) do `tip`. `r` to grubość ciała wokół niej, a `side` trzyma ją po jednej stronie ciała. */
export interface Bone { parent: number; at: V3; tip: V3; r: number; side?: -1 | 1 | undefined }
/** Noga albo ręka z dwóch kości, która sama sięga stopą tam, gdzie trzeba. `bend` mówi, w którą stronę wystaje kolano. */
export interface Limb { upper: number; lower: number; bend: V3 }
/** Dwie kości rogu i udział drugiej z nich. */
export type Skin = readonly [number, number, number];
export interface Rig { bones: readonly Bone[]; limbs: readonly Limb[]; weigh(p: V3): Skin }

export const smooth = (from: number, to: number, value: number) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function toBone([x, y, z]: V3, { at, tip, r, side }: Bone): number {
  if (side && x * side < 0) return Infinity;
  const [dx, dy, dz] = [tip[0] - at[0], tip[1] - at[1], tip[2] - at[2]], long = dx * dx + dy * dy + dz * dz;
  const t = long ? clamp(((x - at[0]) * dx + (y - at[1]) * dy + (z - at[2]) * dz) / long, 0, 1) : 0;
  return Math.hypot(x - at[0] - dx * t, y - at[1] - dy * t, z - at[2] - dz * t) - r;
}
/** Róg należy do najbliższej kości, a na `soft` metrów od granicy przechodzi płynnie w sąsiednią. */
export const nearest = (bones: readonly Bone[], soft: number) => (p: V3): Skin => {
  let first = 0, best = Infinity;
  const away = bones.map((bone) => toBone(p, bone));
  away.forEach((d, i) => { if (d < best) { best = d; first = i; } });
  let second = first, next = Infinity;
  away.forEach((d, i) => { if (i !== first && d < next && (bones[i]!.parent === first || bones[first]!.parent === i)) { next = d; second = i; } });
  return [first, second, second === first ? 0 : 0.5 * (1 - smooth(0, soft, next - best))];
};
/** Ciąg kości wzdłuż jednej osi: `joints` to stawy po kolei, a `half` to połowa miękkiego przejścia. */
export function along(value: number, joints: readonly number[], bones: readonly number[], half: number): Skin {
  for (let i = joints.length - 1; i >= 0; i--) {
    const off = value - joints[i]!;
    if (off > half) return [bones[i + 1]!, bones[i + 1]!, 0];
    if (off > -half) { const share = smooth(-half, half, off); return share > 0.5 ? [bones[i + 1]!, bones[i]!, 1 - share] : [bones[i]!, bones[i + 1]!, share]; }
  }
  return [bones[0]!, bones[0]!, 0];
}

/** Poza jednego stworzenia. Najpierw ustawia się kąty (`turn`), potem `solve`, a na końcu stopy (`reach`). */
export class Stance {
  /** Kolejno dla kości: obrót wokół x, y i z, skala x, y i z oraz przesunięcie x, y i z. */
  private readonly set: Float64Array;
  private readonly m: Float64Array;
  constructor(readonly rig: Rig) { this.set = new Float64Array(rig.bones.length * 9); this.m = new Float64Array(rig.bones.length * 12); this.rest(); }
  rest(): void { for (let i = 0; i < this.set.length; i++) this.set[i] = i % 9 > 2 && i % 9 < 6 ? 1 : 0; }
  turn(bone: number, x: number, y = 0, z = 0): void { this.set[bone * 9]! += x; this.set[bone * 9 + 1]! += y; this.set[bone * 9 + 2]! += z; }
  size(bone: number, x: number, y: number, z: number): void { this.set.set([x, y, z], bone * 9 + 3); }
  move(bone: number, x: number, y: number, z: number): void { this.set[bone * 9 + 6]! += x; this.set[bone * 9 + 7]! += y; this.set[bone * 9 + 8]! += z; }
  solve(): void {
    const { m, set } = this;
    this.rig.bones.forEach(({ parent, at }, i) => {
      const a = i * 9, [cx, sx, cy, sy, cz, sz] = [Math.cos(set[a]!), Math.sin(set[a]!), Math.cos(set[a + 1]!), Math.sin(set[a + 1]!), Math.cos(set[a + 2]!), Math.sin(set[a + 2]!)];
      const kx = set[a + 3]!, ky = set[a + 4]!, kz = set[a + 5]!;
      // Obrót: najpierw wokół x, potem y, na końcu z.
      const r = [cz * cy * kx, (cz * sy * sx - sz * cx) * ky, (cz * sy * cx + sz * sx) * kz, sz * cy * kx, (sz * sy * sx + cz * cx) * ky, (sz * sy * cx - cz * sx) * kz, -sy * kx, cy * sx * ky, cy * cx * kz];
      this.write(i, parent, r, at, [at[0] + set[a + 6]!, at[1] + set[a + 7]!, at[2] + set[a + 8]!]);
    });
    void m;
  }
  /** Macierz kości: obrót `r` wokół `at`, a sam staw trafia w `to`, wszystko w układzie rodzica. */
  private write(i: number, parent: number, r: readonly number[], at: V3, to: V3): void {
    const { m } = this, o = i * 12, own = [0, 1, 2].map((k) => to[k as 0 | 1 | 2] - r[k * 3]! * at[0] - r[k * 3 + 1]! * at[1] - r[k * 3 + 2]! * at[2]);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
      if (parent < 0) { m[o + row * 4 + col] = col < 3 ? r[row * 3 + col]! : own[row]!; continue; }
      const p = parent * 12 + row * 4;
      m[o + row * 4 + col] = col < 3 ? m[p]! * r[col]! + m[p + 1]! * r[3 + col]! + m[p + 2]! * r[6 + col]! : m[p]! * own[0]! + m[p + 1]! * own[1]! + m[p + 2]! * own[2]! + m[p + 3]!;
    }
  }
  /** Gdzie jest teraz punkt przyczepiony do kości. */
  spot(bone: number, [x, y, z]: V3): [number, number, number] {
    const { m } = this, o = bone * 12;
    return [m[o]! * x + m[o + 1]! * y + m[o + 2]! * z + m[o + 3]!, m[o + 4]! * x + m[o + 5]! * y + m[o + 6]! * z + m[o + 7]!, m[o + 8]! * x + m[o + 9]! * y + m[o + 10]! * z + m[o + 11]!];
  }
  /** Stawia stopę w danym miejscu. Kolano samo się zgina, a za daleki cel tylko prostuje nogę. */
  reach({ upper, lower, bend }: Limb, target: V3): void {
    const { bones } = this.rig, { parent, at: hip0 } = bones[upper]!, { at: knee0, tip: foot0 } = bones[lower]!;
    const hip = this.spot(parent, hip0), one = away(knee0, hip0), two = away(foot0, knee0), way = minus(target, hip), far = clamp(Math.hypot(...way), Math.abs(one - two) + 0.01, (one + two) * 0.999), dir = unit(way);
    const bow = Math.acos(clamp((one * one + far * far - two * two) / (2 * one * far), -1, 1)), flat = dot(bend, dir), side = unit([bend[0] - dir[0] * flat, bend[1] - dir[1] * flat, bend[2] - dir[2] * flat]);
    const c = Math.cos(bow) * one, s = Math.sin(bow) * one, knee: V3 = [hip[0] + dir[0] * c + side[0] * s, hip[1] + dir[1] * c + side[1] * s, hip[2] + dir[2] * c + side[2] * s], foot: V3 = [hip[0] + dir[0] * far, hip[1] + dir[1] * far, hip[2] + dir[2] * far];
    this.write(upper, -1, between(unit(minus(knee0, hip0)), unit(minus(knee, hip))), hip0, hip);
    this.write(lower, -1, between(unit(minus(foot0, knee0)), unit(minus(foot, knee))), knee0, knee);
  }
  /** Zapisuje macierze do tekstury, po trzy wiersze na kość. */
  store(into: Float32Array, offset: number): void { into.set(this.m, offset); }
}
const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const away = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const unit = (a: V3): V3 => { const long = Math.hypot(...a) || 1; return [a[0] / long, a[1] / long, a[2] / long]; };
/** Najkrótszy obrót z kierunku `a` na `b`. */
function between(a: V3, b: V3): number[] {
  const c = dot(a, b), [x, y, z] = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], k = 1 / Math.max(1e-4, 1 + c);
  return [c + x * x * k, x * y * k - z, x * z * k + y, x * y * k + z, c + y * y * k, y * z * k - x, x * z * k - y, y * z * k + x, c + z * z * k];
}
