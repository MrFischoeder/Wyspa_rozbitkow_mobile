import { describe, expect, it } from "vitest";
import { wait } from "../src/game/actions";
import { HEAL, PER_HOUR } from "../src/game/data/balance";
import { CHARGE, creatures, FIGHT } from "../src/game/data/creatures";
import { sufferBite } from "../src/game/fight";
import { createHerd, type Spawn } from "../src/world/creatures";
import type { Walker } from "../src/world/walker";
import { game } from "./helpers";

// Płaska, pusta łąka.
const walker = { footing: () => 1, clearLine: () => true, homes: () => [], step: (p: { x: number; z: number }, d: { x: number; z: number }, t: number) => ({ x: p.x + d.x * 4 * t, z: p.z + d.z * 4 * t }) } as unknown as Walker;
const boar: Spawn = { id: 1, kind: "wildBoar", zone: 0, x: 0, z: 0, stalker: true };

/** Dzik atakuje, a gracz idzie w podanym kierunku z prędkością marszu. Zwraca liczbę trafień przez pierwszą szarżę. */
function charged(side: number): number {
  const herd = createHerd(walker, () => true, 1, [boar]), player = { x: 0, z: 6 };
  let bites = 0, started = false;
  for (let t = 0; t < 4; t += 0.05) {
    bites += herd.update(0.05, { player, prey: true, caution: 1, isSafe: () => false, moving: true }).length;
    const mood = herd.near()[0]?.mood;
    if (mood === "lunge") { started = true; player.x += side * 4 * 0.05; } else if (started) break;
  }
  expect(started).toBe(true);
  return bites;
}

describe("szarża i zdrowie", () => {
  it("dzik trafia tego, kto stoi, a chybia, gdy zejść mu z drogi", () => {
    expect(charged(0)).toBe(1);
    expect(charged(1)).toBe(0);
    expect(creatures.wildBoar.threat!.charge).toBeGreaterThan(4);
    expect(CHARGE.lock).toBeLessThan(CHARGE.windup);
  });

  it("zwierzęta gryzą mocniej niż mówią ich liczby", () => {
    const lost = 100 - sufferBite(game(), "wildBoar").state.health;
    expect(lost).toBeGreaterThanOrEqual(Math.round(creatures.wildBoar.threat!.minDamage * FIGHT.fierce));
  });

  it("zdrowie wraca sytemu i napojonemu, szybciej gdy leży, a głodnemu nie wraca", () => {
    const hurt = (more = {}) => game({ health: 50, hunger: 100, thirst: 100, ...more });
    expect(wait(hurt(), 60).state.health).toBeCloseTo(50 + HEAL.fed.perHour);
    expect(wait(hurt(), 60, false, true).state.health).toBeCloseTo(50 + HEAL.fed.perHour * HEAL.lying);
    expect(wait(hurt({ thirst: HEAL.fed.above }), 60).state.health).toBeCloseTo(50 + HEAL.peckish.perHour);
    expect(wait(hurt({ hunger: 10 }), 60).state.health).toBe(50);
    expect(wait(hurt({ hunger: 0 }), 60).state.health).toBeLessThan(50);
    expect(PER_HOUR.idle.hunger).toBeGreaterThan(0);
  });
});
