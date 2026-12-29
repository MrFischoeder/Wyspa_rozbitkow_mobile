import { DynamicDrawUsage, InstancedMesh, MeshLambertMaterial, Object3D } from "three";
import { createTuna as createTunaModel } from "../models/sea";
import type { Point } from "./hex";
import { createTuna, TUNA, type OpenSea } from "./tuna";

/** Rysuje ławicę tuńczyków: jedna siatka na wszystkie. */
export function createTunaView(sea: OpenSea, seed: number) {
  const object = new InstancedMesh(createTunaModel(), new MeshLambertMaterial({ vertexColors: true }), TUNA.count), pose = new Object3D(), shoal = createTuna(sea, seed);
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  object.frustumCulled = false;
  object.visible = false;
  let time = 0;
  return {
    object,
    /** `player` równe null chowa ryby: gracz jest w podziemiach. */
    update(player: Point | null, dt: number): void {
      const fish = player ? shoal.update(player, dt) : [];
      time += dt;
      object.visible = fish.length > 0;
      fish.forEach((one, i) => {
        pose.position.set(one.x, one.y, one.z);
        pose.rotation.set(-one.pitch, one.turn + Math.sin(time * 9 + i * 1.7) * 0.1, 0, "YXZ");
        pose.scale.setScalar(one.size * 1.5);
        pose.updateMatrix();
        object.setMatrixAt(i, pose.matrix);
      });
      object.count = fish.length;
      object.instanceMatrix.needsUpdate = true;
    },
  };
}
