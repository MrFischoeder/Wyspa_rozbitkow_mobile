import { isMill } from "./data/mills";
import { FARM, farms, isHome, type HomeId } from "./data/farm";
import { isFence } from "./data/raid";
import { burns, chance, type TurnResult } from "./effects";
import type { Building } from "./state";

// Hodowla bez akcji gracza: co domki dają o świcie i kto porywa kury. Akcje są w `farm.ts`.

const near = (a: Building, b: Building, reach: number) => Math.hypot(a.x - b.x, a.z - b.z) <= reach;
/** Czy przy kurniku pali się ogień albo stoi palisada. */
export const isGuarded = (buildings: readonly Building[], coop: Building): boolean => buildings.some((one) => (burns(one) || isFence(one.id)) && near(one, coop, FARM.guard));
/** Ile roślin rośnie dość blisko ula. */
export const flowersNear = (buildings: readonly Building[], hive: Building): number => buildings.filter((one) => one.crop && near(one, hive, FARM.flight)).length;

/** Ile przybędzie rano, gdy nic się nie zmieni. */
export function morningGift(buildings: readonly Building[], one: Building): number {
  if (one.id === "hive") { const flowers = flowersNear(buildings, one); return flowers >= FARM.rich ? 2 : Math.min(1, flowers); }
  const herd = one.herd ?? 0;
  return one.fed ? herd : Math.ceil(herd / 2);
}
export function farmMorning(turn: TurnResult): void {
  const { buildings } = turn.state;
  for (const one of buildings) {
    if (!isHome(one.id)) continue;
    const { room, holds, lives } = farms[one.id], goods = Math.min(room, (one.goods ?? 0) + morningGift(buildings, one)), fed = one.fed, herd = one.herd ?? 0;
    if (goods > 0) one.goods = goods;
    delete one.fed;
    if (one.id === "coop") breed(turn, one);
    // Kozy rodzą się same, a kurczęta tylko przy kogucie.
    if (one.id === "goatPen" && lives && fed && herd >= 2 && herd < holds && chance(turn, FARM.young)) { one.herd = herd + 1; turn.events.push({ type: "youngBorn", kind: lives }); }
    else if (one.id === "coop" && herd >= 2 && !isGuarded(buildings, one) && chance(turn, FARM.thief)) { one.herd = herd - 1; turn.events.push({ type: "henStolen" }); }
  }
}
/** Kogut w kurniku: co kilka dni z jajka wychodzi pisklę, a po paru tygodniach jest z niego dorosła kura. */
function breed(turn: TurnResult, coop: Building): void {
  const { day } = turn.state;
  let herd = coop.herd ?? 0;
  const nest = coop.nest ?? [], chicks = coop.chicks ?? [];
  const grown = chicks.filter((from) => day - from >= FARM.grow).slice(0, FARM.flock - herd).length;
  const young = chicks.slice(grown), hatched = nest.filter((from) => day - from >= FARM.hatch).length, waiting = nest.slice(hatched);
  herd += grown;
  for (let i = 0; i < hatched; i++) young.push(day);
  if (grown) turn.events.push({ type: "chickGrown" });
  if (hatched) turn.events.push({ type: "chickHatched" });
  // Jajko do gniazda bierze się z porannego zbioru.
  if (coop.rooster && (coop.herd ?? 0) > 0 && coop.goods && herd + young.length + waiting.length < FARM.flock && young.length + waiting.length < FARM.brood) {
    waiting.push(day);
    if (coop.goods > 1) coop.goods--;
    else delete coop.goods;
  }
  if (herd) coop.herd = herd;
  if (waiting.length) coop.nest = waiting; else delete coop.nest;
  if (young.length) coop.chicks = young; else delete coop.chicks;
}
/** Zapis: czy domek ma sens. */
export function isGoodHome({ id, herd, goods, fed, rooster, nest, chicks }: { id: string; herd?: unknown; goods?: unknown; fed?: unknown; rooster?: unknown; nest?: unknown; chicks?: unknown }): boolean {
  const days = (value: unknown) => value === undefined || (Array.isArray(value) && value.length >= 1 && value.length <= FARM.brood && value.every((day) => Number.isInteger(day) && day >= 1));
  if (id !== "coop" ? rooster !== undefined || nest !== undefined || chicks !== undefined : !(rooster === undefined || rooster === true) || !days(nest) || !days(chicks)) return false;
  const upTo = (value: unknown, most: number) => value === undefined || (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= most);
  if (!isHome(id)) return herd === undefined && (goods === undefined || isMill(id)) && fed === undefined;
  return upTo(herd, id === "coop" ? FARM.flock : farms[id as HomeId].holds) && upTo(goods, farms[id as HomeId].room) && (fed === undefined || (fed === true && herd !== undefined));
}
