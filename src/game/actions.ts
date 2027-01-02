import { fury } from "./mode";
import { bagSlots, bagUsed } from "./effects";
import { isHeldBird } from "./data/farm";
import { countIn, hasTool, standIn, takeFrom, byBunk, isSheltered } from "./effects";
import { needsOpening, openers } from "./data/meals";
import { makeOf } from "./data/upkeep";
import { sortTanks, tanksIn } from "./air";
import { tideOf } from "./crates";
import { AGAVE, isAgaveSpot } from "./agave";
import { payFor } from "./pay";
import { tapTree } from "./tapping";
import { lightInDark } from "./fire";
import { fits, isHeld, isWeapon, setHand, sideOf, toolsFor, toTake, emptyVessel, roomLeft, vesselToFill, type Side } from "./hands";
import { cure, fallIll } from "./ailments";
import { dropSeeds, layDown, handOver, type Feet } from "./shooting";
import { isTribal } from "./data/tribe";
import { isFence } from "./data/raid";
import { isHeavy } from "./armour";
import { safeProblem, takeHeart, takePage } from "./journal";
import { takeHint, takeKey } from "./locks";
import { knows } from "./milestones";
import { DIVE, HEARTH, JUMP, DRINK_THIRST, PADDLE, WORK, STAMINA, HEAL, BUNK } from "./data/balance";
import { WELLS } from "./data/crops";
import { isWell, crowdsWell } from "./wells";
import { BOTTLED, CUPS, husks, vessels, waters } from "./data/liquids";
import { isTrap, traps } from "./data/traps";
import { hazards, PIRANHA, type HazardKind } from "./data/hazards";
import { shooters } from "./data/ranged";
import { SEEDS } from "./data/crops";
import { items, type ItemId } from "./data/items";
import { gatherNodes, type NodeKind } from "./data/nodes";
import { SPROUTS, type Roamer, shareOf, BUSHES, isBush, isYoung } from "./tides";
import { buildings, recipes, type BuildingId, isCrossing, onRiver, type RecipeId } from "./data/recipes";
import { AT_ONCE, inBulk, planCraft, upgradeBase } from "./crafting";
import { needsList } from "./parts";
import { sites } from "./data/sites";
import { isWet, weathers } from "./data/weather";
import { isCoastal, hasFreshWater, isMurky, zones } from "./data/zones";
import { placeKey, type GameState, type Place } from "./state";
import { isFurnace, apartIn, pieceOf, oldAmong, portions, waterAlong, pourAlong, fillings, type Wet, put, addItem, atStation, spills, waterRoom, isNear, houseCover, bagRoom, burnLight, canHold, holdable, chance, changeStat, countItem, damage, hasLight, keepsBackpack, randomInt, removeItem, takeTurn, useTool, type Rejection, type TurnResult } from "./turn";

/** Czas mijający podczas chodzenia. Ciemność nie rani: karą jest to, że prawie nic nie widać. */
export function walk(state: GameState, minutes: number, running = false): TurnResult {
  return takeTurn(state, { minutes, effort: running ? "run" : "walk" }, () => {});
}

/** Skok. Z pniem w rękach się nie podskoczy. */
export function jump(state: GameState): TurnResult {
  return takeTurn(state, { stamina: JUMP.stamina }, () => (state.sailing !== null ? "notHere" : state.carrying ? "handsFull" : undefined));
}

/** Czas mija także wtedy, gdy gracz stoi, pracuje albo siedzi na zakotwiczonej łodzi. Przy pracy siły nie wracają. */
export function wait(state: GameState, minutes: number, working = false, lying = false): TurnResult {
  return takeTurn(state, { minutes, effort: working ? "busy" : "idle", ...(lying && { lying: HEAL.lying * (byBunk(state) && isSheltered(state) ? BUNK.sleep : 1) }) }, () => {});
}

/** Wybiera broń, która w walce sama trafia do ręki. Null: znowu ta najsilniejsza. */
export function chooseWeapon(state: GameState, id: ItemId | null): TurnResult {
  return takeTurn(state, { underwater: true }, (turn) => {
    if (id === null) return void delete turn.state.weapon;
    if (!isWeapon(id) || countItem(state, id) === 0) return "missingItem";
    turn.state.weapon = id;
  });
}

/** Zaczyna używać rzeczy z plecaka: broni, narzędzia, światła albo tarczy. Z kilku takich samych `index` wskazuje sztukę w ekwipunku. Null chowa to, co jest po tej stronie. Pochodnia sama zapala się w ciemności. */
export function hold(state: GameState, itemId: ItemId | null, side: Side = itemId ? sideOf(itemId) : "right", apart?: number, index?: number): TurnResult {
  // W wodzie da się sięgnąć tylko po broń, która tam działa.
  return takeTurn(state, { underwater: itemId !== null && shooters[itemId]?.water === true }, (turn) => {
    if (itemId && !holdable(itemId)) return "cantHold";
    if (itemId && state.carrying) return "handsFull";
    if (itemId && !canHold(state, itemId)) return "missingItem";
    if (itemId && !fits(itemId, side)) return "wrongHand";
    if (itemId) {
      // Z kilku takich samych rzeczy używa się tej, którą gracz wskazał.
      const list = turn.state.inventory, own = index === undefined ? undefined : list[index]?.id === itemId ? list[index] : undefined;
      if (index !== undefined && !own) return "missingItem";
      const piece = own ?? apartIn(list, itemId, apart);
      for (const slot of list) if (slot.id === itemId) delete slot.held;
      if (piece) piece.held = true;
    }
    setHand(turn.state, side, itemId);
    // Odłożona rzecz wraca do plecaka, więc musi być na nią miejsce.
    if (bagUsed(turn.state) > Math.max(bagSlots(turn.state), bagUsed(state))) return "inventoryFull";
    const make = itemId && turn.state.inventory.find((one) => one.id === itemId && one.held)?.make;
    turn.events.push({ type: "held", itemId, side, ...(make && { make }) });
    burnLight(turn, 0);
    lightInDark(turn);
  });
}

/** Gracz wszedł na głęboką wodę albo z niej wyszedł, w morzu lub w zalanym tunelu. Woda gasi zapaloną pochodnię. */
export function enterWater(state: GameState, swimming: boolean): TurnResult {
  return takeTurn(state, { underwater: true }, (turn) => {
    if (state.sailing !== null || state.dive) return "notHere";
    turn.state.swimming = swimming;
    // Z pniem się nie popłynie: zostaje na brzegu.
    if (swimming && state.carrying && layDown(turn, { itemId: state.carrying, site: state.site, x: state.position?.x ?? 0, y: 0, z: state.position?.z ?? 0 })) { turn.state.carrying = null; if (!isHeldBird(state.carrying)) turn.events.push({ type: "putDown", itemId: state.carrying }); }
    turn.state.tunnel = swimming && state.site !== null ? { breath: DIVE.lungs, under: false } : null;
    if (!swimming || state.light <= 0) return;
    turn.state.light = 0;
    turn.events.push({ type: "torchSoaked" });
  });
}

/** Czas mijający podczas pływania wpław. Kto opadnie z sił, ten zaczyna tonąć. */
export function paddle(state: GameState, minutes: number, moving: boolean): TurnResult {
  return takeTurn(state, { minutes, effort: moving ? "paddle" : "swim", underwater: true }, (turn) => {
    if (!state.swimming) return "notHere";
    if (state.site === null && weathers[turn.state.weather].moveDamage > 0) changeStat(turn, "stamina", STAMINA.perMinute.paddle * minutes * (PADDLE.storm - 1));
    if (isHeavy(state)) changeStat(turn, "stamina", STAMINA.perMinute.paddle * minutes * PADDLE.armour);
    if (turn.state.stamina <= 0) damage(turn, PADDLE.drowning * minutes, "worn");
  });
}

/** Zejście do jaskini albo ruin na tym heksie. To zwykły krok przez drzwi, więc nic nie kosztuje, a światło bierze się do ręki samo. */
export function enterSite(state: GameState, site: number): TurnResult {
  return takeTurn(state, {}, (turn) => {
    if (state.sailing !== null || state.site !== null || sites[site]?.zone !== state.zone) return "notHere";
    turn.state.site = site;
    turn.events.push({ type: "siteEntered", site });
    // Do ciemnego wnętrza gracz sam bierze światło. Potem może je zamienić na broń.
    const light = hasLight(state) ? undefined : canHold(state, "torch") ? "torch" as const : undefined;
    if (light) setHand(turn.state, "left", light);
    burnLight(turn, 0);
    lightInDark(turn);
    if (!hasLight(turn.state) && turn.state.offhand !== "torch") turn.events.push({ type: "lightOut" });
  });
}

export function leaveSite(state: GameState): TurnResult {
  return takeTurn(state, {}, (turn) => {
    if (state.site === null) return "notHere";
    turn.state.site = null;
    turn.events.push({ type: "siteLeft", site: state.site });
  });
}

/** Gracz przeszedł na inny heks. Mapa jest ciągła, więc to tylko odnotowanie, gdzie jest. */
export function enterZone(state: GameState, to: number): TurnResult {
  return takeTurn(state, { underwater: true }, (turn) => {
    const from = state.zone;
    if (state.site !== null) return "insideSite";
    if (state.sailing !== null) return "atSea";
    if (!zones[to] || to === from) return "notHere";
    turn.state.zone = to;
    turn.state.discovered[to] = true;
    turn.state.stats.distanceTraveled++;
    turn.events.push({ type: "moved", from, to, firstVisit: !state.discovered[to] });
  });
}

/** Rzecz na mapie: jej numer w heksie i sam heks, gdy to inny niż ten, na którym stoi gracz. */
interface Thing<Kind> { id: number; kind: Kind; zone?: number; /** Gdzie leży. Potrzebne tylko ciężkim rzeczom, które zostają na ziemi. */ at?: Spot; /** Gdzie spada kolejna rzecz ze ściętego drzewa albo rozbitego głazu. Liczy to świat. */ lands?: (itemId: ItemId, index: number) => { x: number; y: number; z: number; turn?: number }; /** Numery kokosów, które spadają razem z palmą. */ nuts?: readonly number[]; /** Numery grzybów na pniu: spadają ze ściętym drzewem i już nie odrastają. */ fungi?: readonly number[] }
const keyOf = (state: GameState, { zone }: Thing<unknown>) => (state.site !== null ? placeKey(state) : zone ?? placeKey(state));

const lacks: Partial<Record<ItemId, Rejection>> = { axe: "needsAxe", knife: "needsKnife", shovel: "needsShovel", pickaxe: "needsPickaxe", wrench: "needsWrench", pliers: "needsPliers", spear: "needsSpear", pot: "needsPot" };
const awayFrom: Partial<Record<BuildingId, Rejection>> = { campfire: "needsCampfire", fireRing: "needsRing", spit: "needsSpit", workshop: "needsWorkshop", loom: "needsLoom", decorticator: "needsDecorticator", tailor: "needsTailor", kiln: "needsKiln", kitchen: "needsKitchen", dryer: "needsDryer", tripod: "needsTripod", oven: "needsOven", composter: "needsComposter", forge: "needsForge", waterHole: "needsWaterHole", dugWell: "needsDugWell" };

/** W znalezionych butlach jest różnie: jedna na kilka jest pełna, a w reszcie ktoś już oddychał. */
function partlyUsed(turn: TurnResult, found: readonly GameState["inventory"][number][]): void {
  for (const tank of tanksIn(found)) if (!chance(turn, DIVE.found.full)) tank.wear = 100 - randomInt(turn, ...DIVE.found.left);
}
/** Po zerwanym albo połamanym krzaku: nowy zacznie rosnąć gdzie indziej. */
function sowBush(turn: TurnResult, zone: number, id: number, kind: Roamer, days: number): void {
  const { state } = turn, full = state.day + days;
  state.sprouts = state.sprouts.filter((one) => one.zone !== zone || one.id !== id);
  state.regrowing.push({ zone, id, day: Math.max(state.day + 1, full - randomInt(turn, ...BUSHES.shows)), kind, full });
}
/** Zabiera jedną rzecz z mapy. Przy nieudanej próbie albo pełnym ekwipunku rzecz zostaje na miejscu. */
export function gather(state: GameState, node: Thing<NodeKind>, feet?: Feet): TurnResult {
  const { work, effort, gives, min, max, chance: percent, regrowDays, roams, needs, spills, extra, all, seeds, leaves, box, liquid, key: lock, hint, page, heart } = gatherNodes[node.kind];
  return takeTurn(state, { work, effort, underwater: true }, (turn) => {
    const key = keyOf(state, node), taken = turn.state.gathered[key] ?? [];
    if (taken.includes(node.id)) return "alreadyGathered";
    if (state.swimming && !state.dive) return "swimming";
    if (state.sailing !== null && !state.dive) return "atSea";
    if (state.site !== null && !hasLight(state)) return "tooDark";
    if (state.carrying) return "handsFull";
    if (node.kind === "rubberTree") return tapTree(turn, node.zone ?? state.zone, node.id);
    if (isYoung(state, key, node.id)) {
      turn.state.gathered[key] = [...taken, node.id];
      sowBush(turn, key, node.id, node.kind as Roamer, regrowDays!);
      return void turn.events.push({ type: "sproutBroken" });
    }
    // Narzędzie działa tylko trzymane w ręce. Ropę da się nabrać do glinianego naczynia albo wiadra.
    const usables = toolsFor(node.kind), tool = usables.find((id) => isHeld(state, id));
    if (usables.length && !tool) return toTake(state, node.kind) ? "toolNotHeld" : lacks[needs!] ?? "missingTools";
    const helpers = (Object.keys(items) as ItemId[]).filter((id) => countItem(state, id) > 0 && (items[id].gatherBonus?.quantity?.[node.kind] || (percent !== undefined && items[id].gatherBonus?.chance?.[gives[0]!])));
    const tools = helpers.map((id) => items[id].gatherBonus);
    for (const id of tool ? [tool, ...helpers.filter((one) => one !== tool)] : helpers) useTool(turn, id === "shellBlade" ? "knife" : id, items[id].wear?.gather ?? 0);
    if (percent !== undefined) {
      const extra = tools.reduce((sum, tool) => sum + (tool?.chance?.[gives[0]!] ?? 0), 0);
      if (!chance(turn, percent + extra)) return void turn.events.push({ type: "nothingFound" });
    }
    if (leaves) {
      turn.state.stores.push({ kind: leaves, items: [], ...placeFor(state, node.at) });
      turn.state.gathered[key] = [...taken, node.id];
      return void turn.events.push({ type: "girderFreed" });
    }
    if (lock !== undefined) {
      turn.state.gathered[key] = [...taken, node.id];
      return takeKey(turn, lock);
    }
    if (hint) {
      turn.state.gathered[key] = [...taken, node.id];
      return takeHint(turn);
    }
    if (page) {
      turn.state.gathered[key] = [...taken, node.id];
      return takePage(turn, node.kind, node.zone ?? state.zone);
    }
    if (heart) {
      const locked = safeProblem(state);
      if (locked) return locked;
      turn.state.gathered[key] = [...taken, node.id];
      return takeHeart(turn);
    }
    if (box && node.at && state.site === null && !state.dive) {
      // Nic nie przechodzi samo do plecaka: gracz wybiera w oknie skrzyni, co zabiera.
      const inside: GameState["inventory"] = [], loot: [ItemId, number][] = liquid ? [[liquid.id, randomInt(turn, liquid.min, liquid.max)]] : all ? gives.map((id): [ItemId, number] => [id, 1]) : [[gives[randomInt(turn, 0, gives.length - 1)]!, randomInt(turn, min, max)] as [ItemId, number]];
      if (loot.some(([id]) => id === "bottle")) loot.push(["water", BOTTLED]);
      if (extra) loot.push([extra.id, randomInt(turn, extra.min, extra.max)]);
      for (const [id, quantity] of loot) if (quantity > 0) put(inside, id, quantity);
      partlyUsed(turn, inside);
      const washed = tideOf(state, node.zone ?? state.zone, node.id);
      turn.state.stores.push({ kind: box, items: inside, ...placeFor(state, node.at), ...(washed > 0 && { washed }) });
      turn.state.gathered[key] = [...taken, node.id];
      return void turn.events.push({ type: "boxOpened", kind: box });
    }
    if (all) {
      // Wszystko albo nic: gdy nie ma miejsca na całość, skrzynka czeka.
      for (const id of gives) if (!addItem(turn, id, 1)) return "inventoryFull";
      turn.state.gathered[key] = [...taken, node.id];
      if (regrowDays !== undefined) turn.state.regrowing.push({ zone: key, id: node.id, day: turn.state.day + regrowDays });
      turn.events.push(...gives.map((itemId) => ({ type: "itemFound" as const, itemId, quantity: 1 })));
      if (seeds) for (const id of gives) dropSeeds(turn, id, 1, feet);
      return;
    }
    const itemId = gives[randomInt(turn, 0, gives.length - 1)]!;
    const bonus = tools.reduce((sum, tool) => sum + (tool?.quantity?.[node.kind] ?? 0), 0);
    // Na wspólnej wyspie owoce i ryby odrastają szybciej i jest ich więcej naraz. Ułamek to szansa na jeszcze jeden.
    const share = regrowDays !== undefined && items[itemId].category === "food" ? Math.sqrt(shareOf(state)) : 1, plain = randomInt(turn, min, max), more = plain * (share - 1);
    const quantity = plain + bonus + (more > 0 ? Math.floor(more) + (chance(turn, (more % 1) * 100) ? 1 : 0) : 0), returns = regrowDays && Math.max(1, Math.round(regrowDays / share));
    if (spills) {
      const spot = (id: ItemId, index: number) => {
        const { x, y, z, turn: way } = node.lands?.(id, index) ?? { x: state.position?.x ?? 0, y: 0, z: state.position?.z ?? 0 };
        return { site: state.site, x, y, z, ...(way !== undefined && { turn: way }) };
      };
      const more = extra ? randomInt(turn, extra.min, extra.max) : 0, nuts = node.nuts ?? [], fungi = node.fungi ?? [], caps = fungi.filter((id) => !taken.includes(id));
      // Odłamki i kokosy leżą osobno, a liście i gałęzie na jednym stosie.
      for (let i = 0; i < quantity; i++) if (!layDown(turn, { itemId, ...spot(itemId, i) }, true)) return "tooMuchLying";
      if (extra && more > 0 && !layDown(turn, { itemId: extra.id, quantity: more, ...spot(extra.id, 0) }, true)) return "tooMuchLying";
      for (let i = 0; i < nuts.length; i++) if (!layDown(turn, { itemId: "coconut", ...spot("coconut", i) }, true)) return "tooMuchLying";
      for (let i = 0; i < caps.length; i++) if (!layDown(turn, { itemId: "reishi", ...spot("reishi", i) }, true)) return "tooMuchLying";
      turn.state.gathered[key] = [...taken, node.id, ...nuts.filter((id) => !taken.includes(id)), ...caps];
      if (fungi.length) turn.state.regrowing = turn.state.regrowing.filter((one) => one.zone !== key || !fungi.includes(one.id));
      return void turn.events.push({ type: "spilled", from: node.kind, items: { [itemId]: quantity, ...(extra && more > 0 && { [extra.id]: more }), ...(nuts.length > 0 && { coconut: nuts.length }), ...(caps.length > 0 && { reishi: caps.length }) } });
    }
    const carried = tanksIn(turn.state.inventory).length;
    if (!addItem(turn, itemId, quantity)) return "inventoryFull";
    if (extra) {
      const more = Math.min(randomInt(turn, extra.min, extra.max), bagRoom(turn.state, extra.id));
      if (more > 0 && addItem(turn, extra.id, more)) turn.events.push({ type: "itemFound", itemId: extra.id, quantity: more });
    }
    partlyUsed(turn, tanksIn(turn.state.inventory).slice(carried));
    if (itemId === "bottle" && bagRoom(turn.state, "water") >= BOTTLED && addItem(turn, "water", BOTTLED)) turn.events.push({ type: "itemFound", itemId: "water", quantity: BOTTLED });
    turn.state.gathered[key] = [...taken, node.id];
    if (isBush(node.kind)) sowBush(turn, key, node.id, node.kind, returns!);
    else if (roams) {
      turn.state.sprouts = turn.state.sprouts.filter((one) => one.zone !== key || one.id !== node.id);
      turn.state.regrowing.push({ zone: key, id: node.id, day: turn.state.day + (isAgaveSpot(node.id) ? randomInt(turn, ...AGAVE.back) : regrowDays! + randomInt(turn, 0, SPROUTS.late)), kind: node.kind as Roamer });
    } else if (regrowDays !== undefined) turn.state.regrowing.push({ zone: key, id: node.id, day: turn.state.day + returns! });
    turn.events.push({ type: "itemFound", itemId, quantity, ...(returns !== undefined && { regrowDays: returns }), ...(roams && { roams }) });
    const [few, many] = node.kind === "bambooClump" ? SEEDS.bamboo : SEEDS.wild;
    if (seeds) dropSeeds(turn, itemId, randomInt(turn, few, many), feet);
  });
}

/** Napełnia puste naczynia i zwraca, ile porcji weszło. Każda słodka woda jest taka sama: z jeziora, ze studni i z deszczu. */
export function fillPots(turn: TurnResult, limit = Infinity): number {
  const { state } = turn, filled = Math.min(limit, waterRoom(state), bagRoom(state, "water"));
  if (filled <= 0 || !addItem(turn, "water", filled)) return 0;
  turn.events.push({ type: "itemFound", itemId: "water", quantity: filled });
  return filled;
}

/** Nalewa wody do naczynia trzymanego w ręce i zwraca, ile porcji weszło. */
export function fillHeld(turn: TurnResult, limit = Infinity): number {
  const { state } = turn, held = vesselToFill(state);
  if (!held) return 0;
  const before = fillings(state.inventory), own = before.find(({ id }) => id === held)!, amount = Math.min(limit, roomLeft(state, held), bagRoom(state, "water"));
  if (amount <= 0) return 0;
  // Woda rozlewa się po naczyniach w kolejności z plecaka, więc układamy je tak, żeby nowa trafiła do tego z ręki, a reszta została, gdzie była.
  const full = (id: ItemId) => before.some((one) => one.id === id && one.inside.water > 0 && one.empty === 0), wet = (id: ItemId) => before.some((one) => one.id === id && one.inside.water > 0);
  const ordered = (rank: (id: ItemId) => number) => [...state.inventory].sort((a, b) => rank(a.id) - rank(b.id));
  const better = ordered((id) => (vessels[id] === undefined ? 4 : id === held ? 1 : full(id) ? 0 : wet(id) ? 2 : 3));
  const poured = fillings([...better, { id: "water", quantity: amount }]).find(({ id }) => id === held)!;
  state.inventory = poured.inside.water === own.inside.water + amount ? better : ordered((id) => (vessels[id] === undefined ? 3 : id !== held && wet(id) ? 0 : id === held ? 1 : 2));
  return fillPots(turn, amount);
}
/** Czemu nie da się teraz łapać deszczówki, albo null. Deszcz musi padać prosto na postać, a w ręce być skorupa po kokosie z pustym miejscem. */
function noCup(state: GameState) {
  if (state.site !== null || state.sailing !== null || state.swimming || state.dive || houseCover(state) !== null) return "notHere";
  if (!isWet(state.weather)) return "noRain";
  return vesselToFill(state) === "coconutCup" ? null : "needsEmptyVessel";
}
export const canCatchRain = (state: GameState) => !noCup(state);
/** Deszcz napełnia jedną skorupę po kokosie jedną porcją. */
export function catchRain(state: GameState): TurnResult {
  return takeTurn(state, { work: WORK.drink }, (turn) => {
    const reason = noCup(state);
    if (reason) return reason;
    fillHeld(turn, 1);
  });
}

/** Picie prosto ze zbiornika. `spring` to źródło rzeki, którego miejsce zna świat. */
export function drink(state: GameState, spring = false): TurnResult {
  return takeTurn(state, { work: WORK.drink }, (turn) => {
    if (state.sailing !== null || state.site !== null || !(spring || hasFreshWater(state.zone))) return "noFreshWater";
    if (!spring && isMurky(state.zone)) return "dirtyWater";
    turn.events.push({ type: "drank", thirst: changeStat(turn, "thirst", DRINK_THIRST) });
    fillHeld(turn);
  });
}

/** Nabiera surowej wody z bagna albo z rzeki (`river`) do pustych naczyń, najpierw do tego w ręce. Do naczyń z wodą pitną nie leje, żeby jej nie zepsuć. Czy gracz stoi przy rozlewisku, pilnuje świat. */
export function scoopBog(state: GameState, river = false): TurnResult {
  return takeTurn(state, { work: WORK.drink }, (turn) => {
    if (state.sailing !== null || state.site !== null || !(river || isMurky(state.zone))) return "notHere";
    const held = vesselToFill(state, "dirtyWater"), { inventory } = turn.state;
    if (!held) return emptyVessel(state, "dirtyWater") ? "toolNotHeld" : "needsEmptyVessel";
    const quantity = Math.min(roomLeft(state, held, "dirtyWater"), waterRoom(state, "dirtyWater"), bagRoom(state, "dirtyWater"));
    const slot = pieceOf(inventory, held, true);
    if (slot) slot.foul = Math.min(slot.quantity, (slot.foul ?? 0) + 1);
    if (quantity <= 0 || !addItem(turn, "dirtyWater", quantity)) return "needsEmptyVessel";
    turn.events.push({ type: "itemFound", itemId: "dirtyWater", quantity });
  });
}

/** Przepuszcza przez filtr całą brudną wodę niesioną w naczyniach. Zostaje w nich woda pitna. */
export function filterWater(state: GameState, index: number): TurnResult {
  return takeTurn(state, { work: WORK.drink }, (turn) => {
    const filter = turn.state.buildings[index], { inventory } = turn.state;
    if (state.sailing !== null || state.site !== null || filter?.id !== "waterFilter" || !isNear(state, filter)) return "notHere";
    const quantity = takeFrom(inventory, "dirtyWater", countIn(inventory, "dirtyWater"));
    if (quantity <= 0) return "needsDirtyWater";
    put(inventory, "water", quantity);
    turn.events.push({ type: "itemFound", itemId: "water", quantity });
  });
}

/** Nabiera wodę pitną ze zbieracza deszczówki, ile się zmieści. */
export function drawWater(state: GameState, index: number): TurnResult {
  return takeTurn(state, { work: WORK.drink }, (turn) => {
    const collector = turn.state.buildings[index];
    if (state.sailing !== null || state.site !== null || collector?.id !== "collector" || !isNear(state, collector)) return "notHere";
    if (!collector.water) return "collectorEmpty";
    // Napełnia się naczynie z ręki, a bez niego tylko pije.
    if (!vesselToFill(state)) {
      collector.water--;
      return void turn.events.push({ type: "drank", thirst: changeStat(turn, "thirst", items.water.restores!.thirst!) });
    }
    const quantity = fillHeld(turn, collector.water);
    if (quantity <= 0) return "inventoryFull";
    collector.water -= quantity;
  });
}

/** Gracz nadepnął na węża albo pułapkę. Każda rani tylko raz. */
export function stepOn(state: GameState, hazard: Thing<HazardKind>): TurnResult {
  const { id, kind } = hazard;
  return takeTurn(state, { underwater: true }, (turn) => {
    if (state.sailing !== null && !state.dive) return "atSea";
    const key = keyOf(state, hazard), taken = state.gathered[key] ?? [];
    if (taken.includes(id)) return "alreadyGathered";
    turn.state.gathered[key] = [...taken, id];
    // Zwierzęta biją mocniej, a pułapki i miny jak dawniej.
    damage(turn, Math.round(randomInt(turn, hazards[kind].minDamage, hazards[kind].maxDamage) * (kind === "shark" || kind === "barracuda" || kind === "moray" ? fury(state) : 1)), kind);
  });
}

/** Ławica piranii dosięgła gracza brodzącego w rzece. */
export function nibble(state: GameState): TurnResult {
  return takeTurn(state, {}, (turn) => {
    if (state.sailing !== null || state.site !== null) return "notHere";
    damage(turn, Math.round(randomInt(turn, PIRANHA.minDamage, PIRANHA.maxDamage) * fury(state)), "piranha");
  });
}

/** Zjada lub wypija jedną sztukę. */
/** Czym gracz rozbije kokosa: tym, co ma w plecaku albo w skrzyni obok. */
export const openerOf = (state: GameState): ItemId | null => { const id = openers.find((one) => hasTool(state, one)); return id ? standIn(state, id) : null; };
export function consume(state: GameState, itemId: ItemId, apart?: number): TurnResult {
  return takeTurn(state, {}, (turn) => {
    const { restores } = items[itemId];
    if (!restores) return "notFood";
    if (needsOpening(itemId) && countItem(turn.state, itemId) > 0 && !openerOf(turn.state)) return "needsOpener";
    if (!removeItem(turn, itemId, 1, apartIn(turn.state.inventory, itemId, apart))) return "missingItem";
    changeStat(turn, "hunger", restores.hunger ?? 0);
    changeStat(turn, "thirst", restores.thirst ?? 0);
    changeStat(turn, "health", restores.health ?? 0);
    changeStat(turn, "stamina", restores.stamina ?? 0);
    if (items[itemId].boost) turn.state.coffee = Math.max(turn.state.coffee ?? 0, items[itemId].boost);
    cure(turn, items[itemId].cures ?? []);
    if (items[itemId].poisons) fallIll(turn, "poison");
    if (items[itemId].hearty) turn.state.hearty = Math.max(turn.state.hearty ?? 0, items[itemId].hearty);
    // Skorupa zostaje jako kubek, o ile jest na nią miejsce.
    const husk = husks[itemId];
    if (husk && countItem(turn.state, husk) < CUPS) addItem(turn, husk, 1);
    turn.state.stats.foodEaten++;
    turn.events.push({ type: "consumed", itemId });
  });
}

/** Wyrzuca na ziemię tyle sztuk, ile chce gracz (bez `amount` wszystkie), a z narzędzi zawsze jedno. Miejsce podaje świat, a bez niego rzecz ląduje pod nogami. W wodzie opada na dno i tam leży, a przepada tylko wtedy, gdy świat nie zna dna. */
export function drop(state: GameState, itemId: ItemId, at?: { x: number; y: number; z: number }, amount = Infinity, wet: Wet = false, which: { apart?: number; index?: number } = {}): TurnResult {
  return takeTurn(state, { underwater: true }, (turn) => {
    const { inventory } = turn.state, only = apartIn(inventory, itemId, which.apart) ?? (which.index !== undefined && inventory[which.index]?.id === itemId ? inventory[which.index] : undefined);
    const quantity = items[itemId].stack > 1 ? Math.min(only ? only.quantity : countItem(state, itemId), Math.max(1, Math.floor(amount))) : 1;
    if (countItem(state, itemId) > 0 && !keepsBackpack(state, itemId)) return "backpackInUse";
    if (itemId === "airTank" && !only) sortTanks(inventory, "empty");
    const { wear, make } = only ?? (itemId === "airTank" ? inventory.find(({ id }) => id === itemId) : pieceOf(inventory, itemId, false)) ?? {}, old = oldAmong(only ? [only] : inventory, itemId, quantity);
    const filled = waterAlong(turn.state.inventory, itemId, quantity, wet), some = portions(filled) > 0;
    if (quantity === 0 || !removeItem(turn, itemId, quantity, only ?? (items[itemId].stack === 1 && itemId !== "airTank" ? pieceOf(inventory, itemId, false) : undefined))) return "missingItem";
    // Woda bez naczynia się wylewa, a naczynie kładzie się razem z nią.
    if (waters.includes(itemId)) return void turn.events.push({ type: "itemDropped", itemId, quantity, poured: true });
    const lost = !at && (state.sailing !== null || state.swimming || state.dive !== null || !state.position);
    if (!lost && !layDown(turn, { itemId, site: state.site, x: at?.x ?? state.position!.x, y: at?.y ?? 0, z: at?.z ?? state.position!.z, quantity, ...(old > 0 && { old }), ...(some && { filled }), ...(wear !== undefined && { wear }), ...(make && { make }) })) return "tooMuchLying";
    // Woda zostaje w swoim naczyniu, więc na ziemi leży jedna rzecz.
    pourAlong(turn.state.inventory, filled, () => true);
    turn.events.push({ type: "itemDropped", itemId, quantity, ...(some && { filled }), ...(lost && { lost }), ...(state.site === null && at !== undefined && at.y < -0.5 && { sunk: true }) });
  });
}

/** Miejsce na budowlę: podane przez świat, a bez niego tam, gdzie stoi gracz. */
export type Spot = Omit<Place, "zone">;
export const placeFor = (state: GameState, spot?: Spot): Place => ({ zone: state.zone, turn: 0, x: state.position?.x ?? 0, z: state.position?.z ?? 0, ...spot });

/** Robi rzecz razem z brakującymi półproduktami. `times` to liczba powtórzeń, tylko dla materiałów. */
export function craft(state: GameState, recipeId: RecipeId, spot?: Spot, times = 1, set?: number, feet?: Feet): TurnResult {
  const plan = planCraft(state, recipeId, times, set);
  return takeTurn(state, { work: plan.work, effort: recipes[recipeId].dig ? "hard" : "light" }, (turn) => {
    if (!knows(state, recipeId)) return "unknownRecipe";
    const { station, result, count = 1, wear: spare, fire, upgrades } = recipes[recipeId];
    if (result.kind !== "item" && state.sailing !== null) return "atSea";
    if (result.kind !== "item" && state.site !== null) return "insideSite";
    if (result.kind !== "item" && isTribal(state.zone)) return "tribalLand";
    if (result.kind === "building" && state.buildings.filter((one) => one.id === result.id && isNear(state, one)).length >= (buildings[result.id].many ?? 1)) return "alreadyBuilt";
    const base = upgradeBase(state, recipeId);
    if (upgrades && base < 0) return awayFrom[upgrades] ?? "notHere";
    // Długość i wysokość mostu zna tylko świat, a bez nich most nie łączyłby brzegów.
    if (result.kind === "building" && onRiver(result.id) && !(spot && "deck" in spot && ("span" in spot || !isCrossing(result.id)))) return "notHere";
    if (station && !atStation(state, station)) return isFurnace(station) && state.buildings.some((one) => one.id === station && one.cold && isNear(state, one)) ? "furnaceCold" : awayFrom[station] ?? "needsWorkshop";
    if (!Number.isInteger(times) || times < 1 || times > (inBulk(recipeId) ? AT_ONCE : 1)) return "missingMaterials";
    if (plan.tools.length > 0) return "missingTools";
    if (plan.steps.some(({ id }) => recipes[id].sea) && !isCoastal(state.zone)) return "needsSeaWater";
    if (needsList(plan.missing).length > 0) return "missingMaterials";
    if (result.kind === "building" && result.id === "waterHole" && !upgrades && crowdsWell(state.buildings, placeFor(state, spot))) return "nearWell";
    const no = payFor(turn, plan, feet);
    if (no) return no;
    if (result.kind === "building" && upgrades) {
      // Dobudowuje się do tego, co już stoi, więc ogień może się dalej palić.
      const one = turn.state.buildings[base]!;
      one.id = result.id;
      delete one.added;
      // Pogłębiona studnia od razu ma więcej wody.
      if (isWell(result.id)) one.water = Math.max(one.water ?? 0, WELLS[result.id].start);
      turn.events.push({ type: "buildingBuilt", buildingId: result.id, zone: state.zone });
    } else if (result.kind === "building") {
      turn.state.buildings.push({ id: result.id, ...placeFor(state, spot), ...(fire && { cold: true as const, fuel: isFurnace(result.id) ? 0 : HEARTH.start }), ...(result.id === "kitchen" && { pot: { inside: [] } }), ...(isWell(result.id) && { water: WELLS[result.id].start }), ...(isTrap(result.id) && { trap: { left: traps[result.id].uses } }) });
      // Wkopany odcinek znika ze znacznika narysowanego na ziemi.
      if (state.fencePlan && isFence(result.id)) { const at = turn.state.buildings.at(-1)!; turn.state.fencePlan = state.fencePlan.filter((one) => Math.hypot(one.x - at.x, one.z - at.z) > 0.6); }
      turn.events.push({ type: "buildingBuilt", buildingId: result.id, zone: state.zone });
    } else if (result.kind === "store") {
      turn.state.stores.push({ kind: result.id, items: [], ...placeFor(state, spot) });
      turn.events.push({ type: "storeBuilt", kind: result.id });
    } else {
      if (!handOver(turn, result.id, count * times, feet, spare)) return "inventoryFull";
      if (result.id === "water" && spills(state, turn.state)) return "needsVessel";
      const make = makeOf(result.id, spare);
      turn.events.push({ type: "itemCrafted", itemId: result.id, ...(make && { make }), quantity: count * times });
    }
    turn.state.stats.itemsCrafted++;
  });
}
