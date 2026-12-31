import { bakeProblem, isOut, rawOf } from "../game/cooking";
import { AT_ONCE, atWindow, inBulk, mostTimes, ownedOf, planCraft, stationOf } from "../game/crafting";
import { items, type ItemId } from "../game/data/items";
import { stores } from "../game/data/stores";
import { buildings, recipes, type BuildingId, type Recipe, type RecipeId } from "../game/data/recipes";
import { atStation, countItem, countOwned } from "../game/effects";
import { inSlots, slotFor, slotProblem } from "../game/furnace";
import { hearthFor, inPot } from "../game/kettle";
import { knows } from "../game/milestones";
import { needsList, type Needs } from "../game/parts";
import { isShelves, roomOn } from "../game/shelving";
import type { GameState } from "../game/state";
import { standIn, type Rejection } from "../game/turn";
import { make, reason } from "./chips";
import { duration, madeBy, recipeName } from "./hud";
import { groups } from "./search";

// Księga receptur: każda rzecz ma jeden przycisk, a brakujące półprodukty robią się po drodze same. To, co da się zrobić od razu, jest na górze. To samo w zwykłej grze, w oknie stanowiska i na wspólnej wyspie.

/** Jak się nazywa praca przy danym stanowisku. */
const works: Partial<Record<BuildingId, string>> = { kiln: "Wypal", oven: "Upiecz", forge: "Wykuj", loom: "Utkaj", tailor: "Uszyj", dryer: "Ususz" };
/** Tyle najbliższych rzeczy podpowiada strona „Teraz”. */
const SOON = 5;
const all = Object.keys(recipes) as RecipeId[];
/** Rzeczy nabite na patyk nie mają własnego miejsca w księdze: nabija je samo pieczenie. */
const onStick: ReadonlySet<RecipeId> = new Set(all.flatMap((id) => rawOf(id) ?? []));
export const isListed = (id: RecipeId): boolean => !onStick.has(id);

export interface BookView {
  button(key: string, label: string, onClick: () => void): HTMLButtonElement;
  redraw(): void;
  allowed(id: RecipeId): boolean;
  problemOf(id: RecipeId): Rejection | null;
  craft(id: RecipeId, times: number): void;
  /** Gotuje danie w garnku przy tym ogniu albo wkłada robotę do pieca, kuźni i suszarni. */
  cook(index: number, dish: RecipeId, times?: number): void;
  /** Nabija jedzenie na patyk i kuca z nim przy ogniu. */
  bake(raw: RecipeId): void;
}
interface Look { id: RecipeId; missing: [ItemId, number][]; tools: ItemId[]; /** Stanowisko albo budowla, do której trzeba podejść. */ away: BuildingId | null; /** Co jeszcze stoi na przeszkodzie. */ problem: Rejection | null; ready: boolean; spent: Needs; between: [ItemId, number][]; work: number }

export function createBook({ button, redraw, allowed, problemOf, craft, cook, bake }: BookView) {
  /** Receptura, o której gracz chce wiedzieć więcej. */
  let open: RecipeId | null = null;
  /** Receptury półproduktów otwarte dotknięciem czerwonego składnika, od pierwszej do ostatniej. */
  const trail: RecipeId[] = [];
  const known = (s: GameState) => all.filter((id) => isListed(id) && allowed(id) && knows(s, id));

  const lookAt = (s: GameState, id: RecipeId): Look => {
    const { station, upgrades } = recipes[id], raw = rawOf(id), plan = planCraft(s, raw ?? id), stuck = raw !== null && countItem(s, raw) > 0;
    const missing = stuck ? [] : needsList(plan.missing), tools = stuck ? [] : plan.tools, pot = inPot(id) && recipes[id].category === "food", at = slotFor(s, id);
    // Garnek może poczekać na ogień, a wszystko inne potrzebuje go od razu.
    const cooks = pot && hearthFor(s, id) >= 0, out = !cooks && station !== undefined && isOut(s, station);
    const away = station && !cooks && !out && at < 0 && !atStation(s, station) ? station : upgrades && !s.buildings.some((one) => one.id === upgrades) ? upgrades : null;
    const between = plan.steps.slice(0, -1).map(({ id: step, times }): [ItemId, number] => [recipes[step].result.id as ItemId, times * (recipes[step].count ?? 1)]);
    const lacks = missing.length > 0 || tools.length > 0 || away !== null;
    const problem = lacks ? null : out ? "needsFlame" : at >= 0 ? slotProblem(s, s.buildings[at]!, id) : raw ? bakeProblem(s, raw) : pot ? (cooks ? null : "noKettle") : problemOf(id);
    return { id, missing, tools, away, problem, ready: !lacks && problem === null, spent: stuck ? { [raw]: 1 } : plan.spent, between, work: plan.work + (raw ? recipes[id].work : 0) };
  };
  /** Im mniej, tym bliżej do zrobienia. */
  const far = ({ missing, tools, away }: Look) => missing.reduce((sum, [, count]) => sum + count, 0) + tools.length * 4 + (away ? 6 : 0);

  const names = (list: readonly [ItemId, number][]) => list.map(([item, count]) => `${items[item].icon} ${items[item].name.toLowerCase()} ${count}`).join(", ");
  /** Czego brakuje: jedno się zbiera, a drugie robi przy stanowisku. */
  const lacking = (missing: readonly [ItemId, number][]) => {
    const made = missing.filter(([id]) => stationOf(id)), loose = missing.filter((one) => !made.includes(one));
    // Każde stanowisko osobno, bo płótno robi krosno, a węgiel ognisko.
    const places = [...new Set(made.map(([id]) => stationOf(id)!))].map((station) => `${names(made.filter(([id]) => stationOf(id) === station))} (${buildings[station].icon} ${buildings[station].name.toLowerCase()})`);
    return [loose.length ? `Nazbieraj: ${names(loose)}.` : "", places.length ? `Najpierw zrób: ${places.join(", ")}.` : ""].filter(Boolean).join(" ");
  };

  /** Czerwony znaczek brakującej rzeczy. Gdy da się ją zrobić, dotknięcie otwiera jej recepturę. */
  const want = (s: GameState, label: string, recipe: RecipeId | undefined): HTMLElement => {
    if (!recipe || !knows(s, recipe)) return make("span", "need", label);
    const chip = button(`want-${recipe}`, `${label} ›`, () => { if (trail.at(-1) !== recipe) trail.push(recipe); redraw(); });
    chip.className = "need link";
    chip.addEventListener("click", (event) => event.stopPropagation());
    chip.addEventListener("keydown", (event) => event.stopPropagation());
    return chip;
  };
  const makes = (item: ItemId) => all.find((id) => isListed(id) && recipes[id].result.kind === "item" && recipes[id].result.id === item);
  /** Składniki wprost z receptury: ile jest, a ile trzeba. Z kilku sposobów ten, do którego jest najbliżej. */
  const ingredients = (s: GameState, id: RecipeId) => {
    const sets = [recipes[id].requirements, ...(recipes[id].or ?? [])].map(needsList), short = (set: [ItemId, number][]) => set.reduce((sum, [item, count]) => sum + Math.max(0, count - countOwned(s, item)), 0);
    return sets.reduce((best, set) => (short(set) < short(best) ? set : best)).map(([item, count]) => {
      const have = countOwned(s, item), label = `${items[item].icon} ${items[item].name} ${Math.min(have, count)}/${count}`;
      return have >= count ? make("span", "need ok", label) : want(s, label, makes(item));
    });
  };

  /** Ile się w czymś mieści, żeby łatwiej ocenić, czy warto to budować. */
  const roomNote = (result: Recipe["result"]): string | null => {
    if (result.kind !== "store") return null;
    const { id } = result, { slots, holds } = stores[id];
    if (isShelves({ kind: id })) return `Wejdzie skrzyń albo koszy: ${roomOn({ kind: id })}`;
    if (holds) return `Porcji wody: ${Math.max(...Object.values(holds))}`;
    return slots ? `Miejsca na rzeczy: ${slots}` : null;
  };

  /** Jedna receptura. `full` pokazuje od razu opis i zamienniki, a bez tego otwiera je dotknięcie. */
  const drawOne = (s: GameState, look: Look, full = false): HTMLElement => {
    const { id, missing, tools, away, problem, ready, spent, between, work } = look, recipe = recipes[id], { icon } = madeBy(id), name = recipeName(id), owned = ownedOf(s, id), raw = rawOf(id), pot = inPot(id) && recipe.category === "food", wide = full || open === id;
    const title = `${name}${recipe.count ? ` × ${recipe.count}` : ""}${owned > 0 ? ` (masz${owned > 1 ? ` ${owned}` : ""})` : ""}`, about = make("div", "about", make("h4", "", title));
    if (wide) about.append(make("p", "", recipe.purpose));
    const room = roomNote(recipe.result);
    if (room) about.append(make("p", "room", room));
    const chips = missing.length ? ingredients(s, raw ?? id) : needsList(spent).map(([item, count]) => make("span", "need ok", `${items[item].icon} ${items[item].name} ${count}`));
    chips.push(...tools.map((tool) => { const { icon: look, name: called } = items[standIn(s, tool)]; return want(s, `${look} ${called}`, makes(standIn(s, tool))); }));
    if (away) chips.push(want(s, `${buildings[away].icon} ${buildings[away].name}`, all.find((one) => recipes[one].result.kind === "building" && recipes[one].result.id === away)));
    if (chips.length) about.append(make("div", "needs", ...chips));
    const note = missing.length ? lacking(missing) : reason(problem);
    if (note) about.append(make("p", "note", note));
    if (wide) {
      if (ready && between.length) about.append(make("p", "note fine", `Po drodze powstanie samo: ${names(between)}.`));
      const sets = [recipes[raw ?? id].requirements, ...(recipes[raw ?? id].or ?? [])];
      if (sets.length > 1) about.append(make("p", "", `Sposoby: ${sets.map((set) => names(needsList(set))).join("; ")}.`));
      about.append(make("p", "", `Praca: ${duration(work)}.`));
    }
    const side: HTMLElement[] = [];
    if (ready) {
      const label = recipe.station && atWindow(id) ? works[recipe.station] ?? "Zrób" : recipe.result.kind !== "item" ? "Zbuduj" : raw ? "Upiecz" : pot ? "Ugotuj" : "Zrób";
      const go = button(id, label, () => { if (raw) bake(raw as RecipeId); else if (inSlots(id)) cook(slotFor(s, id), id); else if (pot) cook(hearthFor(s, id), id); else craft(id, 1); }), most = !raw && !pot && inBulk(id) ? mostTimes(s, id, AT_ONCE) : 0;
      go.setAttribute("aria-label", `${label}: ${name}`);
      side.push(go);
      if (most > 1) {
        const many = button(`${id}-many`, `× ${most}`, () => (inSlots(id) ? cook(slotFor(s, id), id, most) : craft(id, most)));
        many.classList.add("plain");
        many.setAttribute("aria-label", `${label} ${most} razy: ${name}`);
        side.push(many);
      }
    }
    const row = make("div", ready ? "row" : "row thin", make("span", "icon", icon), about, make("div", "side", ...side));
    row.dataset.recipe = id;
    if (!full) {
      about.tabIndex = 0;
      about.setAttribute("role", "button");
      about.setAttribute("aria-expanded", String(wide));
      const flip = () => { open = wide ? null : id; redraw(); };
      about.addEventListener("click", flip);
      about.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.code === "Space") { event.preventDefault(); flip(); } });
    }
    return row;
  };
  /** Lista: najpierw to, co da się zrobić, a potem to, czemu czegoś brakuje. */
  const list = (s: GameState, ids: readonly RecipeId[], first: RecipeId | null = null): HTMLElement[] => {
    const looks = ids.map((id) => lookAt(s, id)), ready = looks.filter((one) => one.ready), rest = looks.filter((one) => !one.ready);
    ready.sort((a, b) => Number(b.id === first) - Number(a.id === first));
    return [...ready.map((one) => drawOne(s, one)), ...(ready.length && rest.length ? [make("h3", "", "Czegoś brakuje")] : []), ...rest.map((one) => drawOne(s, one))];
  };

  return {
    known,
    /** Czy otwarta jest receptura półproduktu. */
    following: () => trail.length > 0,
    /** Zamyka półprodukty: o jeden krok albo wszystkie. */
    back(all = false): void { if (all) trail.length = 0; else trail.pop(); },
    /** Droga do półproduktu: przycisk powrotu i jego receptura. */
    trail: (s: GameState): HTMLElement[] => [button("want-back", "← Wróć", () => { trail.pop(); redraw(); }), drawOne(s, lookAt(s, trail.at(-1)!), true)],
    one: (s: GameState, id: RecipeId) => drawOne(s, lookAt(s, id), true),
    list,
    group: (s: GameState, category: Recipe["category"]) => list(s, known(s).filter((id) => recipes[id].category === category)),
    /** Strona „Teraz”: wszystko, co da się zrobić od razu, i kilka rzeczy, do których brakuje najmniej. */
    now(s: GameState): HTMLElement[] {
      // Drugi taki sam nóż nikomu się nie spieszy, a leży w swoim dziale.
      const looks = known(s).filter((id) => !(ownedOf(s, id) > 0 && recipes[id].category === "tools" && !recipes[id].count)).map((id) => lookAt(s, id)), ready = looks.filter((one) => one.ready);
      const parts = [...groups].sort(([a], [b]) => Number(a === "materials") - Number(b === "materials")).flatMap(([category, title]) => { const here = ready.filter(({ id }) => recipes[id].category === category); return here.length ? [make("h3", "", title), ...here.map((one) => drawOne(s, one))] : []; });
      // Bez noża mało co da się zrobić, więc dopóki go nie ma, jest pierwszy.
      const soon = looks.filter((one) => !one.ready && !one.problem && recipes[one.id].category !== "materials").sort((a, b) => Number(b.id === "knife") - Number(a.id === "knife") || far(a) - far(b)).slice(0, SOON);
      return [...(parts.length ? parts : [make("p", "lead", "Na razie nie masz z czego nic zrobić. Zbierz patyki, kamienie i włókna.")]), ...(soon.length ? [make("h3", "", "Niewiele brakuje"), ...soon.map((one) => drawOne(s, one))] : [])];
    },
  };
}
export type Book = ReturnType<typeof createBook>;
