import { creatures, SNAKES, type CreatureId } from "../game/data/creatures";
import { VINE_ARM } from "./boughs";
import type { Animal, Mood, Surroundings } from "./creatures";
import type { FieldItem } from "./fieldItems";
import type { Point } from "./hex";
import type { Walker } from "./walker";

// Węże: leżą zwinięte, co jakiś czas pełzną w inne miejsce albo zwisają z drzew. Z bliska najpierw syczą i dopiero potem kąsają,
// więc można się cofnąć, odskoczyć albo uderzyć. Zraniony wąż odpełza i zostaje w nowym miejscu. Bez Three.js.

export const isSnake = (kind: CreatureId): boolean => kind === "snake" || kind === "treeSnake" || kind === "viper";
/** Na tej wysokości jest głowa węża zwisającego z drzewa. */
export const HANGS = 1.6;

/** To, co wąż pamięta: gdzie teraz mieszka i czy wisi na drzewie. */
export interface Slither { home: Point; /** Drzewo, z którego zwisa, i kierunek konaru od pnia. */ perch: { tree: FieldItem; facing: number } | null; /** Za tyle sekund ruszy w inne miejsce. */ moves: number; /** Ile sekund gracz stoi w zasięgu kłów. */ close: number }

interface Tools {
  go(one: Animal, to: Point, speed: number, dt: number, around: Surroundings): boolean;
  turnTo(one: Animal, angle: number, amount: number): void;
  enter(one: Animal, mood: Mood): void;
  /** Jak mocno wyczuwa gracza. */
  senses(one: Animal, away: number, around: Surroundings): number;
  dry(p: Point): boolean;
}
const between = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export function createSnakes(walker: Walker, rng: () => number, { go, turnTo, enter, senses, dry }: Tools) {
  const { rest, roam, warn, patience, strike, flee, run, climb } = SNAKES;
  const pause = () => rest[0] + rng() * (rest[1] - rest[0]);
  /** Szuka w pobliżu drzewa, na którym nic nie przeszkadza, i wiesza na nim węża. */
  const hang = (one: Animal, reach: number): boolean => {
    for (const tree of walker.treesBy(one, reach).filter((o) => !walker.crowded(o)).sort((a, b) => between(a, one) - between(b, one)).slice(0, 8)) {
      const first = rng() * Math.PI * 2;
      for (let i = 0; i < 6; i++) {
        const facing = first + (i * Math.PI) / 3, p = { x: tree.x + Math.sin(facing) * VINE_ARM, z: tree.z + Math.cos(facing) * VINE_ARM };
        if (!dry(p) || walker.treesBy(p, 1.9).some((o) => o !== tree)) continue;
        Object.assign(one, p, { heading: facing, lift: HANGS });
        one.snake = { home: p, perch: { tree, facing }, moves: pause() * 2, close: 0 };
        return true;
      }
    }
    return false;
  };
  /** Odpełza od gracza i zostaje tam, dokąd dotrze. */
  const escape = (one: Animal) => { one.snake!.perch = null; enter(one, "flee"); };

  return {
    /** Trafiony albo spłoszony wąż: walka się dla niego skończyła. */
    escape(one: Animal) { one.snake ??= { home: { x: one.x, z: one.z }, perch: null, moves: pause(), close: 0 }; escape(one); },
    /** Prowadzi węża. Prawda, gdy właśnie ukąsił, a null, gdy żmija goni jak każde groźne zwierzę. */
    live(one: Animal, dt: number, around: Surroundings): boolean | null {
      const { player } = around, { kind } = one.spawn, threat = creatures[kind].threat!, away = between(one, player), level = Math.abs(walker.footing(one) - walker.footing(player)) < 1.6;
      if (!one.snake) { one.snake = { home: { x: one.x, z: one.z }, perch: null, moves: rng() * rest[1], close: 0 }; if (kind === "treeSnake") hang(one, 16); }
      const now = one.snake, bearing = Math.atan2(player.x - one.x, player.z - one.z);
      if (now.perch && walker.crowded(now.perch.tree)) { now.perch = null; escape(one); }
      // Kto spada z drzewa, ten najpierw ląduje w trawie.
      if (!now.perch && one.lift > 0) { one.lift = Math.max(0, one.lift - dt * 4.5); return false; }
      if (one.mood === "flee") {
        const angle = Math.atan2(one.x - player.x, one.z - player.z) + Math.sin(one.time * 1.3 + one.spawn.id) * 0.5;
        // Zablokowany próbuje bokiem.
        if (one.time < flee && !go(one, { x: one.x + Math.sin(angle) * 4, z: one.z + Math.cos(angle) * 4 }, run, dt, around)) go(one, { x: one.x + Math.cos(angle) * 4, z: one.z - Math.sin(angle) * 4 }, run, dt, around);
        if (one.time >= flee) { now.home = { x: one.x, z: one.z }; now.moves = pause(); now.close = 0; enter(one, "calm"); one.aware = 0; }
        return false;
      }
      const safe = !around.prey || around.isSafe(player) || !level;
      if (one.mood === "lunge") {
        turnTo(one, bearing, dt * 3);
        if (one.time < strike) return false;
        // Po ukąszeniu odpełza, a gdy chybił, syczy dalej.
        const bitten = !safe && away < threat.reach;
        if (bitten) escape(one); else { enter(one, "alert"); now.close = -0.6; }
        return bitten;
      }
      const seen = safe ? 0 : senses(one, away, around);
      if (one.mood === "alert") {
        one.aware = 1;
        turnTo(one, bearing, dt * 6);
        now.close = !safe && away < threat.reach * 0.92 ? now.close + dt : Math.min(now.close, 0) + dt * (now.close < 0 ? 1 : 0);
        if (now.close >= warn) { now.close = 0; enter(one, "lunge"); return false; }
        if (one.time < 1.2) return false;
        // Żmija rusza za tym, kto nie odszedł, a pozostałe węże tylko pilnują swojego miejsca.
        if (kind === "viper" && !safe && seen > 0 && away > threat.reach) { one.stamina = threat.stamina; enter(one, "chase"); return null; }
        if (safe || away > threat.sight || one.time > patience) { now.moves = one.time > patience ? 0 : 3; enter(one, "calm"); one.aware = 0; }
        return false;
      }
      if (one.mood === "chase" || one.mood === "retreat" || one.mood === "tired") { now.home = { x: one.x, z: one.z }; return null; }
      one.aware = Math.max(0, Math.min(1, one.aware + (seen > 0 && (now.moves > 0 || away < threat.reach + 0.4) ? dt / 0.5 : -dt * 0.6)));
      if (one.aware >= 1) { now.close = 0; one.goal = null; enter(one, "alert"); return false; }
      now.moves -= dt;
      if (now.moves > 0) return false;
      // Znudzony leżeniem pełznie dalej, a z drzewa schodzi na ziemię.
      now.perch = null;
      if (!one.goal) { const angle = away < 9 ? bearing + Math.PI + (rng() - 0.5) * 1.8 : rng() * Math.PI * 2, far = roam[0] + rng() * (roam[1] - roam[0]), base = away < 9 ? one : between(now.home, one.spawn) > roam[1] * 2 ? one.spawn : now.home; one.goal = { x: base.x + Math.sin(angle) * far, z: base.z + Math.cos(angle) * far }; one.time = 0; }
      if (between(one, one.goal) < 0.4 || one.time > 25 || !go(one, one.goal, creatures[kind].pace, dt, around)) {
        one.goal = null;
        now.home = { x: one.x, z: one.z };
        now.moves = pause();
        // Wspina się tylko z dala od gracza, żeby nie znikał mu z oczu.
        if (kind === "treeSnake" && away > climb) hang(one, 9);
      }
      return false;
    },
  };
}
