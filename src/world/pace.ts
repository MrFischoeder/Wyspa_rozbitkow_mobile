// Ostrość obrazu dopasowana do telefonu. Czyste liczby, bez Three.js: `fieldView.ts` pyta o nią raz na klatkę.

export const PACE = {
  /** Najwyższa ostrość: więcej punktów niż to oko na telefonie i tak nie odróżni. */
  most: 2,
  /** Poniżej tej ostrości obraz byłby wyraźnie rozmyty. */
  least: 1.1,
  /** O ile zmienia się naraz. */
  step: 0.3,
  /** Poniżej tylu klatek na sekundę obraz traci na ostrości, a powyżej `easy` ją odzyskuje. */
  slow: 32, easy: 52,
  /** Ile sekund musi trwać jedno i drugie. */
  wait: 2, rest: 12,
  /** Klatka dłuższa niż tyle sekund to przerwa w grze, a nie wolny telefon. */
  gap: 0.6,
} as const;

export interface Pace {
  /** Ostrość, w jakiej narysować tę klatkę. `dt` to sekundy od poprzedniej. */
  next(dt: number): number;
}
/** Ostrość spada, gdy gra się zacina, i wraca, gdy jest zapas. Po kilku takich próbach zostaje niższa, żeby obraz nie falował w kółko. */
export function createPace(screen: number): Pace {
  const top = Math.min(screen, PACE.most), floor = Math.min(top, PACE.least);
  let ratio = top, time = 0, frames = 0, calm = 0, drops = 0;
  return {
    next(dt) {
      if (dt > PACE.gap || dt <= 0) return ratio;
      time += dt;
      frames++;
      if (time < PACE.wait) return ratio;
      const speed = frames / time;
      calm = speed > PACE.easy ? calm + time : 0;
      time = frames = 0;
      if (speed < PACE.slow && ratio > floor) {
        ratio = Math.max(floor, ratio - PACE.step);
        drops++;
      } else if (calm >= PACE.rest && ratio < top && drops <= 2 + Math.round((top - floor) / PACE.step)) {
        ratio = Math.min(top, ratio + PACE.step);
        calm = 0;
      }
      return ratio;
    },
  };
}
