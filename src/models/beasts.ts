import { BufferAttribute, type BufferGeometry, CircleGeometry, Color, ConeGeometry, Euler, OctahedronGeometry, Quaternion, Vector3 } from "three";
import { palette as c } from "../world/palette";
import { merge, part } from "./mesh";
import { meshy, type MeshyId } from "./meshy";
import { BEE, skeletonOf, SWARM, type RiggedKind } from "./rigs";
import { sideAt } from "./surface";

// Zwierzęta według projektów z Meshy, zwrócone w stronę +z. Którą kością rusza się każdy róg, mówi atrybut `joint`, a szkielety są w `rigs.ts`.

/** Części do sklejenia muszą mieć te same atrybuty, więc każda dostaje świecenie. */
function lit(geometry: BufferGeometry, glow = 0): BufferGeometry {
  geometry.setAttribute("glow", new BufferAttribute(new Float32Array(geometry.getAttribute("position").count).fill(glow), 1));
  return geometry;
}
/** Przypina gotowy model do szkieletu. */
export function boned(kind: RiggedKind, geometry: BufferGeometry): BufferGeometry {
  const { rig } = skeletonOf(kind), p = geometry.getAttribute("position"), joint = new Float32Array(p.count * 3);
  if (!geometry.getAttribute("glow")) lit(geometry);
  for (let i = 0; i < p.count; i++) joint.set(rig.weigh([p.getX(i), p.getY(i), p.getZ(i)]), i * 3);
  geometry.setAttribute("joint", new BufferAttribute(joint, 3));
  return geometry;
}
const beast = (model: MeshyId, scale = 1) => lit(meshy(model, { scale }));
function dye(geometry: BufferGeometry, paint: (color: Color, y: number, z: number) => void): BufferGeometry {
  const colors = geometry.getAttribute("color"), p = geometry.getAttribute("position"), color = new Color();
  // Cały trójkąt dostaje jeden kolor, liczony w jego środku.
  for (let i = 0; i < colors.count; i += 3) {
    paint(color.fromBufferAttribute(colors, i), (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3);
    for (let k = 0; k < 3; k++) colors.setXYZ(i + k, color.r, color.g, color.b);
  }
  return geometry;
}
/** Oczy na powierzchni głowy. Przy upraszczaniu siatki giną. */
const eyesOn = (body: BufferGeometry, color: number, y: number, z: number, r: number) => [-1, 1].flatMap((side) => {
  const spot = sideAt(body, side, y, z);
  return spot ? [part(new OctahedronGeometry(r), color, { at: [spot.at.x, y, z], scale: [0.6, 1, 1.2] })] : [];
});
const withEyes = (body: BufferGeometry, color: number, y: number, z: number, r: number, glow = 0) => merge([body, ...eyesOn(body, color, y, z, r).map((one) => lit(one, glow))]);

export const boarBody = () => meshy("boarBody");
export const createBoarBeast = () => withEyes(beast("boarBody"), c.redEyes, 0.655, 0.69, 0.028, 0.35);

export const createFeralDog = () => withEyes(beast("dogBody"), c.eyeDark, 0.81, 0.56, 0.018);
export const createBaboon = () => withEyes(beast("baboonBody"), c.nightEyes, 0.84, 0.54, 0.018, 0.3);
/** Cętki giną przy upraszczaniu, więc dokłada je kod, tak jak jaguarowi. */
export function createHyena(): BufferGeometry {
  const body = beast("hyenaBody"), spots: BufferGeometry[] = [], front = new Vector3(0, 0, 1), turn = new Euler();
  for (const side of [-1, 1]) for (const [row, y] of [0.46, 0.57, 0.68].entries()) for (let i = 0; i < 7; i++) {
    const z = 0.3 - i * 0.15 - (row % 2) * 0.07, spot = sideAt(body, side, y + Math.sin(i * 2.3 + row * 1.7) * 0.025, z);
    if (!spot) continue;
    turn.setFromQuaternion(new Quaternion().setFromUnitVectors(front, spot.out));
    const { x, y: h, z: d } = spot.at.addScaledVector(spot.out, 0.006);
    spots.push(part(new CircleGeometry(0.026 + ((i + row) % 3) * 0.007, 5), c.jaguarSpot, { at: [x, h, d], rotate: [turn.x, turn.y, turn.z] }));
  }
  return withEyes(merge([body, lit(merge(spots))]), c.eyeDark, 0.75, 0.72, 0.022);
}

const FUR = new Color(c.jaguar);
/** Wielki kot. Jaguar ma cętki dołożone z kodu, a pantera to ta sama sylwetka w czerni. */
export function createJaguar(black = false): BufferGeometry {
  const body = beast("jaguarBody");
  if (black) return dye(body, (color) => { const light = (color.r + color.g + color.b) / 3; color.setRGB(0.012 + light * 0.05, 0.012 + light * 0.05, 0.02 + light * 0.07); });
  // Pojedyncze czarne trójkąty z dawnych cętek wyglądałyby jak dziury. Czarny zostaje tylko koniec ogona i nos.
  dye(body, (color, y, z) => { if (z > -0.95 && z < 1.2 && y > 0.15 && color.r < 0.16) color.copy(FUR).multiplyScalar(0.8); });
  const spots: BufferGeometry[] = [], front = new Vector3(0, 0, 1), turn = new Euler();
  for (const side of [-1, 1]) for (const [row, y] of [0.56, 0.68, 0.8, 0.92].entries()) for (let i = 0; i < 10; i++) {
    const z = 0.8 - i * 0.165 - (row % 2) * 0.08, lift = y + Math.sin(i * 2.3 + row * 1.7) * 0.025, spot = sideAt(body, side, lift, z);
    if (!spot || (y < 0.6 && Math.abs(z) < 0.25)) continue;
    turn.setFromQuaternion(new Quaternion().setFromUnitVectors(front, spot.out));
    const { x, y: h, z: d } = spot.at.addScaledVector(spot.out, 0.006), size = 0.042 + ((i * 3 + row) % 3) * 0.008;
    spots.push(part(new CircleGeometry(size, 5), c.jaguarSpot, { at: [x, h, d], rotate: [turn.x, turn.y, turn.z] }));
  }
  return withEyes(merge([body, lit(merge(spots))]), c.nightEyes, 0.92, 1.12, 0.026, 0.5);
}

/** Środek ogona warana w modelu: zawija się w bok, a w grze ma leżeć prosto, żeby wić się na obie strony. */
const CURL = [[-0.28, -0.3], [-0.33, -0.6], [-0.3, -0.85], [-0.12, -1.06], [0.18, -1.14], [0.5, -1.06], [0.77, -0.96]] as const;
function uncurl(p: Vector3): void {
  if (p.z > CURL[0][1]) { p.x += 0.28; return; }
  let run = 0, best = Infinity, off = 0, at = 0;
  for (let i = 1; i < CURL.length; i++) {
    const [ax, az] = CURL[i - 1]!, [bx, bz] = CURL[i]!, long = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / long, uz = (bz - az) / long, t = Math.min(i === CURL.length - 1 ? long * 1.1 : long, Math.max(0, (p.x - ax) * ux + (p.z - az) * uz));
    const away = Math.hypot(p.x - ax - ux * t, p.z - az - uz * t);
    if (away < best) { best = away; off = (p.z - az) * ux - (p.x - ax) * uz; at = run + t; }
    run += long;
  }
  p.x = off;
  p.z = CURL[0][1] - at;
}
export function createReptile(kind: "crocodile" | "monitor"): BufferGeometry {
  return kind === "crocodile" ? withEyes(beast("crocodileBody"), c.nightEyes, 0.73, 1.2, 0.05, 0.4) : withEyes(lit(meshy("monitorBody", {}, uncurl)), c.eyeDark, 0.81, 0.98, 0.026);
}

export const createCrab = () => beast("crabBody");
export const createSpider = () => {
  const body = beast("spiderBody");
  // Osiem czerwonych oczu nad kłami.
  return merge([body, ...[[0.05, 0.53, 0.032], [0.12, 0.55, 0.024], [0.07, 0.6, 0.02], [0.16, 0.6, 0.018]].flatMap(([x, y, r]) => [-1, 1].map((side) => lit(part(new OctahedronGeometry(r!), c.redEyes, { at: [side * x!, y!, SPIDER_FACE - x! * 0.4] }), 1)))]);
};
const SPIDER_FACE = 0.62;

export const createBat = () => {
  const body = beast("batBody");
  return merge([body, ...[-1, 1].map((side) => lit(part(new OctahedronGeometry(0.02), c.redEyes, { at: [side * 0.05, 0.17, BAT_FACE] }), 1))]);
};
const BAT_FACE = 0.24;

export const createManta = () => beast("mantaBody");
/** Żółw. Na lądzie jest mniejszy i odpycha się płetwami, a w morzu nimi macha. */
export function createTurtle(land: boolean): BufferGeometry {
  if (!land) return withEyes(beast("turtleBody"), c.eyeDark, -0.02, 0.76, 0.022);
  const size = 0.7, body = beast("turtleBody", size);
  return withEyes(body, c.eyeDark, -0.02 * size, 0.76 * size, 0.018).translate(0, 0.28 * size, 0);
}

export const createShark = (): BufferGeometry => { const body = meshy("sharkBody"); return merge([body, ...eyesOn(body, c.eyeDark, -0.14, 1.42, 0.035)]); };
export const createBarracuda = (): BufferGeometry => { const body = meshy("barracudaBody"); return merge([body, ...eyesOn(body, c.nightEyes, 0.075, 0.73, 0.028)]); };
/** Sama murena, bez nory. */
export const createEel = (): BufferGeometry => { const body = meshy("morayBody"); return merge([body, ...eyesOn(body, c.foam, -0.02, 0.79, 0.024)]); };

export const createCapybara = () => withEyes(beast("capybaraBody"), c.eyeDark, 0.72, 0.5, 0.024);
export const createGoat = () => withEyes(beast("goatBody"), c.eyeDark, 0.95, 0.47, 0.02);
export const createHen = () => withEyes(beast("henBody"), c.eyeDark, 0.61, 0.25, 0.013);
/** Kogut: większa kura w rdzawych piórach, z ciemnozielonym ogonem i wysokim czerwonym grzebieniem. */
export const createRooster = () => merge([dye(createHen(), (color, y, z) => { if (z < -0.08 && y > 0.3) color.set(0x1f4a3a); else if (color.r > 0.3 && color.g > 0.2) color.multiply(new Color(1.15, 0.6, 0.35)); }), lit(part(new ConeGeometry(0.035, 0.1, 4), 0xc0262b, { at: [0, 0.71, 0.2], scale: [0.5, 1, 1.6] }))]);
/** Pisklę: mała żółta kulka. */
export const createChick = () => dye(createHen(), (color) => { if (color.r + color.g + color.b > 0.35) color.set(0xf2cf4a); });
/** Małpa: środek ciężaru jest w tułowiu, a nie w połowie długiego ogona. */
export const createMonkey = () => withEyes(lit(meshy("monkeyBody", { at: [0, 0, MONKEY] })), c.eyeDark, 0.72, 0.36, 0.02);
const MONKEY = -0.4;
/** Trzy papugi: ara jest największa, amazonka średnia, a papużka mała. */
export const createParrot = (kind: "macaw" | "parrot" | "parakeet") => kind === "macaw" ? withEyes(beast("macawBody"), c.eyeDark, 0.17, 0.5, 0.013) : kind === "parrot" ? withEyes(beast("parrotBody"), c.eyeDark, 0.235, 0.245, 0.013) : withEyes(beast("parakeetBody"), c.eyeDark, 0.115, 0.195, 0.009);
/** Fregata jest czarna, tylko worek pod dziobem ma czerwony. */
const seabirdBodies = { gull: "gullBody", frigate: "frigateBody", albatross: "albatrossBody" } as const;
const soot = (geometry: BufferGeometry) => dye(geometry, (color, y, z) => { if (z < 0.42 || y > 0.3 || color.r < color.g * 2) color.setScalar(0.02 + (color.r + color.g + color.b) * 0.07); });
export const createSeabird = (kind: "gull" | "frigate" | "albatross") => withEyes(kind === "frigate" ? soot(beast("frigateBody")) : beast(seabirdBodies[kind]), c.eyeDark, kind === "gull" ? 0.215 : kind === "frigate" ? 0.3 : 0.76, kind === "gull" ? 0.3 : kind === "frigate" ? 0.6 : 0.5, kind === "gull" ? 0.016 : 0.028);
/** Rój: kilka pszczół w miejscach ze szkieletu. */
export const createBees = () => merge(SWARM.map(([x, y, z]) => lit(meshy("beeBody", { at: [x, y, z], scale: BEE }))));
