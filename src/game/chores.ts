import { isHeld, vesselToFill } from "./hands";
import { drawWater, filterWater } from "./actions";
import { CHARCOAL, COLLECTOR, WORK } from "./data/balance";
import { crops, GUTTER, WELL, WELLS } from "./data/crops";
import { items, type ItemId } from "./data/items";
import { HIDES } from "./data/carcasses";
import { buildings } from "./data/recipes";
import { SIZE } from "./data/sizes";
import type { Feet } from "./shooting";
import { FARM, farms, isHome } from "./data/farm";
import { collectGoods, cullHen, feedHerd, foodFor } from "./farm";
import { isTrap, preys, TRAPPING, traps } from "./data/traps";
import { planCraft } from "./crafting";
import { canInHand, clearGutter, drinkFromWell, gutterCost, harvest, isThirsty, layGutter, plant, plantable, waterBeds } from "./garden";
import { isRipe } from "./growth";
import { canLead } from "./gutters";
import { hangable, hangHides, takeHides } from "./hides";
import { needsList } from "./parts";
import { isDry as isCured } from "./rot";
import type { Building, GameState } from "./state";
import { isSet } from "./trapping";
import { baitFor, baitTrap, emptyTrap, mendTrap } from "./traps";
import { countItem, countOwned, craftSeconds, type TurnResult } from "./turn";
import { hasSails, isMill, MILL, mills } from "./data/mills";
import { SLINGER } from "./data/raid";
import { loadSlinger, roomForStones } from "./defence";
import { emptyMill, loadMill, mendMill, roomForLoad, setSails, unjam } from "./milling";
import { flowOf, isRisky } from "./mills";
import { lightPile, pileStage, rakePile } from "./charcoal";
import { hoursToDrink, isWell, portionsIn } from "./wells";

// Codzienne prace przy budowlach obozu: co proponuje duży przycisk i co z tego wynika. To samo w zwykłej grze i na wspólnej wyspie.

export const choreIds = ["sow", "water", "harvest", "well", "rain", "filter", "hang", "unhang", "haul", "mendTrap", "bait", "gutter", "unclog", "feed", "collect", "cull", "sails", "unjam", "mendMill", "load", "unload", "arm", "char", "rake"] as const;
export interface Chore { what: (typeof choreIds)[number]; index: number; /** Co posadzić. */ kind?: ItemId }
/** `dig` to kopanie studni, czyli zwykła receptura. Bez niczego gracz wybiera nasiona w plecaku. */
export interface Offer { verb: string; detail: string; chore?: Chore; dig?: "waterHole" | "dugWell" | "well" }

/** Z tylu metrów od brzegu budowli da się przy niej pracować. */
const AT = 1.8;
const nearest = (state: GameState, fits: (one: Building) => boolean): { one: Building; index: number } | null => {
  const me = state.position;
  if (!me) return null;
  return state.buildings.map((one, index) => ({ one, index, away: Math.hypot(one.x - me.x, one.z - me.z) })).filter(({ one, away }) => fits(one) && away < SIZE[one.id] + AT).sort((a, b) => a.away - b.away)[0] ?? null;
};

/** Grządka, przy której stoi gracz: zbiory, podlewanie albo sadzenie. */
export function gardenOffer(state: GameState): Offer | null {
  const near = nearest(state, ({ id, clogged }) => id === "bed" || (id === "aqueduct" && clogged === true));
  if (!near) return null;
  const { one: bed, index } = near, { crop } = bed;
  if (bed.clogged) return { verb: "Oczyść", detail: "Liście w rynience", chore: { what: "unclog", index } };
  if (!crop) {
    const seeds = plantable(state), [first] = seeds;
    return first ? { verb: "Posadź", detail: seeds.length > 1 ? "Wybierz, co ma rosnąć" : items[first].name, ...(seeds.length === 1 && { chore: { what: "sow", index, kind: first } }) } : gutterOffer(state, index);
  }
  if (isRipe(crop)) return { verb: "Zbierz", detail: `${crops[crop.kind].name} × ${crops[crop.kind].yields}`, chore: { what: "harvest", index } };
  if (isThirsty(bed) && canInHand(state)) return { verb: "Podlej", detail: "Wszystkie grządki obok", chore: { what: "water", index } };
  if (isThirsty(bed) && countItem(state, "water") + countItem(state, "dirtyWater") > 0) return { verb: "Podlej", detail: "Weź naczynie z wodą do ręki" };
  return gutterOffer(state, index);
}
/** Rynienka od studni albo od sąsiedniej grządki, gdy przy grządce nie ma nic pilniejszego do zrobienia. */
function gutterOffer(state: GameState, index: number): Offer | null {
  if (!canLead(state.buildings, index)) return null;
  const { id, has, wants } = gutterCost(state);
  return { verb: "Rynienka", detail: `${items[id].icon} ${items[id].name.toLowerCase()} ${Math.min(has, wants)}/${wants}`, chore: { what: "gutter", index } };
}

/** Kopanie z łopatą w ręce: nowy dołek, a przy gotowym następna, głębsza studnia. */
export function digOffer(state: GameState, id: "waterHole" | "dugWell" | "well"): Offer & { ready: boolean } {
  const plan = planCraft(state, id), wants = needsList(plan.missing).map(([one, count]) => `${items[one].icon} ${items[one].name.toLowerCase()} ${count}`).join(", ");
  return { ready: !wants && !plan.tools.length, verb: id === "waterHole" ? "Kop" : "Pogłęb", detail: wants ? `${buildings[id].name}, brakuje: ${wants}` : `${buildings[id].name} · ${Math.round(craftSeconds(id, plan.work))} s`, dig: id };
}
/** Studnie przy graczu: picie, a z łopatą pogłębianie. */
export function wellOffer(state: GameState, /** Zwykła gra ma osobny przycisk rozbudowy, więc tu samo picie i nabieranie. */ use = false): Offer | null {
  const near = nearest(state, ({ id }) => isWell(id));
  if (!near) return null;
  const { one, index } = near, deeper = !use && countItem(state, "shovel") > 0 && (one.id === "waterHole" || one.id === "dugWell") ? digOffer(state, one.id === "waterHole" ? "dugWell" : "well") : null, left = portionsIn(one);
  // Najpierw picie i nabieranie. Pogłębia ten, kto nie potrzebuje wody, a sam dołek także ten, kto wziął łopatę do ręki.
  // Napełnia się tylko naczynie z ręki, a bez niego się pije.
  const held = vesselToFill(state), drinks = state.thirst < 95 || held !== null;
  if (deeper && ((one.id === "waterHole" && state.hand === "shovel") || !(left > 0 && drinks))) return deeper;
  return { verb: held ? "Nabierz" : "Pij", detail: `${held ? `${items[held].name} · ` : ""}${buildings[one.id].name}${left ? ` ${left}/${WELLS[one.id as "well"].holds}` : one.id === "windPump" ? ": pusto, czeka na wiatr" : one.id === "basin" ? ": pusto, doprowadź wodę akweduktem" : `: pusto, woda za ${Math.max(1, Math.ceil(hoursToDrink(one)))} godz.`}`, chore: { what: "well", index } };
}
/** Zbieracz, w którym jest deszczówka. */
export function rainOffer(state: GameState): Offer | null {
  const near = nearest(state, ({ id, water }) => id === "collector" && (water ?? 0) > 0);
  const held = vesselToFill(state);
  return near && { verb: held ? "Nabierz" : "Pij", detail: `${held ? `${items[held].name} · ` : ""}Deszczówka ${near.one.water}/${COLLECTOR.holds}`, chore: { what: "rain", index: near.index } };
}

/** Filtr, gdy gracz niesie brudną wodę. */
export function filterOffer(state: GameState): Offer | null {
  const near = nearest(state, ({ id }) => id === "waterFilter"), count = countItem(state, "dirtyWater");
  return near && count > 0 ? { verb: "Przefiltruj", detail: `Brudna woda × ${count}`, chore: { what: "filter", index: near.index } } : null;
}

/** Stojak przy graczu: zdjęcie suchych skór albo powieszenie oczyszczonych. */
export function rackOffer(state: GameState): Offer | null {
  const near = nearest(state, ({ id }) => id === "rack");
  if (!near) return null;
  const { one, index } = near, count = hangable(state, index);
  if (isCured(one)) return { verb: "Zdejmij", detail: `Suche skóry × ${one.hides!.count}`, chore: { what: "unhang", index } };
  return count > 0 ? { verb: "Powieś", detail: `Skóry × ${count}`, chore: { what: "hang", index } } : null;
}

/** Kurnik, zagroda albo ul: najpierw to, co czeka na zebranie, potem karmienie. */
export function farmOffer(state: GameState): Offer | null {
  const near = nearest(state, ({ id }) => isHome(id));
  if (!near || !isHome(near.one.id)) return null;
  const { one, index } = near, { gives, room } = farms[near.one.id], food = foodFor(state, one.id);
  if (one.goods) return { verb: "Zbierz", detail: `${items[gives].icon} ${items[gives].name} ${one.goods}/${room}`, chore: { what: "collect", index } };
  if (one.herd && !one.fed && food) return { verb: "Nakarm", detail: `${items[food].icon} ${items[food].name}`, chore: { what: "feed", index } };
  // Kto trzyma przy kurniku nóż, ten przyszedł po mięso.
  return one.id === "coop" && one.herd && (isHeld(state, "knife") || isHeld(state, "shellBlade")) ? { verb: "Weź kurę", detail: "Na mięso", chore: { what: "cull", index } } : null;
}

/** Wiatrak: najpierw naprawa, potem skrzydła, gdy idzie wichura, a na końcu mielenie i cięcie. */
export function millOffer(state: GameState): Offer | null {
  const near = nearest(state, ({ id }) => isMill(id));
  if (!near || !isMill(near.one.id)) return null;
  const { one, index } = near, { takes, gives } = mills[near.one.id], risky = isRisky(state), name = buildings[one.id].name;
  const mend: Offer | null = one.sails === "broken" ? { verb: "Napraw", detail: `Skrzydła: ${needsList(MILL.needs).map(([id, count]) => `${items[id].icon} ${items[id].name.toLowerCase()} ${Math.min(countOwned(state, id), count)}/${count}`).join(", ")}`, chore: { what: "mendMill", index } } : null;
  const sails: Offer | null = mend ?? (!hasSails(one.id) ? null : risky && !one.sails ? { verb: "Zwiń", detail: "Skrzydła, idzie wichura", chore: { what: "sails", index } } : !risky && one.sails ? { verb: "Rozwiń", detail: "Skrzydła wiatraka", chore: { what: "sails", index } } : null);
  // Maszyna przy kole wodnym pracuje i bez skrzydeł, więc najpierw mielenie i cięcie.
  const driven = flowOf(state.buildings, one) > 0, count = roomForLoad(state, one);
  if (mend && !driven) return mend;
  if (one.jammed) return { verb: "Odblokuj", detail: name, chore: { what: "unjam", index } };
  if (sails && !driven) return sails;
  if (one.goods && gives) return { verb: "Zbierz", detail: `${items[gives].icon} ${items[gives].name} × ${one.goods}`, chore: { what: "unload", index } };
  return count > 0 && takes ? { verb: "Włóż", detail: `${items[takes].icon} ${items[takes].name} × ${count}`, chore: { what: "load", index } } : sails;
}

/** Mielerz: podpalenie, a po kilku godzinach rozgarnięcie węgla. Gdy się tli, nie ma przy nim nic do roboty. */
export function pileOffer(state: GameState): Offer | null {
  const near = nearest(state, (one) => one.id === "charcoalPile" && pileStage(one) !== "smoulders");
  return near && (pileStage(near.one) === "laid" ? { verb: "Podpal", detail: buildings.charcoalPile.name, chore: { what: "char", index: near.index } } : { verb: "Rozgarnij", detail: `${items.charcoal.icon} ${items.charcoal.name} × ${CHARCOAL.gives}`, chore: { what: "rake", index: near.index } });
}

/** Miotacz, do którego da się dołożyć kamieni. */
export function slingerOffer(state: GameState): Offer | null {
  const near = nearest(state, ({ id }) => id === "slinger"), count = near ? roomForStones(state, near.one) : 0;
  return near && count > 0 ? { verb: "Załaduj", detail: `${items.stone.icon} ${buildings.slinger.name} ${near.one.load ?? 0}/${SLINGER.room}`, chore: { what: "arm", index: near.index } } : null;
}

/** Pułapka, przy której stoi gracz: zdobycz, naprawa albo przynęta. */
export function trapOffer(state: GameState): Offer | null {
  const near = nearest(state, ({ id }) => isTrap(id));
  if (!near || !isSet(near.one)) return null;
  const { one: { id, trap }, index } = near, { uses, mend } = traps[id], bait = baitFor(state, index), ready = needsList(mend).every(([item, count]) => countOwned(state, item) >= count);
  const detail = `${buildings[id].name} · ${trap.left}/${uses}`;
  if (trap.prey) return { verb: "Zabierz", detail: `${preys[trap.prey].icon} ${preys[trap.prey].name}`, chore: { what: "haul", index } };
  if (trap.left <= 0 || (ready && trap.left * 2 <= uses)) return { verb: "Napraw", detail: ready ? detail : needsList(mend).map(([item, count]) => `${items[item].icon} ${items[item].name.toLowerCase()} ${countOwned(state, item)}/${count}`).join(", "), chore: { what: "mendTrap", index } };
  return bait ? { verb: "Zanęć", detail: `${items[bait].icon} ${detail}`, chore: { what: "bait", index } } : null;
}

/** Napis przy pracy i jej wysiłek. */
export function choreWork(state: GameState, { what, index }: Chore): { text: string; work: number } {
  switch (what) {
    case "sow": return { text: "Sadzisz", work: WORK.garden };
    case "water": return { text: "Podlewasz", work: WORK.garden };
    case "harvest": return { text: "Zbierasz", work: WORK.garden };
    case "well": return state.buildings[index]?.id === "well" ? { text: "Spuszczasz wiadro", work: WELL.bucket } : { text: "Nabierasz wodę", work: WELL.scoop };
    case "rain": return { text: vesselToFill(state) ? "Nabierasz wodę" : "Pijesz", work: WORK.drink };
    case "filter": return { text: "Filtrujesz wodę", work: WORK.drink };
    case "hang": return { text: "Wieszasz skóry", work: HIDES.work };
    case "unhang": return { text: "Zdejmujesz skóry", work: HIDES.work };
    case "haul": return { text: "Zabierasz zdobycz", work: TRAPPING.work };
    case "mendTrap": return { text: "Naprawiasz pułapkę", work: TRAPPING.work };
    case "bait": return { text: "Zakładasz przynętę", work: TRAPPING.work };
    case "gutter": return { text: "Układasz rynienkę", work: GUTTER.work };
    case "unclog": return { text: "Wyjmujesz liście", work: GUTTER.clear };
    case "feed": return { text: "Karmisz", work: FARM.feed };
    case "collect": return { text: "Zbierasz", work: FARM.collect };
    case "cull": return { text: "Sprawiasz kurę", work: FARM.collect };
    case "sails": return { text: state.buildings[index]?.sails ? "Rozwijasz skrzydła" : "Zwijasz skrzydła", work: MILL.sails };
    case "unjam": return { text: "Odblokowujesz wiatrak", work: MILL.unjam };
    case "mendMill": return { text: "Naprawiasz skrzydła", work: MILL.mend };
    case "load": return { text: "Wkładasz do wiatraka", work: MILL.load };
    case "unload": return { text: "Zbierasz", work: MILL.load };
    case "char": return { text: "Podpalasz mielerz", work: CHARCOAL.light };
    case "rake": return { text: "Rozgarniasz węgiel", work: CHARCOAL.rake };
    case "arm": return { text: "Ładujesz miotacz", work: SLINGER.work };
  }
}
export function doChore(state: GameState, { what, index, kind }: Chore, feet?: Feet): TurnResult {
  switch (what) {
    case "sow": return plant(state, index, kind ?? "stick");
    case "water": return waterBeds(state);
    case "harvest": return harvest(state, index, feet);
    case "well": return drinkFromWell(state, index);
    case "rain": return drawWater(state, index);
    case "filter": return filterWater(state, index);
    case "hang": return hangHides(state, index);
    case "unhang": return takeHides(state, index);
    case "haul": return emptyTrap(state, index);
    case "mendTrap": return mendTrap(state, index);
    case "bait": return baitTrap(state, index);
    case "gutter": return layGutter(state, index);
    case "unclog": return clearGutter(state, index);
    case "feed": return feedHerd(state, index);
    case "collect": return collectGoods(state, index);
    case "cull": return cullHen(state, index);
    case "sails": return setSails(state, index);
    case "unjam": return unjam(state, index);
    case "mendMill": return mendMill(state, index);
    case "load": return loadMill(state, index);
    case "unload": return emptyMill(state, index);
    case "char": return lightPile(state, index);
    case "rake": return rakePile(state, index, feet);
    case "arm": return loadSlinger(state, index);
  }
}
