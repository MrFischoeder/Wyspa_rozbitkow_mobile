import { BufferAttribute, BufferGeometry, CircleGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Vector2 } from "three";
import { POND } from "./field";
import { lerp, smoothstep } from "./noise";
import { palette } from "./palette";
import { FALL, RIVER, type Bend } from "./river";

/** Wspólny zegar wody dla wszystkich shaderów i wzburzenie morza od 0 do 1. */
export const waterTime = { value: 0 }, waterRough = { value: 0 };
/** Miejsce gracza. Fale widać tylko wokół niego, a dalej morze jest płaskie, więc rzadsza siatka nie rozchodzi się na stykach. */
export const waterEye = { value: new Vector2() };
const CALM = { from: 60, to: 105 };
/** Siła fal na tej głębokości: 0 przy brzegu, 1 na otwartym morzu. */
export const swellOf = (depth: number) => smoothstep(1, 3, depth);

/** Wysokość fal: przy brzegu małe, na otwartym morzu wyraźne. */
const SWELL = { shore: 0.07, open: 0.22, /** O tyle rosną fale podczas burzy. */ stormShore: 0.1, storm: 0.75 };
/** Poziom wody pod łodzią, ten sam wzór co w shaderze. Przy brzegu fale są mniejsze, więc na płyciźnie trzeba podać głębokość. */
export const waveAt = (x: number, z: number, time: number, depth = 9) => (Math.sin(x * 0.16 + time * 0.9) + Math.sin(z * 0.2 + x * 0.06 - time * 0.7)) * lerp(SWELL.shore + SWELL.stormShore * waterRough.value, SWELL.open + SWELL.storm * waterRough.value, swellOf(depth));

const deep = new Color(palette.seaDeep), mid = new Color(palette.seaMid), shallow = new Color(palette.seaShallow);
/** Im głębiej, tym woda jest ciemniejsza. */
export const waterColor = (color: Color, depth: number) => color.copy(shallow).lerp(mid, Math.min(1, Math.max(0, depth / 3))).lerp(deep, Math.min(1, Math.max(0, (depth - 3) / 6)));

const murk = new Color(palette.murk), murkDark = new Color(palette.murkDark), weed = new Color(palette.duckweed);
/** Do głębokości mętnej wody dodajemy tyle, żeby shader ją poznał: jest nieprzejrzysta i nie ma piany. */
export const MURKY = 100;
/** Tyle dodane do głębokości znaczy, że w tym miejscu płynie rzeka: morze znika tam płynnie, a zostaje sama wstęga rzeki. */
export const FRESH = 1000;
/** Bagno: brunatna woda, na której miejscami leży rzęsa (`cover` od 0 do 1). */
export const murkColor = (color: Color, depth: number, cover: number) => color.copy(murk).lerp(murkDark, Math.min(1, Math.max(0, depth * 1.6))).lerp(weed, cover);

/** Ile zasłania woda widziana z góry: na płyciźnie i na głębi. */
const CLEAR = { shallow: "0.36", deep: "0.7" };
/**
 * Falująca woda z pianą przy brzegu. Siatka musi mieć atrybut `depth`. Z daleka wystarczy nieprzezroczysta i płaska.
 * Atrybut `swell` to siła fal w tym miejscu (`swellOf`): musi być taki sam u sąsiadów, bo inaczej między kawałkami morza robią się szpary.
 */
export function createWaterMaterial(transparent: boolean): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterTime;
    shader.uniforms.uRough = waterRough;
    shader.uniforms.uEye = waterEye;
    shader.vertexShader = `uniform float uTime; uniform float uRough; attribute float depth; varying float vDepth; varying float vMurk; varying float vFresh;\n${transparent ? "uniform vec2 uEye; attribute float swell;\n" : ""}${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vFresh = step(500.0, depth);
      float salt = depth - vFresh * 1000.0;
      vMurk = smoothstep(40.0, 60.0, salt);
      float real = salt > 50.0 ? salt - 100.0 : salt;
      vDepth = real;
      ${transparent ? `transformed.y += (sin(position.x * 0.16 + uTime * 0.9) + sin(position.z * 0.2 + position.x * 0.06 - uTime * 0.7)) * mix(${SWELL.shore} + ${SWELL.stormShore} * uRough, ${SWELL.open} + ${SWELL.storm} * uRough, swell) * (1.0 - smoothstep(${CALM.from}.0, ${CALM.to}.0, distance(position.xz, uEye)));` : ""}`,
    );
    shader.fragmentShader = `uniform float uTime; varying float vDepth; varying float vMurk; varying float vFresh;\n${shader.fragmentShader}`.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      float edge = 0.17 + 0.09 * sin(uTime * 1.1);
      float wave = 0.75 + 0.3 * sin(uTime * 0.55);
      float foam = max(1.0 - smoothstep(edge, edge + 0.05, vDepth), 0.45 * (1.0 - smoothstep(0.03, 0.07, abs(vDepth - wave))));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), foam * 0.85 * (1.0 - vMurk));
      // Patrząc z góry, widać dno i to, co pływa. Pod małym kątem i daleko woda tylko odbija niebo.
      ${transparent ? `float look = abs(dot(normalize(vViewPosition), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));
      float clear = mix(${CLEAR.shallow}, ${CLEAR.deep}, smoothstep(0.1, 13.0, vDepth));
      clear = mix(max(clear, 0.9), clear, smoothstep(0.04, 0.34, look));
      clear = mix(clear, 1.0, smoothstep(50.0, 88.0, length(vViewPosition)));
      diffuseColor.a = mix(max(clear, foam * 0.9), 0.93, vMurk) * (1.0 - smoothstep(0.0, 0.9, vFresh));` : ""}`,
    );
  };
  return material;
}

/** Jezioro lawy: świeci tak samo w dzień i w nocy. */
export function createLava({ x, z, radius, level }: { x: number; z: number; radius: number; level: number }): Mesh {
  const lava = new Mesh(new CircleGeometry(radius + 5, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: palette.lava }));
  lava.position.set(x, level, z);
  return lava;
}

/** Kawałek rzeki: wstęga, która schodzi z nurtem w dół. Brzegi chowają się w ziemi, więc krawędź wody wyznacza teren. */
/** Spadającą wodę rysuje się łukiem z dodatkowych punktów: leci przed skałę, zamiast ślizgać się po niej. */
const poured = (bends: readonly Bend[]) => bends.flatMap((a, n): (Bend & { drop?: number; wide?: number })[] => {
  const b = bends[n + 1];
  if (!b || a.level - b.level < 3 || Math.hypot(b.x - a.x, b.z - a.z) > FALL.run + 0.5) return [a];
  const high = a.level - b.level, wide = a.half + 0.7;
  return [{ ...a, wide }, ...Array.from({ length: 8 }, (_, i) => { const t = (i + 1) / 9; return { ...a, x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), level: a.level - high * t * t, along: a.along + high * t, drop: 1, wide: wide * (1 + t * 0.25) }; })];
});

export function createRiverRun(run_: readonly Bend[]): Mesh {
  const bends = poured(run_), middle = bends[bends.length >> 1]!, positions: number[] = [], along: number[] = [], index: number[] = [], rapid: number[] = [], row = 4;
  bends.forEach((at, n) => {
    const a = bends[Math.max(0, n - 1)]!, b = bends[Math.min(bends.length - 1, n + 1)]!, long = Math.hypot(b.x - a.x, b.z - a.z) || 1, wide = at.wide ?? at.half * 1.43 + 1.7, fall = at.drop ? 2 : Math.max(0, (a.level - b.level) / long);
    for (let i = 0; i <= row; i++) {
      const side = (i / row) * 2 - 1;
      positions.push(at.x - ((b.z - a.z) / long) * side * wide - middle.x, Math.max(at.level, 0.03) - middle.level, at.z + ((b.x - a.x) / long) * side * wide - middle.z);
      along.push(side * wide, at.along);
      // Przy samym morzu rzeka jaśnieje i znika, bo dalej jest już tylko morze.
      // U źródła woda wybija spokojnie i przejrzyście.
      rapid.push(at.drop ? 1.5 : at.along < RIVER.clean ? 0 : smoothstep(0.22, 0.7, fall), Math.max(smoothstep(0, 0.2, at.lift), smoothstep(0.05, 0.3, at.level)) * (at.veil ?? 1));
    }
    if (n > 0) for (let i = 0; i < row; i++) { const p = (n - 1) * (row + 1) + i, q = p + row + 1; index.push(p, p + 1, q, p + 1, q + 1, q); }
  });
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  shape.setAttribute("stream", new BufferAttribute(new Float32Array(along), 2));
  shape.setAttribute("rapid", new BufferAttribute(new Float32Array(rapid), 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const run = new Mesh(shape, riverMaterial());
  // Rzeka rysuje się przed morzem, bo inaczej fale zasłaniałyby ją przy ujściu prostą krawędzią.
  run.renderOrder = -1;
  run.position.set(middle.x, middle.level, middle.z);
  return run;
}
let flowing: MeshLambertMaterial | null = null;
/** Woda w rzece: przejrzysta, z jasnymi smugami, które płyną z nurtem, a na stromiznach pieni się. */
function riverMaterial(): MeshLambertMaterial {
  if (flowing) return flowing;
  const material = new MeshLambertMaterial({ color: palette.river, transparent: true, opacity: 0.46, side: DoubleSide, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterTime;
    shader.vertexShader = `attribute vec2 stream; attribute vec2 rapid; varying vec2 vStream; varying float vRapid; varying float vLasts;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvStream = stream; vRapid = rapid.x; vLasts = rapid.y;");
    shader.fragmentShader = `uniform float uTime; varying vec2 vStream; varying float vRapid; varying float vLasts;\n${shader.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
      float down = vStream.y - uTime * (1.3 + vRapid * 1.6);
      float bent = vStream.x + sin(down * 0.55) * 0.35;
      float streak = sin(bent * 3.1 + sin(down * 0.4) * 1.4) * sin(down * 0.9 + bent * 1.7);
      float foam = smoothstep(0.72 - vRapid * 0.6, 0.86 - vRapid * 0.45, streak);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), foam * (0.3 + vRapid * 0.55));
      // Spadająca woda to cienkie, rwane nitki, a nie szerokie smugi.
      float plunge = smoothstep(1.05, 1.4, vRapid);
      float threads = smoothstep(0.35, 0.85, 0.5 + 0.3 * sin(vStream.x * 6.3 + sin(down * 0.7) * 1.2) + 0.3 * sin(vStream.x * 2.6 - down * 1.7) * sin(down * 0.83 + vStream.x * 4.1));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuse, vec3(1.0), 0.25 + threads * 0.75), plunge);
      foam = mix(foam, threads, plunge);
      diffuseColor.a = mix(diffuseColor.a, 0.92, foam * 0.6 + min(vRapid, 1.0) * 0.25) * vLasts;`);
  };
  return (flowing = material);
}

export function createPond({ x, z }: { x: number; z: number }, boggy = false): Mesh {
  // Tafla sięga pod brzeg, więc jej krawędź wyznacza teren.
  const pond = new Mesh(new CircleGeometry(POND.radius + 6, 32).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: boggy ? palette.bogPond : palette.pond, transparent: true, opacity: boggy ? 0.9 : 0.78 }));
  pond.position.set(x, POND.level, z);
  return pond;
}

const FLECKS = 90, AREA = 150;
export interface Spray {
  object: Group;
  /** Białe grzywy zostają w miejscu, a łódź je mija. Kilwater rośnie z prędkością. */
  update(boat: { x: number; z: number; heading: number; speed: number }, time: number): void;
  dispose(): void;
}
/** Grzywy fal i ślad za łodzią. Bez nich na gładkiej wodzie nie widać ruchu. */
export function createSpray(): Spray {
  const white = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false, side: DoubleSide }), trail = white.clone();
  const fleck = new PlaneGeometry(2.4, 0.26).rotateX(-Math.PI / 2), flecks = new InstancedMesh(fleck, white, FLECKS), matrix = new Matrix4();
  flecks.instanceMatrix.setUsage(DynamicDrawUsage);
  flecks.frustumCulled = false;
  const wake = new BufferGeometry();
  // Dwie smugi rozchodzące się za rufą.
  wake.setAttribute("position", new BufferAttribute(new Float32Array([-0.5, 0, 0, -3, 0, -11, -2.1, 0, -11, 0.5, 0, 0, 2.1, 0, -11, 3, 0, -11]), 3));
  const streaks = new Mesh(wake, trail), object = new Group().add(flecks, streaks);
  // Woda jest częściowo przezroczysta, więc piana musi rysować się po niej.
  flecks.renderOrder = streaks.renderOrder = 1;
  // Stały rozrzut na podstawie złotego podziału, bez losowania.
  const spots = Array.from({ length: FLECKS }, (_, i) => ({ x: ((i * 0.618034) % 1) * AREA, z: ((i * 0.754878) % 1) * AREA }));
  const wrap = (value: number, center: number) => center + ((((value - center) % AREA) + AREA * 1.5) % AREA) - AREA / 2;
  return {
    object,
    update({ x, z, heading, speed }, time) {
      spots.forEach((spot, i) => {
        const fx = wrap(spot.x, x), fz = wrap(spot.z, z), life = Math.max(0.01, Math.sin(time * 0.5 + i * 2.4));
        matrix.makeScale(life, 1, life).setPosition(fx, waveAt(fx, fz, time) + 0.3, fz);
        flecks.setMatrixAt(i, matrix);
      });
      flecks.instanceMatrix.needsUpdate = true;
      const power = Math.min(1, speed / 8);
      streaks.position.set(x - Math.sin(heading) * 1.4, waveAt(x, z, time) + 0.14, z - Math.cos(heading) * 1.4);
      streaks.rotation.y = heading;
      streaks.scale.set(1, 1, 0.3 + power);
      trail.opacity = power * 0.28;
    },
    dispose() { for (const thing of [fleck, wake, white, trail, flecks]) thing.dispose(); },
  };
}
