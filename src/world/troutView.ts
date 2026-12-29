import { DynamicDrawUsage, InstancedMesh, MeshLambertMaterial, Object3D } from "three";
import { createTrout as createTroutModel } from "../models/sea";
import type { Land } from "./field";
import type { Point } from "./hex";
import { createTrout, TROUT } from "./trout";

/** Rysuje pstrągi z najbliższej rzeki: jedna siatka na całą ławicę. */
export function createTroutView() {
  const object = new InstancedMesh(createTroutModel(), new MeshLambertMaterial({ vertexColors: true }), TROUT.count), pose = new Object3D();
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  object.frustumCulled = false;
  object.visible = false;
  let shoal: ReturnType<typeof createTrout> | null = null, of: Land | null = null, time = 0;
  return {
    object,
    /** `land` równe null chowa ryby: gracz jest w podziemiach albo pod wodą. */
    update(land: Land | null, player: Point, dt: number): void {
      if (!land?.rivers.length) { object.visible = false; return; }
      if (of !== land) { of = land; shoal = createTrout(land, land.seed); }
      time += dt;
      const fish = shoal!.update(player, dt);
      object.visible = fish.length > 0;
      fish.forEach((one, i) => {
        pose.position.set(one.x, one.y, one.z);
        pose.rotation.set(0, one.turn + Math.sin(time * (5 + one.hurry * 13) + i * 1.7) * (0.09 + one.hurry * 0.16), 0);
        pose.scale.setScalar(one.size * 1.35);
        pose.updateMatrix();
        object.setMatrixAt(i, pose.matrix);
      });
      object.count = fish.length;
      object.instanceMatrix.needsUpdate = true;
    },
  };
}
