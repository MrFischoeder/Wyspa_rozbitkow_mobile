import type { Position } from "../game/state";
import { PlaneGeometry, DoubleSide, BufferAttribute, CircleGeometry, Color, Frustum, Matrix4, OctahedronGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Sphere, type Camera } from "three";
import { creatures, PARROTS, type CreatureId, CHARGE, LUNGE } from "../game/data/creatures";
import { creatureModels, isPerson, personLooks } from "../models/creatures";
import { isRigged, type RiggedKind } from "../models/rigs";
import { createStrides } from "../models/strides";
import { folkPose, gripTilt, jobPhase } from "../models/folkMoves";
import { isArmed, isReaching, isSpearman } from "../models/people";
import type { Bench } from "./benchView";
import { VINE_ARM } from "./boughs";
import { PACE, swingShare, type Animal } from "./creatures";
import { createRiggedFlock, type RiggedFlock } from "./riggedFlock";
import { HANGS, isSnake } from "./snakes";
import { createPerch } from "../models/snakes";

/** Najwyżej tylu przedstawicieli jednego gatunku widać naraz. */
const MOST = 14;
/** Z tylu metrów widać najmniejsze stworzenia. */
const SEEN: Partial<Record<CreatureId, number>> = { parakeet: 38, parrot: 48, macaw: 58, crab: 40, hen: 45, rooster: 45, chick: 30, bees: 32, bat: 45, turtle: 50 };
/** Ile razy większe od modelu są w grze niektóre stworzenia. */
const SIZES: Partial<Record<RiggedKind, number>> = { reefShark: 1.55, dolphin: 1.25, macaw: 1.25, parrot: 1.3, parakeet: 1.35, rooster: 1.18, chick: 0.45 };
/** Człowiek leży na wznak, a nie jak pokonane zwierzę. */
const LYING = { pitch: -Math.PI / 2, up: 0.32 };

/** Materiał węży: ciało wygina się w shaderze, rany migają na czerwono, a oczy świecą. */
function createSkin(): MeshLambertMaterial {
  const skin = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  skin.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 limb;\nattribute float glow;\nattribute vec3 gait;\nvarying float vGlow;\nvarying float vHurt;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vGlow = glow; vHurt = gait.z;
        // Wąż zwisający z drzewa: im niżej, tym mocniej się obraca (gait.x) i sięga do przodu (gait.y).
        if (limb.w > 3.5) {
          float low = clamp((3.05 - transformed.y) / 1.25, 0.0, 1.0), turn = gait.x * low, c = cos(turn), s = sin(turn);
          transformed.xz = vec2(transformed.x * c + transformed.z * s, transformed.z * c - transformed.x * s) + vec2(s, c) * gait.y * low * low;
        }
        // Zwinięty: szyja wznosi się, gdy syczy, kiwa się na boki i strzela do przodu (gait.y ponad 1).
        else if (limb.w > 2.5) {
          float neck = max(0.0, transformed.y - 0.2), rise = min(1.0, gait.y), bite = max(0.0, gait.y - 1.0);
          transformed.y = min(transformed.y, 0.2) + neck * mix(0.22, 1.3, rise) * (1.0 - bite * 0.55);
          transformed.x = transformed.x * (1.0 + 0.025 * sin(gait.x)) + sin(gait.x * 1.7) * neck * 0.35 * rise * (1.0 - bite);
          transformed.z += neck * bite * 2.4;
        }
        // Pełznący: fala biegnie w tył tak szybko, jak wąż sunie do przodu, więc całe ciało idzie po śladzie głowy.
        else if (limb.w > 1.5) transformed.x += sin(gait.x * 1.6 + transformed.z * 4.2) * limb.z * gait.y * (1.0 - smoothstep(0.5, 1.2, transformed.z) * 0.55);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlow;\nvarying float vHurt;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow + vec3(0.75, 0.06, 0.03) * vHurt;");
  };
  return skin;
}

/** Ludzie: kąty barków, łokci, bioder, kolan i tułowia każdego z osobna składa shader. */
function createFolkSkin(): MeshLambertMaterial {
  const skin = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  skin.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec4 arm; attribute vec4 leg; attribute vec4 rig; attribute float glow; attribute vec3 gait;
        attribute vec4 pose; attribute vec4 turn; attribute vec4 cross_;
        varying float vGlow; varying float vHurt;
        vec2 swivel(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vGlow = glow; vHurt = gait.z;
        vec3 p = transformed;
        float hip = rig.w, knee = hip * 0.52, elbow = mix(rig.x, rig.z, 0.47), way = arm.x;
        vec2 bent = way < 0.0 ? pose.xy : pose.zw;
        float inner = (way < 0.0 ? cross_.x : cross_.y) * -way;
        if (arm.w > 0.5) {
          // Rzecz w dłoni: najpierw celuje trzonkiem tam, gdzie ma, a dopiero potem idzie za ręką.
          if (way != 0.0) { p.zx = swivel(p.zx - arm.zy, -inner) + arm.zy; p.yz = swivel(p.yz - vec2(rig.z, arm.z), cross_.z) + vec2(rig.z, arm.z); }
        }
        bool held = arm.w > 0.5 && way != 0.0;
        float upper = held ? 1.0 : arm.y, lower = held ? 1.0 : arm.z;
        p.yz = mix(p.yz, swivel(p.yz - vec2(elbow, 0.0), bent.y) + vec2(elbow, 0.0), lower);
        p.yz = mix(p.yz, swivel(p.yz - vec2(rig.x, 0.0), bent.x) + vec2(rig.x, 0.0), upper);
        p.zx = mix(p.zx, swivel(p.zx - vec2(0.0, way * rig.y), inner) + vec2(0.0, way * rig.y), upper);
        // Krok: noga, która idzie do przodu, zgina kolano.
        float phase = gait.x + (leg.x < 0.0 ? 3.14159 : 0.0), thigh = -sin(phase) * 0.52 * gait.y - turn.z * 0.95, shin = max(0.0, cos(phase)) * 0.95 * gait.y + turn.z * 1.65;
        p.yz = swivel(p.yz - vec2(knee, 0.0), shin * leg.z) + vec2(knee, 0.0);
        p.yz = swivel(p.yz - vec2(hip, 0.0), thigh * leg.y) + vec2(hip, 0.0);
        p.yz = swivel(p.yz - vec2(hip, 0.0), turn.x * leg.w) + vec2(hip, 0.0);
        p.zx = swivel(p.zx, turn.y * leg.w);
        p.y -= hip * (1.0 - 0.48 * cos(turn.z * 0.95) - 0.52 * cos(turn.z * 0.7));
        if (arm.w > 0.5 && arm.w < 8.5 && abs(arm.w - turn.w) > 0.5) p = vec3(0.0, 0.5, 0.0);
        transformed = p;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlow;\nvarying float vHurt;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow + vec3(0.75, 0.06, 0.03) * vHurt;");
  };
  return skin;
}
interface Flock { mesh: InstancedMesh; gait: InstancedBufferAttribute; /** Kąty ludzi. */ folk?: { pose: InstancedBufferAttribute; turn: InstancedBufferAttribute; cross: InstancedBufferAttribute } }

/** Pracownicy mają inne ręce niż rozbitek, więc pieniek i kozioł stoją od nich gdzie indziej. */
const NEAR = { split: 1.12, saw: 0.62 } as const;

export interface CreatureView {
  /** Pieńki i kozły, przy których ktoś teraz pracuje. */
  /** Bez znaczników nad głowami i pól ataku: tak nagrywa się intro. */
  bare(on: boolean): void;
  benches(): Bench[];
  /** Bez znaczników nad głowami i pól ataku: tak nagrywa się intro. */
  bare(on: boolean): void;
  object: Group;
  update(animals: readonly Animal[], now: number, heightOf: (at: Position) => number, still: boolean, camera: Camera): void;
}

export function createCreatureView(): CreatureView {
  let bared = false;
  const object = new Group(), skin = createSkin(), folkSkin = createFolkSkin(), benches: Bench[] = [], helper = new Object3D(), seen = new Frustum(), lens = new Matrix4(), body = new Sphere(undefined, 3.5);
  const flocks = new Map<CreatureId | "perch", Flock>(), rigged = new Map<RiggedKind, RiggedFlock>(), strides = createStrides();
  const riggedOf = (kind: CreatureId & RiggedKind) => { let flock = rigged.get(kind); if (!flock) { flock = createRiggedFlock(kind, creatureModels[kind](), MOST); rigged.set(kind, flock); object.add(flock.mesh); } return flock; };
  const shade = new InstancedMesh(new CircleGeometry(0.5, 12).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false }), 60);
  shade.frustumCulled = false;
  shade.instanceMatrix.setUsage(DynamicDrawUsage);
  object.add(shade);
  // Kryształ nad głową pokazuje czujność: rośnie i czerwienieje, a pełny oznacza, że stworzenie widzi gracza.
  const signs = new InstancedMesh(new OctahedronGeometry(0.16), new MeshBasicMaterial({ color: 0xffffff }), 40), calm = new Color(0xffe08a), wild = new Color(0xe0301e), tone = new Color();
  signs.frustumCulled = false;
  signs.instanceMatrix.setUsage(DynamicDrawUsage);
  signs.setColorAt(0, calm);
  object.add(signs);
  // Czerwone pole na ziemi pokazuje, dokąd uderzy atak, który właśnie się zaczął: wystarczy z niego wybiec.
  const danger = () => new MeshBasicMaterial({ color: 0xff2414, transparent: true, opacity: 0.48, depthWrite: false, side: DoubleSide });
  const sectors = new InstancedMesh(new CircleGeometry(1, 14, -Math.PI / 2 - LUNGE.arc, 2 * LUNGE.arc).rotateX(-Math.PI / 2), danger(), 12), lanes = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), danger(), 96);
  for (const marks of [sectors, lanes]) { marks.frustumCulled = false; marks.instanceMatrix.setUsage(DynamicDrawUsage); marks.count = 0; marks.visible = false; object.add(marks); }
  // Pas szarży składa się z metrowych kawałków, z których każdy leży na swojej wysokości, więc nie ginie pod nierównym gruntem.
  const warn = (one: Animal, ground: number, heightOf: (at: Position) => number) => {
    const { threat } = creatures[one.spawn.kind];
    if (one.mood !== "lunge" || !threat || one.y !== undefined) return;
    const put = (marks: InstancedMesh, x: number, y: number, z: number, wide: number, long: number) => {
      if (marks.count >= marks.instanceMatrix.count) return;
      helper.position.set(x, y + 0.18, z);
      helper.rotation.set(0, one.heading, 0);
      helper.scale.set(wide, 1, long);
      helper.updateMatrix();
      marks.setMatrixAt(marks.count++, helper.matrix);
    };
    if (!threat.charge) return put(sectors, one.x, ground, one.z, threat.reach, threat.reach);
    if (!one.goal) return;
    const length = Math.hypot(one.goal.x - one.x, one.goal.z - one.z) + 0.6, step = length / Math.ceil(length);
    for (let from = 0; from < length - 0.01; from += step) {
      const x = one.x + Math.sin(one.heading) * from, z = one.z + Math.cos(one.heading) * from;
      put(lanes, x, heightOf({ x: x + Math.sin(one.heading) * step / 2, z: z + Math.cos(one.heading) * step / 2 }), z, CHARGE.hit * 1.4, step);
    }
  };
  /** Jak ciasno zwinięty jest teraz każdy wąż: 1 to kłębek, 0 to pełznięcie. */
  const curls = new Map<Animal, number>();
  let before = 0;
  const flockOf = (kind: CreatureId | "perch") => {
    let flock = flocks.get(kind);
    if (!flock) {
      const geometry = kind === "perch" ? createPerch(VINE_ARM) : creatureModels[kind](), changing = (size: number) => new InstancedBufferAttribute(new Float32Array(MOST * size), size).setUsage(DynamicDrawUsage) as InstancedBufferAttribute, gait = changing(3);
      if (kind === "perch") { const { count } = geometry.getAttribute("position"); geometry.setAttribute("limb", new BufferAttribute(new Float32Array(count * 4), 4)); geometry.setAttribute("glow", new BufferAttribute(new Float32Array(count), 1)); }
      const folk = kind !== "perch" && isPerson(kind) ? { pose: changing(4), turn: changing(4), cross: changing(4) } : null;
      if (folk) { geometry.setAttribute("pose", folk.pose); geometry.setAttribute("turn", folk.turn); geometry.setAttribute("cross_", folk.cross); }
      geometry.setAttribute("gait", gait);
      const mesh = new InstancedMesh(geometry, folk ? folkSkin : skin, MOST);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
      flocks.set(kind, (flock = { mesh, gait, ...(folk && { folk }) }));
      object.add(mesh);
    }
    return flock;
  };
  const put = (kind: CreatureId | "perch", phase: number, amount: number, hurt: number) => {
    const { mesh, gait } = flockOf(kind), i = mesh.count;
    if (i >= MOST) return;
    helper.updateMatrix();
    mesh.setMatrixAt(i, helper.matrix);
    gait.setXYZ(i, phase, amount, hurt);
    mesh.count++;
  };
  /** Wąż ma trzy postacie: kłębek, pełznącą falę i zwis z konaru. Między dwiema pierwszymi płynnie się rozwija. */
  const drawSnake = (one: Animal, now: number, dt: number, ground: number, still: boolean) => {
    const dead = one.mood === "dead", dying = dead ? Math.min(1, one.time / 0.6) : 0, sink = dead ? Math.max(0, one.time - PACE.dead + 0.9) * 0.6 : 0, beat = still ? 0 : now + one.spawn.id;
    const strike = one.mood !== "lunge" || still ? 0 : swingShare(one) < 0.6 ? -0.35 * (swingShare(one) / 0.6) : ((swingShare(one) - 0.6) / 0.4);
    const facing = one.snake?.perch?.facing ?? one.heading, hangs = !dead && one.spawn.kind === "treeSnake" && one.lift > HANGS - 0.05;
    helper.scale.setScalar(1);
    if (hangs) {
      const bough = one.snake?.perch?.tree.scale ?? 1;
      helper.position.set(one.x, ground, one.z);
      helper.rotation.set(0, facing, 0);
      helper.scale.set(1, Math.min(1.15, bough), 1);
      put("perch", 0, 0, 0);
      const twist = Math.atan2(Math.sin(one.heading - facing), Math.cos(one.heading - facing));
      put("treeSnake", twist + Math.sin(beat * 1.3) * (one.mood === "calm" ? 0.35 : 0.1), 0.06 + Math.sin(beat * 0.9) * 0.08 + strike * 0.8, one.hurt);
      return;
    }
    const angry = one.mood === "alert" || one.mood === "lunge", wants = !dead && one.speed < 0.05 && one.lift === 0 && one.mood !== "flee" && one.mood !== "chase" ? 1 : 0, last = curls.get(one) ?? wants;
    const curl = still ? wants : last + Math.max(-dt * 2.6, Math.min(dt * 2.6, wants - last));
    curls.set(one, curl);
    helper.position.set(one.x, ground + one.lift + dying * 0.05 - sink, one.z);
    helper.rotation.set(0, one.heading, 0);
    if (curl > 0.02) { helper.scale.set(0.45 + curl * 0.55, 0.3 + curl * 0.7, 0.45 + curl * 0.55); put("snake", beat * 2, angry ? 1 + strike : 0.15 + Math.max(0, Math.sin(beat * 0.45)) * 0.35, one.hurt); }
    if (curl < 0.98) {
      const long = 1 - curl * 0.75;
      helper.position.set(one.x + Math.sin(one.heading) * strike * 0.5, helper.position.y, one.z + Math.cos(one.heading) * strike * 0.5);
      // Pokonany leży na grzbiecie, jasnym brzuchem do góry.
      helper.rotation.set(angry && !dead ? -0.1 : 0, one.heading, dying * Math.PI, "YXZ");
      if (dead) helper.position.y += dying * 0.12;
      helper.scale.set(1, 1, long);
      put("viper", one.stride + (still ? 0 : now * 0.35), dead ? 0.7 : 0.55 + Math.min(1, one.speed / 0.8) * 0.45, one.hurt);
    }
  };
  return {
    object,
    benches: () => [...benches],
    bare: (on) => { bared = on; },
    update(animals, now, heightOf, still, camera) {
      camera.updateMatrixWorld();
      const passed = Math.min(0.1, Math.max(0, now - before));
      before = now;
      if (curls.size > 60) curls.clear();
      seen.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const { mesh } of flocks.values()) mesh.count = 0;
      for (const flock of rigged.values()) flock.clear();
      shade.count = signs.count = sectors.count = lanes.count = benches.length = 0;
      for (const one of animals) {
        if (one.hidden) continue;
        const ground = one.y ?? heightOf(one);
        // Kogo nie widać w kadrze, tego nie rysujemy, bo każdy gatunek to osobne wywołanie.
        if (!seen.intersectsSphere((body.center.set(one.x, ground + one.lift + 1, one.z), body))) continue;
        const { kind } = one.spawn, crawls = isSnake(kind);
        // Najmniejsze z daleka są kropkami, więc nie warto na nie wydawać trójkątów.
        if (Math.hypot(one.x - camera.position.x, one.z - camera.position.z) > (SEEN[kind] ?? Infinity)) continue;
        if (crawls) drawSnake(one, now, passed, ground, still);
        else if (isRigged(kind)) {
          const { flies, swims } = creatures[kind], dead = one.mood === "dead", dying = dead ? Math.min(1, one.time / 0.6) : 0, motion = strides.of(one, kind, ground + one.lift, now, still), sea = one.y !== undefined;
          const thrust = still ? 0 : Math.max(-0.2, motion.strike * (motion.strike > 0 ? 0.55 : 0.2)), sink = dead ? Math.max(0, one.time - PACE.dead + 0.9) * 0.6 : 0;
          helper.position.set(one.x + Math.sin(one.heading) * thrust, ground + one.lift * (1 - dying) - sink + (dead && !sea ? dying * 0.1 : 0) + (sea && !still ? Math.sin(now * 1.3 + one.spawn.id) * 0.05 : 0), one.z + Math.cos(one.heading) * thrust);
          // Pokonane przewraca się na bok i po chwili znika pod ziemią. W locie i w wodzie przechyla się w skręcie.
          const roll = dying * (Math.PI / 2) * (one.spawn.id % 2 ? 1 : -1) - (flies || swims ? motion.turn * 0.55 * (sea ? 0.6 : motion.air) : 0);
          // Krab chodzi bokiem.
          helper.rotation.set(-(one.pitch ?? 0), one.heading - (kind === "crab" ? Math.PI / 2 : 0), roll, "YXZ");
          // Małpa zwisa z konaru głową w dół.
          if (one.climb?.act === "hang" && !dying) helper.rotation.set(Math.PI, one.heading, 0, "YXZ");
          helper.scale.setScalar(SIZES[kind] ?? 1);
          helper.updateMatrix();
          riggedOf(kind).add(helper.matrix, motion, one.hurt);
        } else {
          const { mesh, gait, folk } = flockOf(kind), i = mesh.count;
          if (i >= MOST) continue;
          const fast = Math.min(1, one.speed / 2.5), dying = one.mood === "dead" ? Math.min(1, one.time / 0.6) : 0;
          const bob = still ? 0 : (one.job && one.job !== "carry" ? 0 : Math.abs(Math.sin(one.stride)) * 0.05 * fast) + (one.speed === 0 ? Math.sin(now * 1.8 + one.spawn.id) * 0.008 : 0);
          // Zamach: najpierw cofnięcie, potem rzut do przodu.
          const swing = one.mood === "lunge" ? swingShare(one) : 0, thrust = still ? 0 : swing < 0.6 ? -swing * 0.35 : (swing - 0.6) * 1.9;
          helper.position.set(one.x + Math.sin(one.heading) * thrust, ground + one.lift * (1 - dying) + bob + dying * 0.12 - Math.max(0, one.mood === "dead" ? one.time - PACE.dead + 0.9 : 0) * 0.6, one.z + Math.cos(one.heading) * thrust);
          // Pokonane przewraca się na bok i po chwili znika pod ziemią. Szkielet i mumia padają na twarz.
          helper.rotation.set(one.mood === "alert" && !still ? -0.12 : swing > 0.6 ? 0.2 : 0, one.heading, dying * (Math.PI / 2) * (one.spawn.id % 2 ? 1 : -1), "YXZ");
          if (one.asleep) { helper.position.y = ground + LYING.up; helper.position.x += Math.sin(one.heading) * 0.85; helper.position.z += Math.cos(one.heading) * 0.85; helper.rotation.set(LYING.pitch, one.heading, 0, "YXZ"); }
          helper.scale.setScalar(creatures[kind].folk ? 0.96 + ((one.spawn.id * 7) % 5) * 0.02 : 1);
          // Za osłoną przykuca.
          if (one.crouch) helper.scale.y *= 0.72;
          helper.updateMatrix();
          mesh.setMatrixAt(i, helper.matrix);
          gait.setXYZ(i, one.stride, dying ? 0 : Math.min(1, one.speed / 0.8), one.hurt);
          if (folk && isPerson(kind)) {
            const look = personLooks[kind], armed = isArmed(look), down = one.asleep || dying > 0;
            const pose = folkPose({ armed, stabs: isSpearman(look), reach: isReaching(look), speed: down ? 0 : one.speed, stride: one.stride, job: down ? undefined : one.job, lunge: swing > 0 && !still ? Math.min(1, swing) : 0, fierce: one.mood === "chase" || one.mood === "alert", now: now + one.spawn.id, still });
            folk.pose.setXYZW(i, ...pose.right, ...pose.left);
            folk.turn.setXYZW(i, pose.pitch, pose.twist, pose.crouch, pose.kit);
            folk.cross.setXYZW(i, ...pose.inward, gripTilt(pose, armed), 0);
            gait.setXYZ(i, pose.stride, down ? 0 : pose.pace, one.hurt);
            if (one.job === "split" || one.job === "saw") benches.push({ x: one.x, y: ground, z: one.z, turn: one.heading, away: NEAR[one.job], job: one.job, phase: (jobPhase(one.job, one.stride) + 0.02) % 1 });
          }
          mesh.count++;
        }
        warn(one, ground, heightOf);
        if (one.aware > 0.02 && one.mood !== "dead" && one.y === undefined && signs.count < 40) {
          helper.position.set(one.x, ground + one.lift + (kind === "skeleton" || kind === "zombie" || kind === "mummy" || creatures[kind].folk || one.spawn.raider !== undefined ? 2.35 : crawls ? (one.lift > 1 ? 0.75 : 1.15) : 1.65), one.z);
          helper.rotation.set(0, now * 2, 0);
          helper.scale.setScalar((0.5 + one.aware * 0.9) * (crawls ? 0.55 : 1));
          helper.scale.y *= 1.5;
          helper.updateMatrix();
          signs.setColorAt(signs.count, tone.copy(calm).lerp(wild, one.aware >= 1 ? 1 : one.aware * 0.6));
          signs.setMatrixAt(signs.count++, helper.matrix);
        }
        if (shade.count < 60 && one.mood !== "dead" && !one.level && one.y === undefined) {
          helper.position.set(one.x, ground + 0.06, one.z);
          helper.rotation.set(0, 0, 0);
          helper.scale.setScalar(crawls ? 0.75 : (kind === "crab" || PARROTS.has(kind) ? 0.5 : 1) * (one.lift > 0.3 ? Math.max(0, 1 - one.lift / 14) : 1) * (kind === "crocodile" ? 1.9 : kind === "wildBoar" || kind === "jaguar" || kind === "giantSpider" ? 1.5 : 1));
          helper.updateMatrix();
          shade.setMatrixAt(shade.count++, helper.matrix);
        }
      }
      for (const { mesh, gait, folk } of flocks.values()) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = gait.needsUpdate = true;
        if (folk) folk.pose.needsUpdate = folk.turn.needsUpdate = folk.cross.needsUpdate = true;
      }
      for (const flock of rigged.values()) flock.done();
      for (const marks of [sectors, lanes]) { marks.visible = marks.count > 0; marks.instanceMatrix.needsUpdate = true; }
      signs.instanceMatrix.needsUpdate = signs.instanceColor!.needsUpdate = true;
      signs.visible = !bared && signs.count > 0;
      if (bared) sectors.visible = lanes.visible = false;
      shade.instanceMatrix.needsUpdate = true;
      shade.visible = shade.count > 0;
    },
  };
}
