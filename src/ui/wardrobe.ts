import { isHeavy, placeOn, protection } from "../game/armour";
import { tanksOn } from "../game/air";
import { items, type ArmourSlot, type ItemId } from "../game/data/items";
import { packed, wornPack } from "../game/effects";
import { tells } from "../game/mode";
import type { GameState, InventorySlot } from "../game/state";
import { wearsOut } from "../game/upkeep";
import { make } from "./chips";

// Zakładka „Ubranie”, ta sama w zwykłej grze i na wspólnej wyspie: postać rozłożona na okienka, od głowy po stopy.

/** Okienka na postaci. Obie butle mają jedno okienko z plecakiem. */
type Spot = Exclude<ArmourSlot, "spare">;
const spots: Record<Spot, { name: string; takes: string }> = {
  face: { name: "Twarz", takes: "maska z rurką" }, head: { name: "Głowa", takes: "czapka, hełm" }, back: { name: "Plecy", takes: "plecak albo butle" },
  body: { name: "Tułów", takes: "kurtka albo pancerz" }, hands: { name: "Dłonie", takes: "rękawice" },
  legs: { name: "Nogi", takes: "spodnie" }, waist: { name: "Pas", takes: "pas na nóż i małe rzeczy" }, feet: { name: "Stopy", takes: "buty albo płetwy" },
};
const order: readonly Spot[] = ["face", "head", "back", "body", "hands", "legs", "waist", "feet"];
export interface Wardrobe {
  button(key: string, label: string, run: () => void): HTMLButtonElement;
  row(icon: string, title: string, text: string, side: HTMLElement[]): HTMLElement;
  /** Stan rzeczy albo powietrze w butli. */
  stateOf(slot: InventorySlot): string;
  putOn(index: number): void;
  takeOff(slot: ArmourSlot): void;
  /** Przyciski przy noszonym plecaku i plecaki leżące obok. */
  packs: { own: HTMLElement[]; near: HTMLElement[] };
  redraw(): void;
}
/** Okienko, które gracz ostatnio wybrał. */
let picked: Spot | null = null;
const spotOf = (id: ItemId): Spot | null => { const at = placeOn(id); return at === "spare" ? "back" : at; };

/** Czym różni się ta rzecz: osłona, kieszenie i na co pomaga. */
function about(state: GameState, id: ItemId): string {
  const { guard, purpose, carry } = items[id];
  if (!guard || !tells(state)) return guard ? "" : purpose ?? (carry ? `Miejsc: ${carry}.` : "");
  return [guard.blocks ? `Rany mniejsze o ${guard.blocks}%.` : "", guard.pockets ? `Kieszenie: ${guard.pockets}.` : "", guard.storm ? "Chroni przed burzą." : "", guard.snakes ? "Osłabia ukąszenia." : "", guard.heavy ? "Ciężka w wodzie." : ""].filter(Boolean).join(" ");
}

export function drawWardrobe(state: GameState, { button, row, stateOf, putOn, takeOff, packs, redraw }: Wardrobe): HTMLElement[] {
  const tanks = tanksOn(state), pack = wornPack(state);
  const inSpot = (spot: Spot): { icon: string; name: string; note: string } | null => {
    if (spot === "back") return tanks.length ? { icon: items.airTank.icon, name: tanks.length > 1 ? "Dwie butle" : items.airTank.name, note: tanks.map(stateOf).join(" i ") } : pack ? { icon: items[pack].icon, name: items[pack].name, note: `+${items[pack].carry} miejsc` } : null;
    const one = state.worn?.[spot];
    return one ? { icon: items[one.id].icon, name: items[one.id].name, note: stateOf(one) } : null;
  };
  // Każda rzecz z plecaka raz, z numerem w ekwipunku.
  const waiting = state.inventory.flatMap((slot, index) => {
    const spot = spotOf(slot.id);
    return spot ? [{ slot, index, spot }] : [];
  });
  const doll = make("div", "doll", ...order.map((spot) => {
    const { name, takes } = spots[spot], one = inSpot(spot), ready = waiting.some((item) => item.spot === spot);
    const tile = button(`spot-${spot}`, "", () => { picked = picked === spot ? null : spot; redraw(); });
    tile.className = `palm at-${spot}${one ? " full" : ""}${ready && !one ? " ready" : ""}`;
    tile.append(make("b", "", name), ...(one ? [make("span", "icon", one.icon), make("small", "", one.name), ...(one.note ? [make("em", "", one.note)] : [])] : [make("small", "", ready ? "możesz coś założyć" : takes)]));
    tile.setAttribute("aria-pressed", String(picked === spot));
    tile.setAttribute("aria-label", `${name}: ${one ? one.name : "nic"}`);
    return tile;
  }));
  const shown = (spot: Spot) => picked === null || picked === spot, title = (slot: InventorySlot) => `${items[slot.id].name}${wearsOut(slot.id) || slot.id === "airTank" ? ` · ${stateOf(slot)}` : ""}`;
  const on: HTMLElement[] = [], off: HTMLElement[] = [];
  for (const slot of ["head", "face", "body", "hands", "legs", "waist", "feet", "back", "spare"] as const) {
    const one = state.worn?.[slot];
    if (one && shown(slot === "spare" ? "back" : slot)) on.push(row(items[one.id].icon, title(one), about(state, one.id), [button(`off-${slot}`, "Zdejmij", () => takeOff(slot))]));
  }
  if (pack && shown("back")) on.push(row(items[pack].icon, items[pack].name, `Dodaje ${items[pack].carry} miejsc. Zdejmiesz go razem z rzeczami.`, packs.own));
  for (const { slot, index, spot } of waiting) if (shown(spot)) {
    off.push(row(items[slot.id].icon, title(slot), about(state, slot.id), [button(`on-${index}`, "Załóż", () => putOn(index))]));
  }
  if (shown("back")) off.push(...packs.near);
  const shield = Math.round(protection(state)), loose = packed(state).some(({ id }) => id === "airTank");
  return [
    doll,
    make("p", "lead", `${shield ? (tells(state) ? `Rany są mniejsze o ${shield}%.` : "Ubranie osłania cię przed ranami.") : "Dotknij okienka, żeby zobaczyć, co możesz tam założyć."}${isHeavy(state) ? " Blacha jest ciężka, więc zdejmij ją przed pływaniem." : ""}`),
    ...(loose && !tanks.length ? [make("p", "lead", "🧯 Butla działa dopiero na plecach. Plecak z rzeczami zostanie wtedy obok, a tobie zostaną kieszenie.")] : []),
    ...(on.length ? [make("h3", "", picked ? spots[picked].name : "Na sobie"), ...on] : []),
    ...(off.length ? [make("h3", "", "Możesz założyć"), ...off] : picked && !on.length ? [make("p", "lead", `Nie masz nic na to miejsce. Pasuje tu: ${spots[picked].takes}.`)] : []),
  ];
}
