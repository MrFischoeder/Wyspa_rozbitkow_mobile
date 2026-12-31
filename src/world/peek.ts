import type { Material, WebGLProgramParametersWithUniforms, WebGLRenderer } from "three";

// W walce drzewa i skały między kamerą a postacią rzedną, żeby było widać, z kim się bije. Rysuje się z nich co czwarty punkt. Dotyczy tylko rzeczy stawianych jako kopie, więc grunt zostaje cały.

const uniforms = {
  /** Głowa postaci, a czwarta liczba włącza przerzedzanie. */
  uPeek: { value: [0, 0, 0, 0] },
  uPeekEye: { value: [0, 0, 0] },
};
/** Tyle metrów od linii wzroku rzeczy rzedną. */
const WIDE = 1.9;

/** `whole` przerzedza cały materiał, także ten, który nie jest kopiami: obóz to jedna siatka. */
export function peekable<T extends Material>(material: T, whole = false): T {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `varying vec3 vPeek; varying float vPeekOn;\n${shader.vertexShader}`.replace("#include <project_vertex>", `#include <project_vertex>
      #ifdef USE_INSTANCING
        vPeek = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vPeekOn = 1.0;
      #else
        vPeek = (modelMatrix * vec4(transformed, 1.0)).xyz; vPeekOn = ${whole ? "1.0" : "0.0"};
      #endif`);
    shader.fragmentShader = `varying vec3 vPeek; varying float vPeekOn; uniform vec4 uPeek; uniform vec3 uPeekEye;\n${shader.fragmentShader}`.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      if (uPeek.w > 0.5 && vPeekOn > 0.5) {
        vec3 line = uPeek.xyz - uPeekEye;
        float along = dot(vPeek - uPeekEye, line) / max(dot(line, line), 0.001);
        if (along > -0.1 && along < 0.92 && vPeek.y > uPeek.y - 1.1 && distance(vPeek, uPeekEye + line * along) < ${WIDE.toFixed(1)} && (mod(floor(gl_FragCoord.x), 2.0) > 0.5 || mod(floor(gl_FragCoord.y), 2.0) > 0.5)) discard;
      }`);
  };
  // Bez tego dwa różne materiały z tym samym opakowaniem dostałyby wspólny program.
  const key = `peek${whole}${before.toString()}`;
  material.customProgramCacheKey = () => key;
  return material;
}

/** Od którego miejsca do którego patrzy kamera. `null` przywraca pełne drzewa. */
export function peek(eye: { x: number; y: number; z: number } | null, head?: { x: number; y: number; z: number }): void {
  if (eye && head) { uniforms.uPeek.value = [head.x, head.y, head.z, 1]; uniforms.uPeekEye.value = [eye.x, eye.y, eye.z]; } else uniforms.uPeek.value[3] = 0;
}
