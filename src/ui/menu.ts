import { PRESS } from "./press";
import { news } from "../game/data/news";
import { locale } from "../i18n/lang";
import { otherLanguage, switchLanguage } from "./language";
import { looks } from "../game/data/looks";
import { zoneAt } from "../game/data/zones";
import { SLOT_COUNT, clearSlot, readSlots, writeSlot, type SavedGame } from "../game/slots";
import { modeNames } from "../game/mode";
import type { SaveStore } from "../game/save";
import type { GameState } from "../game/state";
import { createFilm } from "./film";
import { portraits } from "./portraits";

export interface Menu {
  /** Otwiera menu. `first` to ekran na samym początku, zanim gracz wejdzie do gry. */
  open(first?: boolean): void;
  close(): void;
  isOpen(): boolean;
}
interface Options {
  store: SaveStore;
  /** Trwająca gra albo null, gdy nikt jeszcze nie zaczął. */
  current(): GameState | null;
  /** Wraca do trwającej gry. */
  onContinue(): void;
  /** Zaczyna od nowa. Trwająca gra przepada. */
  onNew(): void;
  onLoad(state: GameState): void;
  /** Zapisuje grę i wychodzi do ekranu startowego. */
  onQuit(): void;
  /** Wiersze na ekranie „Głośność”. */
  extra: HTMLElement;
}
/** Druga gra: z menu każdej z nich przechodzi się do tej drugiej (życzenie właściciela). */
const OTHER_GAME = "https://mrfischoeder.github.io/Wyspa_rozbitkow/";
type Screen = "main" | "save" | "load" | "sound" | "news";

const hour = (minute: number) => `${Math.floor(minute / 60)}:${String(Math.floor(minute % 60)).padStart(2, "0")}`;
/** Krótki opis gry na przycisku. */
export const describe = (state: GameState) => `Dzień ${state.day}, ${hour(state.minute)} · ${zoneAt(state.zone).name}${state.mode ? ` · ${modeNames[state.mode].name.toLowerCase()}` : ""}`;
const written = (at: number) => (at ? new Date(at).toLocaleString(locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "");

/** Menu startowe i menu w czasie gry: dalej, nowa gra, zapisz, wczytaj, wspólna wyspa i poradnik. */
export function createMenu({ store, current, onContinue, onNew, onLoad, onQuit, extra }: Options): Menu {
  const root = document.getElementById("menu")!, title = document.getElementById("menu-title")!, edition = document.getElementById("edition")!, body = document.getElementById("menu-body")!;
  const film = createFilm(() => go("main"));
  let screen: Screen = "main", opening = false, /** Co czeka na drugie dotknięcie. */ sure = "", note = "";
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name = "", ...inside: (Node | string)[]) => { const one = document.createElement(tag); one.className = name; one.append(...inside); return one; };
  const button = (key: string, icon: string, name: string, about: string, run: () => void) => {
    const one = make("button", "entry", make("i", "", icon), make("b", "", name), ...(about ? [make("span", "", about)] : []));
    one.type = "button";
    one.dataset.key = key;
    // Chwila, żeby było widać i słychać naciśnięcie.
    one.addEventListener("click", () => setTimeout(run, PRESS));
    return one;
  };
  const link = (icon: string, name: string, about: string, href: string) => { const one = make("a", "entry", make("i", "", icon), make("b", "", name), make("span", "", about)); one.href = href; one.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); setTimeout(() => location.assign(one.href), PRESS); }); return one; };
  /** Pyta drugim dotknięciem, zanim coś przepadnie. */
  const careful = (key: string, needed: boolean, run: () => void) => () => {
    if (needed && sure !== key) { sure = key; draw(); return; }
    sure = "";
    run();
  };
  const go = (to: Screen) => { screen = to; edition.hidden = true; sure = note = ""; draw(); };
  const back = () => button("back", "🚪", "Wróć", "", () => go("main"));

  const drawMain = () => {
    const state = current(), kept = readSlots(store).filter(Boolean).length;
    title.textContent = opening ? "Wyspa Rozbitków" : "Menu gry";
    edition.hidden = !opening;
    const fresh = button("new", "🌊", sure === "new" ? "Na pewno zacząć od nowa?" : "Nowa gra", sure === "new" ? "Trwająca gra przepadnie, jeśli jej nie zapiszesz." : "Obudź się na plaży nieznanej wyspy", careful("new", state !== null, onNew));
    if (sure === "new") fresh.classList.add("sure");
    body.replaceChildren(
      ...(state ? [button("continue", "🏝️", opening ? "Kontynuuj" : "Wróć do gry", describe(state), onContinue)] : []),
      ...(state ? [button("save", "🪵", "Zapisz grę", "Kopia, do której można wrócić", () => go("save"))] : []),
      ...(kept ? [button("load", "📖", "Wczytaj grę", `Zapisane gry: ${kept}`, () => go("load"))] : []),
      fresh,
      link("👥", "Gra we dwoje", "Wspólna wyspa, zapisuje się sama", "razem/"),
      link("📘", "Poradnik", "Receptury, mapa i fabuła", "poradnik/"),
      link("🌴", "Wersja zaawansowana", "Druga gra, trudniejsza i większa", OTHER_GAME),
      ...(opening ? [button("film", "🌋", "Intro", "Obejrzyj jeszcze raz", () => film.replay())] : []),
      // Dwa krótkie przyciski obok siebie, żeby menu nie wyjeżdżało pod ekran.
      make("div", "pair", button("language", "🌐", otherLanguage(), "", switchLanguage), button("news", "📰", "Co nowego", "", () => go("news"))),
      ...(opening ? [] : [button("quit", "🚪", "Wyjdź do menu startowego", "Gra zapisze się sama", onQuit)]),
      button("sound", "🔔", "Głośność", "Kroki, przyroda i muzyka", () => go("sound")),
    );
  };
  const drawNews = () => {
    title.textContent = "Co nowego";
    body.replaceChildren(...news.map(({ version, name, changes }) => make("article", "news", make("h3", "", make("b", "", name), make("small", "", version)), make("ul", "", ...changes.map((change) => make("li", "", change))))), back());
  };
  const drawSound = () => { title.textContent = "Głośność"; body.replaceChildren(extra, back()); };
  const drawSlots = () => {
    const saving = screen === "save", games = readSlots(store);
    title.textContent = saving ? "Zapisz grę" : "Wczytaj grę";
    const list = games.flatMap((game: SavedGame | null, slot) => {
      if (!game && !saving) return [];
      const key = `slot-${slot}`, asking = sure === key;
      const run = saving
        ? careful(key, game !== null, () => { const state = current(); note = state && writeSlot(store, slot, state, Date.now()) ? `Zapisane w miejscu ${slot + 1}.` : "Nie udało się zapisać. W przeglądarce brakuje miejsca."; draw(); })
        : careful(key, current() !== null, () => onLoad(game!.state));
      const one = button(key, "🪵", asking ? (saving ? "Zastąpić ten zapis?" : "Wczytać? Trwająca gra przepadnie.") : game ? describe(game.state) : `Puste miejsce ${slot + 1}`, asking ? "Dotknij jeszcze raz" : game ? `${game.state.look ? `${looks[game.state.look].name} · ` : ""}${written(game.at)}` : "Dotknij, żeby tu zapisać", run);
      if (asking) one.classList.add("sure");
      if (game?.state.look) { const face = make("img"); face.src = portraits[game.state.look]; face.alt = ""; one.querySelector("i")!.replaceWith(face); }
      const row = make("div", "slot", one);
      if (game) {
        const gone = `drop-${slot}`, drop = make("button", sure === gone ? "drop sure" : "drop", sure === gone ? "Skasuj?" : "✕");
        drop.type = "button";
        drop.dataset.key = gone;
        drop.setAttribute("aria-label", sure === gone ? `Na pewno skasować zapis ${slot + 1}?` : `Skasuj zapis ${slot + 1}`);
        drop.addEventListener("click", careful(gone, true, () => { clearSlot(store, slot); if (!saving && !readSlots(store).some(Boolean)) go("main"); else draw(); }));
        row.append(drop);
      }
      return [row];
    });
    body.replaceChildren(...(note ? [make("p", "note", note)] : []), ...list, make("p", "small", saving ? `Masz ${SLOT_COUNT} miejsc. Trwająca gra zapisuje się też sama.` : "Zapisy są w tej przeglądarce, na tym urządzeniu."), back());
  };
  const draw = () => { if (screen === "main") drawMain(); else if (screen === "sound") drawSound(); else if (screen === "news") drawNews(); else drawSlots(); root.scrollTop = 0; };
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Escape" || root.hidden) return;
    e.stopImmediatePropagation();
    if (film.isPlaying()) document.getElementById("film-skip")!.click(); else if (screen !== "main") go("main"); else if (!opening) onContinue();
  });
  return {
    open(first = false) { opening = first; root.hidden = false; document.body.classList.add("menu"); root.classList.toggle("first", first); go("main"); if (first) film.start(); },
    close() { film.stop(); root.hidden = true; document.body.classList.remove("menu"); },
    isOpen: () => !root.hidden,
  };
}
