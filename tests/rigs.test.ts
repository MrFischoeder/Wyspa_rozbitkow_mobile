import { expect, it } from "vitest";
import { boned, createSeabird } from "../src/models/beasts";
import { Stance } from "../src/models/bones";
import { creatureModels } from "../src/models/creatures";
import { isRigged, RESTING, riggedKinds, skeletonOf, type Motion, type RiggedKind } from "../src/models/rigs";
import { createStrides } from "../src/models/strides";
import type { CreatureId } from "../src/game/data/creatures";
import { creatures } from "../src/game/data/creatures";
import { isSnake } from "../src/world/snakes";
import { wake } from "../src/world/creatures";

const seabirds = ["gull", "frigate", "albatross"] as const, isSeabird = (kind: string): kind is (typeof seabirds)[number] => (seabirds as readonly string[]).includes(kind);
const modelOf = (kind: RiggedKind) => (isSeabird(kind) ? boned(kind, createSeabird(kind)) : creatureModels[kind]());
const posed = (kind: RiggedKind, motion: Partial<Motion>) => { const { rig, pose } = skeletonOf(kind), stance = new Stance(rig); stance.rest(); pose(stance, { ...RESTING, ...motion }); return stance; };
/** Gdzie po ustawieniu pozy są wszystkie rogi modelu. */
function skinned(kind: RiggedKind, motion: Partial<Motion>): number[][] {
  const model = modelOf(kind), p = model.getAttribute("position"), joint = model.getAttribute("joint"), stance = posed(kind, motion);
  return Array.from({ length: p.count }, (_, i) => { const at = [p.getX(i), p.getY(i), p.getZ(i)] as const, a = stance.spot(joint.getX(i), at), b = stance.spot(joint.getY(i), at), t = joint.getZ(i); return a.map((v, k) => v + (b[k]! - v) * t); });
}

it("każde stworzenie poza wężami i ludźmi ma szkielet", () => {
  for (const kind of Object.keys(creatures) as CreatureId[]) if (!creatureModels[kind]().getAttribute("arm") && !isSnake(kind)) expect(isRigged(kind), kind).toBe(true);
});
it.each(riggedKinds)("%s: każdy róg modelu wisi na istniejących kościach, a żadna poza go nie rozrywa", (kind) => {
  const model = modelOf(kind), joint = model.getAttribute("joint"), { rig } = skeletonOf(kind), used = new Set<number>();
  for (let i = 0; i < joint.count; i++) {
    for (const bone of [joint.getX(i), joint.getY(i)]) { expect(Number.isInteger(bone) && bone >= 0 && bone < rig.bones.length).toBe(true); used.add(bone); }
    expect(joint.getZ(i) >= 0 && joint.getZ(i) <= 1).toBe(true);
  }
  expect(used.size).toBeGreaterThan(1);
  model.computeBoundingSphere();
  const most = model.boundingSphere!.radius * 2.2;
  for (const motion of [{}, { step: 0.3, go: 1, speed: 1 }, { step: 0.7, go: 1, speed: 5 }, { flap: 1, beat: 1, fold: 0, air: 1 }, { flap: 4, beat: 1, fold: 0, air: 1, flare: 1 }, { graze: 1 }, { strike: 1, fierce: 1 }, { strike: -1 }, { dead: 1 }, { turn: 1, go: 1, speed: 2 }])
    for (const spot of skinned(kind, { time: 3, ...motion })) expect(spot.every((v) => Number.isFinite(v) && Math.abs(v) < most), `${kind} ${JSON.stringify(motion)}`).toBe(true);
});
it("stopa na ziemi stoi w miejscu, gdy zwierzę idzie", () => {
  for (const [kind, speed] of [["wildBoar", 0.9], ["jaguar", 1.1], ["goat", 0.7], ["capybara", 0.6], ["monitor", 0.8], ["crocodile", 0.8], ["giantSpider", 1.5], ["hen", 0.6], ["monkey", 1.4]] as const) {
    const { rig, cycle } = skeletonOf(kind), foot = (step: number, limb: number) => { const { lower } = rig.limbs[limb]!; return posed(kind, { step, go: 1, speed }).spot(lower, rig.bones[lower]!.tip); }, all = Array.from({ length: 40 }, (_, i) => i / 40);
    rig.limbs.forEach((_, limb) => {
      const low = Math.min(...all.map((step) => foot(step, limb)[1])), slides = all.flatMap((step) => { const a = foot(step, limb), b = foot(step + 0.025, limb); return a[1] < low + 0.012 && b[1] < low + 0.012 ? [(a[2] - b[2]) / (0.025 * cycle(speed))] : []; });
      expect(slides.length, `${kind} ${limb}`).toBeGreaterThan(8);
      const middle = slides.sort((a, b) => a - b)[Math.floor(slides.length / 2)]!;
      expect(middle, `${kind} ${limb}`).toBeGreaterThan(0.75);
      expect(middle, `${kind} ${limb}`).toBeLessThan(1.25);
    });
  }
});
it("skrzydła w locie są rozłożone i machają, a siedzący ptak składa je przy ciele", () => {
  for (const kind of ["macaw", "parrot", "parakeet", "gull", "albatross"] as const) {
    const wide = (motion: Partial<Motion>) => Math.max(...skinned(kind, motion).map(([x]) => Math.abs(x!))), tip = (flap: number) => { const all = skinned(kind, { flap, beat: 1, fold: 0, air: 1 }); return all.reduce((a, b) => (b[0]! > a[0]! ? b : a))[1]!; };
    expect(wide({}), kind).toBeLessThan(wide({ fold: 0, air: 1 }) * 0.55);
    const heights = Array.from({ length: 12 }, (_, i) => tip((i / 12) * Math.PI * 2));
    expect(Math.max(...heights) - Math.min(...heights), kind).toBeGreaterThan(wide({ fold: 0, air: 1 }) * 0.6);
  }
  // Ara jest większa od amazonki, a papużka mniejsza.
  const span = (kind: RiggedKind) => Math.max(...skinned(kind, { fold: 0, air: 1 }).map(([x]) => Math.abs(x!)));
  expect(span("macaw")).toBeGreaterThan(span("parrot") * 1.25);
  expect(span("parakeet")).toBeLessThan(span("parrot") * 0.75);
});
it("krok liczy się z przebytej drogi, a ptak składa skrzydła dopiero po wylądowaniu", () => {
  const strides = createStrides(), boar = wake({ id: 1, kind: "wildBoar", x: 0, z: 0 });
  boar.heading = 0;
  const walk = (metres: number, steps: number) => { let last = strides.of(boar, "wildBoar", 0, 0, false).step; const first = last; for (let i = 1; i <= steps; i++) { boar.z += metres / steps; last = strides.of(boar, "wildBoar", 0, i / 30, false).step; } return last - first; };
  expect(walk(3, 90)).toBeCloseTo(3 / skeletonOf("wildBoar").cycle(1), 0);
  const bird = wake({ id: 2, kind: "macaw", x: 0, z: 0 });
  Object.assign(bird, { lift: 5, heading: 0 });
  let m = strides.of(bird, "macaw", 5, 0, false);
  for (let i = 1; i < 40; i++) { bird.z += 0.18; m = strides.of(bird, "macaw", 5, i / 30, false); }
  expect(m.fold).toBeLessThan(0.1);
  const { flap } = m;
  for (let i = 40; i < 80; i++) m = strides.of(bird, "macaw", 5, i / 30, false);
  expect(m.flap).toBeGreaterThan(flap);
  expect(m.fold).toBeGreaterThan(0.9);
});
