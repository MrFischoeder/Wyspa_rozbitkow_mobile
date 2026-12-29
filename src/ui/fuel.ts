import { ownedNow as countOwned } from "../game/crafting";
import { items } from "../game/data/items";
import { hearthSource, isCold } from "../game/fire";
import { burnsFor, fuelIn, isLog, logs, mostLogs, pileIn, type Log } from "../game/hearth";
import type { GameState } from "../game/state";
import type { ItemId } from "../game/data/items";
import { make } from "./chips";
import { hoursOf, rejections } from "./hud";

// Ogień w oknie ogniska: co w nim leży, na ile starczy, ile drewna dorzucić i rozpalanie.

/** Po ile kawałków można dorzucić naraz. Ostatni przycisk dorzuca tyle, ile wejdzie. */
const PIECES = [1, 2, 3, 5];

export interface FuelView {
  body: HTMLElement;
  button(key: string, label: string, onClick: () => void): HTMLButtonElement;
  redraw(): void;
  feed(index: number, log: Log, count: number): void;
  light(index: number): void;
}

export function createFuel({ body, button, redraw, feed, light }: FuelView) {
  /** Drewno, o którego liczbę pyta okno. */
  let adding: Log | null = null, time: HTMLElement | null = null;
  const most = (s: GameState, index: number, log: Log) => Math.min(countOwned(s, log), mostLogs(s.buildings[index]!, log));
  const textOf = (s: GameState, index: number) => {
    const one = s.buildings[index]!, left = hoursOf(burnsFor(one));
    return !isCold(one) ? `Pali się. Drewna wystarczy na ${left}.` : fuelIn(one) <= 0 ? "Ognia nie ma. Dołóż opału i dotknij „Rozpal”." : `Drewna w środku wystarczy na ${left}.`;
  };
  return {
    close() { adding = null; },
    /** Rzecz położona na ogniu. Zwraca false, gdy to nie jest opał. */
    put(s: GameState, index: number, item: ItemId): boolean {
      if (!isLog(item)) return false;
      const count = most(s, index, item);
      if (count === 1) feed(index, item, 1); else adding = item;
      redraw();
      return true;
    },
    draw(s: GameState, index: number): void {
      const one = s.buildings[index]!, cold = isCold(one), empty = fuelIn(one) <= 0, pile = pileIn(one);
      const slot = button("fire-slot", "", () => { const log = logs.find((id) => most(s, index, id) > 0); if (log) this.put(s, index, log); });
      slot.className = cold ? "tile" : "tile lit";
      slot.dataset.drop = "fire";
      slot.setAttribute("aria-label", "Ogień: dołóż drewna");
      slot.append(make("span", "icon", cold ? "🪵" : "🔥"), make("small", "", empty ? "Miejsce na drewno" : cold ? "Trzeba rozpalić" : "Pali się"));
      time = make("p", cold ? "note" : "note fine", textOf(s, index));
      const about = make("div", "about", make("div", "needs", ...logs.filter((log) => pile[log]).map((log) => { const chip = make("span", "need ok", `${items[log].icon} ${pile[log]}`); chip.dataset.pile = log; chip.setAttribute("aria-label", `W ogniu: ${items[log].name} ${pile[log]}`); return chip; })), time);
      if (cold && (!empty || logs.some((log) => countOwned(s, log) > 0))) {
        const go = button("station-light", "🔥 Rozpal", () => light(index)), dry = hearthSource(s) !== null;
        go.disabled = !dry;
        about.append(go);
        if (!dry) about.append(make("p", "note", rejections.tooWetForFire!));
      }
      body.append(make("div", "hearth", slot, about));
      if (!adding) return;
      const log = adding, count = most(s, index, log), title = make("h3", "", `${items[log].icon} ${items[log].name}`);
      if (count < 1) { adding = null; body.append(make("p", "note", countOwned(s, log) > 0 ? "W ogniu nie ma już miejsca na drewno." : `Skończyło się: ${items[log].name.toLowerCase()}.`)); return; }
      const choice = [...PIECES.filter((n) => n < count), count];
      body.append(make("div", "pieces", title, make("p", "lead", "Ile dorzucić do ognia?"), make("div", "groups", ...choice.map((n) => {
        const one = button(`log-${log}-${n}`, n === count && count > PIECES[0]! ? `Wszystkie ${n}` : String(n), () => { adding = null; feed(index, log, n); redraw(); });
        one.setAttribute("aria-label", `Dorzuć ${n}: ${items[log].name}`);
        return one;
      }))));
    },
    /** Zmienia sam czas, bez układania okna od nowa. */
    tick(s: GameState, index: number): void { if (time) time.textContent = textOf(s, index); },
  };
}
