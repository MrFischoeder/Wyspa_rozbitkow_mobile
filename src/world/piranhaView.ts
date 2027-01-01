import { ConeGeometry, DoubleSide, Group, InstancedMesh, MeshLambertMaterial, Object3D, OctahedronGeometry } from "three";
import { merge, part } from "../models/mesh";
import { palette } from "./palette";
import type { Shoal } from "./piranhas";

/** Ryby w jednej ławicy i z ilu metrów ją widać. */
const FISH = 9, SEEN = 70;

const fish = () => merge([
  part(new OctahedronGeometry(0.2), palette.piranha, { scale: [0.45, 0.8, 1.25] }),
  part(new OctahedronGeometry(0.15), palette.piranhaBelly, { at: [0, -0.07, 0.03], scale: [0.5, 0.6, 1.2] }),
  part(new ConeGeometry(0.11, 0.18, 3), palette.piranha, { at: [0, 0, -0.3], rotate: [Math.PI / 2, 0, 0], scale: [0.25, 1, 1] }),
  part(new ConeGeometry(0.07, 0.16, 3), palette.piranha, { at: [0, 0.18, -0.02], scale: [0.25, 1, 1] }),
]);

/** Ławice przy graczu: ryby krążą tuż pod lustrem, a co chwilę któraś wyskakuje, żeby było je widać z brzegu. */
export function createPiranhaView() {
  const object = new Group(), mesh = new InstancedMesh(fish(), new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), FISH * 4), helper = new Object3D();
  mesh.frustumCulled = false;
  mesh.count = 0;
  object.add(mesh);
  return {
    object,
    update(shoals: readonly Shoal[], player: { x: number; z: number }, time: number) {
      let n = 0;
      shoals.forEach((shoal, k) => {
        if (n + FISH > FISH * 4 || Math.hypot(shoal.x - player.x, shoal.z - player.z) > SEEN) return;
        for (let i = 0; i < FISH; i++) {
          const around = time * (1.1 + (i % 3) * 0.35) + i * 2.4 + k, radius = 0.5 + (i % 4) * 0.45;
          // Skok trwa ćwierć z każdych kilku sekund i jest inny dla każdej ryby.
          const turn = (time + i * 1.7 + k) % (7 + (i % 3)), up = turn < 0.7 ? Math.sin((turn / 0.7) * Math.PI) : 0;
          helper.position.set(shoal.x + Math.sin(around) * radius, shoal.level - 0.08 + up * 0.55, shoal.z + Math.cos(around) * radius);
          helper.rotation.set(up ? Math.cos((turn / 0.7) * Math.PI) * -0.9 : 0, around + Math.PI / 2, Math.sin(time * 9 + i) * 0.15);
          helper.updateMatrix();
          mesh.setMatrixAt(n++, helper.matrix);
        }
      });
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
