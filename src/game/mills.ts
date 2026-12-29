import { CLOCK } from "./data/balance";
import { WELLS } from "./data/crops";
import { isMill, MILL, mills, windChance, winds, type MillId, type WindLevel } from "./data/mills";
import { chance, type TurnResult } from "./effects";
import { nextRandom } from "./rng";
import type { Building, GameState } from "./state";

// Wiatr w ciągu dnia i praca wiatraków. Bez akcji gracza, bo woła je upływ czasu (akcje są w `milling.ts`).
// Siła wiatru wynika z numeru świata, dnia i godziny, więc nie ma jej w zapisie.

type Sky = Pick<GameState, "seed" | "day" | "minute" | "weather" | "stormDay">;
const DAY = 24 * 60, BLOCKS = DAY / MILL.block, /** Od tego bloku po świcie jest noc. */ NIGHT = 5;
const blockOf = (minute: number) => Math.floor(((minute - CLOCK.dawn + DAY) % DAY) / MILL.block);

/** Siła wiatru teraz albo za `ahead` minut. */
export function windAhead({ seed, day, minute, weather, stormDay }: Sky, ahead = 0): WindLevel {
  const since = ((minute - CLOCK.dawn + DAY) % DAY) + ahead, later = Math.floor(since / DAY), block = Math.floor((since % DAY) / MILL.block);
  const chances = windChance[later === 0 ? weather : day + later >= stormDay ? "storm" : weather === "storm" ? "cloudy" : weather];
  let left = nextRandom((seed ^ Math.imul((day + later) * BLOCKS + block + 1, 0x9e3779b1)) >>> 0).value * 100, level: WindLevel = 0;
  for (const one of [0, 1, 2, 3] as const) if ((left -= chances[one]) < 0) { level = one; break; }
  // Nocą wiatr słabnie, chyba że trwa burza.
  return chances !== windChance.storm && block >= NIGHT ? (Math.max(0, level - 1) as WindLevel) : level;
}
/** Czy skrzydła są w niebezpieczeństwie: wichura już jest, zaraz przyjdzie albo o świcie zacznie się burza. */
export const isRisky = (state: Sky): boolean => state.weather === "storm" || windAhead(state) === 3 || windAhead(state, 60) === 3 || (state.day + 1 >= state.stormDay && blockOf(state.minute) >= BLOCKS - MILL.warn);

/** Czy maszyna ma co robić: pompa miejsce na wodę, a reszta surowiec w środku. */
export const hasWork = ({ id, water = 0, load = 0 }: Building): boolean => isMill(id) && (id === "windPump" ? water < WELLS.windPump.holds : load > 0);
/** Z jakim tempem kręcą się skrzydła. Pusty wiatrak też się kręci. */
export const spinOf = ({ sails, jammed }: Pick<Building, "sails" | "jammed">, level: WindLevel): number => (sails || jammed ? 0 : winds[level].pace);

/** Wiatraki pracują przez `minutes`, licząc od chwili na zegarze. Co godzinę wiatr próbuje coś zepsuć. */
export function turnMills(turn: TurnResult, minutes: number): void {
  const { state } = turn, own = state.buildings.filter(({ id }) => isMill(id));
  if (!own.length) return;
  for (let past = 0; past < minutes - 1e-9;) {
    const now = state.minute + past, step = Math.min(minutes - past, 60 - (now % 60)), level = windAhead(state, past);
    for (const one of own) work(one, step * spinOf(one, level));
    past += step;
    if ((state.minute + past) % 60 > 1e-6 && (state.minute + past) % 60 < 60 - 1e-6) continue;
    for (const one of own) {
      if (one.sails || one.jammed) continue;
      if (level === 3 && chance(turn, MILL.snap)) { one.sails = "broken"; turn.events.push({ type: "millBroke", kind: one.id as MillId }); }
      else if (level > 0 && hasWork(one) && chance(turn, MILL.jam)) { one.jammed = true; turn.events.push({ type: "millJammed", kind: one.id as MillId }); }
    }
    // Uprzedza godzinę przed wichurą i jeszcze raz, gdy już wieje.
    const next = windAhead(state, past), soon = windAhead(state, past + 60);
    if (own.some((one) => !one.sails) && next !== 3 && soon === 3) turn.events.push({ type: "galeComing" });
    else if (own.some((one) => !one.sails) && level !== 3 && next === 3) turn.events.push({ type: "galeBlows" });
  }
}
function work(one: Building, minutes: number): void {
  const { each, room, pace } = mills[one.id as MillId];
  if (minutes <= 0) return;
  if (one.id === "windPump") return void (one.water = Math.min(room, (one.water ?? 0) + minutes / pace));
  if (!one.load) return;
  const done = (one.part ?? 0) + minutes / pace, whole = Math.min(one.load, Math.floor(done + 1e-9));
  one.load -= whole;
  if (whole) one.goods = (one.goods ?? 0) + whole * each;
  one.part = done - whole;
  if (!one.load) { delete one.load; delete one.part; }
}
/** Za ile godzin dobrego wiatru skończy się to, co jest w środku. */
export const hoursLeft = ({ id, load = 0, part = 0 }: Building): number => (isMill(id) ? Math.max(1, Math.ceil(((load - part) * mills[id].pace) / 60)) : 0);

/** Zapis: czy wiatrak ma sens. */
export function isGoodMill({ id, load, goods, part, sails, jammed }: { id: string; load?: unknown; goods?: unknown; part?: unknown; sails?: unknown; jammed?: unknown }): boolean {
  if (!isMill(id)) return load === undefined && part === undefined && sails === undefined && jammed === undefined;
  const { room, each } = mills[id], upTo = (value: unknown, most: number) => value === undefined || (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= most), raw = mills[id].takes !== undefined;
  return (raw ? upTo(load, room) && upTo(goods, room * each) : load === undefined && goods === undefined) && (part === undefined || (load !== undefined && typeof part === "number" && part >= 0 && part <= 1)) && (sails === undefined || sails === "furled" || sails === "broken") && (jammed === undefined || jammed === true);
}
