import type { CreatureId } from "../game/data/creatures";
import type { SeabirdKind } from "../world/seabirds";
import { along, clamp, mix, nearest, smooth, Stance, type Bone, type Limb, type Rig, type V3 } from "./bones";

// Szkielety i ruch zwierząt, bez Three.js. Stopy stoją w miejscu, gdy ciało nad nimi idzie (`gait`), ptaki machają barkiem, łokciem
// i nadgarstkiem po kolei, a ryby falują od głowy do ogona. Wymiary zgadzają się z modelami z `beasts.ts`.

/** Wszystko, co wpływa na pozę. Liczy to `strides.ts` z samego ruchu stworzenia. */
export interface Motion {
  /** Zegar w sekundach, przesunięty dla każdego stworzenia. */
  time: number;
  /** Metry na sekundę i to, jak bardzo stworzenie idzie: od 0 w miejscu do 1. */
  speed: number;
  go: number;
  /** Faza kroku od 0 do 1. */
  step: number;
  /** Skręt w lewo (dodatni) od -1 do 1. */
  turn: number;
  /** Zegar skrzydeł w radianach, siła machania i złożenie skrzydeł. */
  flap: number;
  beat: number;
  fold: number;
  /** W powietrzu od 0 do 1, wznoszenie w metrach na sekundę i hamowanie przed lądowaniem. */
  air: number;
  climb: number;
  flare: number;
  /** Zamach: od -1 (cofnięcie) do 1 (cios). */
  strike: number;
  /** Spuszczona głowa: pasie się albo dziobie. */
  graze: number;
  /** Ostrzeganie i pogoń. */
  fierce: number;
  dead: number;
  /** Małpa: co robi (`monkeys.ts`). */
  act?: string | undefined;
}
export const RESTING: Motion = { time: 0, speed: 0, go: 0, step: 0, turn: 0, flap: 0, beat: 0, fold: 1, air: 0, climb: 0, flare: 0, strike: 0, graze: 0, fierce: 0, dead: 0 };

/** Szkielet z ruchem. `cycle` to długość jednego kroku w metrach przy danej prędkości: z niej liczy się faza, więc stopy się nie ślizgają. */
export interface Moving { rig: Rig; cycle(speed: number): number; pose(stance: Stance, motion: Motion): void }

const TAU = Math.PI * 2;
const wrap = (value: number) => value - Math.floor(value);
/** Droga stopy: przez `duty` kroku stoi i cofa się względem ciała, a potem wraca górą. */
export function gait(phase: number, duty: number, travel: number, lift: number): [ahead: number, up: number] {
  const p = wrap(phase);
  if (p < duty) return [travel * (0.5 - p / duty), 0];
  const t = (p - duty) / (1 - duty);
  return [travel * (smooth(0, 1, t) - 0.5), Math.sin(t * Math.PI) * lift];
}
const sides = [1, -1] as const;

// Czworonogi

interface Leg { x: number; hip: readonly [number, number]; knee: readonly [number, number]; foot: readonly [number, number]; r: number }
interface QuadShape {
  /** Punkty [y, z]: miednica, klatka, początek szyi, głowa i nos. */
  hips: readonly [number, number]; chest: readonly [number, number]; neck: readonly [number, number]; head: readonly [number, number]; nose: readonly [number, number];
  body: number; neckR: number; headR: number; front: Leg; back: Leg; tail: readonly (readonly [number, number])[]; soft: number;
  /** Od tej prędkości zwierzę galopuje i jak nisko spuszcza szyję, gdy je. */
  gallop: number; grazes: number;
}
function quadruped(shape: QuadShape): Moving {
  const { hips, chest, neck, head, nose, front, back, tail, soft, gallop, grazes } = shape, at = ([y, z]: readonly [number, number], x = 0): V3 => [x, y, z], middle: V3 = [0, (hips[0] + chest[0]) / 2, (hips[1] + chest[1]) / 2];
  const bones: Bone[] = [
    { parent: -1, at: middle, tip: middle, r: shape.body }, { parent: 0, at: middle, tip: at(chest), r: shape.body }, { parent: 0, at: middle, tip: at(hips), r: shape.body },
    { parent: 1, at: at(neck), tip: at(head), r: shape.neckR }, { parent: 3, at: at(head), tip: at(nose), r: shape.headR },
  ], limbs: Limb[] = [];
  tail.slice(0, -1).forEach((from, i) => bones.push({ parent: i ? bones.length - 1 : 2, at: at(from), tip: at(tail[i + 1]!), r: 0.03 }));
  const ends = bones.length;
  // Kolejno: tylna lewa, tylna prawa, przednia lewa, przednia prawa. Lewa strona zwierzęcia to +x.
  for (const [leg, parent, bend] of [[back, 2, -1], [front, 1, 1]] as const) for (const side of sides) {
    limbs.push({ upper: bones.length, lower: bones.length + 1, bend: [0, 0, bend] });
    bones.push({ parent, at: at(leg.hip, leg.x * side), tip: at(leg.knee, leg.x * side), r: leg.r, side }, { parent: bones.length, at: at(leg.knee, leg.x * side), tip: at(leg.foot, leg.x * side), r: leg.r * 0.7, side });
  }
  const long = (back.hip[0] + front.hip[0]) / 2, run = (speed: number) => smooth(gallop * 0.6, gallop, speed), trot = (speed: number) => smooth(gallop * 0.2, gallop * 0.5, speed);
  const cycle = (speed: number) => long * mix(mix(1.7, 2.6, trot(speed)), 4.6, run(speed));
  // Kłus przesuwa nogi na krzyż, a w galopie tylne odbijają się prawie razem.
  const offsets = [[0, 0, 0], [0.5, 0.5, 0.13], [0.25, 0.5, 0.5], [0.75, 1, 0.63]] as const;
  return {
    rig: { bones, limbs, weigh: nearest(bones, soft) }, cycle,
    pose(stance, { time, speed, go, step, turn, strike, graze, fierce, dead }) {
      const t = trot(speed), g = run(speed), duty = mix(mix(0.66, 0.5, t), 0.34, g), travel = cycle(speed) * duty * go, wave = step * TAU, alive = 1 - dead, breath = Math.sin(time * 1.9) * alive;
      // Rozstawione nogi obniżają grzbiet, więc stopy dosięgają ziemi.
      const drop = long - Math.sqrt(Math.max(0.01, long * long - (travel * 0.42) ** 2));
      stance.move(0, 0, -drop * 0.75 + go * long * (Math.cos(wave * 2) * 0.022 * (1 - g) + Math.sin(wave + 0.6) * 0.13 * g) - Math.max(0, -strike) * long * 0.22, 0);
      stance.turn(0, go * (Math.sin(wave) * 0.1 * g), 0, Math.sin(wave) * 0.035 * go * (1 - g));
      stance.turn(1, go * Math.sin(wave + 0.9) * 0.2 * g - Math.max(0, strike) * 0.12, turn * 0.22 + Math.sin(wave) * 0.05 * go * (1 - g));
      stance.turn(2, -go * Math.sin(wave + 0.9) * 0.26 * g, -turn * 0.2 - Math.sin(wave) * 0.06 * go * (1 - g));
      stance.size(1, 1 + breath * 0.012, 1 + breath * 0.014, 1);
      // Głowa patrzy równo przed siebie, choć ciało się kołysze. Na postoju się rozgląda.
      const look = Math.sin(time * 0.37) * Math.sin(time * 0.83) * 0.55 * (1 - go) * alive * (1 - graze) * (1 - fierce);
      stance.turn(3, graze * grazes - go * Math.sin(wave + 0.4) * 0.16 * g + Math.sin(wave * 2 + 0.8) * 0.045 * go + fierce * 0.12 + strike * (strike > 0 ? -0.35 : 0.3) * -1 + breath * 0.01, turn * 0.3 + look * 0.6);
      stance.turn(4, -graze * grazes * 0.28 + Math.sin(time * 6) * 0.05 * graze - Math.sin(wave * 2) * 0.03 * go - strike * 0.35 * Math.max(0, Math.sign(strike)), turn * 0.2 + look * 0.4);
      for (let i = 5; i < ends; i++) stance.turn(i, Math.sin(time * 1.3 - i) * 0.05 * alive + go * g * 0.18, Math.sin(time * 1.7 - i * 0.9) * mix(0.16, 0.1, go) * alive * (1 + fierce) - turn * 0.18);
      stance.solve();
      limbs.forEach((limb, i) => {
        const leg = i < 2 ? back : front, [walk, jog, race] = offsets[i]!, side = sides[i % 2]!, [ahead, up] = gait(step + mix(mix(walk, jog, t), race, g), duty, travel, long * mix(0.16, 0.34, g) * go);
        // Zamach: przednie nogi wyskakują do przodu.
        const pounce = i > 1 ? Math.max(0, strike) : 0;
        stance.reach(limb, [leg.x * side * (1 - dead * 0.3), leg.foot[0] + up + pounce * long * 0.45, leg.foot[1] + ahead + pounce * long * 0.4 + dead * (i < 2 ? -0.12 : 0.12)]);
      });
    },
  };
}

// Gady: nogi rozstawione na boki, a tułów wije się tak, żeby każdy krok był dłuższy.

interface ReptileShape { hips: V3; chest: V3; neck: V3; head: V3; nose: V3; body: number; headR: number; front: readonly [V3, V3, V3]; back: readonly [V3, V3, V3]; tail: readonly V3[]; tailR: number; legR: number; soft: number }
function reptile({ hips, chest, neck, head, nose, body, headR, front, back, tail, tailR, legR, soft }: ReptileShape): Moving {
  const middle: V3 = [0, (hips[1] + chest[1]) / 2, (hips[2] + chest[2]) / 2], bones: Bone[] = [
    { parent: -1, at: middle, tip: middle, r: body }, { parent: 0, at: middle, tip: chest, r: body }, { parent: 0, at: middle, tip: hips, r: body }, { parent: 1, at: neck, tip: head, r: headR }, { parent: 3, at: head, tip: nose, r: headR },
  ], limbs: Limb[] = [];
  tail.slice(0, -1).forEach((from, i) => bones.push({ parent: i ? bones.length - 1 : 2, at: from, tip: tail[i + 1]!, r: tailR * (1 - i * 0.2) }));
  const ends = bones.length;
  for (const [[hip, knee, foot], parent] of [[back, 2], [front, 1]] as const) for (const side of sides) {
    const to = ([x, y, z]: V3): V3 => [x * side, y, z];
    limbs.push({ upper: bones.length, lower: bones.length + 1, bend: [side * 0.55, 1, 0] });
    bones.push({ parent, at: to(hip), tip: to(knee), r: legR, side }, { parent: bones.length, at: to(knee), tip: to(foot), r: legR, side });
  }
  const reach = front[2][0], cycle = (speed: number) => reach * mix(2.1, 3.6, smooth(0.8, 3.5, speed));
  return {
    rig: { bones, limbs, weigh: nearest(bones, soft) }, cycle,
    pose(stance, { time, speed, go, step, turn, strike, fierce, dead }) {
      const fast = smooth(0.8, 3.5, speed), duty = mix(0.62, 0.48, fast), travel = cycle(speed) * duty * go, wave = step * TAU, alive = 1 - dead, sway = Math.cos(wave) * go;
      stance.move(0, 0, Math.sin(time * 1.4) * 0.006 * alive + go * 0.02 - Math.max(0, -strike) * 0.05, 0);
      // Klatka i miednica skręcają się w przeciwne strony, a głowa trzyma kierunek.
      stance.turn(1, 0, -sway * 0.2 + turn * 0.2);
      stance.turn(2, 0, sway * 0.24 - turn * 0.2);
      stance.turn(3, -fierce * 0.2 - Math.max(0, strike) * 0.1 + strike * 0.1, sway * 0.12 + turn * 0.25 + Math.sin(time * 0.6) * Math.sin(time * 0.23) * 0.4 * (1 - go) * alive);
      stance.turn(4, fierce * 0.12 - strike * 0.12, sway * 0.08);
      for (let i = 5; i < ends; i++) stance.turn(i, 0, (Math.cos(wave - (i - 4) * 0.95) * mix(0.17, 0.24, fast) * go + Math.sin(time * 0.8 - i * 0.7) * 0.05 * (1 - go) * alive) - turn * 0.16);
      stance.solve();
      limbs.forEach((limb, i) => {
        const side = sides[i % 2]!, [, , foot] = i < 2 ? back : front, diagonal = (i < 2) === side > 0 ? 0 : 0.5, [ahead, up] = gait(step + diagonal + 0.25 - duty / 2, duty, travel, reach * 0.32 * go);
        stance.reach(limb, [foot[0] * side * (1 + up * 0.25), foot[1] + up, foot[2] + ahead]);
      });
    },
  };
}

// Kraby i pająki: sąsiednie nogi idą na przemian, więc zawsze stoi połowa z nich.

function crawler(core: readonly Bone[], legs: readonly (readonly [V3, V3, V3])[], legR: number, soft: number, { sideways = false, lift = 0.1, stride = 0.5 } = {}, extra?: (stance: Stance, motion: Motion) => void): Moving {
  const bones: Bone[] = [...core], limbs: Limb[] = [];
  for (const [hip, knee, foot] of legs) for (const side of sides) {
    const to = ([x, y, z]: V3): V3 => [x * side, y, z];
    limbs.push({ upper: bones.length, lower: bones.length + 1, bend: [side * 0.35, 1, 0] });
    bones.push({ parent: 0, at: to(hip), tip: to(knee), r: legR, side }, { parent: bones.length, at: to(knee), tip: to(foot), r: legR * 0.8, side });
  }
  const duty = 0.55, cycle = (speed: number) => stride * mix(1, 1.8, smooth(0.5, 3, speed));
  return {
    rig: { bones, limbs, weigh: nearest(bones, soft) }, cycle,
    pose(stance, motion) {
      const { time, speed, go, step, strike, dead, fierce } = motion, travel = cycle(speed) * duty * go, curl = 1 - dead * 0.5;
      stance.move(0, 0, (Math.sin(time * 2.1) * 0.006 + Math.sin(step * TAU * 2) * lift * 0.12 * go) * (1 - dead) + Math.max(0, strike) * lift * 0.6 + fierce * lift * 0.25, 0);
      stance.turn(0, -Math.max(0, strike) * 0.25, 0, Math.sin(step * TAU) * 0.02 * go);
      extra?.(stance, motion);
      stance.solve();
      limbs.forEach((limb, i) => {
        const side = sides[i % 2]!, row = i >> 1, [, , foot] = legs[row]!, [ahead, up] = gait(step + ((row + (side > 0 ? 1 : 0)) % 2) * 0.5 + row * 0.06, duty, travel, lift * go);
        // Przednie nogi pająka unoszą się przed atakiem.
        const rear = row === 0 ? Math.max(0, strike) + fierce * 0.25 : 0;
        stance.reach(limb, [foot[0] * side * curl + (sideways ? ahead : 0), foot[1] + up + rear * lift * 2 + dead * lift * 2, foot[2] * curl + (sideways ? 0 : ahead)]);
      });
    },
  };
}

// Ptaki

interface BirdShape {
  /** Bark, łokieć, nadgarstek i koniec skrzydła, w metrach od osi ciała. */
  wing: readonly [number, number, number, number]; /** Wysokość skrzydła i jego przednia krawędź. */ height: number; edge: number;
  neck: V3; tail: V3; /** Od tej wysokości w dół i między tymi miejscami są nogi. */ legs?: { top: number; from: number; to: number };
  /** Jak stromo siedzi, od jakiej strony machają skrzydła i jak wysoko. */
  upright: number; swing: number; /** Uniesienie skrzydeł w szybowaniu. */ dihedral: number;
}
const BIRD = { body: 0, head: 1, tail: 2, wings: [3, 6], legs: [9, 10] } as const;
function bird({ wing: [root, elbow, wrist, end], height, edge, neck, tail, legs, upright, swing, dihedral }: BirdShape): Moving {
  const bones: Bone[] = [{ parent: -1, at: [0, height * 0.7, (neck[2] + tail[2]) / 2], tip: [0, height * 0.7, neck[2]], r: root }, { parent: 0, at: neck, tip: [0, neck[1], neck[2] + root], r: root * 0.8 }, { parent: 0, at: tail, tip: [0, tail[1], tail[2] - root * 3], r: root * 0.5 }];
  for (const side of sides) { const first = bones.length, at = (x: number): V3 => [x * side, height, edge]; bones.push({ parent: 0, at: at(root), tip: at(elbow), r: 0.05, side }, { parent: first, at: at(elbow), tip: at(wrist), r: 0.05, side }, { parent: first + 1, at: at(wrist), tip: at(end), r: 0.05, side }); }
  for (const side of sides) bones.push({ parent: 0, at: [side * root * 0.4, legs?.top ?? height * 0.5, legs ? (legs.from + legs.to) / 2 : 0], tip: [side * root * 0.4, 0, legs ? (legs.from + legs.to) / 2 : 0], r: 0.02, side });
  const half = (elbow - root) * 0.3;
  return {
    rig: {
      bones, limbs: [],
      weigh([x, y, z]) {
        const first = x > 0 ? BIRD.wings[0] : BIRD.wings[1], out = Math.abs(x);
        if (legs && y < legs.top && z > legs.from && z < legs.to) return [x > 0 ? BIRD.legs[0] : BIRD.legs[1], 0, 0.35 * smooth(legs.top * 0.7, legs.top, y)];
        if (out > root + half * 0.4) return along(out, [root + half * 0.4, elbow, wrist], [BIRD.body, first, first + 1, first + 2], half);
        return z > 0 && z > (neck[2] + tail[2]) / 2 ? along(z, [neck[2]], [BIRD.body, BIRD.head], root * 0.45) : along(-z, [-tail[2]], [BIRD.body, BIRD.tail], root * 0.6);
      },
    },
    cycle: () => root * 2.2,
    pose(stance, { time, go, step, turn, flap, beat, fold, air, climb, flare, graze, dead }) {
      const ground = (1 - air) * (1 - dead), steps = step * TAU, up = upright * (1 - air) + flare * 0.85 + clamp(climb * 0.07, -0.18, 0.4) * air, look = Math.round(Math.sin(time * 0.9) * Math.sin(time * 0.31) * 2.4) / 2.4;
      const peck = graze * (0.75 + 0.25 * Math.max(0, Math.sin(time * 7)));
      stance.move(0, 0, -Math.sin(flap - 0.7) * end * 0.055 * beat * air + Math.abs(Math.sin(steps)) * root * 0.25 * go * ground, 0);
      stance.turn(0, -up + peck * (upright + 0.55), 0, Math.sin(steps) * 0.1 * go * ground);
      // Głowa patrzy przed siebie bez względu na to, jak ciało jest pochylone, a siedzący ptak kręci nią skokami.
      stance.turn(1, up * 0.85 + peck * 0.35 + Math.sin(steps * 2) * 0.1 * go * ground, look * 0.9 * ground * (1 - go) * (1 - graze) + turn * 0.25);
      stance.turn(2, -flare * 0.55 + up * 0.15 + Math.sin(time * 1.1) * 0.05 * ground - Math.sin(flap - 1.4) * 0.07 * beat, turn * 0.25);
      stance.size(2, 1 + flare * 0.7, 1, 1);
      const raise = Math.max(0, Math.cos(flap)) * beat, stroke = Math.sin(flap), open = 1 - fold;
      for (const [n, side] of sides.entries()) {
        const arm = BIRD.wings[n]!, lean = -turn * side * 0.18 * air;
        // Zamach idzie od barku: łokieć i nadgarstek podążają za nim z opóźnieniem, a przy unoszeniu skrzydło się składa.
        stance.turn(arm, (-Math.cos(flap) * 0.24 * beat - flare * 0.45) * open, side * (mix(-raise * 0.2 - flare * 0.25, 1.36, fold)), side * mix(dihedral + stroke * swing * beat + 0.12 * beat + flare * 0.2 + lean, -0.95, fold));
        stance.turn(arm + 1, -Math.cos(flap - 0.6) * 0.12 * beat * open, side * mix(raise * 0.5 + 0.06, 0.1, fold), side * open * (Math.sin(flap - 0.75) * swing * 0.42 * beat - dihedral * 0.9));
        stance.turn(arm + 2, 0, side * mix(raise * 0.7 + 0.08, 0.12, fold), side * open * (Math.sin(flap - 1.35) * swing * 0.55 * beat - dihedral * 0.35));
        // Złożone skrzydło jest krótsze i węższe, bo pióra chowają się jedno pod drugie.
        stance.size(arm, mix(1, 0.58, fold), 1, mix(1, 0.62, fold));
        stance.size(arm + 2, mix(1, 0.8, fold), 1, mix(1, 0.75, fold));
        stance.turn(BIRD.legs[n]!, up * (1 - air) + air * mix(1.35, -0.5, flare) + (legs ? Math.sin(steps + (side > 0 ? 0 : Math.PI)) * 0.75 * go * ground : 0) - peck * (upright + 0.55));
      }
      stance.solve();
    },
  };
}
const birds: Record<"macaw" | "parrot" | "parakeet" | SeabirdKind, BirdShape> = {
  macaw: { wing: [0.09, 0.32, 0.5, 0.75], height: 0.13, edge: 0.33, neck: [0, 0.14, 0.38], tail: [0, 0.1, 0.02], upright: 0.95, swing: 0.72, dihedral: 0.08 },
  parrot: { wing: [0.075, 0.22, 0.35, 0.52], height: 0.2, edge: 0.07, neck: [0, 0.22, 0.17], tail: [0, 0.19, -0.16], legs: { top: 0.09, from: -0.13, to: 0 }, upright: 0.8, swing: 0.85, dihedral: 0.08 },
  parakeet: { wing: [0.035, 0.12, 0.2, 0.31], height: 0.105, edge: 0.13, neck: [0, 0.11, 0.155], tail: [0, 0.085, -0.02], legs: { top: 0.034, from: 0.06, to: 0.16 }, upright: 0.85, swing: 0.95, dihedral: 0.05 },
  gull: { wing: [0.11, 0.48, 0.7, 0.95], height: 0.21, edge: 0.04, neck: [0, 0.2, 0.26], tail: [0, 0.16, -0.22], legs: { top: 0.035, from: -0.45, to: -0.15 }, upright: 0.12, swing: 0.6, dihedral: 0.16 },
  frigate: { wing: [0.17, 0.72, 1.1, 1.8], height: 0.27, edge: 0.35, neck: [0, 0.22, 0.48], tail: [0, 0.14, -0.15], upright: 0.3, swing: 0.5, dihedral: 0.14 },
  albatross: { wing: [0.2, 0.85, 1.35, 1.9], height: 0.66, edge: 0.15, neck: [0, 0.68, 0.34], tail: [0, 0.52, -0.48], legs: { top: 0.3, from: -0.4, to: -0.1 }, upright: 0.05, swing: 0.45, dihedral: 0.06 },
};

/** Nietoperz: ciało wisi pionowo w modelu, więc w locie kładzie się do przodu, a skrzydła biją w dół. */
function bat(): Moving {
  const bones: Bone[] = [{ parent: -1, at: [0, 0, 0], tip: [0, 0.1, 0], r: 0.1 }, { parent: 0, at: [0, 0.1, 0.12], tip: [0, 0.2, 0.2], r: 0.1 }], joints = [0.12, 0.42, 0.68];
  for (const side of sides) joints.forEach((x, i) => bones.push({ parent: i ? bones.length - 1 : 0, at: [x * side, 0.05, -0.02], tip: [(joints[i + 1] ?? 0.93) * side, 0.05, -0.02], r: 0.1, side }));
  return {
    rig: { bones, limbs: [], weigh: ([x, y, z]) => { const first = x > 0 ? 2 : 5; return Math.abs(x) > 0.1 ? along(Math.abs(x), joints, [0, first, first + 1, first + 2], 0.08) : along(z + y * 0.3, [0.16], [0, 1], 0.05); } },
    cycle: () => 1,
    pose(stance, { time, flap, beat, turn, strike, dead }) {
      const lift = Math.max(0, Math.cos(flap)) * beat;
      stance.move(0, 0, (-Math.sin(flap - 0.8) * 0.06 + Math.sin(time * 2.7) * 0.05) * beat, 0);
      stance.turn(0, 0.85 - Math.max(0, strike) * 0.9, 0, -turn * 0.4);
      stance.turn(1, -0.7 + Math.max(0, strike) * 0.5);
      for (const [n, side] of sides.entries()) {
        const arm = 2 + n * 3;
        stance.turn(arm, 0, side * (Math.sin(flap) * 0.8 * beat + 0.05 + dead * 0.9), side * -lift * 0.15);
        stance.turn(arm + 1, 0, side * (Math.sin(flap - 0.7) * 0.4 * beat + dead * 0.6), side * -lift * 0.55);
        stance.turn(arm + 2, 0, side * Math.sin(flap - 1.3) * 0.5 * beat, side * -lift * 0.6);
      }
      stance.solve();
    },
  };
}

// Morze

/** Ryba albo delfin: fala rośnie od głowy do ogona. `flat` to delfin, który bije ogonem w górę i w dół. */
function swimmer(joints: readonly number[], end: number, y: number, r: number, rate: number, flat = false): Moving {
  const bones: Bone[] = [{ parent: -1, at: [0, y, joints[0]! + r], tip: [0, y, joints[0]! + r * 3], r }];
  joints.forEach((z, i) => bones.push({ parent: i, at: [0, y, z], tip: [0, y, joints[i + 1] ?? end], r: r * 0.7 }));
  return {
    rig: { bones, limbs: [], weigh: ([, , z]) => along(-z, joints.map((at) => -at), bones.map((_, i) => i), r * 0.45) },
    cycle: () => 2,
    pose(stance, { time, speed, turn, strike, dead }) {
      const pace = time * rate * (1 + Math.min(1, speed / 5) * 0.8), power = (0.55 + Math.min(1, speed / 4) * 0.45) * (1 - dead);
      bones.forEach((_, i) => { const bend = Math.sin(pace - i * 0.95) * (i ? 0.1 + i * 0.055 : -0.05) * power; stance.turn(i, flat ? bend : i ? 0 : -Math.max(0, strike) * 0.12, (flat ? 0 : bend) - (i ? turn * 0.17 : 0)); });
      stance.solve();
    },
  };
}
function manta(): Moving {
  const joints = [0.4, 0.8, 1.2], tail = [-0.45, -0.7, -0.95], bones: Bone[] = [{ parent: -1, at: [0, 0, 0.3], tip: [0, 0, 0.8], r: 0.4 }];
  for (const side of sides) joints.forEach((x, i) => bones.push({ parent: i ? bones.length - 1 : 0, at: [x * side, 0, 0.3], tip: [(joints[i + 1] ?? 1.6) * side, 0, 0.1], r: 0.1, side }));
  tail.forEach((z, i) => bones.push({ parent: i ? bones.length - 1 : 0, at: [0, 0, z], tip: [0, 0, tail[i + 1] ?? -1.2], r: 0.04 }));
  return {
    rig: { bones, limbs: [], weigh: ([x, , z]) => (z < -0.42 && Math.abs(x) < 0.45 ? along(-z, tail.map((at) => -at), [0, 7, 8, 9], 0.08) : along(Math.abs(x), joints, x > 0 ? [0, 1, 2, 3] : [0, 4, 5, 6], 0.18)) },
    cycle: () => 2,
    pose(stance, { time, turn }) {
      const wave = time * 1.9;
      stance.move(0, 0, -Math.sin(wave - 0.8) * 0.07, 0);
      for (const [n, side] of sides.entries()) for (let i = 0; i < 3; i++) stance.turn(1 + n * 3 + i, -Math.cos(wave - i * 0.75) * 0.12, 0, side * (Math.sin(wave - i * 0.75) * (0.26 + i * 0.1) + (i ? 0 : turn * side * 0.15)));
      for (let i = 7; i < 10; i++) stance.turn(i, Math.sin(wave - i * 0.6) * 0.08, Math.sin(time * 0.9 - i * 0.7) * 0.12 - turn * 0.15);
      stance.solve();
    },
  };
}
/** Żółw: w wodzie przednie płetwy zataczają skośną ósemkę, a na lądzie odpychają się na krzyż. */
function turtle(land: boolean): Moving {
  const k = land ? 0.7 : 1, up = land ? 0.196 : 0, at = (x: number, y: number, z: number): V3 => [x * k, y * k + up, z * k], bones: Bone[] = [{ parent: -1, at: at(0, 0, 0), tip: at(0, 0, 0), r: 0.5 * k }, { parent: 0, at: at(0, -0.05, 0.45), tip: at(0, 0, 0.8), r: 0.12 * k }];
  for (const side of sides) bones.push({ parent: 0, at: at(0.36 * side, -0.14, 0.36), tip: at(0.62 * side, -0.17, 0.3), r: 0.1 * k, side }, { parent: bones.length, at: at(0.62 * side, -0.17, 0.3), tip: at(0.84 * side, -0.2, 0.05), r: 0.1 * k, side });
  for (const side of sides) bones.push({ parent: 0, at: at(0.25 * side, -0.17, -0.55), tip: at(0.33 * side, -0.2, -0.8), r: 0.1 * k, side });
  return {
    rig: { bones, limbs: [], weigh: ([x, y, z]) => { const p: V3 = [x / k, (y - up) / k, z / k], out = Math.hypot(p[0], p[2] + 0.05), n = p[0] > 0 ? 0 : 1; return p[2] > 0.4 && Math.abs(p[0]) < 0.17 ? along(p[2], [0.47], [0, 1], 0.05) : p[2] > 0 && out > 0.45 && p[1] < 0.05 && Math.abs(p[0]) > 0.3 ? along(Math.abs(p[0]), [0.42, 0.63], [0, 2 + n * 2, 3 + n * 2], 0.07) : p[2] < -0.5 && Math.abs(p[0]) > 0.14 && p[1] < 0 ? along(-p[2], [0.58], [0, 6 + n], 0.05) : [0, 0, 0]; } },
    cycle: () => 0.55,
    pose(stance, { time, go, step, turn, graze, dead }) {
      const wave = land ? step * TAU : time * 2.1, power = land ? go : 1 - dead;
      if (land) { stance.move(0, 0, Math.abs(Math.sin(wave)) * 0.025 * go, 0); stance.turn(0, 0, Math.sin(wave) * 0.06 * go, Math.sin(wave) * 0.05 * go); } else stance.turn(0, Math.sin(wave + 0.8) * 0.05);
      stance.turn(1, Math.sin(time * 0.8) * 0.08 + graze * 0.35, Math.sin(time * 0.5) * 0.2 * (1 - go) + turn * 0.4);
      for (const [n, side] of sides.entries()) {
        const front = 2 + n * 2, back = 6 + n, phase = land ? wave + n * Math.PI : wave;
        if (land) {
          stance.turn(front, 0, side * -Math.sin(phase) * 0.55 * power, side * Math.max(0, Math.cos(phase)) * 0.35 * power);
          stance.turn(front + 1, 0, side * -Math.sin(phase - 0.6) * 0.3 * power);
          stance.turn(back, 0, side * Math.sin(phase + Math.PI) * 0.4 * power);
        } else {
          stance.turn(front, -Math.cos(phase) * 0.4, side * (Math.cos(phase - 0.5) * 0.3 + 0.1), side * (Math.sin(phase) * 0.7 + 0.05));
          stance.turn(front + 1, 0, side * 0.1, side * Math.sin(phase - 0.8) * 0.45);
          stance.turn(back, Math.sin(phase * 0.5) * 0.15, side * (Math.sin(time * 1.1) * 0.15 + turn * side * 0.3));
        }
      }
      stance.solve();
    },
  };
}

/** Małpa: biegnie na czterech, siedzi z rękami na kolanach, zwisa, skacze z rozłożonymi rękami i tańczy przed graczem. */
function monkey(): Moving {
  const hip: V3 = [0.09, 0.46, -0.16], knee: V3 = [0.12, 0.28, -0.05], foot: V3 = [0.13, 0.03, -0.15], shoulder: V3 = [0.12, 0.47, 0.17], elbow: V3 = [0.14, 0.27, 0.2], hand: V3 = [0.13, 0.03, 0.27], flip = ([x, y, z]: V3, side: number): V3 => [x * side, y, z];
  const bones: Bone[] = [
    { parent: -1, at: [0, 0.48, -0.17], tip: [0, 0.48, 0], r: 0.09 }, { parent: 0, at: [0, 0.48, 0], tip: [0, 0.5, 0.18], r: 0.09 }, { parent: 1, at: [0, 0.57, 0.24], tip: [0, 0.7, 0.32], r: 0.15 },
    ...[-0.24, -0.5, -0.76, -0.98].map((z, i): Bone => ({ parent: i ? i + 2 : 0, at: [0, 0.5, z], tip: [0, i === 3 ? 0.4 : 0.5, z - 0.24], r: 0.04 })),
  ], limbs: Limb[] = [];
  for (const [[a, b, c], parent, bend] of [[[hip, knee, foot], 0, 1], [[shoulder, elbow, hand], 1, -1]] as const) for (const side of sides) {
    limbs.push({ upper: bones.length, lower: bones.length + 1, bend: [side * 0.3, 0, bend] });
    bones.push({ parent, at: flip(a, side), tip: flip(b, side), r: 0.03, side }, { parent: bones.length, at: flip(b, side), tip: flip(c, side), r: 0.03, side });
  }
  return {
    rig: { bones, limbs, weigh: nearest(bones, 0.05) }, cycle: (speed) => mix(0.55, 1.7, smooth(1, 4, speed)),
    pose(stance, { time, speed, go, step, turn, act, dead, graze }) {
      const wave = step * TAU, run = smooth(1.5, 4, speed), alive = 1 - dead, chatter = Math.sin(time * 9);
      const tail = (up: number, sway: number) => { for (let i = 3; i < 7; i++) stance.turn(i, up, Math.sin(time * 1.4 - i * 0.7) * sway * alive); };
      const set = (feet: V3, hands: V3) => limbs.forEach((limb, i) => stance.reach(limb, flip(i < 2 ? feet : hands, sides[i % 2]!)));
      if (act === "sit" || (go < 0.15 && act === undefined && !dead)) {
        // Tułów pionowo, stopy na konarze, ręce na kolanach, a ogon zwisa.
        stance.move(0, 0, -0.3, 0.05); stance.turn(0, -1.05); stance.turn(1, 0.15 + Math.sin(time * 1.6) * 0.02); stance.turn(2, 0.85, Math.sin(time * 0.7) * Math.sin(time * 0.29) * 0.8, Math.sin(time * 0.43) * 0.12); tail(0.3, 0.12); stance.solve();
        const scratch = Math.max(0, Math.sin(time * 0.35)) > 0.93 ? Math.sin(time * 14) * 0.03 : 0;
        set([0.17, 0.03, 0.12], [0.16, 0.27 + scratch, 0.2]);
      } else if (act === "hang") {
        // Wisi głową w dół (obraca ją widok): stopy trzymają konar, a ręce sięgają w dół.
        const swing = Math.sin(time * 1.7) * 0.1;
        stance.move(0, 0, -0.05, 0); stance.turn(0, -1.3 + swing); stance.turn(1, -0.1); stance.turn(2, 0.5, Math.sin(time * 0.8) * 0.6); tail(0.45, 0.1); stance.solve();
        limbs.forEach((limb, i) => { const side = sides[i % 2]!, own = Math.sin(time * 1.3 + i * 2) * 0.08; stance.reach(limb, i < 2 ? [0.09 * side, 0.02, -0.12] : [0.2 * side + own, 1.05, 0.1 + own + swing]); });
      } else if (act === "leap") {
        stance.turn(0, -0.35); stance.turn(1, -0.1); stance.turn(2, 0.3); tail(0.12, 0.05); stance.solve();
        set([0.2, 0.18, -0.55], [0.26, 0.62, 0.62]);
      } else if (act === "tease") {
        stance.move(0, 0, 0.02, 0); stance.turn(0, -1.15, 0, Math.sin(time * 7) * 0.12); stance.turn(1, 0.05); stance.turn(2, 0.95, Math.sin(time * 7) * 0.3, chatter * 0.1); tail(0.5, 0.25); stance.solve();
        limbs.forEach((limb, i) => { const side = sides[i % 2]!; stance.reach(limb, i < 2 ? [0.14 * side, 0.03, -0.12] : [(0.34 + chatter * 0.06 * side) * side, 1.02 + Math.sin(time * 9 + i * Math.PI) * 0.14, 0.02]); });
      } else {
        const duty = mix(0.6, 0.4, run), travel = mix(0.55, 1.7, smooth(1, 4, speed)) * duty * go, climbs = act === "up" || act === "down";
        stance.move(0, 0, Math.abs(Math.sin(wave)) * 0.05 * run * go, 0); stance.turn(0, Math.sin(wave) * 0.16 * run * go); stance.turn(1, -Math.sin(wave) * 0.3 * run * go, turn * 0.3); stance.turn(2, -0.1 * go + graze * 0.4 + Math.sin(wave) * 0.12 * run, turn * 0.3); tail(0.16, 0.1); stance.solve();
        limbs.forEach((limb, i) => { const side = sides[i % 2]!, [ahead, high] = gait(step + (i < 2 ? 0 : 0.5) + (side > 0 ? 0 : mix(0.5, 0.12, run)) + (climbs && i > 1 ? 0.5 : 0), duty, travel, 0.13 * go), [x, y, z] = i < 2 ? foot : hand; stance.reach(limb, [x * side * (climbs ? 1.3 : 1), y + high, z + ahead * (climbs ? 0.7 : 1)]); });
      }
    },
  };
}

/** Kura: drepcze na dwóch nogach, kiwa głową w rytm kroku i dziobie. */
function hen(): Moving {
  const bones: Bone[] = [{ parent: -1, at: [0, 0.3, 0], tip: [0, 0.32, 0.1], r: 0.17 }, { parent: 0, at: [0, 0.4, 0.15], tip: [0, 0.52, 0.2], r: 0.08 }, { parent: 1, at: [0, 0.54, 0.2], tip: [0, 0.6, 0.27], r: 0.09 }, { parent: 0, at: [0, 0.4, -0.17], tip: [0, 0.52, -0.28], r: 0.09 }], limbs: Limb[] = [];
  for (const side of sides) { limbs.push({ upper: bones.length, lower: bones.length + 1, bend: [0, 0, -1] }); bones.push({ parent: 0, at: [0.075 * side, 0.2, 0.01], tip: [0.075 * side, 0.12, -0.01], r: 0.02, side }, { parent: bones.length, at: [0.075 * side, 0.12, -0.01], tip: [0.075 * side, 0.02, 0.03], r: 0.03, side }); }
  const cycle = (speed: number) => 0.3 + speed * 0.12;
  return {
    rig: { bones, limbs, weigh: nearest(bones, 0.05) }, cycle,
    pose(stance, { time, speed, go, step, turn, graze }) {
      const nod = Math.cos(step * TAU * 2) * 0.03 * go, look = Math.round(Math.sin(time * 1.3) * Math.sin(time * 0.41) * 2) / 2, peck = graze * (0.8 + 0.2 * Math.sin(time * 8));
      stance.move(0, 0, -0.012 * go + Math.abs(Math.sin(step * TAU)) * 0.012 * go, 0);
      stance.turn(0, peck * 0.45, 0, Math.sin(step * TAU) * 0.07 * go);
      stance.move(1, 0, 0, nod); stance.turn(1, peck * 1.15, turn * 0.4); stance.turn(2, peck * 0.3, look * 0.8 * (1 - go) * (1 - graze)); stance.turn(3, Math.sin(time * 1.1) * 0.05 - peck * 0.2);
      stance.solve();
      limbs.forEach((limb, i) => { const [ahead, up] = gait(step + i * 0.5, 0.6, cycle(speed) * 0.6 * go, 0.06 * go); stance.reach(limb, [0.075 * sides[i]!, 0.02 + up, 0.03 + ahead]); });
    },
  };
}
/** Miejsca pięciu pszczół w roju. */
export const SWARM: readonly V3[] = [[0, 0, 0], [0.45, 0.3, -0.2], [-0.4, 0.15, 0.3], [0.1, 0.5, 0.45], [-0.2, -0.25, -0.4]];
/** Pszczoły powiększone, bo na telefonie byłyby kropkami. */
export const BEE = 0.55;
function bees(): Moving {
  const bones: Bone[] = SWARM.flatMap(([x, y, z], i): Bone[] => [{ parent: -1, at: [x, y, z], tip: [x, y, z], r: 0.05 }, ...sides.map((side): Bone => ({ parent: i * 3, at: [x + 0.06 * BEE * side, y + 0.11 * BEE, z + 0.03 * BEE], tip: [x + 0.15 * BEE * side, y + 0.12 * BEE, z], r: 0.01 }))]);
  return {
    rig: { bones, limbs: [], weigh: ([x, y, z]) => { let n = 0, best = Infinity; SWARM.forEach(([a, b, c], i) => { const d = Math.hypot(x - a, y - b - 0.05, z - c); if (d < best) { best = d; n = i; } }); const out = (x - SWARM[n]![0]) / BEE; return Math.abs(out) > 0.072 ? [n * 3 + (out > 0 ? 1 : 2), n * 3, 0] : [n * 3, n * 3, 0]; } },
    cycle: () => 1,
    pose(stance, { time, dead }) {
      SWARM.forEach((_, i) => {
        const t = time * (1.6 + i * 0.23) + i * 2.1, wing = Math.sin(time * 70 + i) * 0.9 * (1 - dead);
        stance.move(i * 3, Math.sin(t) * 0.16, Math.sin(t * 1.7 + i) * 0.1, Math.cos(t * 0.9) * 0.16);
        stance.turn(i * 3, Math.sin(t * 1.7) * 0.2, t, 0);
        stance.turn(i * 3 + 1, 0, 0, wing); stance.turn(i * 3 + 2, 0, 0, -wing);
      });
      stance.solve();
    },
  };
}

const jaguar = () => quadruped({ hips: [0.78, -0.48], chest: [0.8, 0.45], neck: [0.86, 0.62], head: [0.92, 0.88], nose: [0.84, 1.18], body: 0.19, neckR: 0.13, headR: 0.13, front: { x: 0.16, hip: [0.62, 0.48], knee: [0.3, 0.5], foot: [0.04, 0.58], r: 0.07 }, back: { x: 0.16, hip: [0.64, -0.46], knee: [0.3, -0.58], foot: [0.04, -0.42], r: 0.08 }, tail: [[0.84, -0.66], [0.55, -0.85], [0.34, -1.02], [0.38, -1.28]], soft: 0.12, gallop: 4, grazes: 0.5 });
const skeletons = {
  wildBoar: () => quadruped({ hips: [0.64, -0.5], chest: [0.7, 0.12], neck: [0.74, 0.32], head: [0.66, 0.5], nose: [0.48, 0.82], body: 0.27, neckR: 0.24, headR: 0.14, front: { x: 0.2, hip: [0.5, 0.14], knee: [0.24, 0.1], foot: [0.03, 0.16], r: 0.07 }, back: { x: 0.18, hip: [0.52, -0.52], knee: [0.25, -0.67], foot: [0.03, -0.62], r: 0.07 }, tail: [[0.75, -0.72], [0.55, -0.79], [0.35, -0.85]], soft: 0.1, gallop: 3.4, grazes: 0.45 }),
  jaguar,
  feralDog: () => quadruped({ hips: [0.57, -0.36], chest: [0.58, 0.2], neck: [0.68, 0.38], head: [0.8, 0.5], nose: [0.77, 0.67], body: 0.16, neckR: 0.1, headR: 0.1, front: { x: 0.1, hip: [0.45, 0.24], knee: [0.22, 0.22], foot: [0.03, 0.27], r: 0.05 }, back: { x: 0.1, hip: [0.48, -0.36], knee: [0.24, -0.43], foot: [0.03, -0.37], r: 0.05 }, tail: [[0.64, -0.44], [0.42, -0.55], [0.24, -0.66]], soft: 0.08, gallop: 3.6, grazes: 0.6 }),
  baboon: () => quadruped({ hips: [0.5, -0.32], chest: [0.57, 0.2], neck: [0.75, 0.32], head: [0.82, 0.47], nose: [0.66, 0.68], body: 0.2, neckR: 0.16, headR: 0.13, front: { x: 0.16, hip: [0.5, 0.22], knee: [0.28, 0.24], foot: [0.03, 0.3], r: 0.06 }, back: { x: 0.16, hip: [0.44, -0.34], knee: [0.24, -0.32], foot: [0.03, -0.4], r: 0.07 }, tail: [[0.7, -0.45], [0.86, -0.46], [0.8, -0.61], [0.3, -0.68]], soft: 0.09, gallop: 3.2, grazes: 0.5 }),
  hyena: () => quadruped({ hips: [0.52, -0.5], chest: [0.62, 0.15], neck: [0.7, 0.42], head: [0.73, 0.68], nose: [0.64, 0.86], body: 0.2, neckR: 0.16, headR: 0.13, front: { x: 0.13, hip: [0.5, 0.2], knee: [0.25, 0.17], foot: [0.03, 0.19], r: 0.06 }, back: { x: 0.13, hip: [0.46, -0.5], knee: [0.24, -0.62], foot: [0.03, -0.6], r: 0.06 }, tail: [[0.66, -0.68], [0.48, -0.76], [0.32, -0.84]], soft: 0.1, gallop: 3.4, grazes: 0.55 }),
  capybara: () => quadruped({ hips: [0.52, -0.42], chest: [0.52, 0.08], neck: [0.6, 0.24], head: [0.68, 0.36], nose: [0.62, 0.6], body: 0.22, neckR: 0.17, headR: 0.12, front: { x: 0.14, hip: [0.36, 0.12], knee: [0.18, 0.09], foot: [0.03, 0.14], r: 0.06 }, back: { x: 0.14, hip: [0.36, -0.48], knee: [0.18, -0.58], foot: [0.03, -0.48], r: 0.07 }, tail: [], soft: 0.09, gallop: 3, grazes: 0.75 }),
  goat: () => quadruped({ hips: [0.62, -0.42], chest: [0.62, 0.06], neck: [0.72, 0.2], head: [0.95, 0.4], nose: [0.86, 0.6], body: 0.18, neckR: 0.1, headR: 0.09, front: { x: 0.11, hip: [0.46, 0.12], knee: [0.24, 0.09], foot: [0.03, 0.13], r: 0.045 }, back: { x: 0.11, hip: [0.46, -0.5], knee: [0.26, -0.58], foot: [0.03, -0.52], r: 0.05 }, tail: [[0.78, -0.57], [0.86, -0.65]], soft: 0.08, gallop: 3.4, grazes: 1.5 }),
  crocodile: () => reptile({ hips: [0, 0.5, 0], chest: [0, 0.5, 0.75], neck: [0, 0.52, 1.02], head: [0, 0.55, 1.25], nose: [0, 0.5, 1.95], body: 0.33, headR: 0.2, front: [[0.27, 0.42, 0.82], [0.46, 0.36, 0.84], [0.47, 0.04, 0.88]], back: [[0.27, 0.42, -0.08], [0.47, 0.36, -0.06], [0.48, 0.04, -0.06]], tail: [[0, 0.42, -0.35], [0, 0.38, -0.8], [0, 0.34, -1.25], [0, 0.3, -1.65], [0, 0.28, -2.05]], tailR: 0.2, legR: 0.08, soft: 0.16 }),
  monitor: () => reptile({ hips: [0, 0.34, -0.12], chest: [0, 0.36, 0.55], neck: [0, 0.48, 0.74], head: [0, 0.78, 0.95], nose: [0, 0.8, 1.15], body: 0.17, headR: 0.1, front: [[0.14, 0.32, 0.64], [0.32, 0.24, 0.66], [0.39, 0.03, 0.72]], back: [[0.14, 0.32, -0.1], [0.32, 0.24, -0.1], [0.41, 0.03, -0.1]], tail: [[0, 0.33, -0.35], [0, 0.28, -0.75], [0, 0.32, -1.15], [0, 0.4, -1.55], [0, 0.5, -1.95]], tailR: 0.09, legR: 0.05, soft: 0.1 }),
  crab: () => crawler([{ parent: -1, at: [0, 0.3, -0.05], tip: [0, 0.3, -0.18], r: 0.16 }, ...sides.map((side): Bone => ({ parent: 0, at: [0.08 * side, 0.3, 0.13], tip: [0.09 * side, 0.18, 0.36], r: 0.05, side }))], [[[0.1, 0.31, 0.1], [0.27, 0.32, 0.22], [0.41, 0.02, 0.33]], [[0.11, 0.31, 0.03], [0.29, 0.32, 0.07], [0.46, 0.02, 0.1]], [[0.11, 0.3, -0.05], [0.28, 0.31, -0.12], [0.43, 0.02, -0.19]]], 0.03, 0.05, { sideways: true, lift: 0.07, stride: 0.34 },
    (stance, { time, strike, fierce }) => sides.forEach((side, i) => stance.turn(1 + i, -Math.max(0, Math.sin(time * 0.9 + i)) * 0.25 - fierce * 0.5 - Math.max(0, strike) * 0.5, side * Math.sin(time * 1.3 + i * 2) * 0.12))),
  giantSpider: () => crawler([{ parent: -1, at: [0, 0.45, 0.1], tip: [0, 0.45, 0.35], r: 0.22 }, { parent: 0, at: [0, 0.48, -0.2], tip: [0, 0.52, -0.75], r: 0.33 }], [[[0.2, 0.42, 0.3], [0.52, 0.64, 0.62], [0.88, 0.02, 1]], [[0.22, 0.42, 0.16], [0.68, 0.64, 0.19], [1.17, 0.02, 0.24]], [[0.22, 0.42, 0.02], [0.66, 0.64, -0.13], [1.12, 0.02, -0.29]], [[0.2, 0.42, -0.1], [0.52, 0.64, -0.5], [0.86, 0.02, -0.94]]], 0.05, 0.08, { lift: 0.2, stride: 0.95 },
    (stance, { time, step, go }) => stance.turn(1, Math.sin(time * 1.7) * 0.03 + Math.sin(step * TAU * 2) * 0.03 * go, Math.sin(step * TAU) * 0.06 * go)),
  macaw: () => bird(birds.macaw), parrot: () => bird(birds.parrot), parakeet: () => bird(birds.parakeet), gull: () => bird(birds.gull), frigate: () => bird(birds.frigate), albatross: () => bird(birds.albatross),
  bat, turtle: () => turtle(true), seaTurtle: () => turtle(false), manta, reefShark: () => swimmer([0.35, -0.2, -0.7, -1.05], -1.6, -0.1, 0.35, 4.2), dolphin: () => swimmer([0.25, -0.2, -0.55, -0.85], -1.1, 0, 0.25, 6.5, true), monkey, hen, rooster: hen, chick: hen, bees,
} satisfies Partial<Record<CreatureId | SeabirdKind, () => Moving>>;
export type RiggedKind = keyof typeof skeletons;
export const isRigged = (kind: CreatureId | SeabirdKind): kind is RiggedKind => Object.hasOwn(skeletons, kind);
export const riggedKinds = Object.keys(skeletons) as RiggedKind[];
const ready = new Map<RiggedKind, Moving>();
export function skeletonOf(kind: RiggedKind): Moving { let found = ready.get(kind); if (!found) ready.set(kind, (found = skeletons[kind]())); return found; }
/** Jak szybko macha skrzydłami, w radianach na sekundę: małe ptaki szybciej niż duże. */
export const FLAPS: Partial<Record<RiggedKind, number>> = { macaw: 23, parrot: 31, parakeet: 46, bat: 44 };
