import { slider } from "./slider";
import { airIn, airText, tanksIn } from "../game/air";
import { placeOn } from "../game/armour";
import { bins, canStash, pouches, pouchItem, type Pouch } from "../game/bins";
import { ownedNow as countOwned } from "../game/crafting";
import { items, type ItemId } from "../game/data/items";
import { vessels } from "../game/data/liquids";
import { isPack } from "../game/data/stores";
import { accepts, apartIn, countCommon, packed, pieceOf, slotsUsed, wornPack, type Wet, strictBag, pileSize, leavesBag } from "../game/effects";
import { favourite, isHeld, isWeapon, sideOf, usable, weaponOf, type Side, inHand } from "../game/hands";
import { tells } from "../game/mode";
import { packProblem } from "../game/packs";
import { needsList } from "../game/parts";
import type { Bin, GameState, InventorySlot } from "../game/state";
import { splittable } from "../game/storage";
import { canHold, countItem } from "../game/turn";
import { conditionOf, honeProblem, mendNeeds, mendProblem, wearsOut, worthMending } from "../game/upkeep";
import { make, need } from "./chips";
import { useVerb } from "./hud";
import { quickSlots } from "../game/quick";
import { iconOf, kindsIn, level, lookOf, pileKey, pileName, piles, type Pile } from "./piles";

// Plecak: kafelki z rzeczami i karta wybranej rzeczy. To samo okno widać w zwykłej grze i na wspólnej wyspie, więc każda zmiana działa w obu.

/** Co gracz robi z rzeczami. Zwykła gra robi to od razu, a wspólna wyspa wysyła życzenie. */
export interface PackActions {
  eat(id: ItemId, apart?: number): void;
  hold(id: ItemId | null, side?: Side, apart?: number, index?: number): void;
  /** Wybiera broń do walki. Null: znowu ta najsilniejsza. */
  arm(id: ItemId | null): void;
  drop(id: ItemId, amount?: number, wet?: Wet, which?: { apart?: number | undefined; index?: number }): void;
  split(id: ItemId, quantity: number, how?: { index?: number; each?: boolean }): void;
  join(id: ItemId, apart: number): void;
  stash(id: ItemId, bin: Bin | null, which: { apart?: number | undefined; index?: number }): void;
  putOn(index: number): void;
  hone(index: number): void;
  mend(index: number): void;
  /** Zdejmuje plecak z rzeczami. Bez tego plecak zostaje na plecach. */
  packOff?(id: ItemId, carry: boolean): void;
  /** Kładzie narzędzie na pasku szybkiego dostępu. Wspólna wyspa nie ma jeszcze paska. */
  pin?(index: number, id: ItemId): void;
}
interface Tools {
  button(key: string, label: string, run: () => void): HTMLButtonElement;
  careful(key: string, label: string, question: string, run: () => void): HTMLButtonElement;
  row(icon: string, title: string, text: string, needs: Node[], side: Node[], note?: string): HTMLElement;
  redraw(): void;
  actions: PackActions;
}
const spoilText = ({ quantity, old = 0 }: { quantity: number; old?: number } = { quantity: 0 }) => (old === 0 ? "Wytrzyma jeszcze jedną noc, po drugiej się zepsuje." : old >= quantity ? "Zepsuje się tej nocy." : `Tej nocy zepsuje się ${old} szt., a reszta po następnej.`);
/** Powietrze w butlach. Bez podpowiedzi widać tylko, które są puste. */
export const airOf = (state: GameState | null, list: readonly InventorySlot[]) => (!state || tells(state) ? airText(list) : tanksIn(list).map((one) => (airIn(one) > 0 ? "jest" : "pusta")).join(", "));
/**
 * Kładzie kartę wybranej rzeczy na jej kafelku. Wołane po przywróceniu przewinięcia. Przy nowym wyborze okno
 * przewija się tak, żeby cała karta była widoczna, a potem karta stoi w miejscu razem z rzeczami.
 */
export function pinCard(body: HTMLElement): void {
  const card = body.querySelector<HTMLElement>(".picked"), tile = body.querySelector<HTMLElement>('.picks [aria-pressed="true"]');
  if (!card) return void delete body.dataset.pinned;
  const head = body.querySelector<HTMLElement>(".vitals")?.offsetHeight ?? 0;
  const at = tile ? tile.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop : body.scrollTop + head;
  card.style.top = `${at}px`;
  const key = tile?.dataset.key ?? "";
  if (body.dataset.pinned === key) return;
  body.dataset.pinned = key;
  const below = at + card.offsetHeight + 8 - body.scrollTop - body.clientHeight;
  if (below > 0) body.scrollTop += Math.min(below, at - head - body.scrollTop);
  else if (at - head < body.scrollTop) body.scrollTop = at - head;
}

/** Krótki napis na osobnym okienku: stan narzędzia, powietrze w butli albo jedzenie, które zepsuje się o świcie. */
export const stateText = (state: GameState | null, slot: InventorySlot): string => (slot.id === "airTank" ? airOf(state, [slot]) : wearsOut(slot.id) && items[slot.id].stack === 1 ? `stan ${Math.max(1, Math.floor(conditionOf(slot)))}` : slot.old && slot.old >= slot.quantity && (!state || tells(state)) ? "do świtu" : "");

export function createPack({ button, careful, row, redraw: draw, actions }: Tools) {
  /** Czy pod okienkiem na broń widać listę do wyboru. */
  let arming = false;
  /** Rzecz wybrana w plecaku. */
  let taken: ItemId | null = null, takenWet: Wet = false, takenApart: number | undefined;
  /** Który z takich samych kafelków został dotknięty. */
  let takenCopy = 0;
  /** Ile sztuk gracz chce wydzielić do osobnego okienka. */
  let parting: { id: ItemId; count: number } | null = null;
  /** Ile sztuk wybranej rzeczy gracz chce wyrzucić. Null oznacza, że jeszcze o tym nie myśli. */
  let tossing: { id: ItemId; count: number } | null = null;
  const tileOf = (key: string, id: ItemId, count: number, label: string, onClick: () => void, name = items[id].name, icon = items[id].icon) => {
    const tile = button(key, "", onClick);
    tile.className = "tile";
    tile.append(make("span", "icon", icon), make("b", "", count > 1 ? String(count) : ""), make("small", "", name));
    tile.setAttribute("aria-label", label);
    return tile;
  };
  /** Wybór, ile sztuk wyrzucić. */
  const tossRow = (id: ItemId, count: number, owned: number) => {
    let amount = count;
    const go = button("toss-go", "", () => { tossing = null; actions.drop(id, amount, takenWet, { apart: takenApart }); draw(); }), back = button("toss-back", "Anuluj", () => { tossing = null; draw(); });
    back.classList.add("plain");
    const pick = slider("toss", owned, count, (next) => { amount = next; tossing = { id, count: next }; go.textContent = `Wyrzuć ${next}`; });
    return make("div", "toss", pick, make("div", "ends", go, back));
  };
  /** Wybór, ile sztuk wydzielić ze wspólnego stosu do osobnego okienka. */
  const partRow = (id: ItemId, count: number, most: number) => {
    let amount = count;
    const go = button("part-go", "", () => { parting = null; taken = null; actions.split(id, amount); }), back = button("part-back", "Anuluj", () => { parting = null; draw(); });
    back.classList.add("plain");
    const pick = slider("part", most, count, (next) => { amount = next; parting = { id, count: next }; go.textContent = `Wydziel ${next}`; });
    return make("div", "toss", pick, make("div", "ends", go, button("part-each", "Każda osobno", () => { parting = null; taken = null; actions.split(id, 1, { each: true }); }), back));
  };
  /** Które miejsce na pasku szybkiego dostępu ma zająć ta rzecz. */
  const pinRow = (s: GameState, id: ItemId) => {
    const slots = quickSlots(s);
    return make("div", "pins-row", make("p", "", "Miejsce na pasku:"), make("div", "pins-slots", ...slots.map((one, at) => {
      const pick = button(`quick-${at}`, one === id ? items[id].icon : String(at + 1), () => actions.pin!(at, id));
      pick.setAttribute("aria-pressed", String(one === id));
      pick.setAttribute("aria-label", `Miejsce ${at + 1}`);
      return pick;
    })));
  };
  /** „Użyj” albo „Schowaj”. Broni i narzędzi nie układa się w rękach: rzecz jest w użyciu albo nie. */
  const useButton = (s: GameState, id: ItemId, inUse: boolean, key = "", which: { apart?: number | undefined; index?: number } = {}) => !usable(id) || !canHold(s, id) ? [] : [inUse
    ? button(`stow-${id}`, "Schowaj", () => { taken = null; actions.hold(null, sideOf(id)); })
    : button(`grip-${id}${key}`, "✋ Użyj", () => { taken = null; actions.hold(id, sideOf(id), which.apart, which.index); })];
  /** Okienko na broń do walki: jedna wybrana broń, która sama trafia do ręki, gdy ktoś atakuje. */
  const armory = (s: GameState): HTMLElement[] => {
    const own = [...new Set(s.inventory.map(({ id }) => id).filter(isWeapon))], chosen = favourite(s), best = chosen ?? weaponOf({ ...s, hand: null });
    if (!own.length) return [];
    const slot = tileOf("weapon-slot", best ?? own[0]!, 1, `Broń do walki: ${best ? items[best].name : "brak"}. Zmień`, () => { arming = !arming; draw(); }, best ? items[best].name : "Wybierz", best ? items[best].icon : "⚔️");
    slot.setAttribute("aria-expanded", String(arming));
    const box = make("div", "armory", slot, make("p", "", make("b", "", "⚔️ Broń do walki"), make("span", "", chosen ? "Sama trafia do ręki, gdy ktoś atakuje." : "Teraz sama najmocniejsza. Dotknij, żeby wybrać.")));
    if (!arming) return [box];
    const pick = (key: string, id: ItemId | null, on: boolean, name: string, icon: string) => { const tile = tileOf(key, id ?? own[0]!, 1, name, () => { arming = false; taken = null; actions.arm(id); draw(); }, name, icon); tile.setAttribute("aria-pressed", String(on)); return tile; };
    return [box, make("div", "tiles", ...own.map((id) => pick(`weapon-${id}`, id, chosen === id, items[id].name, items[id].icon)), pick("weapon-best", null, chosen === null, "Najlepsza", "🏆"))];
  };
  /** Nazwa schowka i ile ma zajętych miejsc. */
  const heading = (s: GameState, pouch: Pouch) => {
    const { lists, slots } = pouches(s), pack = wornPack(s), one = pouch === "pack" ? pack : pouch === "sheath" ? "sheath" as const : pouchItem(s, pouch);
    return `${one ? items[one].icon : "🎒"} ${pouch === "pack" ? (pack ? "Plecak" : "Kieszenie") : items[one!].name} ${slotsUsed(lists[pouch], strictBag(s))}/${slots[pouch]}`;
  };
  /**
   * Pasek u góry okna, pod którym przewijają się rzeczy: zdrowie, głód, pragnienie i stamina, a niżej miejsca
   * w każdym schowku. Przy wybranym jedzeniu widać też, ile go przybędzie.
   */
  const vitals = (s: GameState): HTMLElement => {
    const kinds = taken ? (vessels[taken] ? kindsIn(piles(s.inventory).find(({ id, wet }) => id === taken && wet === takenWet)?.inside ?? {}) : [taken]) : [], gives = kinds.map((id) => items[id].restores).find(Boolean);
    const { lists, slots } = pouches(s);
    const room = (["pack", ...bins] as const).filter((pouch) => slots[pouch]).map((pouch) => make("span", slotsUsed(lists[pouch], strictBag(s)) >= slots[pouch] ? "low" : "", `${heading(s, pouch)} · wolne ${Math.max(0, slots[pouch] - slotsUsed(lists[pouch]))}`));
    return make("div", "vitals", make("div", "stats", ...([["health", "❤️", "Zdrowie"], ["hunger", "🍖", "Głód"], ["thirst", "💧", "Pragnienie"], ["stamina", "💪", "Stamina"]] as const).map(([stat, icon, title]) => {
      const now = Math.ceil(s[stat]), more = stat === "stamina" ? 0 : Math.max(-now, Math.min(100 - now, gives?.[stat] ?? 0)), one = make("span", now < 25 ? "low" : "", `${icon} ${now}`);
      one.title = title;
      if (more !== 0 && tells(s)) one.append(make("b", more > 0 ? "" : "less", more > 0 ? `+${more}` : `−${-more}`));
      return one;
    })), make("div", "room-bar", ...room));
  };
  /** Wybrana rzecz: opis i wszystko, co da się z nią zrobić. Karta otwiera się na samym kafelku, patrz `pinCard`. */
  const card = (s: GameState): HTMLElement | null => {
    const id = taken, lit = id === "torch" && s.light > 0;
    if (!id || !(s.inventory.some((one) => one.id === id) || lit)) return null;
    const card = make("div", "picked"), { name, icon, restores, stack, purpose, spoils, guard, hold, block } = items[id];
    const gains = !tells(s) ? "" : restores ? [restores.hunger && `sytość +${restores.hunger}`, restores.thirst && `napojenie +${restores.thirst}`, restores.health && `zdrowie +${restores.health}`].filter(Boolean).join(", ") + (spoils ? `. ${spoilText(s.inventory.find((one) => one.id === id))}` : "") + (purpose ? `. ${purpose}` : "") : guard ? `Rany mniejsze o ${guard.blocks}%.` : purpose ?? "";
    const held = isHeld(s, id), weapon = !tells(s) ? "" : held && typeof hold === "number" && hold < 1 ? `Zwierzęta ranią cię słabiej o ${Math.round((1 - hold) * 100)}%.` : held && hold === "light" ? "Świeci w ciemności i odstrasza zwierzęta." : held && block ? `Zatrzymuje ${Math.round((1 - block) * 100)}% każdego ciosu.` : "";
    const own = apartIn(s.inventory, id, takenApart), grip = useButton(s, id, held && (!own || pieceOf(s.inventory, id, true) === own), "", { apart: takenApart });
    if (!own) takenApart = undefined;
    const vessel = vessels[id] && !wearsOut(id) ? piles(s.inventory).filter((one) => one.id === id) : [], pile = vessel.find(({ wet }) => wet === takenWet) ?? vessel[0];
    if (pile) {
      // Naczynie i woda w nim to dla gracza jedna rzecz: pije się z niego, wylewa i wyrzuca je razem z wodą.
      const { count, wet, inside } = pile, kinds = kindsIn(inside), many = stack > 1 && count > 1, ends = grip.splice(0);
      takenWet = wet;
      for (const kind of kinds) if (items[kind].restores) ends.unshift(button(`eat-${kind}`, kinds.length > 1 ? `Pij: ${items[kind].name.toLowerCase()}` : useVerb(kind), () => actions.eat(kind)));
      for (const kind of kinds) ends.push(careful(`pour-${kind}`, "Wylej", "Na pewno?", () => actions.drop(kind, inside[kind])));
      if (tossing && (tossing.id !== id || !many)) tossing = null;
      if (!many) ends.push(careful(`drop-${id}`, "Wyrzuć", "Na pewno?", () => actions.drop(id, 1, wet)));
      else if (!tossing) { const start = button(`drop-${id}`, "Wyrzuć", () => { tossing = { id, count: 1 }; draw(); }); start.classList.add("plain"); ends.push(start); }
      const one = row(iconOf(pile), `${pileName(pile)}${count > 1 ? ` × ${count}` : ""}`, wet ? `W środku: ${level(pile)}. ${kinds.includes("dirtyWater") ? items.dirtyWater.purpose : tells(s) ? `${kinds.map((kind) => `Porcja: napojenie +${items[kind].restores!.thirst}`).join(", ")}.` : ""}` : `Puste. Mieści porcji wody: ${vessels[id]}.`, [], []);
      one.querySelector(".side")!.replaceWith(button("unpick", "✕", () => { taken = null; draw(); }));
      card.append(one, make("div", "ends", ...ends));
      if (tossing) card.append(tossRow(id, Math.min(tossing.count, count), count));
      return card;
    }
    // Wspólny stos i osobne okienka mają osobne karty. Gdy wspólnego już nie ma, widać wszystkie sztuki.
    const common = countCommon(s.inventory, id), shown = (slot: InventorySlot) => slot.id === id && (own ? slot === own : common === 0 || slot.apart === undefined);
    s.inventory.forEach((slot, index) => {
      // Wszystkie butle są w jednym wierszu, bo różnią się tylko powietrzem.
      if (!shown(slot) || (id === "airTank" && card.childElementCount)) return;
      const { quantity, wear = 0 } = slot, mending = wearsOut(id) && worthMending(slot) ? mendNeeds(slot) : null, first = card.childElementCount === 0, held = pieceOf(s.inventory, id, true) === slot;
      // Każda sztuka ze stosu ma własny przycisk, żeby dało się wziąć tę w lepszym stanie bez rozdzielania.
      const side = own || stack > 1 || id === "airTank" ? grip.splice(0) : useButton(s, id, held && isHeld(s, id), first ? "" : `-${index}`, { index });
      if (restores) side.push(button(`eat-${id}`, useVerb(id), () => actions.eat(id, takenApart)));
      if (isWeapon(id) && first && favourite(s) !== id) side.push(button(`arm-${id}`, "⚔️ Do walki", () => { taken = null; actions.arm(id); }));
      if (placeOn(id)) side.push(button(`on-${index}`, "Załóż", () => actions.putOn(index)));
      if (honeProblem(s, index) === null) side.push(button(`hone-${index}`, "Naostrz", () => actions.hone(index)));
      if (mending) {
        const go = button(`mend-${index}`, "Napraw", () => actions.mend(index));
        go.disabled = mendProblem(s, index) !== null;
        side.push(go);
      }
      // Kurtka, pas i pochwa to osobne schowki.
      if (canStash(id)) for (const bin of bins) {
        const pouch = pouchItem(s, bin);
        if (pouch && slot.bin !== bin && accepts(bin, id)) side.push(button(`stash-${bin}-${index}`, { body: "Do kurtki", belt: "Do pasa", sheath: "Do pochwy" }[bin], () => { taken = null; actions.stash(id, bin, own ? { apart: own.apart } : { index }); }));
        else if (pouch && slot.bin === bin) side.push(button(`unstash-${index}`, "Do plecaka", () => { taken = null; actions.stash(id, null, own ? { apart: own.apart } : { index }); }));
      }
      const owned = own ? own.quantity : common || countItem(s, id), many = stack > 1 && owned > 1;
      if (tossing && (tossing.id !== id || !many)) tossing = null;
      // Z kilku sztuk gracz wybiera, ile wyrzuca. Jedną potwierdza drugim dotknięciem.
      if (!many) side.push(careful(`drop-${id}-${index}`, "Wyrzuć", "Na pewno?", () => isPack(id) && actions.packOff && !packProblem(s) ? actions.packOff(id, false) : actions.drop(id, undefined, undefined, id === "airTank" ? { apart: takenApart } : { index })));
      if (own && !slot.make) side.push(button("part-join", "Na wspólny stos", () => { taken = null; takenApart = undefined; actions.join(id, own.apart!); }));
      else if (stack === 1 && id !== "airTank" && common > 1) side.push(button(`part-one-${index}`, "Osobno", () => actions.split(id, 1, { index })));
      if (many && !tossing) { const start = button(`drop-${id}-${index}`, "Wyrzuć", () => { tossing = { id, count: 1 }; draw(); }); start.classList.add("plain"); side.push(start); }
      if (parting && (parting.id !== id || common < 2 || own)) parting = null;
      if (!own && !parting && splittable(id) && common > 1 && (stack > 1 || id === "airTank")) side.push(button("part", "Rozdziel", () => { parting = { id, count: 1 }; tossing = null; draw(); }));
      const look = lookOf(id, slot.make), one = row(look.icon, id === "sharpStick" ? `${name}${owned > 1 ? ` × ${owned}` : ""} · stan ${100 - (s.stickWear ?? 0)}` : id === "airTank" ? `${name}${owned > 1 ? ` × ${owned}` : ""}` : stack === 1 ? `${look.name}${wearsOut(id) ? ` · stan ${Math.max(1, Math.floor(conditionOf(slot)))}${wear < 0 ? ", mocne ostrze" : "/100"}` : ""}${held && isHeld(s, id) ? ", w użyciu" : ""}` : `${name} × ${quantity}`, [id === "airTank" && `Powietrze: ${airOf(s, s.inventory.filter(shown))}.`, gains, weapon].filter(Boolean).join(" "),
        mending ? needsList(mending).map(([one, count]) => need(one, countOwned(s, one), count)) : [], [], mending && mendProblem(s, index) === "needsWorkshop" ? "Naprawisz w warsztacie." : "");
      one.querySelector(".side")!.replaceWith(button("unpick", "✕", () => { taken = null; draw(); }));
      card.append(one, make("div", "ends", ...side));
      if (tossing && card.querySelector(".toss") === null) card.append(tossRow(id, Math.min(tossing.count, owned), owned));
      if (parting && card.querySelector(".toss") === null) card.append(partRow(id, Math.min(parting.count, common - 1), common - 1));
    });
    if (!own && stack === 1 && id !== "airTank" && splittable(id) && common > 1) card.append(make("div", "ends", button("part-each", "Rozdziel: każda osobno", () => { taken = null; actions.split(id, 1, { each: true }); })));
    if (!card.childElementCount) card.append(row(icon, name, `Pali się. ${weapon}`, [], []), make("div", "ends", ...grip));
    if (actions.pin && usable(id) && canHold(s, id)) card.append(pinRow(s, id));
    return card;
  };
  /** Wszystkie schowki, każdy z kafelkami. */
  const shelves = (s: GameState): HTMLElement[] => {
    const found: HTMLElement[] = armory(s);
    // Rzecz z ręki nie leży w plecaku, więc ma tu swój wiersz z przyciskiem.
    for (const side of ["right", "left"] as const) {
      const id = inHand(s, side);
      // Dotknięcie otwiera kartę rzeczy, żeby dało się ją obejrzeć, naostrzyć i naprawić.
      if (id && leavesBag(id)) found.push(make("div", "held-row", button(`held-${id}`, `${items[id].icon} W ręce: ${items[id].name}`, () => { taken = taken === id ? null : id; takenWet = false; takenApart = pieceOf(s.inventory, id, true)?.apart; takenCopy = 0; draw(); }), button(`unhand-${id}`, "Schowaj", () => { taken = null; actions.hold(null, side); })));
    }
    const pack = wornPack(s), { lists, slots } = pouches(s), order = ["food", "tool", "material"], rank = (id: ItemId) => (canHold(s, id) && (items[id].category === "tool" || (items[id].strike ?? 0) > 9) ? -1 : order.indexOf(items[id].category));
    // Plecak i kieszenie kurtki to osobne schowki, każdy ze swoim licznikiem.
    for (const pouch of ["pack", ...bins] as const) {
      if (!slots[pouch]) continue;
      found.push(make("h3", "", heading(s, pouch)));
      // Skąd biorą się miejsca, żeby liczba zgadzała się z tą w zakładce „Ubranie”.
      if (pouch === "pack" && pack) found.push(make("p", "room", `Kieszenie ${slots.pack - items[pack].carry!} + plecak ${items[pack].carry}`));
      // Zapalonej pochodni nie ma już na liście rzeczy.
      const rest: Pile[] = [...piles(lists[pouch]), ...(pouch === "pack" && s.light > 0 && !isHeld(s, "torch") && !packed(s).some(({ id }) => id === "torch") ? [{ id: "torch" as const, count: 0, wet: false, inside: {} }] : [])].sort((a, b) => rank(a.id) - rank(b.id));
      // W trudniejszych trybach każde zajęte miejsce ma własny kafelek.
      const size = (id: ItemId, count: number) => (strictBag(s) && count > 0 ? pileSize(id, true) : Math.max(1, count));
      const tiled = rest.flatMap((pile) => Array.from({ length: Math.max(1, Math.ceil(pile.count / size(pile.id, pile.count))) }, (_, copy) => ({ ...pile, copy, count: Math.min(size(pile.id, pile.count), pile.count - copy * size(pile.id, pile.count)) })));
      if (rest.length) found.push(make("div", "tiles picks", ...tiled.map((pile) => {
        const { id, count, wet, copy } = pile, key = `${pileKey(pile)}${copy ? `-${copy + 1}` : ""}`, name = pileName(pile), on = taken === id && takenApart === pile.apart && (!vessels[id] || takenWet === wet) && takenCopy === copy;
        const tile = tileOf(`pick-${pouch === "pack" ? "" : `${pouch}-`}${key}`, id, count, `${name}, sztuk: ${count}`, () => { taken = on ? null : id; takenWet = wet; takenApart = pile.apart; takenCopy = copy; draw(); }, name, iconOf(pile));
        if (pile.slot && stateText(s, pile.slot)) tile.append(make("em", "", stateText(s, pile.slot)));
        tile.setAttribute("aria-pressed", String(on));
        // To, czego postać teraz używa.
        if (isHeld(s, id) && !copy && (pile.apart === undefined ? pieceOf(s.inventory, id, true)?.apart === undefined : pile.slot === pieceOf(s.inventory, id, true))) tile.append(make("i", "side", "✋"));
        return tile;
      })));
      else found.push(make("p", "lead", pouch === "pack" ? "Plecak jest pusty." : "Pusto."));
    }
    return found;
  };
  return { shelves, card, vitals, clear() { taken = null; arming = false; } };
}
