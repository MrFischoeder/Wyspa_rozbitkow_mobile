import { growAgave } from "./agave";
import { isStormProof } from "./armour";
import { clogGutters } from "./gutters";
import { ageHides, dryHides, rotCarcasses } from "./rot";
import { CELLAR, CLOCK, COLLECTOR } from "./data/balance";
import { animals, nightAnimals, PROTECTION, type AnimalId } from "./data/animals";
import { items, type ItemId } from "./data/items";
import { insideKey } from "./data/sites";
import { isWet, weathers } from "./data/weather";
import { zoneAt } from "./data/zones";
import { isStuck } from "./cooking";
import { shieldOf } from "./hands";
import { armor, chance, changeStat, countItem, damage, hasLight, hasNearby, houseCover, isNight, isSheltered, put, randomInt, softened, useTool, type TurnResult } from "./effects";
import { stirVolcano } from "./eruption";
import { growGarden } from "./growth";
import { farmMorning } from "./herd";
import type { GameState, InventorySlot } from "./state";
import { stirRaid } from "./raid";
import { REMAINS } from "./remains";
import { springTraps } from "./trapping";
import { washAway } from "./crates";
import { buryRocks, dropFinds, fillIsle, FINDS, isBrewing, planStorm, SPROUTS } from "./tides";
import { nextChange, plannedAt, sinceDawn, skyPlan } from "./weather";

// To, co przychodzi z porą doby: zwierzęta w nocy i nowy dzień o świcie.

const DAY = 24 * 60;
const NIGHT_LENGTH = DAY - CLOCK.dusk + CLOCK.dawn;
/** Ile z podanych minut wypada w nocy. */
export function nightMinutes(state: GameState, minutes: number): number {
  const from = sinceDawn(state.minute), to = from + minutes, dusk = DAY - NIGHT_LENGTH;
  return Math.max(0, Math.min(to, DAY) - Math.max(from, dusk)) + Math.max(0, to - DAY - dusk);
}
export const untilDawn = (state: GameState) => DAY - sinceDawn(state.minute);

export interface NightRisk {
  animal: AnimalId;
  /** Na wodzie zwierzęta nie zagrażają. */
  atSea: boolean;
  /** Szansa ataku w procentach przez całą noc, z uwzględnieniem obozu. */
  chance: number;
  shelter: boolean;
  campfire: boolean;
  /** Broń, która osłabi atak: śpiący sięga po najlepszą, jaką ma. */
  weapon: ItemId | null;
  /** Gracz jest w zamkniętym domu, do którego nic nie wejdzie. */
  indoors: boolean;
  /** Dom jest zamknięty, ale ma ściany z liści. */
  frail: boolean;
}

const bestWeapon = (state: GameState): ItemId | null => state.inventory.map(({ id }) => id).filter((id) => armor(id) < 1).sort((a, b) => armor(a) - armor(b))[0] ?? null;

/** Co grozi nocą graczowi tam, gdzie teraz stoi. */
export function nightRisk(state: GameState): NightRisk {
  const animal = nightAnimals[zoneAt(state.zone).biome], shelter = isSheltered(state), cover = houseCover(state), indoors = cover === "closed", frail = cover === "frail", campfire = (["campfire", "fireRing", "spit", "tripod"] as const).some((id) => hasNearby(state, id));
  const atSea = state.sailing !== null, factor = atSea || indoors ? 0 : shelter && campfire ? 0 : frail ? PROTECTION.palmHouseChance : (shelter ? PROTECTION.shelterChance : 1) * (campfire ? PROTECTION.campfireChance : 1);
  return { animal, atSea, chance: Math.round(animals[animal].chance * factor), shelter, campfire, weapon: bestWeapon(state), indoors, frail };
}

function strike(turn: TurnResult, { animal, shelter, weapon }: NightRisk): void {
  const { minDamage, maxDamage } = animals[animal], strength = randomInt(turn, minDamage, maxDamage);
  const shield = shieldOf(turn.state), block = shield && items[shield].block;
  const amount = Math.round(strength * (shelter ? PROTECTION.shelterDamage : 1) * (weapon ? armor(weapon) : 1) * (block ?? 1));
  if (shield && block) useTool(turn, shield, items[shield].wear?.hit ?? 0);
  if (weapon) useTool(turn, weapon, items[weapon].wear?.hit ?? 0);
  turn.events.push({ type: "attacked", animal, amount: Math.min(softened(turn.state, amount, "animal"), Math.ceil(turn.state.health)) });
  damage(turn, amount, "animal");
}

/** Atak na śpiącego w ciągu tylu minut. Osobny rzut mówi, czy podeszło i odstraszył je obóz. Cała noc daje razem szansę z `nightRisk`. */
export function attackSleeper(turn: TurnResult, minutes: number): void {
  const risk = nightRisk(turn.state), part = Math.min(1, nightMinutes(turn.state, minutes) / NIGHT_LENGTH);
  if (risk.atSea || part === 0 || turn.state.bitten) return;
  const inTime = (whole: number) => 100 * (1 - (1 - whole / 100) ** part);
  if (chance(turn, inTime(risk.chance))) {
    turn.state.bitten = true;
    return strike(turn, risk);
  }
  if (chance(turn, inTime(animals[risk.animal].chance - risk.chance))) turn.events.push({ type: "attackAvoided", animal: risk.animal });
}

/** Do kogoś, kto w nocy chodzi albo pracuje pod gołym niebem, podchodzi zwierzę (`stalked`). Światło odstrasza. Czuwającego nic nie rani bez walki. */
export function attackAwake(turn: TurnResult, before: GameState, minutes: number): void {
  const dark = nightMinutes(before, minutes), { state } = turn;
  if (dark === 0 || state.sailing !== null || state.swimming || state.site !== null || state.status !== "playing") return;
  const risk = nightRisk(state), lit = hasLight(state);
  const whole = (risk.chance / 100) * (lit ? PROTECTION.lightChance : 1);
  if (whole > 0 && chance(turn, 100 * (1 - (1 - whole) ** ((dark / NIGHT_LENGTH) * PROTECTION.awakeFactor)))) turn.events.push({ type: "stalked", animal: risk.animal });
}

/**
 * Świeże jedzenie wytrzymuje jedną noc, a po drugiej się psuje. Które sztuki mają już noc za sobą, mówi `old`.
 * W chłodzie wczorajsza sztuka psuje się tylko z podaną szansą. Zwraca, ile się zepsuło.
 */
function agePile(turn: TurnResult, slot: { quantity: number; old?: number }, risk = 100): number {
  let bad = slot.old ?? 0;
  if (risk < 100) for (let i = slot.old ?? 0; i > 0; i--) if (!chance(turn, risk)) bad--;
  slot.quantity -= bad;
  slot.old = slot.quantity;
  return bad;
}
function spoilFood(turn: TurnResult): void {
  const gone = new Map<ItemId, [number, number]>();
  const age = (list: InventorySlot[], stored: 0 | 1, risk?: number) => {
    let sticks = 0;
    for (const slot of list) if (items[slot.id].spoils) { const count = gone.get(slot.id) ?? [0, 0], bad = agePile(turn, slot, risk); count[stored] += bad; gone.set(slot.id, count); if (isStuck(slot.id)) sticks += bad; }
    list.splice(0, list.length, ...list.filter(({ quantity }) => quantity > 0));
    // Psuje się samo jedzenie, a patyk zostaje.
    if (sticks) put(list, "sharpStick", sticks);
  };
  age(turn.state.inventory, 0);
  // Skrzynia nie chłodzi. W piwniczce psuje się tylko część.
  for (const { kind, items: list } of turn.state.stores) age(list, 1, kind === "cellar" ? CELLAR : undefined);
  for (const boat of turn.state.boats) for (const list of [boat.cargo, ...(boat.packs ?? []).map((pack) => pack.items)]) age(list, 1);
  for (const itemId of Object.keys(items) as ItemId[]) {
    const [carried, stored] = gone.get(itemId) ?? [0, 0];
    if (carried > 0) turn.events.push({ type: "foodSpoiled", itemId, quantity: carried });
    if (stored > 0) turn.events.push({ type: "foodSpoiled", itemId, quantity: stored, stored: true });
  }
}

/** Jedzenie leżące na ziemi psuje się tak samo. */
const rotOnGround = ({ state }: TurnResult) => {
  if (!state.dropped.some(({ itemId }) => items[itemId].spoils)) return;
  state.dropped = state.dropped.flatMap((one) => {
    if (!items[one.itemId].spoils) return [one];
    const rest = (one.quantity ?? 1) - (one.old ?? 0);
    return rest > 0 ? [{ ...one, ...(one.quantity !== undefined && { quantity: rest }), old: rest }] : [];
  });
};

/** Zebrane jedzenie wraca na mapę, gdy przyjdzie jego dzień. */
function regrow(turn: TurnResult): void {
  const { state } = turn, ready = state.regrowing.filter(({ day }) => day <= state.day);
  if (ready.length === 0) return;
  state.regrowing = state.regrowing.filter(({ day }) => day > state.day);
  // Liany i bambusy pojawiają się gdzie indziej, a miejsce po ściętych zostaje puste.
  for (const { zone, kind, full } of ready) if (kind === "agavePlant" && state.split) growAgave(state, (count) => randomInt(turn, 0, count - 1));
  else if (kind) {
    if (state.sprouts.length >= SPROUTS.ids) continue;
    // Krzaków jest dużo, więc numery wracają. Ten, który jeszcze gdzieś rośnie, zostaje zajęty.
    while (state.sprouts.some((one) => one.zone === zone && one.id === FINDS.sprouts + (state.sprouted % SPROUTS.ids))) state.sprouted++;
    const id = FINDS.sprouts + (state.sprouted++ % SPROUTS.ids);
    state.sprouts.push({ zone, id, kind, ...(full !== undefined && { full }) });
    state.gathered[zone] = (state.gathered[zone] ?? []).filter((taken) => taken !== id);
  }
  const same = ready.filter(({ kind }) => !kind);
  if (same.length === 0) return;
  for (const { zone, id } of same) state.gathered[zone] = (state.gathered[zone] ?? []).filter((taken) => taken !== id);
  turn.events.push({ type: "foodRegrown", zones: [...new Set(same.map(({ zone }) => zone))] });
}

/** Świt: koniec burzy minionej nocy, nowa pogoda, zepsute i odrośnięte jedzenie. */
function dawn(turn: TurnResult): void {
  const next = turn.state;
  next.day++;
  next.bitten = false;
  spoilFood(turn);
  rotOnGround(turn);
  rotCarcasses(turn);
  ageHides(turn);
  regrow(turn);
  fillIsle(turn);
  if (next.slain) next.slain = next.slain.filter(({ day }) => day + REMAINS.days > next.day);
  for (const [key, list] of Object.entries(next.hunted)) {
    // Nic nie wyrasta obok gracza, który siedzi w jaskini: nowe potwory czekają, aż wyjdzie.
    if ((next.site !== null && Number(key) === insideKey(next.site)) || next.occupied?.some((site) => Number(key) === insideKey(site))) continue;
    const left = list.filter(({ day }) => day > next.day);
    if (left.length) next.hunted[Number(key)] = left;
    else delete next.hunted[Number(key)];
  }
  // Plan mógł mieć burzę wczoraj, a ze starego zapisu może ona trwać do rana.
  const stormy = next.stormDay < next.day || next.weather === "storm";
  if (stormy) planStorm(turn);
  next.weather = plannedAt(next, 0);
  dropFinds(turn, stormy);
  washAway(turn);
  buryRocks(turn);
  const rainy = isWet(next.weather);
  for (const one of next.buildings) if (one.id === "collector") one.water = Math.min(COLLECTOR.holds, (one.water ?? 0) + COLLECTOR.dew);
  growGarden(next.buildings, rainy);
  if (stormy) clogGutters(turn);
  farmMorning(turn);
  dryHides(next.buildings, rainy);
  // Butle napełniają się przez noc same, bez sprężarki.
  for (const one of [...next.inventory, ...next.stores.flatMap(({ items: inside }) => inside), next.worn?.back, next.worn?.spare]) if (one?.id === "airTank") delete one.wear;
  springTraps(turn, stormy);
  const thirst = changeStat(turn, "thirst", weathers[next.weather].thirstBonus);
  turn.events.push({ type: "dayStarted", day: next.day, weather: next.weather, thirst });
  if (isBrewing(next)) turn.events.push({ type: "stormBrewing" });
}

/** Koniec jednej pogody: deszcz zostawia wodę w zbieraczach, a burza daje się we znaki temu, kto nie miał się gdzie schować. */
function passSpell(turn: TurnResult): void {
  const { state } = turn, { wet, soaks } = weathers[state.weather];
  if (wet) for (const one of state.buildings) if (one.id === "collector") one.water = Math.min(COLLECTOR.holds, (one.water ?? 0) + COLLECTOR.rain * wet);
  // Pod skałą i w ruinach burza nie grozi, a pod wodą jej nie czuć.
  if (soaks && state.site === null && !state.dive && !isSheltered(state) && countItem(state, "coat") === 0 && !isStormProof(state)) damage(turn, soaks, "storm");
}
/** Pogoda zmienia się według planu dnia, także w środku czynności. Śpiącemu nikt o tym nie mówi. */
function turnSky(turn: TurnResult, minutes: number, asleep: boolean): void {
  const { state } = turn;
  for (let left = minutes, ahead = nextChange(state), since = sinceDawn(state.minute); left >= ahead - 1e-6;) {
    passSpell(turn);
    since += ahead;
    left -= ahead;
    // Ostatnia pogoda dnia kończy się o świcie, a nową wybiera już nowy dzień.
    if (since >= DAY - 1e-6 || state.status !== "playing") return;
    const last = state.weather;
    state.weather = plannedAt(state, since + 1e-3);
    if (!asleep && last !== state.weather && state.site === null && !state.dive) turn.events.push({ type: "skyChanged", weather: state.weather, after: last });
    ahead = skyPlan(state).find(({ to }) => since + 1e-3 < to)!.to - since;
  }
}

/** Przesuwa zegar. Zmrok i świt przychodzą same, także w środku czynności. */
export function moveClock(turn: TurnResult, minutes: number, asleep = false): void {
  turnSky(turn, minutes, asleep);
  if (turn.state.status !== "playing") return;
  const { state } = turn, dark = isNight(state), left = untilDawn(state);
  // Ułamki minut się zaokrąglają, więc po świcie liczymy od równej godziny. Inaczej ten sam świt mógłby przyjść dwa razy.
  const morning = minutes >= left - 1e-6;
  state.minute = morning ? (CLOCK.dawn + Math.max(0, minutes - left)) % DAY : (state.minute + minutes) % DAY;
  if (morning) dawn(turn);
  if (!dark && isNight(state) && state.status === "playing") {
    turn.events.push({ type: "nightFell" });
    springTraps(turn);
  }
  if (state.status === "playing") stirVolcano(turn, minutes);
  if (state.status === "playing") stirRaid(turn, minutes);
}
