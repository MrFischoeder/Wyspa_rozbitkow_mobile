import { Group, Object3D } from "three";
import { boned, createSeabird } from "../models/beasts";
import { seabirdMotion } from "../models/strides";
import { createRiggedFlock, type RiggedFlock } from "./riggedFlock";
import type { Seabird, SeabirdKind } from "./seabirds";

/** Trochę więksi niż w naturze, bo na telefonie widać ich z daleka. */
const SIZE: Record<SeabirdKind, number> = { gull: 1.2, frigate: 1.25, albatross: 1.3 };
/** O tyle siedząca na wodzie mewa się zanurza. */
const SUNK = 0.06;
const MOST = 26;

/** Każdy gatunek to jedna siatka na wspólnym szkielecie ptaków. */
export function createSeabirdView() {
  const object = new Group(), flocks = new Map<SeabirdKind, RiggedFlock>(), helper = new Object3D();
  const flockOf = (kind: SeabirdKind) => { let flock = flocks.get(kind); if (!flock) { flock = createRiggedFlock(kind, boned(kind, createSeabird(kind)), MOST); flocks.set(kind, flock); object.add(flock.mesh); } return flock; };
  return {
    object,
    set(birds: readonly Seabird[], time: number) {
      for (const flock of flocks.values()) flock.clear();
      for (const one of birds) {
        helper.position.set(one.x, one.y - one.folded * (one.afloat ? SUNK : 0), one.z);
        helper.rotation.set(0, one.heading, -one.bank, "YXZ");
        helper.scale.setScalar(SIZE[one.kind]);
        helper.updateMatrix();
        flockOf(one.kind).add(helper.matrix, seabirdMotion(one, time));
      }
      for (const flock of flocks.values()) flock.done();
    },
    dispose() { for (const flock of flocks.values()) flock.dispose(); },
  };
}
