import { creatures } from "./data/creatures";
import { QUICK } from "./quick";
import { fitsShelf, SHELVES } from "./shelving";
import { isGoodMill } from "./mills";
import { isWell } from "./wells";
import { AGAVE, AGAVE_IDS } from "./agave";
import { isMode } from "./mode";
import { isLook } from "./data/looks";
import { takesWood } from "./effects";
import { makes, type Make } from "./data/upkeep";
import { isLog } from "./hearth";
import { isGoodPot } from "./kettle";
import { milestoneIds, type MilestoneId } from "./data/milestones";
import { AILMENTS, CHARCOAL, COLLECTOR, DIVE, ERUPTION, HEARTH, LIGHT, MAX_STAT } from "./data/balance";
import { WELLS } from "./data/crops";
import { isGoodCrop } from "./growth";
import { items, type ItemId } from "./data/items";
import { buildings as buildingTypes, isCrossing, onRiver } from "./data/recipes";
import { isBed, isPack, stores as storeTypes, type StoreKind } from "./data/stores";
import { pageIds, type PageId } from "./data/story";
import { insideKey, sites } from "./data/sites";
import { weathers } from "./data/weather";
import { isDiveSpot, wreckKey, wrecks } from "./data/wrecks";
import { everyZone, OLD_ZONES } from "./data/zones";
import { TRIBE_ISLAND } from "./data/tribe";
import { cargoSlots, COLS, raftPieces, raftProblem, ROWS, seaworthy, tidyRaft, topKinds, traitsOf } from "./raftPlan";
import { allEdges, GRID, piecesOf, planProblem, tidy } from "./plan";
import { isPin, PINS } from "./explore";
import { shooterFor, SHOOTING } from "./data/ranged";
import { isGoodRack } from "./rot";
import { isGoodTrap } from "./trapping";
import { RAID } from "./data/raid";
import { isGoodHome } from "./herd";
import { isGoodRaid } from "./raid";
import { isGoodTribe } from "./tribe";
import { fits, isWeapon } from "./hands";
import { DECK_PACK } from "./packs";
import { placeOn } from "./armour";
import { canHold, slotsUsed } from "./turn";
import { vessels } from "./data/liquids";
import { bins } from "./bins";
import { newGame, type Bin, type GameState, type HousePlan, type InventorySlot, type Raft } from "./state";
import { FINDS, isBush, isRoamer, ROCKS, SPROUTS } from "./tides";

/** Podnieś po każdej zmianie kształtu GameState. */
export const SAVE_VERSION = 1;
export const SAVE_KEY = "wyspa-mobile.save";

/** Tyle z localStorage potrzebuje zapis. Dzięki temu logika nie zna przeglądarki. */
export interface SaveStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Zapisuje trwającą grę, a po wygranej lub śmierci kasuje zapis. Zwraca false, gdy się nie udało. */
export function saveGame(store: SaveStore, state: GameState): boolean {
  try {
    if (state.status === "playing") store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
    else store.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Mapa i kompas były kiedyś rzeczami w plecaku. Teraz ma je każdy, więc z dawnego zapisu znikają. */
function withoutTrinkets(value: unknown): unknown {
  const old = (id: unknown) => id === "map" || id === "compass";
  if (Array.isArray(value)) return value.filter((one) => !old(one) && !(isRecord(one) && (old(one.id) || old(one.itemId)))).map(withoutTrinkets);
  return isRecord(value) ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, (key === "hand" || key === "offhand") && old(one) ? null : withoutTrinkets(one)])) : value;
}
/** Do 0.16 jedna rzecz wisiała na plecach, a worek trzymało się w lewej ręce. Teraz wszystko jest w plecaku. */
function withoutHands(state: unknown): unknown {
  if (!isRecord(state) || !Array.isArray(state.inventory)) return state;
  const { offhand } = state, bag = typeof offhand === "string" && Object.hasOwn(items, offhand) && items[offhand as ItemId].carry !== undefined;
  return { ...state, ...(bag && { offhand: null }), inventory: state.inventory.map((slot) => { if (!isRecord(slot)) return slot; const { back: _, bin, ...kept } = slot; return { ...kept, ...(bin !== undefined && bin !== "hand" && { bin }) }; }) };
}
/** Do 0.4.1 był stół projektowy. Z dawnego zapisu znika, a cała reszta gry zostaje. */
function withoutDrafting(state: unknown): unknown {
  if (!isRecord(state) || !Array.isArray(state.buildings)) return state;
  return { ...state, buildings: state.buildings.filter((one) => !isRecord(one) || one.id !== "drafting") };
}
/** Do 0.13 każdą rzecz trzeba było raz ułożyć na siatce, a zapis pamiętał które. Teraz nie jest to do niczego potrzebne. */
function withoutMastered(state: unknown): unknown {
  if (!isRecord(state)) return state;
  const { mastered: _, ...rest } = state;
  return rest;
}

/** Do 0.11 na wyspie tubylców rósł las grzybów. W zapisie z tamtych czasów jej rzeczy leżą na nowo, bo dawne numery znaczą dziś co innego. */
function withGreenIsle(state: unknown): unknown {
  if (!isRecord(state) || state.green || !isRecord(state.gathered) || !isRecord(state.hunted) || !Array.isArray(state.regrowing)) return state;
  const elsewhere = (zone: unknown) => everyZone[Number(zone)]?.island !== TRIBE_ISLAND, kept = (list: Record<string, unknown>) => Object.fromEntries(Object.entries(list).filter(([zone]) => elsewhere(zone)));
  return { ...state, green: true, gathered: kept(state.gathered), hunted: kept(state.hunted), regrowing: state.regrowing.filter((one) => !isRecord(one) || elsewhere(one.zone)) };
}

/** Liny, nici i smoły nie ma już w grze (życzenie właściciela): lina to trzy sznurki, nić to to samo co włókno, a smoła to dwie porcje żywicy. */
const gone: Record<string, { id: ItemId; times: number }> = { rope: { id: "twine", times: 3 }, thread: { id: "fiber", times: 1 }, tar: { id: "resin", times: 2 } };
function withoutRope(value: unknown): unknown {
  if (typeof value === "string") return Object.hasOwn(gone, value) ? gone[value]!.id : value;
  if (Array.isArray(value)) return value.map(withoutRope);
  if (!isRecord(value)) return value;
  const named = [value.id, value.itemId].find((one): one is string => typeof one === "string" && Object.hasOwn(gone, one)), result: Record<string, unknown> = {};
  for (const [key, one] of Object.entries(value)) {
    const old = Object.hasOwn(gone, key) ? gone[key]! : null;
    // Liczby pod nazwą rzeczy, na przykład dołożone już materiały, sumują się z nowymi.
    if (old && typeof one === "number") result[old.id] = Number(result[old.id] ?? 0) + Math.ceil(one * old.times);
    else if (key === "quantity" && named && typeof one === "number") result[key] = Math.ceil(one * gone[named]!.times);
    else if (typeof result[key] === "number" && typeof one === "number") result[key] = Number(result[key]) + one;
    else result[key] = withoutRope(one);
  }
  return result;
}

/** Wczytuje zapis. Brak, uszkodzenie albo inna wersja dają null zamiast błędu. */
export function loadGame(store: SaveStore, key = SAVE_KEY): GameState | null {
  try {
    const data: unknown = JSON.parse(store.getItem(key) ?? "null");
    if (!isRecord(data)) return null;
    const { version } = data;
    const { state: raw } = data;
    const state = version === SAVE_VERSION ? withoutMastered(withGreenIsle(withoutDrafting(withoutHands(withoutTrinkets(withoutRope(raw)))))) : null;
    return isPlayableState(state) ? state : null;
  } catch {
    return null;
  }
}

/** „Nowa gra”: od razu nadpisuje stary zapis, więc nic go już nie przywróci. */
export function startNewGame(store: SaveStore, seed: number): GameState {
  const state = newGame(seed);
  saveGame(store, state);
  return state;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInt(value: unknown, min: number, max: number = Number.MAX_SAFE_INTEGER): boolean {
  return Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isNumber(value: unknown, min: number, max: number): boolean {
  return typeof value === "number" && value >= min && value <= max;
}

function isPlayableState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  const { inventory, discovered, gathered, regrowing, boats, buildings, houses, stores, stats } = value;
  const isZone = (id: unknown) => isInt(id, 0, (value.wide === true ? everyZone.length : OLD_ZONES) - 1);
  const isKey = (id: unknown) => isZone(id) || sites.some((_, site) => insideKey(site) === id) || wrecks.some((_, wreck) => wreckKey(wreck) === id) || (isInt(id, wreckKey(wrecks.length)) && isDiveSpot(Number(id) - wreckKey(0)));
  /** Plan musi być dokładnie taki, jaki zostawia `tidy`, a gotowe części muszą do niego należeć. */
  const isHouse = (h: unknown) => {
    if (!isRecord(h) || !isPlace(h.place) || !isRecord(h.plan) || !Array.isArray(h.built)) return false;
    const { rooms, edges, stairs, joints, material } = h.plan, isLight = (one: unknown) => one === "palm" || one === "bamboo" || one === "brick";
    if (!(material === undefined || isLight(material)) || !(h.made === undefined || (isRecord(h.made) && Object.entries(h.made).every(([id, one]) => (h.built as unknown[]).includes(id) && isLight(one))))) return false;
    if (!Array.isArray(rooms) || rooms.length !== 4 || !rooms.every((level) => Array.isArray(level) && level.every((cell) => isInt(cell, 0, GRID * GRID - 1)))) return false;
    if (!Array.isArray(edges) || edges.length !== 4 || !edges.every((level) => isRecord(level) && Object.entries(level).every(([edge, kind]) => allEdges.includes(edge) && ["wall", "door", "window", "open", "rail"].includes(kind as string)))) return false;
    if (!Array.isArray(stairs) || stairs.length !== 4 || !stairs.every((rise) => rise === null || (isRecord(rise) && isInt(rise.cell, 0, GRID * GRID - 1) && isInt(rise.way, 0, 3) && (rise.ladder === undefined || rise.ladder === true)))) return false;
    if (joints !== undefined && !(Array.isArray(joints) && joints.length > 0 && joints.every((one) => typeof one === "string"))) return false;
    const plan = h.plan as unknown as HousePlan, ids = new Set(piecesOf(plan).map(({ id }) => id));
    const same = tidy(plan), sorted = (edges: object) => JSON.stringify(Object.entries(edges).sort());
    return !planProblem(plan) && JSON.stringify(same.rooms) === JSON.stringify(plan.rooms) && JSON.stringify(same.stairs) === JSON.stringify(plan.stairs) && JSON.stringify(same.joints) === JSON.stringify(joints) && plan.edges.every((level, i) => sorted(level) === sorted(same.edges[i]!)) &&
      new Set(h.built).size === h.built.length && h.built.every((id) => ids.has(id as string));
  };
  const isMake = (id: unknown, make: unknown) => make === undefined || makes[id as ItemId]?.[make as Make] !== undefined;
  // Lepsze narzędzia rozkładają się na osobne okienka także w pełnej skrzyni, więc mogą zająć w niej trochę więcej.
  const isItems = (list: unknown, slots: number) => Array.isArray(list) && list.length <= 2000 && list.every((slot) => isRecord(slot) && typeof slot.id === "string" && Object.hasOwn(items, slot.id) && isInt(slot.quantity, 1) && (slot.old === undefined || isInt(slot.old, 0, slot.quantity as number)) && (slot.foul === undefined || (vessels[slot.id as ItemId] !== undefined && isInt(slot.foul, 1, slot.quantity as number))) && (slot.apart === undefined || isInt(slot.apart, 1, 1_000_000)) && (slot.held === undefined || slot.held === true) && (slot.bin === undefined || bins.includes(slot.bin as Bin)) && isMake(slot.id, slot.make) && (slot.wear === undefined || (isNumber(slot.wear, -200, 100) && (slot.wear !== 100 || slot.id === "airTank") && slot.quantity === 1))) && slotsUsed(list as InventorySlot[]) <= slots + (list as InventorySlot[]).filter(({ make }) => make).length;
  /** W beczce jest najwyżej jeden płyn, za to więcej, niż wynosi zwykły stos. */
  const inStore = (list: unknown, { slots, holds }: (typeof storeTypes)[StoreKind]) => holds ? Array.isArray(list) && list.length <= 1 && list.every((one) => isRecord(one) && Object.hasOwn(holds, String(one.id)) && isInt(one.quantity, 1, holds[one.id as ItemId]!)) : isItems(list, slots);
  const isPosition = (p: unknown) => isRecord(p) && isNumber(p.x, -9000, 9000) && isNumber(p.z, -9000, 9000) && (p.level === undefined || isInt(p.level, 0, 3));
  const isPlace = (p: unknown) => isPosition(p) && isRecord(p) && isZone(p.zone) && isNumber(p.turn, -100, 100);
  /** Tak samo jak dom: plan po `tidyRaft`, gotowe części z tego planu i kadłub nie mocniejszy, niż pozwala pokład. */
  const isRaft = (b: unknown) => {
    if (!isRecord(b) || !isPlace(b) || !isRecord(b.plan) || !Array.isArray(b.built)) return false;
    const { deck, strong, tops, bamboo, shell, canoe, modular } = b.plan, isCell = (cell: unknown) => isInt(cell, 0, COLS * ROWS - 1);
    if (!Array.isArray(deck) || !deck.every(isCell) || !Array.isArray(strong) || !strong.every(isCell) || ![bamboo, shell].every((cells) => cells === undefined || (Array.isArray(cells) && cells.every(isCell))) || !isRecord(tops) || !Object.entries(tops).every(([cell, kind]) => isCell(Number(cell)) && topKinds.includes(kind as (typeof topKinds)[number]))) return false;
    const raft = b as unknown as Raft, ids = new Set(raftPieces(raft.plan).map(({ id }) => id));
    return !raftProblem(raft.plan) && JSON.stringify(tidyRaft(raft.plan)) === JSON.stringify({ deck, strong, tops, bamboo, shell, canoe, modular }) &&
      new Set(raft.built).size === raft.built.length && raft.built.every((id) => ids.has(id)) && isNumber(b.hull, 0, traitsOf(raft.plan).hull) && isInt(b.food, 0, 360) && isItems(b.cargo, cargoSlots(raft)) && (b.packs === undefined || (Array.isArray(b.packs) && b.packs.length > 0 && b.packs.length <= 20 && b.packs.every((one) => isRecord(one) && typeof one.kind === "string" && isPack(one.kind as StoreKind) && isItems(one.items, storeTypes[one.kind as StoreKind].slots + DECK_PACK))));
  };
  return (
    value.status === "playing" &&
    isInt(value.seed, 0, 0xffffffff) &&
    (value.scattered === undefined || value.scattered === true) && (value.wide === undefined || value.wide === true) && (value.split === undefined || (value.split === true && value.wide === true)) && (value.deep === undefined || (value.deep === true && value.split === true)) && (value.rivers === undefined || (value.rivers === true && value.scattered === true)) && (value.falls === undefined || value.falls === true) && (value.twin === undefined || value.twin === true) && (value.capes === undefined || (value.capes === true && value.scattered === true)) &&
    isInt(value.rng, 0, 0xffffffff) &&
    isInt(value.day, 1) &&
    isZone(value.zone) &&
    (value.site === null || (isInt(value.site, 0, sites.length - 1) && sites[value.site as number]!.zone === value.zone)) &&
    (value.sailing === null || (value.site === null && Array.isArray(boats) && isInt(value.sailing, 0, boats.length - 1) && isRaft(boats[value.sailing as number]) && seaworthy(boats[value.sailing as number]))) &&
    (value.dive === null || (value.swimming === true && value.position !== null && isRecord(value.dive) && isDiveSpot(Number(value.dive.wreck)) && isNumber(value.dive.y, -100, 0) && isNumber(value.dive.breath, -1, DIVE.lungs))) &&
    isNumber(value.air, 0, DIVE.tank) &&
    isNumber(value.light, 0, LIGHT.torch) &&
    ([["hand", "right"], ["offhand", "left"]] as const).every(([key, side]) => value[key] === null || (typeof value[key] === "string" && Object.hasOwn(items, value[key]) && fits(value[key] as ItemId, side) && canHold(value as unknown as GameState, value[key] as ItemId))) &&
    (value.weapon === undefined || (typeof value.weapon === "string" && Object.hasOwn(items, value.weapon) && isWeapon(value.weapon as ItemId))) &&
    (value.worn === undefined || (isRecord(value.worn) && Object.entries(value.worn).every(([slot, one]) => isItems([one], 1) && (placeOn((one as InventorySlot).id) === slot || (slot === "spare" && (one as InventorySlot).id === "airTank" && isRecord(value.worn) && value.worn.back !== undefined))))) &&
    typeof value.bitten === "boolean" &&
    Array.isArray(value.milestones) && new Set(value.milestones).size === value.milestones.length && value.milestones.every((id) => milestoneIds.includes(id as MilestoneId)) &&
    isRecord(value.hunted) && Object.entries(value.hunted).every(([key, list]) => isKey(Number(key)) && Array.isArray(list) && list.every((one) => isRecord(one) && isInt(one.id, 0) && isNumber(one.hurt, 0, 10_000) && isInt(one.day, 1))) &&
    (value.swimming === false || (value.swimming === true && value.sailing === null)) &&
    // W jaskini płynie się tylko zalanym tunelem i zawsze z zapasem powietrza.
    (value.tunnel === null ? !(value.swimming && value.site !== null) : value.swimming === true && value.site !== null && isRecord(value.tunnel) && isNumber(value.tunnel.breath, -1, DIVE.lungs) && typeof value.tunnel.under === "boolean") &&
    (value.position === null || isPosition(value.position)) &&
    isNumber(value.minute, 0, 24 * 60) && value.minute !== 24 * 60 &&
    isNumber(value.health, 0, MAX_STAT) && value.health !== 0 &&
    isNumber(value.hunger, 0, MAX_STAT) &&
    isNumber(value.thirst, 0, MAX_STAT) &&
    isNumber(value.stamina, 0, MAX_STAT) &&
    (value.seen === undefined || (Array.isArray(value.seen) && value.seen.length <= 40_000 && value.seen.every((one) => isInt(one, 0, 999_999)))) && (value.caves === undefined || (isRecord(value.caves) && Object.entries(value.caves).every(([site, cells]) => isInt(Number(site), 0, sites.length - 1) && Array.isArray(cells) && cells.length <= 3000 && cells.every((one) => isInt(one, 0, 999_999))))) && (value.pins === undefined || (Array.isArray(value.pins) && value.pins.length <= PINS.most && value.pins.every(isPin))) && (value.fencePlan === undefined || (Array.isArray(value.fencePlan) && value.fencePlan.length <= RAID.plan && value.fencePlan.every((one) => isPosition(one) && isRecord(one) && isNumber(one.turn, -100, 100)))) &&
    typeof value.weather === "string" && Object.hasOwn(weathers, value.weather) && isInt(value.storms, 0) && (value.stormed === undefined || isInt(value.stormed, 1)) && (value.ashore === undefined || (Array.isArray(value.ashore) && value.ashore.every((one) => isPlace(one) && isRecord(one) && isInt(one.storm, 1) && isInt(one.goes, 1)))) && isInt(value.stormDay, 1) &&
    Array.isArray(discovered) && discovered.length === everyZone.length && discovered.every((d) => typeof d === "boolean") &&
    // Ze starego zapisu można mieć przy sobie więcej, niż pozwalają miejsca.
    isItems(inventory, Infinity) &&
    isRecord(gathered) && Object.entries(gathered).every(([zone, ids]) => isKey(Number(zone)) && Array.isArray(ids) && ids.every((id) => isInt(id, 0))) &&
    Array.isArray(regrowing) && regrowing.every((r) => isRecord(r) && isKey(r.zone) && isInt(r.id, 0) && isInt(r.day, 1) && (r.kind === undefined || isRoamer(r.kind)) && (r.full === undefined || (isBush(r.kind) && isInt(r.full, 1)))) &&
    Array.isArray(value.eruptions) && value.eruptions.length <= ROCKS.turns && value.eruptions.every((one) => isRecord(one) && isInt(one.id, 0, ROCKS.turns - 1) && isInt(one.day, 1)) &&
    isRecord(value.shotWear) && Object.entries(value.shotWear).every(([id, used]) => isInt(used, 0, (shooterFor(id as ItemId)?.shooter.uses ?? 0) - 1)) &&
    isInt(value.sprouted, 0) && Array.isArray(value.sprouts) && value.sprouts.length <= SPROUTS.ids && value.sprouts.every((one) => isRecord(one) && isZone(one.zone) && (isInt(one.id, FINDS.sprouts, FINDS.sprouts + SPROUTS.ids - 1) || (isInt(one.id, AGAVE_IDS, AGAVE_IDS + AGAVE.spots - 1) && one.kind === "agavePlant")) && isRoamer(one.kind) && (one.full === undefined || (isBush(one.kind) && isInt(one.full, 1)))) &&
    Array.isArray(boats) && boats.every(isRaft) &&
    Array.isArray(buildings) && buildings.every((b) => isPlace(b) && isRecord(b) && typeof b.id === "string" && Object.hasOwn(buildingTypes, b.id) && (b.added === undefined || (isRecord(b.added) && Object.entries(b.added).every(([id, count]) => Object.hasOwn(items, id) && isInt(count, 0, 999)))) && (isCrossing(b.id) ? isNumber(b.span, 1, 40) : b.span === undefined) && (onRiver(b.id) ? isNumber(b.deck, 0, 200) : b.deck === undefined) && isGoodTrap(b.id, b.trap) && isGoodRack(b.id, b.hides) && isGoodHome(b as { id: string }) && isGoodMill(b as { id: string }) && (b.cold === undefined || (b.cold === true && takesWood(b.id as "campfire"))) && (b.fuel === undefined || (takesWood(b.id as "campfire") && isNumber(b.fuel, 0, HEARTH.holds))) && isGoodPot(b.id as "campfire", b.pot) && (b.pile === undefined || (isRecord(b.pile) && Object.entries(b.pile).every(([log, count]) => isLog(log as ItemId) && isInt(count, 0)))) && (b.smoulders === undefined || (b.id === "charcoalPile" && isNumber(b.smoulders, 0, CHARCOAL.hours * 60))) && (b.hurt === undefined || isInt(b.hurt, 1, 100)) && (b.crop === undefined || (b.id === "bed" && isGoodCrop(b.crop))) && (b.water === undefined || (isWell(b.id) ? isNumber(b.water, 0, WELLS[b.id].holds) : isInt(b.water, 0, COLLECTOR.holds))) && (b.dry === undefined || (b.id === "waterHole" && isNumber(b.dry, 0, 120))) && (b.gutter === undefined || (b.gutter === true && b.id === "bed")) && (b.clogged === undefined || (b.clogged === true && (b.id === "bed" || b.id === "aqueduct")))) &&
    (value.ailments === undefined || (isRecord(value.ailments) && Object.keys(value.ailments).length > 0 && Object.entries(value.ailments).every(([kind, left]) => Object.hasOwn(AILMENTS.lasts, kind) && isNumber(left, 0, 600) && left !== 0))) &&
    (value.quick === undefined || (Array.isArray(value.quick) && (value.quick.length === QUICK || value.quick.length === QUICK + 1) && value.quick.every((id) => id === null || (typeof id === "string" && Object.hasOwn(items, id))))) &&
    (value.stickWear === undefined || (isNumber(value.stickWear, 0, 99) && value.stickWear !== 0)) &&
    (value.coffee === undefined || (isNumber(value.coffee, 0, 600) && value.coffee !== 0)) &&
    (value.hearty === undefined || (isNumber(value.hearty, 0, 600) && value.hearty !== 0)) &&
    Array.isArray(value.journal) && new Set(value.journal).size === value.journal.length && value.journal.every((id) => pageIds.includes(id as PageId)) &&
    (value.heart === undefined || value.heart === "carried" || value.heart === "returned") &&
    (value.volcano === undefined || (isNumber(value.volcano, -ERUPTION.lasts, ERUPTION.pause[1] * 24 * 60) && value.heart !== "returned")) &&
    isGoodTribe(value.tribe) &&
    isGoodRaid(value.raid) && (value.raidIn === undefined || isNumber(value.raidIn, 0, 100 * 24 * 60)) && (value.raids === undefined || isInt(value.raids, 0)) && (value.raidDay === undefined || isInt(value.raidDay, 0)) &&
    (value.heirs === undefined || isInt(value.heirs, 0)) &&
    (value.mode === undefined || (isMode(value.mode) && (value.mode === "real") === (value.heirs === undefined))) &&
    (value.look === undefined || isLook(value.look)) &&
    Array.isArray(houses) && houses.every(isHouse) &&
    Array.isArray(stores) && stores.every((s) => isPlace(s) && isRecord(s) && typeof s.kind === "string" && Object.hasOwn(storeTypes, s.kind) && (s.washed === undefined || isInt(s.washed, 1)) && (s.mine === undefined || (isBed(s.kind as StoreKind) && s.mine === true)) && (s.shelf === undefined || (isNumber(s.shelf, 0, SHELVES.count * 2 - 1) && isInt(s.shelf, 0) && fitsShelf(s.kind as StoreKind))) && inStore(s.items, storeTypes[s.kind as StoreKind])) &&
    (value.carrying === null || (typeof value.carrying === "string" && Object.hasOwn(items, value.carrying) && items[value.carrying as ItemId].heavy === true)) &&
    (value.slain === undefined || (Array.isArray(value.slain) && value.slain.every((one) => isRecord(one) && isPosition(one) && isInt(one.id, 0) && typeof one.kind === "string" && Object.hasOwn(creatures, one.kind) && isInt(one.day, 1) && Array.isArray(one.loot) && one.loot.every((slot) => isRecord(slot) && typeof slot.id === "string" && Object.hasOwn(items, slot.id) && isInt(slot.quantity, 1))))) &&
    Array.isArray(value.dropped) && value.dropped.length <= SHOOTING.lying + SHOOTING.laid && value.dropped.every((one) => isPosition(one) && isRecord(one) && isNumber(one.y, -100, 500) && typeof one.itemId === "string" && Object.hasOwn(items, one.itemId) &&
      (one.quantity === undefined ? one.itemId === "obsidian" || shooterFor(one.itemId as ItemId) !== null : isInt(one.quantity, 1)) &&
      (one.site === null || isInt(one.site, 0, sites.length - 1)) && (one.old === undefined || isInt(one.old, 0)) && (one.filled === undefined || (isRecord(one.filled) && vessels[one.itemId as ItemId] !== undefined && (one.filled.water === undefined || isInt(one.filled.water, 0)) && (one.filled.dirtyWater === undefined || isInt(one.filled.dirtyWater, 0)))) && isMake(one.itemId, one.make) && (one.wear === undefined || isNumber(one.wear, -1000, 100)) && (one.turn === undefined || isNumber(one.turn, -100, 100)) && (one.burns === undefined || isNumber(one.burns, 0, LIGHT.torch))) &&
    isRecord(stats) && [stats.itemsCrafted, stats.distanceTraveled, stats.foodEaten].every((n) => isInt(n, 0))
  );
}
