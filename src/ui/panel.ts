import { sliding } from "./slider";
import { tells } from "../game/mode";
import { deckPacks, packProblem } from "../game/packs";
import { drawWardrobe } from "./wardrobe";
import type { HouseMaterial } from "../game/plan";
import type { BoatKind } from "../game/raising";
import { createHouseRows } from "./homes";
import { createRaftRows } from "./rafts";
import { razer, wornPack } from "../game/effects";
import { MARKET, stalls, wanted, wares } from "../game/data/market";
import { leftOf, priceFor, purseOf } from "../game/trade";
import { gifts, TRIBE } from "../game/data/tribe";
import { giftsOf, isFriend } from "../game/tribe";
import { chapters, pageIds, pages, type ChapterId } from "../game/data/story";
import { goalsOf, nextGoal } from "../game/goals";
import { readPage } from "../game/journal";
import { items, type ArmourSlot, type ItemId } from "../game/data/items";
import { recipes, type Recipe, type RecipeId } from "../game/data/recipes";
import { ownedNow as countOwned } from "../game/crafting";
import { milestoneIds, milestones, TECH_TREE, type MilestoneId } from "../game/data/milestones";
import { knows, taughtBy } from "../game/milestones";
import { cropOf } from "../game/data/crops";
import { emptyBed } from "../game/garden";
import { zoneAt, zoneCenter } from "../game/data/zones";
import { isCanoe, builtTraits, homeNeeds, MAX_SPEED, oceanGoing, raftParts, seaworthy, type RaftModule } from "../game/raftPlan";
import type { Log } from "../game/hearth";
import type { Stuck } from "../game/cooking";
import type { PotJob } from "../game/kettle";
import { isPack, stores } from "../game/data/stores";
import { boatNearby, provisionsNeeded } from "../game/sailing";
import type { GameState, InventorySlot, Store } from "../game/state";
import { containersNearby, countItem, type ContainerRef, type Rejection } from "../game/turn";
import type { Point } from "../world/hex";
import type { Interior } from "../world/interior";
import { siteAt } from "../game/data/sites";
import type { IslandOutline } from "../world/outline";
import { createChart, type Landmark } from "./chart";
import { createBook, isListed } from "./book";
import { reason } from "./chips";
import { createPack, pinCard, stateText, type PackActions } from "./pack";
import { createShelf, type ShelfActions } from "./shelf";
import { createStation } from "./station";
import { createSearch, groups, MOST_USES, search } from "./search";
import { createCaveMap } from "./caveMap";
import type { Whereabouts } from "./landMap";
import { createLegend, createMapPage } from "./mapPage";
import { madeBy, recipeName } from "./hud";

/** Co panel może zlecić grze. */
export interface PanelActions extends PackActions, Omit<ShelfActions, "locked"> {
  /** Pojemnik, który gracz niesie w obu rękach. */
  inArms(): Store | null;
  /** Najbliższy pojemnik, który da się wziąć w ręce. */
  boxNear(): Store | null;
  /** Plecaki: zdjąć (na ziemię albo od razu do rąk) i założyć ten z podanego pojemnika. */
  packOff(id: ItemId, carry: boolean): void;
  packOn(index: number): void;
  /** Zakłada plecak, który leży na pokładzie tratwy. */
  deckOn(boat: number, index: number): void;
  /** Numer pojemnika niesionego w rękach albo -1. */
  armsIndex(): number;
  lift(): void;
  /** Odkłada na ziemię to, co gracz niesie w obu rękach. */
  setDown(): void;
  /** Miejsca nad wrakami na mapie morza. */
  wrecks: readonly Point[];
  /** Własne znaki na mapie: nowy, zmiana podpisu i zabranie. */
  addPin(at: Point, text: string): void;
  renamePin(index: number, text: string): void;
  removePin(index: number): void;
  /** Kształt każdej wyspy na mapę. */
  outlines: readonly IslandOutline[];
  /** Wejścia do podziemi i wnętrze o danym numerze. */
  entrances(): readonly (Point & { site: number })[];
  interiorOf(site: number): Interior;
  /** Miejsca na lądzie, które pokazuje mapa. */
  landmarks(): readonly Landmark[];
  /** Gdzie na mapie jest gracz i w którą stronę patrzy. */
  whereabouts(): Whereabouts;
  /** Powód, dla którego czegoś nie da się teraz zrobić, albo null. */
  craftProblem(id: RecipeId, set?: number): Rejection | null;
  /** `times`: ile razy pod rząd, tylko dla materiałów. */
  craft(id: RecipeId, times?: number, set?: number): void;
  /** Otwiera plan domu: nowego albo tego obok. */
  /** Rozbiera dom obok gracza. */
  /** Wybór miejsca na chatkę albo łódź. */
  raiseHut(material: HouseMaterial): void;
  raiseBoat(kind: BoatKind): void;
  hutProblem(material: HouseMaterial): Rejection | null;
  boatProblem(kind: BoatKind): Rejection | null;
  demolishHouse(): void;
  /** Rysowanie po ziemi, którędy ma biec palisada. */
  drawFence(): void;
  dismantleRaft(): void;
  /** Dokłada część do tratwy obok. */
  addModule(kind: RaftModule): void;
  raftProblem(): Rejection | null;
  /** Wypłynięcie, także niedokończoną tratwą. */
  embark(): void;
  repair(): void;
  /** Kuca przy ogniu z patykiem, który gracz trzyma. */
  /** Piecze jedzenie na patyku, a gdy trzeba, samo je nabija. */
  bake(raw: Stuck): void;
  pot(index: number, job: PotJob): void;
  /** Stanowisko z własnym oknem, przy którym stoi gracz: numer budowli albo -1. */
  stationHere(): number;
  feedAt(index: number, log: Log, count: number): void;
  lightAt(index: number): void;
  repairProblem(): Rejection | null;
  packFood(id: ItemId): void;
  packProblem(id: ItemId): Rejection | null;
  /** Dary i gościna w osadzie tubylców. */
  giveProblem(id: ItemId): Rejection | null;
  give(id: ItemId): void;
  feastProblem(): Rejection | null;
  feast(): void;
  buyProblem(ware: number): Rejection | null;
  buy(ware: number): void;
  sellProblem(id: ItemId): Rejection | null;
  sell(id: ItemId): void;
  sailHome(): void;
  homeProblem(): Rejection | null;
  /** Sadzi w wolnej grządce obok. */
  plant(id: ItemId): void;
  takeOff(slot: ArmourSlot): void;
  menu(): void;
}

export interface Panel {
  isOpen(): boolean;
  /** Czy gracz patrzy w oknie ogniska, jak coś się gotuje. */
  watches(): boolean;
  /** Z podaną zakładką albo tą, która była ostatnio. */
  /** `move` otwiera plecak od razu z przekładaniem do pojemnika obok. */
  open(tab?: Tab, category?: Recipe["category"], move?: boolean, into?: ContainerRef): void;
  /** Okno stanowiska obok: od listy, od nowa. */
  atWork(): void;
  /** Co mówi osoba, z którą gracz rozmawia. */
  speak(words: { name: string; role: string; line: string }): void;
  close(): void;
  /** Odświeża treść, jeśli panel jest otwarty. */
  update(state: GameState): void;
}

/** Łodzie nie mają własnej zakładki: otwierają się przy łodzi albo z mapy. */
export type Tab = "craft" | "boats" | "bag" | "journal" | "tribe" | "map" | "clothes" | "station";

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  if (className) made.className = className;
  made.append(...children);
  return made;
}

/** Kiedy zepsuje się świeże jedzenie z tego stosu. */

export function createPanel(find: (id: string) => HTMLElement, actions: PanelActions): Panel {
  const root = find("panel"), body = find("panel-body");
  let tab: Tab = "bag", group: Recipe["category"] | "steps" | "now" = "now", state: GameState | null = null;
  /** Przycisk, który czeka na drugie dotknięcie. */
  let asked: string | null = null;

  const button = (key: string, label: string, onClick: () => void, problem: Rejection | null = null) => {
    const made = make("button", "do", label);
    made.type = "button";
    made.dataset.key = key;
    made.disabled = problem !== null;
    made.addEventListener("click", () => { asked = null; onClick(); });
    return made;
  };
  /** Nieodwracalne rzeczy wymagają drugiego dotknięcia. */
  const careful = (key: string, label: string, question: string, onClick: () => void) => {
    const sure = asked === key;
    const made = button(key, sure ? question : label, () => {
      if (sure) return onClick();
      asked = key;
      draw();
    });
    made.classList.add("plain");
    made.classList.toggle("sure", sure);
    return made;
  };
  const row = (icon: string, title: string, text: string, needs: Node[], side: Node[], note = "") => {
    const about = make("div", "about", make("h4", "", title));
    if (text) about.append(make("p", "", text));
    if (needs.length) about.append(make("div", "needs", ...needs));
    if (note) about.append(make("p", "note", note));
    return make("div", "row", make("span", "icon", icon), about, make("div", "side", ...side));
  };
  /** Kroki milowe: najpierw te do zrobienia, z ikonami tego, co odkryją. */
  const drawSteps = (s: GameState) => {
    const isDone = (id: MilestoneId) => s.milestones.includes(id);
    body.append(make("p", "lead", "Każdy krok to nowe narzędzie albo budowla i odkrywa następne receptury. Rzeczy ze znalezisk się nie liczą."));
    for (const id of [...milestoneIds].sort((a, b) => Number(isDone(a)) - Number(isDone(b)))) {
      const { icon, goal, unlocks } = milestones[id], done = isDone(id);
      const made = row(done ? "✅" : icon, goal, "", unlocks.map((recipe) => make("span", done ? "need ok" : "need locked", `${madeBy(recipe).icon} ${recipeName(recipe)}`)), []);
      body.append(made);
    }
  };

  /** Księga: pole wyszukiwania, a pod nim działy albo wyniki. Przy pisaniu zmieniają się tylko wyniki. */
  const drawCraft = (s: GameState) => {
    body.append(seek.bar, shelf);
    fillCraft(s);
  };
  const seek = createSearch(() => { book.fold(); body.scrollTop = 0; if (state) fillCraft(state); }), shelf = make("div", "found");
  const homes = createHouseRows({
    button, careful, row, problem: (_, material) => actions.hutProblem(material), place: actions.raiseHut, demolish: actions.demolishHouse,
  });
  const drawHouse = (s: GameState) => shelf.append(...homes.book(s));
  const book = createBook({
    button, redraw: () => draw(), allowed: () => true, problemOf: actions.craftProblem, craft: (id, times) => actions.craft(id, times), bake: (raw) => actions.bake(raw as Stuck),
    cook(index, dish, times = 1) { actions.pot(index, { do: "cook", dish, times }); if (actions.stationHere() === index) { station.open(); show("station"); } },
  });
  const drawFound = (s: GameState, found: NonNullable<ReturnType<typeof search>>) => {
    const { exact, parts, uses, loose, house, raft } = found, part = (title: string, ids: readonly RecipeId[]) => { if (ids.length) shelf.append(make("h3", "", title)); for (const id of ids) shelf.append(book.one(s, id)); };
    if (house) drawHouse(s);
    if (raft) {
      drawRafts(s);
    }
    for (const id of exact) shelf.append(book.one(s, id));
    if (loose.length) shelf.append(row("🧭", "Tego się nie wytwarza", "Szukaj na wyspach, przy wrakach albo na zwierzętach.", loose.map((id) => make("span", countOwned(s, id) ? "need ok" : "need", `${items[id].icon} ${items[id].name}`)), []));
    part("Potrzebne do tego", parts);
    part("Do czego się przyda", uses.slice(0, MOST_USES));
    if (uses.length > MOST_USES) shelf.append(make("p", "lead", `I jeszcze ${uses.length - MOST_USES}. Wpisz dokładniejszą nazwę.`));
    if (!shelf.childElementCount) shelf.append(make("p", "lead", "Nic takiego nie ma w księdze. Wpisz krótsze słowo, na przykład „nóż”, „ogień” albo „szycie”."));
  };
  const fillCraft = (s: GameState) => {
    shelf.replaceChildren();
    if (book.following()) return void shelf.append(...book.trail(s));
    const found = search(seek.text(), (id) => isListed(id) && knows(s, id));
    if (found) return drawFound(s, found);
    // Receptur jest dużo, więc widać jedną grupę naraz.
    shelf.append(make("div", "groups", ...[["now", "🔨 Teraz"] as const, ...groups, ...(TECH_TREE.on ? [["steps", `🏁 Kroki ${s.milestones.length}/${milestoneIds.length}`] as const] : [])].map(([category, title]) => {
      const pick = button(`group-${category}`, title, () => { group = category; body.scrollTop = 0; book.fold(); draw(); });
      pick.setAttribute("aria-pressed", String(category === group));
      return pick;
    })));
    if (group === "steps") return drawSteps(s);
    if (group === "now") return void shelf.append(...book.now(s), button("way-home", "🏠 Powrót do domu", () => show("boats")));
    const category = group;
    if (category === "building") { drawHouse(s); drawRafts(s); }
    if (category === "defence") shelf.append(row("🪵", "Zaznacz palisadę na ziemi", "Narysuj palcem, którędy ma biec mur. Zostanie znacznik ze sznura i palików, a pale wkopiesz, gdy do niego podejdziesz. Nic nie kosztuje.", [], [button("draw-fence", s.fencePlan?.length ? "Zmień" : "Rysuj", actions.drawFence)]));
    shelf.append(...book.group(s, category));
    // Czego jeszcze nie ma w tej grupie i jaki krok to odkryje.
    const hidden = (Object.keys(recipes) as RecipeId[]).filter((id) => recipes[id].category === category && !knows(s, id));
    const steps = milestoneIds.map((step) => [step, hidden.filter((id) => taughtBy(id) === step).length] as const).filter(([, count]) => count > 0);
    if (hidden.length) shelf.append(row("🔒", `Nieodkryte: ${hidden.length}`, steps.map(([step]) => milestones[step].goal).join(" "), [], [button("steps", "Kroki", () => { group = "steps"; body.scrollTop = 0; draw(); })]));
  };
  const station = createStation({ body, button, redraw: () => draw(), here: actions.stationHere, feed: actions.feedAt, light: actions.lightAt, mend: actions.mend, pot: actions.pot, book });
  const chart = createChart(true, actions.outlines);
  chart.mark(actions.wrecks);
  /** Cecha łodzi jako pasek, w porównaniu z najlepszą. */
  const trait = (label: string, value: number, best: number) => {
    const bar = make("i"), fill = make("b");
    fill.style.width = `${Math.round((value / best) * 100)}%`;
    bar.append(fill);
    return make("div", "trait", make("span", "", label), bar);
  };
  const caveMap = createCaveMap();
  /** Podziemia, których plan jest otwarty. Null to mapa wyspy. */
  let cave: number | null = null;
  const openCave = (site: number | null) => { cave = site; body.scrollTop = 0; draw(); };
  const mapPage = createMapPage({
    ...actions, button, redraw: () => draw(), shared: false,
    tapped(at, finger) {
      // Dotknięte wejście otwiera plan podziemi.
      const doors = state ? actions.entrances().map((o) => ({ ...o, away: Math.hypot(o.x - at.x, o.z - at.z) })).filter((o) => o.away < finger && state!.caves?.[o.site]).sort((a, b) => a.away - b.away) : [];
      if (doors[0]) openCave(doors[0].site);
      return doors.length > 0;
    },
  });
  const drawCave = (s: GameState, site: number) => {
    const here = s.site === site;
    caveMap.update(s, actions.interiorOf(site), actions.whereabouts());
    const zoom = button("cave-zoom", caveMap.close ? "Cały plan" : "Bliżej", () => { caveMap.zoom(!caveMap.close); draw(); });
    zoom.disabled = !here;
    body.append(make("h3", "", siteAt(site).name), caveMap.element, make("div", "ends", button("cave-back", "Mapa wyspy", () => { openCave(null); mapPage.center(); }), zoom));
    body.append(make("p", "lead", `Plan rysuje się sam, gdy chodzisz ze światłem. ${here ? "Strzałka to ty, a kropki prowadzą do wyjścia. " : ""}Tam, gdzie ściana jest przerywana, korytarz biegnie dalej w nieznane.`));
  };
  const drawMap = (s: GameState) => {
    if (cave !== null) return drawCave(s, cave);
    const visited = Object.keys(s.caves ?? {}).map(Number);
    const caves = visited.length ? [make("h3", "", "Podziemia"), make("p", "lead", "Dotknij wejścia na mapie albo nazwy, żeby otworzyć plan."), make("div", "groups", ...visited.map((site) => button(`cave-${site}`, siteAt(site).name, () => openCave(site))))] : [];
    body.append(...mapPage.draw(s, [make("div", "groups", button("sea-map", "🌊 Mapa morza i łodzie", () => show("boats")))], caves));
  };
  const rafts = createRaftRows({ button, careful, row, problem: (_, kind) => actions.boatProblem(kind), place: actions.raiseBoat, repair: actions.repair, dismantle: actions.dismantleRaft, add: actions.addModule });
  const drawRafts = (s: GameState) => shelf.append(...rafts.book(s));
  const drawBoats = (s: GameState) => {
    const near = boatNearby(s), problem = actions.raftProblem();
    if (s.boats.length) body.append(make("h3", "", s.boats.length > 1 ? "Twoje łodzie" : "Twoja łódź"));
    s.boats.forEach((raft, index) => {
      const here = near?.index === index, { hull, speed, turning } = builtTraits(raft), floats = seaworthy(raft), hurt = here && raft.hull < hull;
      const where = s.sailing === index ? "Właśnie nią płyniesz." : here ? "Stoi obok." : `Czeka: ${zoneAt(raft.zone).name}.`;
      const canoe = isCanoe(raft), side = here ? [...(floats ? [button("embark", "Wypłyń", actions.embark)] : []), ...(hurt ? [button("repair", "Napraw", actions.repair, actions.repairProblem())] : []), ...(razer(s) ? [button("raze", asked === "raft" ? "Na pewno?" : "Rozbierz", () => { if (asked === "raft") { asked = null; actions.dismantleRaft(); } else { asked = "raft"; draw(); } }, problem)] : [])] : [];
      const made = row("🛶", `${canoe ? "Dłubanka" : "Tratwa"}`, `${where} Kadłub ${Math.ceil(raft.hull)}/${hull}.`, [], side, !hurt ? "" : actions.repairProblem() ? "Do naprawy brakuje kłody." : "Naprawa zużywa 1 kłodę.");
      if (floats) made.querySelector(".about")!.append(make("div", "traits", trait("Wytrzymałość", hull, 400), trait("Szybkość", speed, MAX_SPEED), trait("Zwrotność", turning, 2)));
      body.append(made);
    });
    const more = rafts.modules(s);
    if (more.length) body.append(make("h3", "", "Dołóż do tratwy"), ...more);
    if (!s.boats.length) body.append(make("p", "lead", "Nie masz jeszcze łodzi. Dłubankę i tratwę znajdziesz w księdze receptur, w dziale „Obóz”."));
    drawHome(s);
    const { x, z } = s.position && !s.dive ? s.position : zoneCenter(s.zone);
    chart.update(s, { x, z, heading: Math.PI }, actions.landmarks());
    body.append(make("h3", "", "Mapa morza"), make("p", "lead", "Krzyżyki to zatopione wraki. Podpłyń tratwą i zanurkuj. 🕳️ to jaskinie, 🏛️ ruiny, a 🔩 wraki na lądzie."), chart.element, createLegend(s));
  };
  /** Kolory terenów na odkrytych wyspach. */
  /** Droga do domu: czego brakuje tratwie, a potem zapas jedzenia. */
  const drawHome = (s: GameState) => {
    const ship = boatNearby(s, true) ?? boatNearby(s);
    body.append(make("h3", "", "Powrót do domu"));
    const list = homeNeeds(ship?.boat ?? { plan: { deck: [], strong: [], tops: {}, modular: true as const }, built: [] }).map(({ kind, have, wanted }) => make("span", have >= wanted ? "need ok" : "need", `${raftParts[kind].icon} ${kind === "strong" ? "Mocny pokład" : raftParts[kind].name} ${Math.min(have, wanted)}/${wanted}`));
    if (!ship || !oceanGoing(ship.boat)) {
      body.append(row("🏠", "Tratwa na ocean", "Stań przy tratwie i dołóż do niej żagiel, ster i kabinę. Płótno na żagiel leży w hiszpańskich fortach i we wrakach. Możesz je też uszyć.", list, []));
      return;
    }
    const { food } = ship.boat;
    const wanted = provisionsNeeded(s), packed = food >= wanted;
    const durable = (Object.keys(items) as ItemId[]).filter((id) => items[id].restores?.hunger && !items[id].spoils && !items[id].poisons);
    body.append(row("🧺", `Zapas na powrót ${food}/${wanted}`, packed ? "Gotowe." : `${durable.map((id) => `${items[id].name} daje ${items[id].restores!.hunger}`).join(", ")}. Świeże ryby i jagody się psują.`, [],
      packed ? [] : durable.filter((id) => countOwned(s, id) > 0).map((id) => {
        const pack = button(`pack-${id}`, `${items[id].icon} Zapakuj`, () => actions.packFood(id), actions.packProblem(id));
        pack.setAttribute("aria-label", `Zapakuj: ${items[id].name}`);
        return pack;
      })));
    const problem = actions.homeProblem(), go = button("home", "🏠 Wróć do domu", actions.sailHome, problem);
    go.classList.add("wide");
    body.append(go);
    if (reason(problem)) body.append(make("p", "note", reason(problem)));
  };
  /** Kafelki i karta wybranej rzeczy, te same co na wspólnej wyspie. */
  const pack = createPack({ button, careful, row, redraw: () => draw(), actions });
  /** Skrzynie i kosze obok, te same co na wspólnej wyspie. */
  const chest = createShelf({ button, careful, redraw: () => draw(), actions: actions });
  const stateOf = (slot: InventorySlot) => stateText(state, slot);
  const drawClothes = (s: GameState) => {
    const tuck = (index: number) => (s.stores[index]!.items.length || !wornPack(s) ? [] : [button(`ground-tuck-${index}`, "Do plecaka", () => actions.packTuck(index))]);
    const pack = wornPack(s), free = !packProblem(s) && !actions.inArms(), boxes = containersNearby(s);
    const near = free ? [
      ...deckPacks(s).map(({ boat, index, kind, items: inside }) => row(stores[kind].icon, stores[kind].name, `Leży na pokładzie. Rzeczy w środku: ${inside.length}.`, [], [button(`deck-on-${index}`, "Załóż", () => actions.deckOn(boat, index))])),
      ...boxes.flatMap(({ ref, name, icon, items: inside }) => (ref.kind === "store" && isPack(s.stores[ref.index]!.kind) ? [row(icon, name, `Leży obok. Rzeczy w środku: ${inside.length}.`, [], [button(`ground-on-${ref.index}`, pack ? "Zamień" : "Załóż", () => actions.packOn(ref.index)), ...tuck(ref.index)])] : [])),
    ] : [];
    body.append(...drawWardrobe(s, {
      button, row: (icon, title, text, side) => row(icon, title, text, [], side), stateOf, putOn: actions.putOn, takeOff: actions.takeOff, redraw: draw,
      packs: { own: pack && free ? [button("pack-off", "Zdejmij", () => actions.packOff(pack, false)), ...(s.sailing === null ? [button("pack-arms", "W ręce", () => actions.packOff(pack, true))] : [])] : [], near },
    }));
  };
  const show = (next: Tab) => { tab = next; asked = null; book.back(true); body.scrollTop = 0; draw(); };
  /** Rzeczy z plecaka są na samej górze: najpierw to, co bierze się do ręki, potem reszta. Wszystko inne jest pod nimi. */
  const drawBag = (s: GameState) => {
    const shelf = chest.draw(s);
    body.append(pack.vitals(s), ...shelf.nodes);
    if (shelf.busy) return;
    // Osobne okienko jest tylko dla tego, co niesie się w obu rękach.
    const arms = actions.inArms(), both = arms ? stores[arms.kind] : s.carrying ? items[s.carrying] : null, beside = both ? null : actions.boxNear(), grip = make("div", "grip");
    if (both) grip.append(make("h3", "", "✋ W obu rękach"), row(both.icon, both.name, arms ? "Do środka możesz sięgać jak zwykle. W walce od razu spadnie na ziemię." : "W walce od razu spadnie na ziemię.", [], [button("set-down", "Połóż", () => actions.setDown()), ...(arms && isPack(arms.kind) ? [button("pack-on", wornPack(s) ? "Zamień z noszonym" : "Załóż", () => actions.packOn(actions.armsIndex())), ...(arms.items.length === 0 ? [button("pack-tuck", "Do plecaka", () => actions.packTuck(actions.armsIndex()))] : [])] : [])]));
    if (beside) { const go = button("lift", `${stores[beside.kind].icon} Weź w ręce: ${stores[beside.kind].name.toLowerCase()}`, () => actions.lift()); go.classList.add("wide"); grip.append(go); }
    // Pusty worek albo plecak z ziemi chowa się stąd jednym dotknięciem.
    if (beside && isPack(beside.kind) && !beside.items.length && wornPack(s)) { const index = s.stores.indexOf(beside), go = button(`ground-tuck-${index}`, `${stores[beside.kind].icon} Schowaj do plecaka`, () => actions.packTuck(index)); go.classList.add("wide"); grip.append(go); }
    if (grip.childElementCount) body.append(grip);
    body.append(...pack.shelves(s));
    const seeds = emptyBed(s) >= 0 ? s.inventory.flatMap(({ id }) => (cropOf(id) ? [button(`plant-${id}`, `🌱 Posadź: ${items[id].name.toLowerCase()}`, () => actions.plant(id))] : [])) : [];
    if (seeds.length) body.append(make("div", "ends", ...seeds));
    const card = pack.card(s);
    if (card) body.append(card);
    body.append(row("📜", "Dziennik", `${nextGoal(s) ? `Następny cel: ${nextGoal(s)!.text} ` : ""}Znalezione strony: ${s.journal.length} z ${pageIds.length}.${s.heart === "carried" ? " Masz przy sobie Serce Góry." : ""}`, [], [button("journal", "Otwórz", () => show("journal"))]));
    body.append(...chest.furniture(s));
    body.append(make("h3", "", "Gra"), make("p", "lead", "Gra zapisuje się sama w tej przeglądarce. Możesz zamknąć stronę i wrócić później."));
    const guide = make("a", "do wide", "📘 Poradnik: receptury, mapa i fabuła");
    guide.href = "poradnik/";
    guide.target = "_blank";
    guide.rel = "noopener";
    body.append(guide);
    const menu = button("menu", "🪵 Menu: zapisz, wczytaj, nowa gra", actions.menu);
    menu.classList.add("wide");
    body.append(menu);
  };

  const ofBag = () => tab === "journal" || tab === "tribe" || tab === "map" || tab === "boats";
  /** Rozmowa w osadzie: słowa, zaufanie, dary i gościna. */
  let words: { name: string; role: string; line: string } | null = null;
  const drawTribe = (s: GameState) => {
    if (words) body.append(make("h3", "", `🛖 ${words.name}`), make("p", "lead", `${words.role.charAt(0).toUpperCase()}${words.role.slice(1)}`), make("article", "page", make("blockquote", "polish", words.line)));
    const { trust, angry } = s.tribe, bar = make("div", "trust"), fill = make("i");
    fill.style.width = `${trust}%`;
    bar.append(fill);
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", `Zaufanie osady ${Math.round(trust)} na ${TRIBE.most}`);
    body.append(make("h3", "", `🤝 Zaufanie ${Math.round(trust)}/${TRIBE.most}`), bar, make("p", "lead", angry ? "Osada jest na ciebie zła." : isFriend(s) ? "Uważają cię za przyjaciela." : `Od ${TRIBE.friend} uznają cię za przyjaciela. Przynoś dary, jeden dziennie.`));
    if (isFriend(s)) body.append(row("🍲", "Zjedz z nami", "Miska gulaszu z garnka na placu, raz dziennie.", [], [button("feast", "Zjedz", () => actions.feast(), actions.feastProblem())]));
    const list = giftsOf(s);
    body.append(make("h3", "", "🎁 Dar"));
    if (!list.length) body.append(make("p", "lead", "Nie masz przy sobie nic, co by ich ucieszyło. Lubią perły, złoto, skóry, tkaniny, owoce i dobre jedzenie."));
    else if (actions.giveProblem(list[0]!) === "giftToday") body.append(make("p", "lead", "Dzisiejszy dar już przyjęli. Wróć jutro."));
    else for (const id of list) body.append(row(items[id].icon, `${items[id].name} × ${countItem(s, id)}`, `Zaufanie +${gifts[id]}`, [], [button(`give-${id}`, "Podaruj", () => actions.give(id), actions.giveProblem(id))]));
    body.append(make("h3", "", "🪙 Handel"));
    if (trust < MARKET.from) return void body.append(make("p", "lead", `Osada handluje od zaufania ${MARKET.from}.`));
    body.append(make("p", "lead", `${purse(s)}${isFriend(s) ? " Przyjaciele płacą mniej." : ""}`));
    for (const [kind, title] of stalls) body.append(make("h4", "", title)), wares.forEach(({ id, count, price }, ware) => { if (items[id].category !== kind) return; const left = leftOf(s, ware); body.append(row(items[id].icon, `${items[id].name} × ${count}`, `Cena ${priceFor(s, price)} 🪙 · ${left ? `zostało ${left}` : "na dziś koniec"}`, [], [button(`buy-${ware}`, "Kup", () => actions.buy(ware), actions.buyProblem(ware))])); });
    const goods = (Object.keys(wanted) as ItemId[]).filter((id) => countItem(s, id) > 0);
    body.append(make("h3", "", "Sprzedaj"), make("p", "lead", goods.length ? `Osada ma dziś jeszcze ${purseOf(s)} 🪙.` : "Kupią od ciebie dobre jedzenie, skóry, płótno, metal i apteczki."));
    for (const id of goods) body.append(row(items[id].icon, `${items[id].name} × ${countItem(s, id)}`, `Dostaniesz ${wanted[id]} 🪙`, [], [button(`sell-${id}`, "Sprzedaj", () => actions.sell(id), actions.sellProblem(id))]));
  };
  const purse = (s: GameState) => `Masz ${countItem(s, "gold")} 🪙 i ${countItem(s, "pearl")} ⚪. Perła jest warta ${MARKET.pearl} monet.`;
  /** Dziennik: strony według ludzi, którzy byli tu przed graczem. Czego nie umie przeczytać, widzi jako znaki albo po hiszpańsku. */
  const drawJournal = (s: GameState) => {
    // Najpierw to, co zostało do zrobienia. Ukończone cele idą na koniec.
    const all = tells(s) ? goalsOf(s) : [], left = all.filter(({ done }) => !done), past = all.filter(({ done }) => done);
    if (all.length) body.append(make("h3", "", `🏁 Cele ${past.length}/${all.length}`), ...left.map(({ icon, text, how }, i) => row(icon, i === 0 ? `Teraz: ${text.toLowerCase()}` : text, how, [], [])));
    if (past.length) body.append(make("div", "needs", ...past.map(({ text }) => make("span", "need ok", `✅ ${text}`))));
    body.append(make("h3", "", "📜 Zapiski"), make("p", "lead", s.journal.length ? `Znalezione strony: ${s.journal.length} z ${pageIds.length}.` : "Na razie pusto. Ślady tych, którzy byli tu wcześniej, leżą na plażach, w świątyniach, w fortach, w bunkrach i pod wulkanem."));
    if (s.heart) body.append(row("❤️‍🔥", "Serce Góry", s.heart === "carried" ? "Masz je przy sobie. Zanieś je na brzeg krateru na Wyspie Ognia i oddaj górze." : "Oddane górze. Zmarli odpoczywają.", [], []));
    for (const id of Object.keys(chapters) as ChapterId[]) {
      const found = pageIds.filter((page) => pages[page].chapter === id && s.journal.includes(page));
      if (!found.length) continue;
      body.append(make("h3", "", `${chapters[id].icon} ${chapters[id].name}`));
      for (const page of found) {
        const { language, text } = readPage(s, page), entry = make("article", "page", make("h4", "", pages[page].title), make("blockquote", language, text));
        if (language === "spanish") entry.querySelector("blockquote")!.lang = "es";
        if (language !== "polish") entry.append(make("p", "note", language === "signs" ? "Nieznane pismo. Ktoś musiał kiedyś spisać słownik tego języka." : "To po hiszpańsku. Przydałby się słownik hiszpańsko-polski."));
        body.append(entry);
      }
    }
  };

  function draw(): void {
    if (!state) return;
    // Póki gracz pisze, zmieniają się tylko wyniki, żeby klawiatura nie znikała.
    if (tab === "craft" && seek.typing()) { book.back(true); return fillCraft(state); }
    // Czerwony składnik dotknięty przy stanowisku prowadzi do księgi.
    if (tab === "station" && book.following()) tab = "craft";
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.key : undefined, top = body.scrollTop;
    for (const name of ["bag", "clothes", "craft"] as const) find(`tab-${name}`).setAttribute("aria-selected", String(name === (ofBag() ? "bag" : tab === "station" ? "craft" : tab)));
    body.setAttribute("aria-labelledby", `tab-${ofBag() ? "bag" : tab === "station" ? "craft" : tab}`);
    body.replaceChildren();
    ({ craft: drawCraft, boats: drawBoats, bag: drawBag, journal: drawJournal, tribe: drawTribe, map: drawMap, clothes: drawClothes, station: station.draw })[tab](state);
    body.scrollTop = top;
    pinCard(body);
    if (focused) body.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }
  const close = () => {
    if (root.hidden) return;
    root.hidden = true;
    asked = null;
    find("bag-open").focus({ preventScroll: true });
  };
  for (const name of ["bag", "clothes", "craft"] as const) find(`tab-${name}`).addEventListener("click", () => show(name));
  find("panel-close").addEventListener("click", close);
  root.addEventListener("click", (e) => { if (e.target === root) close(); });
  window.addEventListener("keydown", (e) => { if (e.code === "Escape") close(); });
  return {
    isOpen: () => !root.hidden,
    /** Gracz patrzy, jak gotuje się obiad, więc zegar nie może stać. */
    watches: () => !root.hidden && tab === "station" && state !== null && station.watches(state),
    speak(next) { words = next; },
    open(next, category, move = false, into) {
      book.back(true);
      if (next === "bag" || into) chest.open(move, into);
      if (next === "bag") { pack.clear(); body.scrollTop = 0; }
      if (category) group = category;
      if (next && next !== tab) { tab = next; body.scrollTop = 0; }
      root.hidden = false;
      if (next === "map") cave = state?.site ?? null;
      draw();
      if (tab === "map" && state) mapPage.open(state);
      find("panel-close").focus({ preventScroll: true });
    },
    atWork() { station.open(); this.open("station"); },
    close,
    update(next) {
      state = next;
      // Póki gracz pisze podpis, okna nie układamy od nowa, żeby klawiatura nie znikała.
      if (tab === "map" && mapPage.typing()) return mapPage.tick(next);
      if (root.hidden || sliding() || (tab === "station" && station.tick(next))) return;
      draw();
    },
  };
}
