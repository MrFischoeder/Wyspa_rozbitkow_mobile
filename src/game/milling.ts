import { hasSails, isMill, MILL, mills, winds } from "./data/mills";
import { items, type ItemId } from "./data/items";
import { flowOf, hoursLeft, windAhead } from "./mills";
import { needsList } from "./parts";
import type { Building, GameState } from "./state";
import { countOwned, isNear, spend, stow, takeTurn, type Rejection, type TurnResult } from "./turn";

// Wiatraki: co robi przy nich gracz. Praca i wiatr są w `mills.ts`.

/** Ile surowca da się teraz dołożyć. Razem z gotowym nie może być więcej niż pełny wsad. */
export function roomForLoad(state: GameState, { id, load = 0, goods = 0 }: Building): number {
  if (!isMill(id) || !mills[id].takes) return 0;
  return Math.max(0, Math.min(mills[id].room - load - Math.ceil(goods / mills[id].each), countOwned(state, mills[id].takes)));
}
function atMill(state: GameState, index: number, work: number, act: (one: Building, turn: TurnResult) => Rejection | void): TurnResult {
  return takeTurn(state, { work }, (turn) => {
    const one = turn.state.buildings[index];
    if (state.sailing !== null || state.site !== null || !one || !isMill(one.id) || !isNear(state, one)) return "notHere";
    return act(one, turn);
  });
}
/** Zwija albo rozwija skrzydła. */
export const setSails = (state: GameState, index: number): TurnResult => atMill(state, index, MILL.sails, (one, turn) => {
  if (one.sails === "broken" || !hasSails(one.id)) return "notHere";
  if (one.sails) delete one.sails; else one.sails = "furled";
  turn.events.push({ type: "sailsSet", open: !one.sails });
});
export const unjam = (state: GameState, index: number): TurnResult => atMill(state, index, MILL.unjam, (one, turn) => {
  if (!one.jammed) return "notHere";
  delete one.jammed;
  turn.events.push({ type: "millFreed" });
});
export const mendMill = (state: GameState, index: number): TurnResult => atMill(state, index, MILL.mend, (one, turn) => {
  if (one.sails !== "broken") return "notHere";
  for (const [id, count] of needsList(MILL.needs)) if (!spend(turn, id, count)) return "missingMaterials";
  delete one.sails;
  turn.events.push({ type: "millMended" });
});
export const loadMill = (state: GameState, index: number): TurnResult => atMill(state, index, MILL.load, (one, turn) => {
  const count = roomForLoad(turn.state, one), { takes } = mills[one.id as "windQuern"];
  if (count < 1 || !spend(turn, takes as ItemId, count)) return "missingItem";
  one.load = (one.load ?? 0) + count;
  turn.events.push({ type: "millLoaded", itemId: takes as ItemId, quantity: count, ...(flowOf(state.buildings, one) && { water: true as const }) });
});
/** Zabiera tyle, ile zmieści się w plecaku. Reszta czeka w wiatraku. */
export const emptyMill = (state: GameState, index: number): TurnResult => atMill(state, index, MILL.load, (one, turn) => {
  const { gives } = mills[one.id as "windQuern"];
  if (!one.goods || !gives) return "notHere";
  const taken = stow(turn, gives, one.goods);
  if (!taken) return "inventoryFull";
  one.goods -= taken;
  if (!one.goods) delete one.goods;
  turn.events.push({ type: "itemFound", itemId: gives, quantity: taken });
});

/** Co słychać w wiatraku: siła wiatru i to, co jest w środku. Pokazuje się, gdy gracz stoi obok. */
export function millNews(state: GameState, one: Building): string {
  if (!isMill(one.id)) return "";
  const level = windAhead(state), next = windAhead(state, MILL.block), { takes, gives } = mills[one.id], flow = flowOf(state.buildings, one);
  const inside = one.id === "windPump" ? `woda ${Math.floor((one.water ?? 0) + 1e-6)}/${mills.windPump.room}` : [one.load && takes ? (flow ? `${items[takes].name.toLowerCase()} × ${one.load}, jeszcze ${hoursLeft(one, flow)} godz. pracy` : `${items[takes].name.toLowerCase()} × ${one.load}, praca na ${hoursLeft(one)} godz. dobrego wiatru`) : "", one.goods && gives ? `gotowe: ${items[gives].name.toLowerCase()} × ${one.goods}` : ""].filter(Boolean).join(", ") || "pusto";
  // Przy kole wodnym pogoda nie ma już znaczenia.
  if (flow) return `💧 ${flow > 1 ? "Rzeka spiętrzona zaporą obraca koło dwa razy szybciej" : "Rzeka obraca koło dniem i nocą"}. W środku: ${inside}.`;
  return `💨 ${winds[level].name}${next > level ? ", będzie wiać mocniej" : next < level ? ", będzie słabnąć" : ""}. W środku: ${inside}.`;
}
