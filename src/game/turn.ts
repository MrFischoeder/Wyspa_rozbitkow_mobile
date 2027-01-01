import { airIn, nextTank, tankAir, tanksOn, useAir } from "./air";
import { isStormProof, wears } from "./armour";
import { DIVE, JOB, LIGHT, PER_HOUR, STAMINA, HEAL, STARVING, type Effort, COFFEE } from "./data/balance";
import { isWet, weathers } from "./data/weather";
import { ail } from "./ailments";
import { burnHearths } from "./hearth";
import { attackAwake, moveClock } from "./day";
import { dropLost } from "./hands";
import { brand, sortMakes, canGrip, changeStat, countItem, damage, drain, isNight, isSheltered, removeItem, type Rejection, type TurnResult } from "./effects";
import { recipes, type RecipeId } from "./data/recipes";
import { irrigate } from "./gutters";
import { seep } from "./wells";
import { turnMills } from "./mills";
import { reachMilestones } from "./milestones";
import type { GameState } from "./state";

export * from "./effects";

/** Ile sekund na ekranie trwa praca. */
export const jobSeconds = (work: number) => Math.min(JOB.longest, work / JOB.perSecond);
/** Kopanie trwa dłużej niż najdłuższa zwykła praca. */
export const craftSeconds = (id: RecipeId, work: number) => (recipes[id].dig ? work / JOB.perSecond : jobSeconds(work));
/** Ile staminy zabiera praca. Lekka nie męczy. */
export const staminaCost = (work: number, effort: Effort) => (effort === "hard" ? Math.min(STAMINA.most, work * STAMINA.work) : 0);

/**
 * `minutes` to czas, który mija na zegarze: chodzenie, czekanie, żegluga. `work` to praca, która tylko męczy.
 * Wykonuje akcję na kopii stanu. Akcja może zwrócić powód odmowy:
 * wtedy stan zostaje bez zmian i nic nie kosztuje.
 *
 * Pod wodą i wpław wolno tylko to, co ma znacznik `underwater`.
 * Ciężkiej pracy nie da się zacząć o pustym żołądku ani bez wody, a ani ciężkiej pracy, ani ciosu bez staminy.
 */
export function takeTurn(state: GameState, { minutes = 0, work = 0, effort = "light", stamina = staminaCost(work, effort), underwater = false, lying }: { minutes?: number; work?: number; effort?: Effort; stamina?: number; underwater?: boolean; lying?: number }, action: (turn: TurnResult) => Rejection | void): TurnResult {
  const reject = (reason: Rejection): TurnResult => ({ state, events: [{ type: "actionRejected", reason }] });
  if (state.status !== "playing") return reject("gameOver");
  if (state.dive && !underwater) return reject("underwater");
  if (state.swimming && !underwater) return reject("swimming");
  if (effort === "hard" && state.hunger <= 0) return reject("tooHungry");
  if (effort === "hard" && state.thirst <= 0) return reject("tooThirsty");
  if (stamina > 0 && state.stamina < stamina) return reject("tooTired");
  const turn: TurnResult = { state: structuredClone(state), events: [] };
  passTime(turn, minutes, effort, lying);
  tire(turn, work, effort);
  changeStat(turn, "stamina", -stamina * (turn.state.coffee ? COFFEE.drain : 1));
  if (minutes > 0) burnLight(turn, minutes);
  // Głód, burza albo zwierzę mogły zakończyć grę, zanim gracz skończył.
  if (turn.state.status !== "playing") return turn;
  const reason = action(turn);
  if (reason) return reject(reason);
  // Rzecz, której gracz już nie ma, znika też z ręki.
  dropLost(turn.state);
  // Brudna woda zostaje w swoich naczyniach, także w pojemnikach i na tratwach.
  for (const list of [turn.state.inventory, ...turn.state.stores.map((box) => box.items), ...turn.state.boats.map(({ cargo }) => cargo)]) { brand(list); sortMakes(list); }
  reachMilestones(turn);
  return turn;
}

export const canHold = canGrip;

/** Światło w ręce zużywa się tylko w ciemności: we wnętrzach i nocą na lądzie. Od gasnącej pochodni od razu zapala się następna, ale pierwszą trzeba czymś zapalić (`fire.ts`). */
export function burnLight(turn: TurnResult, minutes: number): void {
  const { state } = turn, before = state.light;
  if (state.site === null && (!isNight(state) || state.sailing !== null)) return;
  if (state.offhand !== "torch" || state.swimming) return;
  if (before <= 0) return;
  state.light -= minutes;
  while (state.light <= 0 && removeItem(turn, "torch", 1)) {
    state.light += LIGHT.torch;
    turn.events.push({ type: "torchLit", left: countItem(state, "torch") });
  }
  state.light = Math.max(0, state.light);
  if (before > 0 && state.light === 0) turn.events.push({ type: "lightOut" });
  else if (before > LIGHT.low && state.light <= LIGHT.low && countItem(state, "torch") === 0) turn.events.push({ type: "lightLow", minutes: Math.ceil(state.light) });
}

/** Jak pogoda przyspiesza głód i pragnienie: ostre słońce suszy, a zimna ulewa wyziębia. Dach chroni przed jednym i drugim, a kurtka przed deszczem. */
export function climate(state: GameState): { hunger: number; thirst: number } {
  const { thirstMod, hungerMod = 1 } = weathers[state.weather], open = state.site === null && !state.dive && !isSheltered(state);
  const scorched = thirstMod > 1 && (!open || isNight(state));
  const chilled = open && countItem(state, "coat") === 0 && !isStormProof(state);
  return { hunger: chilled ? hungerMod : 1, thirst: scorched ? 1 : thirstMod };
}

/** Ile zdrowia na godzinę wraca samo przy takiej sytości i napojeniu. */
export function mends({ hunger, thirst }: Pick<GameState, "hunger" | "thirst">): number {
  const least = Math.min(hunger, thirst);
  return least > HEAL.fed.above ? HEAL.fed.perHour : least > HEAL.peckish.above ? HEAL.peckish.perHour : 0;
}

/** Zabiera sytość i napojenie za tyle minut wysiłku. */
function tire(turn: TurnResult, minutes: number, effort: Effort): void {
  if (minutes <= 0) return;
  const { state } = turn, before = { ...state }, hours = minutes / 60, rate = PER_HOUR[effort];
  const sky = climate(state);
  changeStat(turn, "hunger", -rate.hunger * hours * sky.hunger);
  changeStat(turn, "thirst", -rate.thirst * hours * sky.thirst);
  for (const stat of ["hunger", "thirst"] as const) if (before[stat] > 0 && state[stat] === 0) turn.events.push({ type: "exhausted", stat });
}

/** Upływ czasu: zegar, głód, pragnienie, stamina i to, co przynosi noc. */
export function passTime(turn: TurnResult, minutes: number, effort: Effort = "light", /** Tyle razy szybciej się zdrowieje, gdy gracz leży. */ lying = 1): void {
  if (minutes <= 0) return;
  const { state } = turn, before = { ...state }, hours = minutes / 60;
  tire(turn, minutes, effort);
  const pace = STAMINA.perMinute[effort], starved = state.hunger === 0 || state.thirst === 0;
  changeStat(turn, "stamina", pace * minutes * (pace <= 0 ? (state.coffee ? COFFEE.drain : 1) : starved ? STAMINA.starved : state.hearty ? STAMINA.hearty : 1));
  if (state.hearty) state.hearty -= minutes;
  if ((state.hearty ?? 1) <= 0) delete state.hearty;
  if (state.coffee) state.coffee -= minutes;
  if ((state.coffee ?? 1) <= 0) delete state.coffee;
  if (before.stamina > 0 && state.stamina === 0) turn.events.push({ type: "exhausted", stat: "stamina" });
  if (state.hunger === 0) drain(turn, STARVING.hunger * hours, "hunger");
  if (state.thirst === 0) drain(turn, STARVING.thirst * hours, "thirst");
  if (state.status !== "playing") return;
  // We śnie zdrowie liczy `night.ts`. Ranny albo zatruty nie zdrowieje, dopóki to nie minie.
  if (effort !== "sleep" && effort !== "sleepInShelter" && !state.ailments) changeStat(turn, "health", mends(state) * hours * lying);
  ail(turn, minutes);
  burnHearths(turn, minutes);
  seep(state.buildings, minutes, isWet(state.weather));
  if (isWet(state.weather)) for (const { crop } of state.buildings) if (crop) crop.watered = true;
  turnMills(turn, minutes);
  irrigate(state.buildings);
  if (state.dropped.some(({ burns }) => burns)) state.dropped = state.dropped.flatMap((one) => (!one.burns ? [one] : one.burns > minutes ? [{ ...one, burns: one.burns - minutes }] : []));
  if (effort !== "sleep" && effort !== "sleepInShelter") attackAwake(turn, before, minutes);
  if (turn.state.status === "playing") moveClock(turn, minutes, effort === "sleep" || effort === "sleepInShelter");
}

/** Głowa nad wodą, dokładnie tam, gdzie był nurek. */
export function comeUp({ state, events }: TurnResult): void {
  if (!state.dive) return;
  state.dive = null;
  events.push({ type: "surfaced" });
}

/** Czy da się tu oddychać: przy powierzchni zawsze, a z rurką trochę niżej. W zalanym tunelu tylko tam, gdzie nad wodą jest powietrze. */
export const canBreathe = (state: GameState) => state.tunnel ? !state.tunnel.under : state.dive !== null && (state.dive.air === true || state.dive.y >= -(wears(state, "snorkel") ? DIVE.snorkel : DIVE.surface));
/** Ile sekund powietrza zostało razem z butlami na plecach. */
export const airLeft = (state: GameState) => Math.max(0, (state.dive ?? state.tunnel)?.breath ?? 0) + state.air + tankAir(tanksOn(state));

/** Zużywa powietrze: najpierw wdech, potem butle. Gdy nie ma już nic, gracz zaczyna tonąć. */
export function breathe(turn: TurnResult, seconds: number): void {
  const { state } = turn, dive = state.dive ?? state.tunnel;
  if (!dive) return;
  if (canBreathe(state)) return void (dive.breath = Math.min(DIVE.lungs, Math.max(0, dive.breath) + seconds * DIVE.refill));
  if (state.dive && state.dive.y < -DIVE.deep) seconds *= 2;
  const before = airLeft(state), lungs = Math.min(seconds, Math.max(0, dive.breath));
  let fresh = dive.breath > 0;
  dive.breath -= lungs;
  let left = seconds - lungs;
  while (left > 0) {
    // `air` to reszta z butli otwartej w dawnym zapisie.
    if (state.air > 0) { const used = Math.min(left, state.air); state.air -= used; left -= used; continue; }
    const tank = nextTank(tanksOn(state));
    if (!tank) break;
    if (fresh) turn.events.push({ type: "tankOpened", seconds: Math.round(airIn(tank)), left: tanksOn(state).filter((one) => one !== tank && airIn(one) > 0).length });
    const used = Math.min(left, airIn(tank));
    useAir(tank, used);
    fresh = true;
    left -= used;
  }
  const after = airLeft(state);
  if (before > DIVE.low && after <= DIVE.low && after > 0) turn.events.push({ type: "airLow", seconds: Math.ceil(after) });
  dive.breath -= left;
  const missed = Math.max(0, Math.floor(-dive.breath));
  if (missed === 0) return;
  dive.breath += missed;
  damage(turn, missed * DIVE.drowning, "drowning");
}
