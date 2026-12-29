import { items } from "../game/data/items";
import { buildings, type RecipeId } from "../game/data/recipes";
import { madeAt, ownedNow as countOwned } from "../game/crafting";
import { burnsFor, fuelIn, isLog, logs, mostLogs, pileIn, type Log } from "../game/hearth";
import { isFurnace } from "../game/effects";
import type { PotJob } from "../game/kettle";
import type { GameState } from "../game/state";
import type { Book } from "./book";
import { make } from "./chips";
import { hoursOf } from "./hud";
import { lookOf } from "./piles";
import { woodStrip } from "./strip";
import { makeOf } from "../game/data/upkeep";

// Okno pieca, kuźni i suszarni: trzy okienka (opał, materiał, gotowe) i lista rzeczy. Jedno dotknięcie na liście wkłada wszystko samo. To samo w zwykłej grze i na wspólnej wyspie.

export interface SlotView {
  body: HTMLElement;
  button(key: string, label: string, onClick: () => void): HTMLButtonElement;
  redraw(): void;
  feed(index: number, log: Log, count: number): void;
  pot(index: number, job: PotJob): void;
  book: Book;
}
/** Tyle kawałków opału dokłada jedno dotknięcie. */
const HANDFUL = 5;

export function createSlotPage({ body, button, redraw, feed, pot: tend, book }: SlotView) {
  let bar: HTMLElement | null = null, clock: HTMLElement | null = null;
  const most = (s: GameState, index: number, log: Log) => Math.min(HANDFUL, countOwned(s, log), mostLogs(s.buildings[index]!, log));
  const add = (s: GameState, index: number, log: Log | undefined) => { if (log && most(s, index, log) > 0) { feed(index, log, most(s, index, log)); redraw(); } };
  const textOf = (s: GameState, index: number) => {
    const one = s.buildings[index]!, { pot } = one, left = pot?.left ?? 0, fired = isFurnace(one.id);
    if (pot?.dish && !left) return "Gotowe!";
    if (!pot?.dish) return !fired ? "Wybierz, co ususzyć. Reszta zrobi się sama." : fuelIn(one) > 0 || logs.some((log) => countOwned(s, log) > 0) ? "Wybierz, co zrobić. Opał i materiał włożą się same." : "Brakuje opału. Nazbieraj patyków.";
    if (fired && one.cold) return "Ogień zgasł. Dołóż opału, a robota ruszy dalej.";
    return fired && burnsFor(one) < left ? `Jeszcze ${hoursOf(left)}, ale opału nie wystarczy. Dołóż go.` : `Jeszcze ${hoursOf(left)}. Możesz odejść i wrócić później.`;
  };
  const tile = (icon: string, count: number, text: string, look = "") => make("div", `tile ${look}`.trim(), make("span", "icon", icon), make("b", "", count > 1 ? String(count) : ""), make("small", "", text));

  return {
    draw(s: GameState, index: number, first: RecipeId | null): void {
      const one = s.buildings[index]!, { name, icon } = buildings[one.id], { pot } = one, dish = pot?.dish, busy = Boolean(pot?.left), row = make("div", "slots");
      body.append(make("h3", "", `${icon} ${name}`));
      if (isFurnace(one.id)) {
        const pile = pileIn(one), log = logs.find((id) => pile[id]), fuel = button("fire-slot", "", () => add(s, index, logs.find((id) => most(s, index, id) > 0)));
        fuel.className = !log ? "tile empty" : one.cold ? "tile" : "tile lit";
        fuel.dataset.drop = "fire";
        fuel.setAttribute("aria-label", "Opał: dołóż");
        fuel.append(make("span", "icon", one.cold !== true ? "🔥" : items[log ?? "stick"].icon), make("b", "", log ? String(logs.reduce((sum, id) => sum + (pile[id] ?? 0), 0)) : ""), make("small", "", log ? "Opał" : "Brak opału"));
        row.append(fuel);
      }
      const inside = (busy && pot?.inside) || [], all = inside.reduce((sum, { quantity }) => sum + quantity, 0);
      row.append(inside.length ? tile(inside.slice(0, 3).map(({ id }) => items[id].icon).join(""), all, inside.length > 1 ? "Materiały" : items[inside[0]!.id].name, inside.length > 1 ? "laid many" : "laid") : tile("📦", 0, "Materiał", "empty"), make("span", "then"));
      if (dish) {
        const look = lookOf(dish.id, makeOf(dish.id, dish.wear));
        if (busy) row.append(tile(look.icon, dish.count, look.name, "empty"));
        else {
          const take = button("slot-take", "", () => { tend(index, { do: "serve" }); redraw(); });
          take.className = "tile laid";
          take.setAttribute("aria-label", `Zabierz: ${look.name}`);
          take.append(make("span", "icon", look.icon), make("b", "", dish.count > 1 ? String(dish.count) : ""), make("small", "", look.name));
          row.append(take);
        }
      } else row.append(tile("🛠️", 0, "Gotowe", "empty"));
      bar = busy ? make("i") : null;
      clock = make("p", busy || !dish ? "note" : "note fine", textOf(s, index));
      clock.setAttribute("role", "status");
      body.append(row, ...(bar ? [make("div", "simmer", bar)] : []), clock);
      if (dish && !busy) body.append(button("pot-serve", "Zabierz", () => { tend(index, { do: "serve" }); redraw(); }));
      body.append(...woodStrip(s, one, button, (id) => { if (isLog(id)) add(s, index, id); }));
      if (!busy) body.append(make("h3", "", "🛠️ Co zrobić"), ...book.list(s, book.known(s).filter((id) => madeAt(one.id).includes(id)), first));
      this.tick(s, index);
    },
    tick(s: GameState, index: number): void {
      const { pot } = s.buildings[index]!;
      if (clock) clock.textContent = textOf(s, index);
      if (bar) bar.style.width = `${Math.round(100 * (1 - (pot?.left ?? 0) / Math.max(1, pot?.whole ?? 1)))}%`;
    },
  };
}
