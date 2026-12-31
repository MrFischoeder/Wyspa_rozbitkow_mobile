import { describe, expect, test } from "vitest";
import { WELLS, GUTTER } from "../src/game/data/crops";
import { skyPlan, weatherAhead } from "../src/game/weather";
import { isMill, MILL, mills, windChance, type MillId } from "../src/game/data/mills";
import { doChore, millOffer, wellOffer } from "../src/game/chores";
import { irrigate, runsOf } from "../src/game/gutters";
import { millNews, roomForLoad } from "../src/game/milling";
import { isGoodMill, isRisky, turnMills, windAhead } from "../src/game/mills";
import { craft } from "../src/game/actions";
import { breakDown } from "../src/game/moving";
import { loadGame, SAVE_KEY, SAVE_VERSION } from "../src/game/save";
import type { Building, GameState } from "../src/game/state";
import { countItem, passTime, type TurnResult } from "../src/game/turn";
import type { ItemId } from "../src/game/data/items";
import { game, memoryStore, rejection } from "./helpers";

const at = (id: Building["id"], x = 0, z = 0, more: Partial<Building> = {}): Building => ({ id, zone: 0, x, z, turn: 0, ...more });
const camp = (...buildings: Building[]): GameState => ({ ...game(), position: { x: 0, z: 0 }, buildings, stormDay: 9999, day: 2, minute: 480, weather: "sunny" });
const give = (state: GameState, id: ItemId, quantity: number): GameState => ({ ...state, inventory: [...state.inventory, { id, quantity }] });
/** Najbliższy ranek, w którym przez cały blok wieje z tą siłą. */
const windy = (state: GameState, level: number): GameState => { for (let day = 2; day < 900; day++) { const then = { ...state, day, minute: 9 * 60, stormDay: 9999 }; if (windAhead(then) === level && windAhead(then, 179) === level) return then; } throw new Error("nie wieje"); };
const blow = (state: GameState, minutes: number): TurnResult => { const turn: TurnResult = { state: structuredClone(state), events: [] }; turnMills(turn, minutes); return turn; };
const act = (state: GameState) => doChore(state, millOffer(state)!.chore!, { x: 0, y: 0, z: 0 });

describe("wiatr", () => {
  test("zmienia się co trzy godziny, zawsze tak samo dla tego samego świata", () => {
    const state = camp(), hours = Array.from({ length: 24 * 40 }, (_, i) => windAhead({ ...state, day: 1 + Math.floor(i / 24), minute: ((i % 24) * 60 + 360) % 1440 }));
    expect(new Set(hours)).toEqual(new Set([0, 1, 2, 3]));
    for (let i = 0; i < hours.length; i += 3) expect(new Set(hours.slice(i, i + 3)).size).toBe(1);
    // W dzień pracuje się częściej, niż stoi, a wichura jest rzadka.
    const days = hours.filter((_, i) => i % 24 < 12), share = (level: number) => days.filter((one) => one === level).length / days.length;
    expect(share(0)).toBeLessThan(0.35);
    expect(share(3)).toBeLessThan(0.1);
    for (const chances of Object.values(windChance)) expect((chances as readonly number[]).reduce((a, b) => a + b, 0)).toBe(100);
  });
  test("prognoza zgadza się z tym, co przyjdzie, a przed burzą trzeba zwinąć skrzydła", () => {
    const state = camp();
    for (let i = 0; i < 30; i++) expect(windAhead(state, i * 30)).toBe(windAhead({ ...state, minute: state.minute + i * 30, weather: weatherAhead(state, i * 30) }));
    expect(isRisky({ ...state, weather: "storm" })).toBe(true);
    // Pół godziny przed burzą z planu też jest się czego bać.
    const plan = skyPlan({ ...state, day: 7, stormDay: 7 }), { from } = plan.find(({ weather }) => weather === "storm")!, soon = { ...state, day: 7, stormDay: 7, minute: (360 + from - 30) % 1440, weather: "cloudy" as const };
    if (windAhead(soon, 60) === 3) expect(isRisky(soon)).toBe(true);
    expect(isRisky({ ...windy(state, 1) })).toBe(false);
  });
});
describe("wiatraki", () => {
  test("młynek i tartak przerabiają wsad, pompa nabiera wody, a w ciszy wszystko stoi", () => {
    const list = [at("windQuern", 0, 0, { load: 5 }), at("windSaw", 5, 0, { load: 2 }), at("windPump", 9, 0, { water: 0 })];
    const good = blow(windy(camp(...list), 2), 59).state.buildings;
    expect(good.map(({ load, goods }) => [load, goods])).toEqual([[1, 8], [undefined, undefined], [undefined, undefined]].map((one, i) => (i === 1 ? [undefined, 8] : one)));
    expect(good[2]!.water).toBeCloseTo(59 / 12);
    const slow = blow(windy(camp(...list), 1), 59).state.buildings;
    expect(slow[0]!.goods).toBe(4);
    expect(blow(windy(camp(...list), 0), 180).state.buildings).toEqual(list);
  });
  test("praca po kawałku daje tyle samo co na raz i nie przelewa zbiornika", () => {
    let one = windy(camp(at("windQuern", 0, 0, { load: 4 })), 2);
    const whole = blow(one, 48).state.buildings[0];
    for (let i = 0; i < 48; i++) one = { ...blow(one, 1).state, minute: one.minute + 1 };
    expect(one.buildings[0]!.goods).toBe(whole!.goods);
    expect(whole).toMatchObject({ goods: 8 });
    expect(whole!.load).toBeUndefined();
    expect(blow(windy(camp(at("windPump", 0, 0, { water: 19.9 })), 2), 59).state.buildings[0]!.water).toBe(20);
  });
  test("wichura łamie rozwinięte skrzydła, zwinięte są bezpieczne", () => {
    const storm: GameState = { ...camp(...Array.from({ length: 30 }, (_, i) => at("windSaw", i * 4, 0, i % 2 ? { sails: "furled" } : {}))), weather: "storm" };
    const turn = blow(storm, 24 * 60 - 1), broken = turn.state.buildings.filter(({ sails }) => sails === "broken").length;
    expect(broken).toBeGreaterThan(8);
    expect(turn.state.buildings.filter((_, i) => i % 2).every(({ sails }) => sails === "furled")).toBe(true);
    expect(turn.events.filter(({ type }) => type === "millBroke")).toHaveLength(broken);
  });
  test("ostrzega przed wichurą tylko, gdy jest co zwijać", () => {
    let found = 0;
    for (let day = 2; day < 400 && !found; day++) {
      const state = { ...camp(at("windPump")), day, minute: 360 + 60 };
      if (windAhead(state) === 3 || windAhead(state, 121) !== 3) continue;
      found++;
      expect(blow(state, 125).events.filter(({ type }) => type.startsWith("gale")).map(({ type }) => type)).toEqual(["galeComing", "galeBlows"]);
      expect(blow({ ...state, buildings: [at("windPump", 0, 0, { sails: "furled" })] }, 125).events).toEqual([]);
    }
    expect(found).toBe(1);
  });
  test("zacina się rzadko i tylko w czasie pracy", () => {
    const run = (more: Partial<Building>) => { let jams = 0; for (let i = 0; i < 40; i++) jams += blow({ ...windy(camp(...Array.from({ length: 20 }, () => at("windQuern", 0, 0, more))), 2), rng: i * 977 + 1 }, 60).events.filter(({ type }) => type === "millJammed").length; return jams / 800; };
    expect(run({ load: 12 })).toBeGreaterThan(0.005);
    expect(run({ load: 12 })).toBeLessThan(0.05);
    expect(run({})).toBe(0);
  });
  test("jeden przycisk prowadzi przez całą pracę: włóż, zbierz, odblokuj, zwiń, napraw", () => {
    let state = windy(give(camp(at("windQuern", 1, 0)), "corn", 20), 2);
    expect(millOffer(state)).toMatchObject({ verb: "Włóż" });
    state = act(state).state;
    expect([state.buildings[0]!.load, countItem(state, "corn")]).toEqual([mills.windQuern.room, 8]);
    expect(millOffer(state)).toBeNull();
    state = { ...state, buildings: [{ ...state.buildings[0]!, goods: 6, load: 9 }] };
    expect(millOffer(state)).toMatchObject({ verb: "Zbierz" });
    state = act(state).state;
    expect([state.buildings[0]!.goods, countItem(state, "flour"), roomForLoad(state, state.buildings[0]!)]).toEqual([undefined, 6, 3]);
    state = act({ ...state, buildings: [{ ...state.buildings[0]!, jammed: true }] }).state;
    expect(state.buildings[0]!.jammed).toBeUndefined();
    const storm: GameState = { ...state, weather: "storm" };
    expect(millOffer(storm)).toMatchObject({ verb: "Zwiń" });
    const furled = act({ ...storm, buildings: [{ ...storm.buildings[0]!, load: 12 }] }).state;
    expect(furled.buildings[0]!.sails).toBe("furled");
    expect(millOffer(furled)).toBeNull();
    expect(millOffer({ ...furled, weather: "sunny" })).toMatchObject({ verb: "Rozwiń" });
    expect(act({ ...furled, weather: "sunny" }).state.buildings[0]!.sails).toBeUndefined();
    const broken: GameState = { ...state, buildings: [{ ...state.buildings[0]!, sails: "broken" }], inventory: state.inventory.filter(({ id }) => id !== "stick" && id !== "leaf") };
    expect(rejection(act(broken))).toBe("missingMaterials");
    expect(act(give(give(broken, "stick", 3), "leaf", 4)).state.buildings[0]!.sails).toBeUndefined();
  });
  test("pełnego wiatraka nie da się rozebrać", () => {
    for (const more of [{ load: 2 }, { goods: 2 }]) expect(rejection(breakDown({ ...give(camp(at("windSaw", 1, 0, more)), "crowbar", 1), hand: "crowbar" }, 0))).toBe("storeNotEmpty");
  });
  test("obok wiatraka widać wiatr i to, co jest w środku", () => {
    const state = windy(camp(), 2);
    expect(millNews(state, at("windQuern", 0, 0, { load: 5, goods: 2 }))).toMatch(/Dobry wiatr.*kukurydza × 5, praca na 1 godz.*mąka × 2/);
    expect(millNews(state, at("windPump", 0, 0, { water: 7.4 }))).toContain("woda 7/20");
  });
  test("zapis przyjmuje wiatraki, a zepsutych danych nie", () => {
    const list = [at("windQuern", 0, 0, { load: 3, goods: 2, part: 0.4, sails: "furled" }), at("windPump", 5, 0, { water: 3.5, jammed: true }), at("aqueduct", 9, 0, { clogged: true }), at("basin", 12, 0, { water: 24 })];
    const load = (buildings: unknown[]) => { const store = memoryStore(); store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: { ...game(), buildings } })); return loadGame(store); };
    expect(load(list)?.buildings).toEqual(list);
    for (const wrong of [{ load: -1 }, { load: 99 }, { sails: "x" }, { part: 0.5 }, { goods: 1.5 }]) expect(isGoodMill({ id: "windQuern", ...wrong }), JSON.stringify(wrong)).toBe(false);
    expect(isGoodMill({ id: "bed", load: 1 })).toBe(false);
    expect((Object.keys(mills) as MillId[]).every(isMill)).toBe(true);
  });
});
describe("młyn wodny i zapora", () => {
  const mill = (x = 0, more: Partial<Building> = {}) => at("waterMill", x, 0, { deck: 1, ...more }), dam = (x: number) => at("dam", x, 0, { deck: 1.6, span: 9 });
  test("miele w ciszy, napędza maszyny w pobliżu, a zapora podwaja tempo", () => {
    const list = [mill(0, { load: 5 }), at("windQuern", 20, 0, { load: 5, sails: "broken" }), at("windSaw", 40, 0, { load: 4 })], calm = (all: Building[]) => blow(windy(camp(...all), 0), 24).state.buildings.map(({ goods }) => goods);
    expect(calm(list)).toEqual([4, 4, undefined]);
    expect(calm([...list, dam(30)])).toEqual([8, 8, undefined, undefined]);
    expect(calm([...list, dam(60)])).toEqual([4, 4, undefined, undefined]);
    // Zepsuta maszyna stoi, dopóki ktoś jej nie odblokuje.
    expect(calm([mill(), at("windQuern", 5, 0, { load: 5, jammed: true })])).toEqual([undefined, undefined]);
  });
  test("mocny wiatr dalej pomaga, a przy kole nic się nie zacina i młyna nie dotyczy wichura", () => {
    expect(blow({ ...windy(camp(mill(), at("windQuern", 5, 0, { load: 12 })), 2), weather: "storm" }, 24).state.buildings[1]!.goods).toBeGreaterThanOrEqual(4);
    let jams = 0;
    for (let i = 0; i < 40; i++) jams += blow({ ...windy(camp(mill(), ...Array.from({ length: 20 }, () => at("windQuern", 5, 0, { load: 12 }))), 1), rng: i * 977 + 1 }, 60).events.length;
    expect(jams).toBe(0);
    expect(blow({ ...camp(mill(0, { load: 12 })), weather: "storm" }, 24 * 60 - 1).events).toEqual([]);
  });
  test("jeden przycisk: włóż, zbierz, a skrzydła napędzanego wiatraka mogą poczekać", () => {
    let state = give(camp(mill(1)), "corn", 20);
    expect(millOffer({ ...state, weather: "storm" })).toMatchObject({ verb: "Włóż" });
    state = act(state).state;
    expect(state.buildings[0]!.load).toBe(mills.waterMill.room);
    expect(millOffer({ ...state, weather: "storm" })).toBeNull();
    const ready = { ...state, buildings: [{ ...state.buildings[0]!, goods: 6, load: 9 }] };
    expect(countItem(act(ready).state, "flour")).toBe(6);
    const near = camp(mill(12), at("windQuern", 1, 0, { goods: 4, sails: "broken" }));
    expect(millOffer(near)).toMatchObject({ verb: "Zbierz" });
    expect(millOffer({ ...near, buildings: [mill(12), at("windQuern", 1, 0, { sails: "broken" })] })).toMatchObject({ verb: "Napraw" });
    expect(millNews(ready, ready.buildings[0]!)).toMatch(/Rzeka obraca koło.*jeszcze 2 godz/);
    expect(millNews({ ...ready, buildings: [...ready.buildings, dam(9)] }, ready.buildings[0]!)).toMatch(/dwa razy szybciej.*jeszcze 1 godz/);
  });
  test("bez rzeki się ich nie zbuduje, a zapis pilnuje wysokości i długości", () => {
    const rich = { ...camp(), inventory: (["axe", "hammer"] as const).map((id) => ({ id, quantity: 1 })).concat((["plank", "wood", "stone", "twine"] as const).map((id) => ({ id, quantity: 9 })) as never) } as GameState, spot = { x: 3, z: 0, turn: 0 };
    for (const id of ["waterMill", "dam"] as const) expect(rejection(craft(rich, id, spot))).toBe("notHere");
    expect(rejection(craft(rich, "dam", { ...spot, deck: 1 } as never))).toBe("notHere");
    const built = craft(craft(rich, "waterMill", { ...spot, deck: 1 } as never).state, "dam", { x: 12, z: 0, turn: 0, deck: 1.6, span: 9 } as never);
    expect(rejection(built)).toBe("missingMaterials");
    const load = (buildings: unknown[]) => { const store = memoryStore(); store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: { ...game(), buildings } })); return loadGame(store); };
    const good = [mill(0, { load: 3, goods: 2, part: 0.4 }), dam(10)];
    expect(load(good)?.buildings).toEqual(good);
    for (const wrong of [at("waterMill"), at("dam", 0, 0, { deck: 1 }), mill(0, { span: 4 }), mill(0, { sails: "furled" }), mill(0, { jammed: true })]) expect(load([wrong])).toBeNull();
  });
});
describe("akwedukty", () => {
  test("słupy niosą wodę dalej niż rynienki i wypełniają zbiornik, z którego piją grządki", () => {
    const list = [at("windPump", 0, 0, { water: 20 }), at("aqueduct", 18, 0), at("aqueduct", 36, 0), at("basin", 54, 0, { water: 0 }), at("bed", 62, 0, { gutter: true })];
    expect(runsOf(list)).toEqual([{ bed: 1, from: 0, well: 0 }, { bed: 2, from: 1, well: 0 }, { bed: 3, from: 2, well: 0 }, { bed: 4, from: 3, well: 3 }]);
    irrigate(list);
    expect([list[0]!.water, list[3]!.water]).toEqual([0, 20]);
    list[4]!.crop = { kind: "corn", grown: 0, watered: false, compost: false };
    irrigate(list);
    expect(list[4]!.crop.watered).toBe(true);
    expect(list[3]!.water).toBe(20 - GUTTER.sip);
    // Bez słupa po drodze woda nie dopłynie.
    expect(runsOf(list.filter((_, i) => i !== 2)).some(({ bed }) => bed === 2)).toBe(false);
  });
  test("zatkany słup zatrzymuje wodę, ale zbiornik oddaje to, co ma", () => {
    const crop = { kind: "corn" as const, grown: 0, watered: false, compost: false };
    const list = [at("windPump", 0, 0, { water: 20 }), at("aqueduct", 18, 0, { clogged: true }), at("basin", 36, 0, { water: 5 }), at("bed", 44, 0, { gutter: true, crop })];
    irrigate(list);
    expect(list.map(({ water }) => water)).toEqual([20, undefined, 4, undefined]);
    expect(list[3]!.crop!.watered).toBe(true);
  });
  test("zatkany słup czyści ten sam przycisk co rynienkę", async () => {
    const { gardenOffer } = await import("../src/game/chores"), state = camp(at("aqueduct", 1, 0, { clogged: true })), offer = gardenOffer(state)!;
    expect(doChore(state, offer.chore!, { x: 0, y: 0, z: 0 }).state.buildings[0]!.clogged).toBeUndefined();
  });
  test("pompa i zbiornik same z ziemi nie nabierają, a pusty mówi, na co czeka", () => {
    const state = camp(at("basin", 1, 0, { water: 0 })), turn: TurnResult = { state: structuredClone(state), events: [] };
    passTime(turn, 600);
    expect(turn.state.buildings[0]!.water).toBe(0);
    expect(wellOffer(state)?.detail).toContain("akweduktem");
    expect(wellOffer(camp(at("windPump", 1, 0, { water: 0 })))?.detail).toContain("wiatr");
    expect([WELLS.windPump.holds, WELLS.basin.holds, MILL.block]).toEqual([20, 24, 180]);
  });
});
