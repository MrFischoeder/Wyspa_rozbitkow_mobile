import { PACE, type Animal } from "../world/creatures";
import type { Seabird } from "../world/seabirds";
import { clamp, mix, smooth } from "./bones";
import { FLAPS, RESTING, skeletonOf, type Motion, type RiggedKind } from "./rigs";

// Zamienia to, jak stworzenie się przesuwa, na fazę kroku, machnięcia skrzydeł i pochylenie. Bez Three.js.
// Faza kroku liczy się z przebytej drogi, a nie z zegara, więc stopy nie ślizgają się po ziemi.

/** Zawsze w powietrzu. */
const airborne: ReadonlySet<RiggedKind> = new Set<RiggedKind>(["bat", "bees"]);
const grazers: ReadonlySet<RiggedKind> = new Set<RiggedKind>(["capybara", "goat", "hen", "wildBoar", "turtle", "parrot", "macaw", "parakeet"]);
/** Tak szybko lecą, gdy nie zwalniają przed lądowaniem. */
const CRUISE = 4.4;

interface Memory { x: number; z: number; y: number; heading: number; seen: number; motion: Motion }

export interface Strides { of(one: Animal, kind: RiggedKind, y: number, now: number, still: boolean): Motion }
export function createStrides(): Strides {
  const all = new WeakMap<Animal, Memory>();
  return {
    of(one, kind, y, now, still) {
      const { x, z, heading, mood, lift } = one, known = all.get(one), time = now + one.spawn.id * 1.37, dead = mood === "dead" ? smooth(0, 0.5, one.time) : 0;
      // Nowe, dawno niewidziane albo przeniesione daleko zaczyna od spokojnej pozy.
      const fresh = !known || now - known.seen > 0.6 || now < known.seen || Math.hypot(x - known.x, z - known.z) > 3;
      const memory: Memory = fresh ? { x, z, y, heading, seen: now, motion: { ...RESTING, step: (one.spawn.id * 0.37) % 1, flap: one.spawn.id } } : known, m = memory.motion, dt = Math.min(0.1, now - memory.seen);
      all.set(one, memory);
      const follow = (from: number, to: number, rate: number) => (fresh ? to : from + (to - from) * Math.min(1, dt * rate));
      if (dt > 0 || fresh) {
        const dx = x - memory.x, dz = z - memory.z, spin = Math.atan2(Math.sin(heading - memory.heading), Math.cos(heading - memory.heading)), ahead = dx * Math.sin(heading) + dz * Math.cos(heading), moved = Math.hypot(dx, dz) * (ahead < 0 ? -1 : 1);
        const rate = dt > 0 ? spin / dt : 0, pace = dt > 0 ? Math.abs(moved) / dt : one.speed, flies = FLAPS[kind] !== undefined || airborne.has(kind);
        m.speed = follow(m.speed, pace, 9);
        // Obrót w miejscu to też drobne kroki.
        const shuffle = Math.min(0.5, Math.abs(rate) * 0.22);
        m.go = follow(m.go, smooth(0.02, 0.22, Math.max(m.speed, shuffle)), 9);
        m.step += (Math.abs(moved) > shuffle * dt ? moved : shuffle * dt) / skeletonOf(kind).cycle(m.speed);
        m.turn = follow(m.turn, clamp(rate / 2.5, -1, 1), 6);
        const rise = dt > 0 ? (y - memory.y) / dt : 0;
        m.climb = follow(m.climb, clamp(rise, -6, 6), 8);
        const up = airborne.has(kind) || (flies && lift > 0.12 && (pace > 0.35 || Math.abs(rise) > 0.6)) ? 1 : 0;
        m.air = follow(m.air, up, up ? 14 : 8);
        m.fold = follow(m.fold, up || dead ? 0 : 1, up ? 14 : 6);
        m.flare = follow(m.flare, flies && !airborne.has(kind) ? up * smooth(CRUISE, CRUISE * 0.45, m.speed) : 0, 9);
        // Pod górę i przy lądowaniu macha z całej siły, równo leci lekko, a w dół szybuje.
        m.beat = follow(m.beat, up * clamp(0.62 + m.climb * 0.22 + m.flare * 0.5, 0.06, 1), 7);
        m.flap += dt * (FLAPS[kind] ?? 0) * mix(0.82, 1.12, m.beat);
        const swing = mood === "lunge" ? one.time / PACE.lunge : 0;
        m.strike = follow(m.strike, swing <= 0 ? 0 : swing < 0.6 ? -swing / 0.6 : (swing - 0.6) / 0.25, 22);
        m.fierce = follow(m.fierce, mood === "alert" || mood === "chase" ? 1 : 0, 5);
        m.graze = follow(m.graze, grazers.has(kind) && mood === "calm" && m.go < 0.1 && !up && lift < 0.12 && one.aware < 0.2 && Math.sin(time * 0.33) + Math.sin(time * 0.21) > 0.1 ? 1 : 0, 2.5);
      }
      Object.assign(memory, { x, z, y, heading, seen: now });
      Object.assign(m, { time: still ? one.spawn.id : time, dead, act: one.climb?.act });
      return still ? { ...m, beat: m.beat * 0.4, step: 0, go: 0 } : m;
    },
  };
}
/** Ptaki morskie same liczą swoje machnięcia (`seabirds.ts`). */
export const seabirdMotion = ({ flap, beat, folded, bank, afloat, x }: Seabird, time: number): Motion => ({ ...RESTING, time: time + x, flap, beat, fold: folded, air: 1 - folded, turn: bank, flare: beat * 0.1, graze: folded > 0.9 && !afloat && Math.sin(time * 0.6 + x) > 0.8 ? 1 : 0 });
