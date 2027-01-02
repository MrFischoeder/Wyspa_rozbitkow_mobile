import type { River } from "./river";

// Ławice piranii w rzekach. Miejsca wynikają z biegu rzeki, więc nie ma ich w zapisie.

export interface Shoal { x: number; z: number; /** Wysokość wody. */ level: number }
export const PIRANHAS = {
  /** W tych częściach biegu od źródła, od 0 do 1, żyje po jednej ławicy. */
  along: [0.45, 0.75],
  /** Z tylu metrów ławica dosięga nóg, a tak często gryzie, w sekundach. */
  reach: 3.5, every: 1.3,
};

/** Ławice wszystkich rzek. Omija plażę, na której zaczyna się gra. */
export function shoalsOf(rivers: readonly River[], home?: { x: number; z: number } | null): Shoal[] {
  return rivers.filter(({ twin }) => !twin).flatMap(({ bends }) => PIRANHAS.along.flatMap((share) => {
    const bend = bends[Math.floor(bends.length * share)];
    return bend && !(home && Math.hypot(bend.x - home.x, bend.z - home.z) < 60) ? [{ x: bend.x, z: bend.z, level: Math.max(0, bend.level) }] : [];
  }));
}

/** Liczy, kiedy ławica gryzie brodzącego gracza. Prawda oznacza ugryzienie. */
export function createBites() {
  let wait = 0.4;
  return (dt: number, shoals: readonly Shoal[], player: { x: number; z: number }, wading: boolean): boolean => {
    if (!wading || !shoals.some((o) => Math.hypot(o.x - player.x, o.z - player.z) < PIRANHAS.reach)) { wait = 0.4; return false; }
    wait -= dt;
    if (wait > 0) return false;
    wait = PIRANHAS.every;
    return true;
  };
}
