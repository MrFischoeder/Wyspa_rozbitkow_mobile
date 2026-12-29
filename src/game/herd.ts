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
    if (lives && fed && herd >= 2 && herd < holds && chance(turn, FARM.young)) { one.herd = herd + 1; turn.events.push({ type: "youngBorn", kind: lives }); }
    else if (one.id === "coop" && herd >= 2 && !isGuarded(buildings, one) && chance(turn, FARM.thief)) { one.herd = herd - 1; turn.events.push({ type: "henStolen" }); }
  }
}
/** Zapis: czy domek ma sens. */
export function isGoodHome({ id, herd, goods, fed }: { id: string; herd?: unknown; goods?: unknown; fed?: unknown }): boolean {
  const upTo = (value: unknown, most: number) => value === undefined || (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= most);
  if (!isHome(id)) return herd === undefined && (goods === undefined || isMill(id)) && fed === undefined;
  return upTo(herd, farms[id as HomeId].holds) && upTo(goods, farms[id as HomeId].room) && (fed === undefined || (fed === true && herd !== undefined));
}
