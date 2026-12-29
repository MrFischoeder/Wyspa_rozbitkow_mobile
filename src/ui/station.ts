import { conditionOf, mendNeeds, mendProblem, worthMending } from "../game/upkeep";
import { lookOf } from "./piles";
import { madeAt, ownedNow as countOwned } from "../game/crafting";
import { buildings, type BuildingId, type RecipeId } from "../game/data/recipes";
import { pileIn, type Log } from "../game/hearth";
import type { PotJob } from "../game/kettle";
import { needsList } from "../game/parts";
import type { GameState } from "../game/state";
import { isFurnace, isHearth } from "../game/turn";
import { createFuel } from "./fuel";
import { createHearthPage } from "./hearthPage";
import type { Book } from "./book";
import { make, need } from "./chips";
import { woodStrip } from "./strip";

// Okno stanowiska: otwiera się przy piecu, warsztacie czy krośnie i pokazuje tylko to, co się przy nim robi. To samo w zwykłej grze i na wspólnej wyspie.

export interface StationView {
  body: HTMLElement;
  button(key: string, label: string, onClick: () => void): HTMLButtonElement;
  redraw(): void;
  /** Numer budowli, przy której stoi gracz, albo -1. */
  here(): number;
  feed(index: number, log: Log, count: number): void;
  light(index: number): void;
  /** Garnek na ogniu, tylko przy ognisku. */
  pot(index: number, job: PotJob): void;
  /** Naprawia rzecz o tym numerze w plecaku. Bez tego warsztat nie pokazuje listy do naprawy. */
  mend?(index: number): void;
  book: Book;
}
export interface Station { draw(state: GameState): void; /** `id` to receptura, która ma być pierwsza na liście. */ open(id?: RecipeId | null): void; /** Odświeża sam czas, gdy nic innego się nie zmieniło. Zwraca false, gdy okno trzeba ułożyć od nowa. */ tick(state: GameState): boolean; /** Czy gracz patrzy, jak coś się gotuje. */ watches(state: GameState): boolean }

/** Czy przy tej budowli jest co robić. */
export const isStation = (id: BuildingId): boolean => isHearth(id) || madeAt(id).length > 0;

export function createStation({ body, button, redraw, here, feed, light, pot, mend, book }: StationView): Station {
  let first: RecipeId | null = null, drawn = "";
  const view = { body, button, redraw, feed, light }, fire = createFuel(view), hearth = createHearthPage({ ...view, pot, book });
  /** Wszystko, od czego zależy wygląd okna, poza upływającym czasem. */
  const looks = (s: GameState) => { const one = s.buildings[here()]; return JSON.stringify([one && [one.id, one.cold, pileIn(one), one.pot && [one.pot.inside, one.pot.dish, !one.pot.left]], s.inventory, s.hand, s.offhand, s.stores.length]); };

  /** Zużyte narzędzia, broń i pancerze z plecaka, od najbardziej zniszczonych. */
  const drawMends = (s: GameState, mend: (index: number) => void) => {
    const worn = s.inventory.map((slot, index) => ({ slot, index })).filter(({ slot }) => worthMending(slot)).sort((a, b) => conditionOf(a.slot) - conditionOf(b.slot));
    body.append(make("h3", "", "🔧 Do naprawy"));
    if (!worn.length) return void body.append(make("p", "lead", "Nic nie wymaga naprawy. Zużyte narzędzia, broń i pancerze z plecaka pojawią się tutaj."), make("h3", "", "🛠️ Wytwarzanie"));
    for (const { slot, index } of worn) {
      const { name, icon } = lookOf(slot.id, slot.make), go = button(`mend-${index}`, "Napraw", () => mend(index));
      go.disabled = mendProblem(s, index) !== null;
      go.setAttribute("aria-label", `Napraw: ${name}`);
      body.append(make("div", "row", make("span", "icon", icon), make("div", "about", make("h4", "", `${name} · stan ${Math.max(1, Math.floor(conditionOf(slot)))}`), make("div", "needs", ...needsList(mendNeeds(slot)!).map(([item, wanted]) => need(item, countOwned(s, item), wanted)))), make("div", "side", go)));
    }
    body.append(make("h3", "", "🛠️ Wytwarzanie"));
  };

  return {
    open(id = null) { first = id; body.scrollTop = 0; fire.close(); hearth.open(id); },
    watches(s) { return Boolean(s.buildings[here()]?.pot?.left); },
    tick(s) {
      const index = here(), one = s.buildings[index];
      if (!one || !isHearth(one.id) || looks(s) !== drawn) return false;
      hearth.tick(s, index);
      return true;
    },
    draw(s) {
      const index = here(), one = s.buildings[index];
      if (!one) { body.append(make("p", "lead", "Podejdź do stanowiska.")); return; }
      drawn = looks(s);
      if (isHearth(one.id)) return hearth.draw(s, index);
      const { name, icon } = buildings[one.id];
      body.append(make("h3", "", `${icon} ${name}`));
      if (isFurnace(one.id)) { fire.draw(s, index); body.append(...woodStrip(s, one, button, (id) => { fire.put(s, index, id); })); }
      if (mend && one.id === "workshop") drawMends(s, mend);
      body.append(...book.list(s, book.known(s).filter((id) => madeAt(one.id).includes(id)), first));
    },
  };
}
