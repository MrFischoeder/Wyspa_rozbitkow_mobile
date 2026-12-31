import { items, type ItemId } from "../game/data/items";
import { gatherNodes as nodes, type NodeKind } from "../game/data/nodes";
import { vessels } from "../game/data/liquids";
import { buildings, recipes, type BuildingId, type Recipe, type RecipeId } from "../game/data/recipes";
import { shooterFor, shooters } from "../game/data/ranged";
import { stores } from "../game/data/stores";
import { RAID, RATTLE, SCARE, SLINGER, toughness, type DefenceId } from "../game/data/raid";
import { traps, type TrapId } from "../game/data/traps";
import { pileSize } from "../game/effects";
import { needsList } from "../game/parts";
import { pieceTypes } from "../game/plan";
import { raftParts } from "../game/raftPlan";
import { isShelves, roomOn } from "../game/shelving";
import { UPKEEP } from "../game/data/upkeep";

// Co daje rzecz z księgi i do czego się przydaje. Wszystko liczy się z danych gry, więc nowe rzeczy opisują się same.

const PLACES: Record<string, string> = { head: "na głowę", face: "na twarz", body: "na tułów", hands: "na dłonie", legs: "na nogi", feet: "na stopy", waist: "w pasie", back: "na plecy", spare: "zapasowo" };
const percent = (part: number) => Math.round(part * 100);
const once = <T>(list: readonly T[]) => [...new Set(list)];
const all = Object.keys(recipes) as RecipeId[];
const nameOf = (id: RecipeId) => { const { name, result } = recipes[id]; return name ?? (result.kind === "item" ? items[result.id].name : result.kind === "building" ? buildings[result.id].name : stores[result.id].name); };

/** Liczby pułapek i obrony bazy. */
function buildingStats(id: BuildingId): string[] {
  const facts: string[] = [], trap = traps[id as TrapId], tough = toughness[id as DefenceId];
  if (trap) {
    facts.push(`Szansa złapania: ${trap.chance}%`);
    if (trap.baits.length) facts.push(`Z przynętą: ${trap.baited}%`);
    facts.push(`Zdobyczy, zanim trzeba naprawić: ${trap.uses}`);
  }
  if (tough) facts.push(`Wytrzyma uderzeń: ${tough.hits}`);
  if (id === "spikes") facts.push(`Rana napastnika: ${RAID.spikes}`);
  if (id === "slinger") facts.push(`Rzuca na ${SLINGER.reach} m, rana ${SLINGER.hurts}, mieści kamieni: ${SLINGER.room}`);
  if (id === "scarecrow") facts.push(`Straszy z ${SCARE.reach} m przez ${SCARE.seconds} s`);
  if (id === "rattle") facts.push(`Słychać z ${RATTLE} m od bazy`);
  return facts;
}

/** Liczby: obrażenia, ochrona, miejsca, trwałość, jedzenie. */
export function statsOf({ result, wear: head = 0, count = 1 }: Recipe): string[] {
  const facts: string[] = [];
  if (result.kind === "store") {
    const { slots, holds } = stores[result.id];
    if (isShelves({ kind: result.id })) facts.push(`Wejdzie skrzyń albo koszy: ${roomOn({ kind: result.id })}`);
    else if (holds) facts.push(`Porcji wody: ${Math.max(...Object.values(holds))}`);
    else if (slots) facts.push(`Miejsca na rzeczy: ${slots}`);
    return facts;
  }
  if (result.kind === "building") return buildingStats(result.id);
  const id = result.id as ItemId, item = items[id], { restores, guard, wear } = item;
  const keen = head < 0 ? UPKEEP.keen : 1;
  if (item.strike) facts.push(`Siła ciosu: ${Math.round(item.strike * keen)}`);
  if (typeof item.hold === "number" && item.hold < 1) facts.push(`Rany od zwierząt, gdy trzymasz: -${percent(1 - item.hold)}%`);
  if (item.swing) facts.push(`Cios co ${item.swing} s`);
  if (item.lunge) facts.push(`Zasięg ciosu: +${item.lunge} m`);
  const shot = shooters[id], fed = shooterFor(id);
  if (shot) facts.push(shot.ammo === id ? `Rzut o sile ${shot.power}, na wprost ${shot.straight} m` : `Strzał o sile ${shot.power}, na wprost ${shot.straight} m`);
  if (shot && shot.ammo !== id) facts.push(`Pociski: ${items[shot.ammo].name.toLowerCase()}`);
  if (!shot && fed) facts.push(`Pocisk (${items[fed.by].name.toLowerCase()}), siła ${fed.shooter.power}`);
  if (item.block) facts.push(`Tarcza w lewej ręce: rany -${percent(1 - item.block)}%`);
  if (item.both === true) facts.push("Trzyma się oburącz");
  if (item.hold === "light") facts.push("Świeci, gdy trzymasz w ręce");
  if (guard) {
    facts.push(`Pancerz ${PLACES[guard.slot] ?? ""}: zatrzymuje ${guard.blocks}% rany`);
    if (guard.wear) facts.push(`Wytrzyma ciosów: ${Math.ceil(UPKEEP.full / guard.wear)}`);
    if (guard.pockets) facts.push(`Dodatkowe miejsca w kieszeniach: ${guard.pockets}`);
    if (guard.storm) facts.push("Chroni przed burzą");
    if (guard.snakes !== undefined) facts.push(`Ukąszenia węży i pająków: -${percent(1 - guard.snakes)}%`);
    if (guard.heavy) facts.push("Ciężki: w wodzie szybciej męczy");
  }
  if (item.carry) facts.push(`Miejsca w plecaku: ${item.carry}`);
  if (item.belt) facts.push(`Miejsca na małe rzeczy przy pasie: ${item.belt.small}`);
  if (item.belt?.knife) facts.push("Ma pochwę na nóż");
  if (wear) {
    const uses = (points: number) => Math.ceil((UPKEEP.full - head) / points);
    if (wear.gather) facts.push(`Trwałość, zbiorów: ${uses(wear.gather)}`);
    if (wear.craft) facts.push(`Trwałość, robót: ${uses(wear.craft)}`);
    if (wear.hit) facts.push(`Trwałość, ciosów: ${uses(wear.hit)}`);
  }
  if (restores?.hunger) facts.push(`Sytość +${restores.hunger}`);
  if (restores?.thirst) facts.push(`Woda +${restores.thirst}`);
  if (restores?.health) facts.push(`Zdrowie +${restores.health}`);
  if (item.hearty) facts.push(`Szybszy powrót staminy, minut: ${item.hearty}`);
  if (item.cures?.length) facts.push(`Leczy: ${item.cures.map((one) => (one === "bleeding" ? "krwawienie" : one === "venom" ? "jad" : "zatrucie")).join(", ")}`);
  if (item.poisons) facts.push("Na surowo truje");
  if (item.spoils) facts.push("Psuje się po nocy");
  if (vessels[id]) facts.push(`Mieści porcji wody: ${vessels[id]}`);
  if (item.heavy) facts.push("Nosi się w obu rękach");
  else if (item.stack > 1 && item.carry === undefined) facts.push(`W jednym miejscu plecaka: ${pileSize(id)}`);
  if (count > 1) facts.push(`Robi się naraz: ${count}`);
  return facts;
}

/** Do czego to służy: składnik, narzędzie, stanowisko. Każda linia to osobne zastosowanie. */
export function usesOf(recipeId: RecipeId): string[] {
  const { result, category, purpose } = recipes[recipeId], facts: string[] = [];
  const line = (label: string, names: readonly string[]) => { if (names.length) facts.push(`${label}: ${once(names).join(", ")}.`); };
  if (result.kind === "building") {
    line("Robi się przy tym", all.filter((id) => recipes[id].station === result.id).map(nameOf));
    line("Można z tego rozbudować", all.filter((id) => recipes[id].upgrades === result.id).map(nameOf));
    return facts;
  }
  if (result.kind !== "item") return facts;
  const id = result.id as ItemId, item = items[id];
  if (item.purpose && item.purpose !== purpose) facts.push(item.purpose);
  if (category === "materials") facts.push("To półprodukt: służy głównie do robienia innych rzeczy.");
  line("Składnik do", all.filter((other) => [recipes[other].requirements, ...(recipes[other].or ?? [])].some((set) => needsList(set).some(([part]) => part === id))).map(nameOf));
  line("Potrzebne jako narzędzie do", all.filter((other) => recipes[other].tools?.includes(id)).map(nameOf));
  const parts = [...Object.values(raftParts), ...Object.values(pieceTypes)];
  line("Potrzebne w budowie domu i tratwy", parts.filter((part) => part.needs[id] !== undefined || part.tool === id).map(({ name }) => name));
  const kinds = Object.keys(nodes) as NodeKind[];
  line("Tym zbierzesz", kinds.filter((kind) => nodes[kind].needs === id || nodes[kind].orNeeds === id).map((kind) => nodes[kind].name));
  line("Daje więcej przy", kinds.filter((kind) => item.gatherBonus?.quantity?.[kind]).map((kind) => nodes[kind].name));
  return facts;
}
