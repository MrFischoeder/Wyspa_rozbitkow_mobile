import { crops, GUTTER } from "./data/crops";
import { chance, type TurnResult } from "./effects";
import type { Building } from "./state";
import { drawFrom, isWell, portionsIn } from "./wells";

// Rynienki z bambusa: woda ze studni sama spływa do grządek. Bez akcji gracza, bo woła je upływ czasu (akcje są w `garden.ts`). Drogę wody wyznacza układ studni i grządek, więc nie ma jej w zapisie.

/** Jeden odcinek: od studni albo od poprzedniej grządki. Liczby to numery budowli. */
export interface Run { bed: number; from: number; well: number }

const between = (a: Building, b: Building) => Math.hypot(a.x - b.x, a.z - b.z);
/** Łączy grządki z rynienką: zawsze najkrótszym odcinkiem, od studni albo od grządki, do której woda już dochodzi. */
export function runsOf(buildings: readonly Building[], wants: (one: Building) => boolean = ({ gutter }) => gutter === true): Run[] {
  const all = [...buildings.keys()], waiting = new Set(all.filter((i) => buildings[i]!.id === "bed" && wants(buildings[i]!))), reached = new Map(all.filter((i) => isWell(buildings[i]!.id)).map((i) => [i, i])), runs: Run[] = [];
  while (waiting.size) {
    let best: (Run & { away: number }) | null = null;
    for (const bed of waiting) for (const [from, well] of reached) {
      const away = between(buildings[bed]!, buildings[from]!);
      if (away <= GUTTER.span && (!best || away < best.away)) best = { bed, from, well, away };
    }
    if (!best) break;
    const { bed, from, well } = best;
    waiting.delete(bed);
    reached.set(bed, well);
    runs.push({ bed, from, well });
  }
  return runs;
}
/** Czy do tej grządki da się doprowadzić wodę. */
export const canLead = (buildings: readonly Building[], index: number): boolean => !buildings[index]?.gutter && runsOf(buildings, (one) => one.gutter === true || one === buildings[index]).some(({ bed }) => bed === index);

/** Woda płynie sama, dopóki jest w studni. Zatkana rynienka nie puszcza jej do swojej grządki ani dalej. */
export function irrigate(buildings: Building[]): void {
  const dry = new Set<number>();
  for (const { bed, from, well } of runsOf(buildings)) {
    const one = buildings[bed]!, source = buildings[well]!;
    if (one.clogged || dry.has(from)) { dry.add(bed); continue; }
    if (!one.crop || one.crop.watered || one.crop.grown >= crops[one.crop.kind].days || portionsIn(source) < GUTTER.sip) continue;
    drawFrom(source, GUTTER.sip);
    one.crop.watered = true;
  }
}
/** Burza nanosi liści do rynienek. */
export function clogGutters(turn: TurnResult): void {
  let count = 0;
  for (const one of turn.state.buildings) if (one.gutter && !one.clogged && chance(turn, GUTTER.clogs)) { one.clogged = true; count++; }
  if (count) turn.events.push({ type: "guttersClogged", count });
}
