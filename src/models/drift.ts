import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, type BufferGeometry } from "three";
import { createRng } from "../game/rng";
import { palette } from "../world/palette";
import { merge, part, roughen } from "./mesh";

// Drewno wyrzucone przez morze. Każda sztuka powstaje z własnego numeru, więc na plaży nie ma dwóch takich samych.

export type Drift = "driftwood" | "washedPlank" | "driftLog";
export const isDrift = (kind: unknown): kind is Drift => kind === "driftwood" || kind === "washedPlank" || kind === "driftLog";

const bleached = [palette.driftwood, 0xb9a98c, 0x9c8a70, 0x8a6a48, 0xa9825a, 0xcdbd9d] as const, paints = [0x3f7f95, 0xb5483a, 0xd9d2bd, 0x4f7a52, 0xd8a53f] as const;
type Rng = () => number;
const pick = <T,>(rng: Rng, list: readonly T[]) => list[Math.floor(rng() * list.length)]!, within = (rng: Rng, low: number, high: number) => low + rng() * (high - low);

/** Krzywy patyk leżący wzdłuż z: kilka odcinków, każdy trochę skręcony, czasem z odnogą. */
function crooked(rng: Rng, long: number, thick: number, at: readonly [number, number, number], turn: number, tone: number): BufferGeometry[] {
  const parts: BufferGeometry[] = [], bits = 2 + Math.floor(rng() * 2), step = long / bits;
  let x = at[0] - (Math.sin(turn) * long) / 2, z = at[2] - (Math.cos(turn) * long) / 2, way = turn;
  for (let i = 0; i < bits; i++) {
    const from = thick * (1 - (i / bits) * 0.55), to = thick * (1 - ((i + 1) / bits) * 0.55), nx = x + Math.sin(way) * step, nz = z + Math.cos(way) * step;
    parts.push(part(new CylinderGeometry(to, from, step * 1.06, 5), tone, { at: [(x + nx) / 2, at[1], (z + nz) / 2], rotate: [Math.PI / 2, 0, -way] }));
    if (rng() < 0.45) { const side = way + (rng() < 0.5 ? 1 : -1) * within(rng, 0.6, 1.1), arm = step * within(rng, 0.45, 0.9); parts.push(part(new CylinderGeometry(to * 0.35, to * 0.75, arm, 4), tone, { at: [nx + (Math.sin(side) * arm) / 2, at[1] + 0.03, nz + (Math.cos(side) * arm) / 2], rotate: [Math.PI / 2, 0, -side] })); }
    x = nx; z = nz; way += within(rng, -0.45, 0.45);
  }
  return parts;
}
const seaweed = (rng: Rng, x: number, y: number, z: number) => part(roughen(new IcosahedronGeometry(within(rng, 0.09, 0.17), 0), 0.05, Math.floor(rng() * 1000)), pick(rng, [0x5c6b2e, 0x77803a, 0x47602f]), { at: [x, y, z], scale: [1.3, 0.35, 1.5], rotate: [0, rng() * 3, 0] });

const makers: Record<Drift, (rng: Rng) => BufferGeometry[]> = {
  driftwood(rng) {
    const count = 1 + Math.floor(rng() * 3), parts = Array.from({ length: count }, (_, i) => crooked(rng, within(rng, 0.8, count === 1 ? 2 : 1.45), within(rng, 0.045, count === 1 ? 0.11 : 0.075), [within(rng, -0.2, 0.2), 0.08 + i * 0.09, within(rng, -0.2, 0.2)], rng() * Math.PI, pick(rng, bleached))).flat();
    return rng() < 0.35 ? [...parts, seaweed(rng, within(rng, -0.3, 0.3), 0.06, within(rng, -0.3, 0.3))] : parts;
  },
  washedPlank(rng) {
    const count = 1 + Math.floor(rng() * 3), parts: BufferGeometry[] = [];
    for (let i = 0; i < count; i++) {
      const long = within(rng, 0.8, 1.9), wide = within(rng, 0.15, 0.32), turn = i * within(rng, 0.3, 0.9) + rng() * 0.3, tone = pick(rng, bleached), x = within(rng, -0.18, 0.18), y = 0.05 + i * 0.06, tilt = within(rng, -0.05, 0.05);
      const along = (far: number, side = 0): [number, number, number] => [x + Math.sin(turn) * far + Math.cos(turn) * side, y, Math.cos(turn) * far - Math.sin(turn) * side];
      parts.push(part(new BoxGeometry(wide, 0.05, long), tone, { at: along(0), rotate: [tilt, turn, 0] }));
      // Ułamany koniec: drzazga z jednej strony, dłuższa albo krótsza.
      const chip = within(rng, 0.12, 0.35); parts.push(part(new BoxGeometry(wide * within(rng, 0.3, 0.6), 0.045, chip), tone, { at: along(long / 2 + chip / 2 - 0.02, wide * within(rng, -0.2, 0.2)), rotate: [tilt, turn, 0] }));
      if (rng() < 0.35) { const band = long * within(rng, 0.2, 0.6), at = along(within(rng, -0.2, 0.2) * long); parts.push(part(new BoxGeometry(wide * 1.01, 0.012, band), pick(rng, paints), { at: [at[0], at[1] + 0.028, at[2]], rotate: [tilt, turn, 0] })); }
      if (rng() < 0.5) { const at = along(-long * 0.42); parts.push(part(new BoxGeometry(0.03, 0.03, 0.03), palette.rust, { at: [at[0], at[1] + 0.035, at[2]] })); }
    }
    return parts;
  },
  driftLog(rng) {
    const long = within(rng, 1.5, 2.7), thick = within(rng, 0.17, 0.3), thin = thick * within(rng, 0.65, 0.95), sides = 6 + Math.floor(rng() * 3), tone = pick(rng, bleached), y = thick * 0.75;
    const parts = [
      part(roughen(new CylinderGeometry(thin, thick, long, sides, 3, true), thick * 0.16, Math.floor(rng() * 10_000)), tone, { at: [0, y, 0], rotate: [Math.PI / 2, 0, 0] }),
      ...[-1, 1].map((end) => part(new CylinderGeometry((end > 0 ? thin : thick) * 0.92, (end > 0 ? thin : thick) * 0.92, 0.05, sides), rng() < 0.3 ? palette.trunkDark : palette.plankLight, { at: [0, y, (end * long) / 2], rotate: [Math.PI / 2 + within(rng, -0.25, 0.25), 0, 0] })),
    ];
    for (let i = Math.floor(rng() * 5); i > 0; i--) {
      const lean = within(rng, -1.3, 1.3), arm = within(rng, 0.15, 0.6), z = within(rng, -0.42, 0.42) * long, out = thick * 0.8 + arm / 2;
      parts.push(part(new CylinderGeometry(0.025, 0.06, arm, 5), tone, { at: [Math.sin(lean) * out, y + Math.cos(lean) * out, z], rotate: [0, 0, -lean] }));
    }
    for (let i = Math.floor(rng() * 3); i > 0; i--) parts.push(seaweed(rng, within(rng, -0.5, 0.5) * thick, y + thick * 0.9, within(rng, -0.4, 0.4) * long));
    // Pąkle: jasne guzki z jednej strony.
    if (rng() < 0.5) for (let i = 0, z = within(rng, -0.35, 0.2) * long; i < 4; i++) parts.push(part(new IcosahedronGeometry(within(rng, 0.03, 0.055), 0), 0xd8d3c4, { at: [thick * 0.75, y + within(rng, 0, 0.12), z + i * 0.1] }));
    return parts;
  },
};
export const createDrift = (kind: Drift, seed: number): BufferGeometry => merge(makers[kind](createRng(seed * 7919 + 31)));
