import { items, type ItemId } from "../game/data/items";
import { buildings, recipes, type RecipeId } from "../game/data/recipes";
import { rawOf } from "../game/cooking";
import { ownedNow as countOwned } from "../game/crafting";
import { isCold } from "../game/fire";
import { burnsFor, type Log } from "../game/hearth";
import { holdsPot, inPot, potDishes, potMinutes, type PotJob } from "../game/kettle";
import type { GameState } from "../game/state";
import { standsIn } from "../game/effects";
import { knows } from "../game/milestones";
import { createFuel } from "./fuel";
import type { Book } from "./book";
import { make } from "./chips";
import { hoursOf } from "./hud";
import { woodStrip } from "./strip";

// Okno ogniska, rusztu, trójnogu i kuchni: ogień, to, co się gotuje, i dania do zrobienia jednym przyciskiem. To samo w zwykłej grze i na wspólnej wyspie.

/** Dania z patyka. Jedzenie nabija się samo, gdy gracz zaczyna pieczenie. */
const roasts = (Object.keys(recipes) as RecipeId[]).filter((id) => rawOf(id));

export interface HearthView {
  body: HTMLElement;
  button(key: string, label: string, onClick: () => void): HTMLButtonElement;
  redraw(): void;
  feed(index: number, log: Log, count: number): void;
  light(index: number): void;
  pot(index: number, job: PotJob): void;
  book: Book;
}

export function createHearthPage({ body, button, redraw, feed, light, pot: tend, book }: HearthView) {
  const fire = createFuel({ body, button, redraw, feed, light });
  /** Danie, które gracz wybrał w księdze: jest pierwsze na liście. */
  let wish: RecipeId | null = null, bar: HTMLElement | null = null, clock: HTMLElement | null = null;
  const total = (s: GameState, index: number) => { const { pot, id } = s.buildings[index]!, dish = pot?.dish; const made = dish && (Object.keys(recipes) as RecipeId[]).find((one) => inPot(one) && recipes[one].result.id === dish.id); return potMinutes(made ?? null, id); };
  const act = (index: number, job: PotJob) => { tend(index, job); redraw(); };
  const waitText = (s: GameState, index: number) => { const one = s.buildings[index]!, left = one.pot?.left ?? 0; return isCold(one) ? "Ogień zgasł. Rozpal go, a danie dojdzie." : burnsFor(one) < left ? `Jeszcze ${hoursOf(left)}, ale drewna nie wystarczy. Dołóż do ognia.` : `Jeszcze ${hoursOf(left)}. Możesz tu poczekać albo wrócić później.`; };

  const put = (s: GameState, index: number, item: ItemId, spot: string | null) => { if (spot !== "pot") fire.put(s, index, item); };

  /** Drewno z plecaka, które można dorzucić do ognia. */
  const drawFuel = (s: GameState, index: number) => body.append(...woodStrip(s, s.buildings[index]!, button, (id, spot) => put(s, index, id, spot)));
  /** To, co się gotuje albo już czeka w garnku. */
  const drawPot = (s: GameState, index: number) => {
    const { pot } = s.buildings[index]!;
    if (!pot?.dish) return;
    const { dish } = pot, ready = !pot.left, card = make("div", ready ? "tile laid" : "tile lit", make("span", "icon", items[dish.id].icon), make("b", "", dish.count > 1 ? `× ${dish.count}` : ""), make("small", "", items[dish.id].name)), about = make("div", "about");
    if (ready) about.append(make("p", "note fine", "Gotowe! Nic się nie przypali, dopóki stoi w garnku."), button("pot-serve", "Zdejmij z ognia", () => act(index, { do: "serve" })));
    else {
      bar = make("i", "", "");
      clock = make("p", "note", waitText(s, index));
      about.append(make("div", "simmer", bar), clock);
      about.setAttribute("role", "status");
    }
    body.append(make("div", "hearth", card, about));
  };
  /** Wszystko, co da się tu przyrządzić: jeden przycisk, a gra sama nabija jedzenie na patyk albo stawia garnek i wrzuca składniki. */
  const drawDishes = (s: GameState, index: number) => {
    const { id, pot } = s.buildings[index]!, here = (one: RecipeId) => knows(s, one) && standsIn([{ id }], recipes[one].station!);
    const cooks = holdsPot(id) && !pot?.dish && (pot !== undefined || countOwned(s, "pot") > 0);
    // Pieczenie i gotowanie są na jednej liście, żeby to, co da się zrobić, zawsze było na górze.
    body.append(make("h3", "", "🍲 Co przyrządzić"), ...book.list(s, [...roasts, ...(cooks ? potDishes : [])].filter(here), wish));
    if (!holdsPot(id)) body.append(make("p", "lead", "Na samych patykach garnek się nie utrzyma. Obłóż ognisko kamieniami, a ugotujesz tu więcej."));
    else if (!cooks && !pot) body.append(make("p", "note", "Do gotowania potrzebne jest naczynie gliniane. Wypalisz je w piecu z gliny."));
    if (pot?.dish) return;
    if (pot) body.append(button("pot-take", "🏺 Zabierz garnek", () => act(index, { do: "take" })));
  };

  return {
    open(id: RecipeId | null) { wish = id; fire.close(); },
    draw(s: GameState, index: number): void {
      const one = s.buildings[index]!, { name, icon } = buildings[one.id];
      bar = clock = null;
      body.append(make("h3", "", `${icon} ${name}`));
      fire.draw(s, index);
      drawFuel(s, index);
      drawPot(s, index);
      drawDishes(s, index);
      this.tick(s, index);
    },
    tick(s: GameState, index: number): void {
      fire.tick(s, index);
      if (clock) clock.textContent = waitText(s, index);
      if (bar) bar.style.width = `${Math.round(100 * (1 - (s.buildings[index]!.pot?.left ?? 0) / Math.max(1, total(s, index))))}%`;
    },
  };
}
