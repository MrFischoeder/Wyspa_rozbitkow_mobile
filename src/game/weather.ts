import { CLOCK } from "./data/balance";
import { FRONT, mornings, weathers, type WeatherId } from "./data/weather";
import { createRng } from "./rng";
import type { GameState } from "./state";

// Plan pogody na dobę: słońce, chmury, deszcz, ulewa i wiatr zmieniają się po kilka razy dziennie.
// Wynika z numeru świata i dnia, więc nie ma go w zapisie, a wiatraki wiedzą, co będzie za godzinę.

const DAY = 24 * 60;
type Sky = Pick<GameState, "seed" | "day" | "stormDay">;
/** Jeden raz tej samej pogody. Minuty liczą się od świtu. */
export interface Spell { from: number; to: number; weather: WeatherId }
export const sinceDawn = (minute: number): number => (minute - CLOCK.dawn + DAY) % DAY;

export function skyPlan({ seed, day, stormDay }: Sky): Spell[] {
  const rng = createRng((seed ^ Math.imul(day + 11, 0x9e3779b1) ^ 0x5bd1e995) >>> 0), plan: Spell[] = [];
  const pick = (from: Partial<Record<WeatherId, number>>): WeatherId => {
    let left = rng() * 100;
    for (const id of Object.keys(from) as WeatherId[]) if ((left -= from[id]!) < 0) return id;
    return "sunny";
  };
  const between = ([least, most]: readonly [number, number]) => Math.round((least + rng() * (most - least)) / 10) * 10;
  const storm = day === stormDay ? between(FRONT.from) : Infinity, gathers = storm - FRONT.clouds;
  let now = 0, weather = day === 1 ? "sunny" : pick(mornings);
  while (now < DAY) {
    const to = Math.min(DAY, now + (day === 1 && now === 0 ? FRONT.first : between(weathers[weather].lasts)), now < gathers ? gathers : DAY);
    plan.push({ from: now, to, weather });
    now = to;
    if (now === gathers) {
      const over = storm + between(weathers.storm.lasts);
      plan.push({ from: now, to: storm, weather: "cloudy" }, { from: storm, to: over, weather: "storm" });
      now = over;
      weather = "storm";
    }
    weather = pick(weathers[weather].then);
  }
  return plan;
}
/** Pogoda według planu, tyle minut po świcie. Dalej niż do następnego świtu patrzy w plan jutra. */
export function plannedAt(sky: Sky, since: number): WeatherId {
  const later = Math.floor(since / DAY), at = since - later * DAY;
  return skyPlan({ ...sky, day: sky.day + later }).find(({ to }) => at < to)!.weather;
}
/** Najbliższa zmiana pogody przed świtem: za ile minut. */
export const nextChange = (state: Sky & Pick<GameState, "minute">): number => { const now = sinceDawn(state.minute); return skyPlan(state).find(({ to }) => now < to)!.to - now; };
/** Pogoda za `ahead` minut. Dopóki nic się nie zmieni, liczy się to, co widać teraz. */
export function weatherAhead(state: Sky & Pick<GameState, "minute" | "weather">, ahead = 0): WeatherId {
  return ahead < nextChange(state) ? state.weather : plannedAt(state, sinceDawn(state.minute) + ahead);
}
