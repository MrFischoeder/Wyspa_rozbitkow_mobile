import { crops, GUTTER, WELLS } from "./data/crops";
import { chance, type TurnResult } from "./effects";
import type { Building } from "./state";
import { drawFrom, isWell, portionsIn } from "./wells";

// Rynienki z bambusa: woda ze studni sama spływa do grządek. Bez akcji gracza, bo woła je upływ czasu (akcje są w `garden.ts`). Drogę wody wyznacza układ studni i grządek, więc nie ma jej w zapisie.

/** Jeden odcinek: od studni albo od poprzedniej grządki. Liczby to numery budowli. */
export interface Run { bed: number; from: number; well: number }

const between = (a: Building, b: Building) => Math.hypot(a.x - b.x, a.z - b.z);
/** Słupy akweduktu i kamienne zbiorniki zawsze czekają na wodę. */
const isRelay = ({ id }: Building) => id === "aqueduct" || id === "basin";
export const isWatered = (one: Building) => isRelay(one) || (one.id === "bed" && one.gutter === true);
/** Łączy grządki, słupy i zbiorniki: zawsze najkrótszym odcinkiem, od studni albo od miejsca, do którego woda już dochodzi. Dalej niż zbiornik płynie już woda ze zbiornika. */
export function runsOf(buildings: readonly Building[], wants: (one: Building) => boolean = isWatered): Run[] {
  const all = [...buildings.keys()], waiting = new Set(all.filter((i) => isRelay(buildings[i]!) || (buildings[i]!.id === "bed" && wants(buildings[i]!)))), runs: Run[] = [];
  const reached = new Map(all.filter((i) => isWell(buildings[i]!.id) && !isRelay(buildings[i]!)).map((i) => [i, i]));
  while (waiting.size) {
    let best: (Run & { away: number }) | null = null;
    for (const bed of waiting) for (const [from, well] of reached) {
      const a = buildings[from]!, b = buildings[bed]!, away = between(a, b);
      if (away <= (a.id === "aqueduct" || b.id === "aqueduct" ? GUTTER.far : GUTTER.span) && (!best || away < best.away)) best = { bed, from, well, away };
    }
    if (!best) break;
    const { bed, from, well } = best;
    waiting.delete(bed);
    reached.set(bed, buildings[bed]!.id === "basin" ? bed : well);
    runs.push({ bed, from, well });
  }
  return runs;
}
/** Czy do tej grządki da się doprowadzić wodę. */
export const canLead = (buildings: readonly Building[], index: number): boolean => !buildings[index]?.gutter && runsOf(buildings, (one) => isWatered(one) || one === buildings[index]).some(({ bed }) => bed === index);

/** Woda płynie sama, dopóki jest w studni. Zatkana rynienka nie puszcza jej do swojej grządki ani dalej. */
export function irrigate(buildings: Building[]): void {
  const dry = new Set<number>();
  for (const { bed, from, well } of runsOf(buildings)) {
    const one = buildings[bed]!, source = buildings[well]!;
    if (one.clogged || dry.has(from)) { if (one.id !== "basin") dry.add(bed); continue; }
    if (one.id === "basin") { const poured = Math.min(portionsIn(source), Math.floor(WELLS.basin.holds - (one.water ?? 0) + 1e-6)); if (poured > 0) { drawFrom(source, poured); one.water = (one.water ?? 0) + poured; } continue; }
    if (!one.crop || one.crop.watered || one.crop.grown >= crops[one.crop.kind].days || portionsIn(source) < GUTTER.sip) continue;
    drawFrom(source, GUTTER.sip);
    one.crop.watered = true;
  }
}
/** Burza nanosi liści do rynienek. */
export function clogGutters(turn: TurnResult): void {
  let count = 0;
  for (const one of turn.state.buildings) if (isWatered(one) && one.id !== "basin" && !one.clogged && chance(turn, one.id === "aqueduct" ? GUTTER.clogsHigh : GUTTER.clogs)) { one.clogged = true; count++; }
  if (count) turn.events.push({ type: "guttersClogged", count });
}
