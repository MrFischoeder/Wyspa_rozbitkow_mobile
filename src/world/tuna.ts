import { createRng } from "../game/rng";
import type { Point } from "./hex";

// Ławica tuńczyków na otwartym morzu blisko gracza. Płynie tuż pod powierzchnią, a co chwilę któryś wyskakuje. Bez Three.js, nie ma jej w zapisie.

/** Metry i sekundy. `deep` to najmniejsza odległość od brzegu, a `near` mówi, z jak daleka od morza widać ławicę. */
export const TUNA = { count: 7, deep: -26, near: 45, away: [24, 46], lost: 75, speed: 3.4, leap: 1.1, high: 1.5, every: [3, 8] } as const;
export interface Tuna extends Point { y: number; turn: number; pitch: number; size: number; hurry: number }
export interface OpenSea { shoreAt(x: number, z: number): number; waveAt(x: number, z: number): number }

export function createTuna(sea: OpenSea, seed: number) {
  const rng = createRng(seed * 13 + 77);
  const shoal = Array.from({ length: TUNA.count }, (_, i) => ({ x: 0, y: -1, z: 0, turn: 0, pitch: 0, size: 0.85 + rng() * 0.35, hurry: 0.4, along: -i * 0.9 + rng(), aside: (rng() * 2 - 1) * 2.6, under: 0.55 + rng() * 0.5, leap: -1 }));
  let lead: (Point & { turn: number; goal: number }) | null = null, look = 0, wait = 4;
  const between = ([from, to]: readonly [number, number]) => from + rng() * (to - from);
  return {
    /** Ryby po `dt` sekundach. Pusta lista, gdy gracz jest daleko od otwartego morza. */
    update(player: Point, dt: number): readonly Tuna[] {
      if (lead && Math.hypot(lead.x - player.x, lead.z - player.z) > TUNA.lost) lead = null;
      if (!lead) {
        if ((look -= dt) > 0) return [];
        look = 1;
        if (sea.shoreAt(player.x, player.z) > TUNA.near) return [];
        for (let i = 0, from = rng() * 6.28; i < 12 && !lead; i++) {
          const angle = from + i * 0.524, r = between(TUNA.away), p = { x: player.x + Math.sin(angle) * r, z: player.z + Math.cos(angle) * r };
          if (sea.shoreAt(p.x, p.z) < TUNA.deep) { const turn = rng() * 6.28; lead = { ...p, turn, goal: turn }; }
        }
        if (!lead) return [];
      }
      // Ławica krąży po głębokiej wodzie, zawraca przed brzegiem i trzyma się w zasięgu wzroku.
      const ahead = { x: lead.x + Math.sin(lead.turn) * 9, z: lead.z + Math.cos(lead.turn) * 9 }, gap = Math.hypot(ahead.x - player.x, ahead.z - player.z);
      if (sea.shoreAt(ahead.x, ahead.z) > TUNA.deep) lead.goal = Math.atan2(sea.shoreAt(lead.x - 6, lead.z) - sea.shoreAt(lead.x + 6, lead.z), sea.shoreAt(lead.x, lead.z - 6) - sea.shoreAt(lead.x, lead.z + 6));
      else if (gap > TUNA.away[1]) lead.goal = Math.atan2(player.x - lead.x, player.z - lead.z) + 0.7;
      else if (gap < 12) lead.goal = Math.atan2(lead.x - player.x, lead.z - player.z);
      else lead.goal += (rng() - 0.5) * dt * 2;
      const swing = Math.atan2(Math.sin(lead.goal - lead.turn), Math.cos(lead.goal - lead.turn));
      lead.turn += Math.max(-1, Math.min(1, swing * 2)) * dt * 0.9;
      lead.x += Math.sin(lead.turn) * TUNA.speed * dt;
      lead.z += Math.cos(lead.turn) * TUNA.speed * dt;
      if ((wait -= dt) <= 0) { wait = between(TUNA.every); const one = shoal[Math.floor(rng() * shoal.length)]!; if (one.leap < 0) one.leap = 0; }
      const sin = Math.sin(lead.turn), cos = Math.cos(lead.turn);
      for (const one of shoal) {
        const x = lead.x + sin * one.along + cos * one.aside, z = lead.z + cos * one.along - sin * one.aside, far = Math.hypot(x - one.x, z - one.z) > 12, pace = far ? 1 : Math.min(1, dt * 3);
        const dx = (x - one.x) * pace, dz = (z - one.z) * pace;
        one.x += dx; one.z += dz;
        const want = far || Math.hypot(dx, dz) < 0.003 ? lead.turn : Math.atan2(dx, dz);
        one.turn += Math.atan2(Math.sin(want - one.turn), Math.cos(want - one.turn)) * Math.min(1, dt * 6);
        if (one.leap >= 0) one.leap += dt / TUNA.leap;
        if (one.leap > 1) one.leap = -1;
        const up = one.leap < 0 ? 0 : Math.sin(one.leap * Math.PI);
        one.pitch = one.leap < 0 ? 0 : Math.cos(one.leap * Math.PI) * 0.9;
        one.y = sea.waveAt(one.x, one.z) - one.under + up * (TUNA.high + one.under);
      }
      return shoal;
    },
  };
}
