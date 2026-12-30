import { BufferAttribute, BufferGeometry, CircleGeometry, DodecahedronGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { palette } from "./palette";
import { RIVER, type Fall, type River } from "./river";
import { waterTime } from "./water";

// Wodospad: skały wokół progu i pod nim, piana i mgiełka u stóp, a u źródła rzeki krąg kamieni. Samą taflę rysuje rzeka (`createRiverRun`).

type Heights = (x: number, z: number) => number;

/** Głazy w podanych miejscach, sklejone w jedną siatkę. */
function boulders(spots: readonly { x: number; z: number; y: number; size: number; turn: number }[]): Mesh {
  const stone = new DodecahedronGeometry(1, 0);
  const shapes = spots.map(({ x, y, z, size, turn }) => stone.clone().scale(size * 1.2, size * 0.8, size).rotateY(turn).translate(x, y, z));
  const rocks = new Mesh(mergeGeometries(shapes)!, new MeshLambertMaterial({ color: palette.rock, flatShading: true }));
  rocks.castShadow = rocks.receiveShadow = true;
  return rocks;
}

/** Kropelki, które unoszą się nad kotłem i opadają. Wszystkie ruszają się w shaderze, więc to jedno rysowanie. */
function mist(fall: Fall, high: number): Mesh {
  const drop = new IcosahedronGeometry(1, 0), shapes: BufferGeometry[] = [];
  for (let i = 0; i < 44; i++) {
    const side = Math.sin(i * 12.9) * (fall.half + 1.4), ahead = 4.2 + Math.sin(i * 7.7) * 1.8, size = 0.12 + (i % 5) * 0.06;
    const one = drop.clone().scale(size, size, size).translate(fall.way.x * ahead - fall.way.z * side, fall.bottom, fall.way.z * ahead + fall.way.x * side);
    one.setAttribute("phase", new BufferAttribute(new Float32Array(one.getAttribute("position").count).fill((i * 0.618) % 1), 1));
    shapes.push(one);
  }
  const material = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterTime;
    shader.uniforms.uHigh = { value: Math.min(5, high * 0.4) };
    shader.vertexShader = `uniform float uTime; uniform float uHigh; attribute float phase;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n  float life = fract(uTime * 0.7 + phase);\n  transformed.y += sin(life * 3.14159) * uHigh * (0.35 + phase * 0.65);");
  };
  const cloud = new Mesh(mergeGeometries(shapes)!, material);
  cloud.position.set(fall.x, 0, fall.z);
  return cloud;
}

export function createFalls({ bends, fall }: River, heightAt: Heights): Object3D {
  const group = new Group(), spots: Parameters<typeof boulders>[0][number][] = [];
  const spring = bends[0]!;
  // Źródło: woda wybija spod skały, a dookoła leży krąg kamieni.
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2, x = spring.x + Math.cos(angle) * (RIVER.spring + 0.9), z = spring.z + Math.sin(angle) * (RIVER.spring + 0.9), next = bends[2]!;
    // Od strony, w którą płynie woda, krąg jest otwarty.
    if ((x - spring.x) * (next.x - spring.x) + (z - spring.z) * (next.z - spring.z) > Math.hypot(next.x - spring.x, next.z - spring.z) * RIVER.spring * 0.7) continue;
    spots.push({ x, z, y: heightAt(x, z) + 0.15, size: 0.75 + (i % 3) * 0.3, turn: i * 2.4 });
  }
  // Za źródłem piętrzy się skała, spod której woda wypływa.
  {
    const next = bends[2]!, long = Math.hypot(next.x - spring.x, next.z - spring.z) || 1, way = { x: (next.x - spring.x) / long, z: (next.z - spring.z) / long };
    for (const [back, side, size, up] of [[4.6, 0, 2.6, 1.3], [5.2, 2.6, 1.9, 0.8], [5, -2.7, 2.1, 0.7], [6.4, 0.8, 2.2, 2.6], [3.6, 1.7, 0.9, 0.3], [3.4, -1.5, 0.8, 0.3]] as const) {
      const x = spring.x - way.x * back - way.z * side, z = spring.z - way.z * back + way.x * side;
      spots.push({ x, z, y: heightAt(x, z) + up, size, turn: back + side });
    }
  }
  if (fall) {
    const high = fall.top - fall.bottom, at = (ahead: number, side: number) => ({ x: fall.x + fall.way.x * ahead - fall.way.z * side, z: fall.z + fall.way.z * ahead + fall.way.x * side });
    // Skalna ściana po obu stronach strugi i głazy w kotle.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const t = i / 8, p = at(1 + Math.sin(i * 4.1) * 0.9, side * (fall.half + 1.6 + (i % 3) * 0.7));
        spots.push({ ...p, y: fall.top - high * t, size: 1.3 + ((i * 7) % 4) * 0.35, turn: i * 1.9 + side });
      }
      for (let i = 0; i < 4; i++) { const p = at(3 + i * 2, side * (fall.half + 0.4 + i * 0.5)); spots.push({ ...p, y: heightAt(p.x, p.z) + 0.25, size: 0.9 - i * 0.12, turn: i * 3.3 }); }
    }
    const foam = new Mesh(new CircleGeometry(fall.half + 1.5, 14).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }));
    const pool = at(4.4, 0);
    foam.position.set(pool.x, fall.bottom + 0.06, pool.z);
    group.add(foam, mist(fall, high));
  }
  group.add(boulders(spots));
  return group;
}
