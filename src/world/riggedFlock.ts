import { type BufferGeometry, DataTexture, DoubleSide, DynamicDrawUsage, FloatType, InstancedBufferAttribute, InstancedMesh, type Matrix4, MeshLambertMaterial, RGBAFormat } from "three";
import { Stance } from "../models/bones";
import { skeletonOf, type Motion, type RiggedKind } from "../models/rigs";

/** Jeden gatunek na jednym szkielecie: wspólna siatka, a kości każdego z osobna czekają w teksturze, po jednym wierszu na sztukę. */
export function createRiggedFlock(kind: RiggedKind, geometry: BufferGeometry, most: number) {
  const { rig, pose } = skeletonOf(kind), stance = new Stance(rig), wide = rig.bones.length * 3, data = new Float32Array(wide * 4 * most), bones = new DataTexture(data, wide, most, RGBAFormat, FloatType), hurt = new InstancedBufferAttribute(new Float32Array(most), 1).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
  geometry.setAttribute("hurt", hurt);
  // Pióra są cienkie jak kartka, więc widać je z obu stron.
  const skin = new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide });
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.boneMap = { value: bones };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        uniform highp sampler2D boneMap; attribute vec3 joint; attribute float glow; attribute float hurt; varying float vGlow; varying float vHurt;
        vec3 carried(vec3 p, float bone) {
          int at = int(bone + 0.5) * 3; vec4 q = vec4(p, 1.0);
          return vec3(dot(texelFetch(boneMap, ivec2(at, gl_InstanceID), 0), q), dot(texelFetch(boneMap, ivec2(at + 1, gl_InstanceID), 0), q), dot(texelFetch(boneMap, ivec2(at + 2, gl_InstanceID), 0), q));
        }`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow; vHurt = hurt;\ntransformed = mix(carried(position, joint.x), carried(position, joint.y), joint.z);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlow;\nvarying float vHurt;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow + vec3(0.75, 0.06, 0.03) * vHurt;");
  };
  const mesh = new InstancedMesh(geometry, skin, most);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  return {
    mesh,
    clear() { mesh.count = 0; },
    add(at: Matrix4, motion: Motion, pain = 0): void {
      const i = mesh.count;
      if (i >= most) return;
      mesh.setMatrixAt(i, at);
      hurt.setX(i, pain);
      stance.rest();
      pose(stance, motion);
      stance.store(data, i * wide * 4);
      mesh.count++;
    },
    /** Wysyła pozy na kartę graficzną. */
    done(): void {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = hurt.needsUpdate = bones.needsUpdate = true;
    },
    dispose(): void { mesh.dispose(); geometry.dispose(); skin.dispose(); bones.dispose(); },
  };
}
export type RiggedFlock = ReturnType<typeof createRiggedFlock>;
