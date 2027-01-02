import { WELL, WELLS, type WellKind } from "./data/crops";
import type { Building } from "./state";

// Trzy studnie: dołek, głębsza studzienka i studnia z wiadrem, a do tego zbiornik pompy wiatrowej i kamienny zbiornik. Każda kiedyś wysycha i powoli napełnia się od nowa. Bez akcji gracza, bo woła je upływ czasu.

export const isWell = (id: string): id is WellKind => Object.hasOwn(WELLS, id);
/** Czy w tym miejscu inna studnia stałaby za blisko. Liczą się studnie kopane w ziemi, a zbiorniki nie. */
export const crowdsWell = (buildings: readonly Building[], { x, z }: { x: number; z: number }): boolean =>
  buildings.some((one) => (one.id === "waterHole" || one.id === "dugWell" || one.id === "well") && Math.hypot(one.x - x, one.z - z) < WELL.apart);
/** Ile porcji da się teraz wziąć. */
export const portionsIn = ({ id, water = 0 }: Building): number => (isWell(id) ? Math.floor(water + 1e-6) : 0);
export function drawFrom(one: Building, portions: number): void {
  one.water = Math.max(0, (one.water ?? 0) - portions);
}
/** Stan świeżo wykopanej studni. */
export const freshWell = (id: WellKind): { water: number; dry?: number } => { const one: { start: number; first?: number } = WELLS[id]; return { water: one.start, ...(one.first !== undefined && { dry: one.first }) }; };
/** Woda sama podchodzi do studni przez cały czas, a w deszcz szybciej. */
export function seep(buildings: Building[], minutes: number, rainy: boolean): void {
  for (const one of buildings) {
    if (!isWell(one.id)) continue;
    const { holds, fills } = WELLS[one.id];
    if (one.dry !== undefined) {
      // Do świeżego dołu woda dopiero podchodzi, a potem jest od razu cała.
      one.dry -= minutes;
      if (one.dry <= 1e-6) { delete one.dry; one.water = holds; }
      continue;
    }
    one.water = Math.min(holds, (one.water ?? 0) + (holds * minutes * (rainy ? WELL.rain : 1)) / fills);
  }
}
/** Za ile godzin będzie następna porcja, gdy nie pada. */
export function hoursToDrink({ id, water = 0, dry }: Building): number {
  if (!isWell(id)) return 0;
  if (dry !== undefined) return dry / 60;
  if (WELLS[id].fills === Infinity) return Infinity;
  const { holds, fills } = WELLS[id];
  return Math.max(0, ((1 - water) * fills) / holds / 60);
}
