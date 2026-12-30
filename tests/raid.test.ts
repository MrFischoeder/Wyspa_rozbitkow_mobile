import { describe, expect, it } from "vitest";
import { CLOCK } from "../src/game/data/balance";
import { creatures } from "../src/game/data/creatures";
import { fences, GUARD, RAID, raiderKind, SLINGER, toughness } from "../src/game/data/raid";
import { canoes } from "../src/world/raiders";
import { batter, endRaid, joinRaid, loadSlinger, markFence, mendFence, pelt, pillage, sling, trample, wing } from "../src/game/defence";
import { hitCreature } from "../src/game/fight";
import { baseHeart, fallen, isRouted, isWarned, raiderId, raidSize } from "../src/game/raid";
import { loadGame, saveGame } from "../src/game/save";
import type { GameState, Raid, Store } from "../src/game/state";
import { craft, paddle, wait } from "../src/game/actions";
import { slingerOffer } from "../src/game/chores";
import { breakDown } from "../src/game/moving";
import { game, memoryStore } from "./helpers";

const box = (kind: Store["kind"], x: number, items: [string, number][]): Store => ({ kind, zone: 1, x, z: 0, turn: 0, items: items.map(([id, quantity]) => ({ id: id as "fish", quantity })) });
const thing = (id: GameState["buildings"][number]["id"], x: number, z = 4) => ({ id, zone: 1, x, z, turn: 0 });
const base = (more: Partial<GameState> = {}): GameState => game({
  day: 20, minute: 10 * 60, zone: 1, position: { x: 0, z: 0 },
  stores: [box("chest", 3, [["smokedFish", 12], ["corn", 6]]), box("woodshed", -3, [["wood", 10]]), { ...box("cot", 8, []), z: 2 }],
  buildings: ["campfire", "workshop", "bed", "bed", "bed", "bed", "loom", "kiln", "shelter"].map((id, i) => thing(id as "bed", i * 2 - 8)), ...more,
});
const raid = (more: Partial<Raid> = {}): Raid => ({ day: 20, zone: 1, phase: "ashore", left: 100, size: 4, loot: [], ...more });
const types = (r: { events: readonly { type: string }[] }) => r.events.map(({ type }) => type);

describe("proste sposoby obrony", () => {
  const armed = (load?: number, stones = 30) => game({ zone: 1, position: { x: 0, z: 0 }, inventory: [{ id: "hammer", quantity: 1 }, { id: "stone", quantity: stones }], buildings: [{ ...thing("slinger", 1, 1), ...(load && { load }) }] });
  const stones = ({ inventory }: GameState) => inventory.filter(({ id }) => id === "stone").reduce((sum, { quantity }) => sum + quantity, 0);
  it("miotacz ładuje się jednym przyciskiem do pełna", () => {
    expect(slingerOffer(armed())).toMatchObject({ verb: "Załaduj", chore: { what: "arm", index: 0 } });
    const { state } = loadSlinger(armed(), 0);
    expect([state.buildings[0]!.load, stones(state)]).toEqual([SLINGER.room, 30 - SLINGER.room]);
    expect(slingerOffer(state)).toBeNull();
    expect(slingerOffer(armed(undefined, 0))).toBeNull();
    expect(types(loadSlinger(armed(undefined, 0), 0))).toEqual(["actionRejected"]);
    const store = memoryStore();
    saveGame(store, state);
    expect(loadGame(store)).toEqual(state);
  });
  it("każdy rzut zabiera kamień, a trafiony kanibal jest ranny", () => {
    const once = sling(armed(2), 0), empty = sling(once.state, 0);
    expect(once.state.buildings[0]!.load).toBe(1);
    expect(types(empty)).toEqual(["slingerEmpty"]);
    expect(types(sling(empty.state, 0))).toEqual(["actionRejected"]);
    const state = base({ raid: raid({ seen: true }) }), hit = pelt(state, { id: raiderId(state.raid!, 0), kind: raiderKind(0), zone: 1 });
    expect(hit.state.hunted[1]![0]!.hurt).toBe(SLINGER.hurts);
  });
  it("rozebrany oddaje kamienie", () => expect(stones(breakDown({ ...armed(7, 1), hand: "hammer" }, 0).state)).toBe(8));
  it("kołatki słychać dalej, niż widać łodzie, ale nie na całej wyspie", () => {
    const at = (x: number, extra: GameState["buildings"] = []) => { const state = base({ position: { x, z: 0 }, buildings: [...base().buildings, ...extra] }); return isWarned(state, baseHeart(state)!); };
    expect([at(150), at(150, [thing("rattle", 3)]), at(200, [thing("rattle", 3)]), at(200, [thing("bell", 3)])]).toEqual([false, true, false, true]);
  });
  it("pod nieobecność gracza strachy i załadowane miotacze pomagają, a kamieni ubywa", () => {
    const away = (extra: GameState["buildings"]) => wait(base({ zone: 1, position: { x: 300, z: 0 }, buildings: [...base().buildings, ...extra], raid: raid({ left: 1, size: 2 }) }), 2);
    const report = (r: ReturnType<typeof away>) => r.events.find((e) => e.type === "raidReport") as { stolen: unknown[] };
    expect(report(away([])).stolen.length).toBeGreaterThan(0);
    const strong = away([{ ...thing("slinger", 1), load: 10 }, { ...thing("slinger", 2), load: 3 }, thing("scarecrow", 3), thing("scarecrow", 4)]);
    expect(report(strong).stolen).toEqual([]);
    expect(strong.state.buildings.filter(({ id }) => id === "slinger").map(({ load }) => load)).toEqual([10 - GUARD.spends, undefined]);
  });
});

describe("kiedy przypływają", () => {
  it("przypływają co tydzień, pierwszy raz siódmego", () => {
    expect(wait(base({ day: RAID.every - 1, minute: 600, weather: "cloudy" }), 6).state.raid).toBeUndefined();
    const first = wait(base({ day: RAID.every, minute: 600, weather: "cloudy" }), 6).state;
    expect([first.raid?.size, first.raidDay]).toEqual([2, RAID.every]);
    const { raid: _, ...after } = first;
    expect(wait({ ...after, day: first.raidDay! + RAID.every - 1 }, 6).state.raid).toBeUndefined();
    expect(wait({ ...after, day: first.raidDay! + RAID.every }, 6).state.raid).toBeDefined();
  });
  it("wystarczy ognisko, a bez niczego nie ma po co przypływać", () => {
    const poor = { day: RAID.every, minute: 600, weather: "cloudy" as const, houses: [], stores: [] };
    expect(wait(base({ ...poor, buildings: [thing("campfire", 0)] }), 6).state.raid).toBeDefined();
    expect(wait(base({ ...poor, buildings: [] }), 6).state.raid).toBeUndefined();
  });
  it("łodzie wysadzają napastników i odpływają", () => {
    const landing = { x: 0, z: 100, out: { x: 0, z: 1 }, away: 100 }, at = (left: number) => canoes({ raid: raid({ left }) }, landing);
    expect(at(RAID.stays)).toHaveLength(2);
    expect(at(RAID.stays - 30 * CLOCK.perSecond)[0]!.z).toBeGreaterThan(at(RAID.stays)[0]!.z + 20);
    expect(at(RAID.stays - 120 * CLOCK.perSecond)).toEqual([]);
  });
  it("sama obrona to jeszcze nie baza", () => {
    const only = base({ houses: [], stores: [], buildings: [thing("palisade", 1), thing("watchtower", 5), thing("bell", 7), thing("pier", 9)] });
    expect(baseHeart(only)).toBeNull();
  });
  it("łodzie widać wcześniej, z wieży dwa razy wcześniej, a potem lądują", () => {
    const plain = wait(base({ day: 20 }), 6), tower = wait(base({ day: 20, buildings: [...base().buildings, thing("watchtower", 5)] }), 6);
    expect(types(plain)).toContain("raidSighted");
    expect(plain.state.raid!.left).toBe(RAID.warning);
    expect(tower.state.raid!.left).toBe(RAID.warning + RAID.lookout);
    const ashore = wait(plain.state, RAID.warning + 1);
    expect(types(ashore)).toContain("raidLanded");
    expect(ashore.state.raid).toMatchObject({ phase: "ashore", size: raidSize(plain.state) });
  });
  it("w nocy i w burzę czekają", () => {
    expect(wait(base({ day: 20, minute: 23 * 60 }), 6).state.raid).toBeUndefined();
    expect(wait(base({ day: 20, weather: "storm" }), 6).state.raid).toBeUndefined();
  });
  it("z daleka ostrzega tylko dzwon", () => {
    const far = base({ position: { x: 300, z: 0 } }), heart = baseHeart(far)!;
    expect(isWarned(far, heart)).toBe(false);
    expect(isWarned({ ...far, buildings: [...far.buildings, thing("bell", 0)] }, heart)).toBe(true);
  });
  it("z każdą falą przypływa ich o jednego więcej, ale nie bez końca", () => {
    expect([undefined, 1, 2, 3].map((raids) => raidSize({ raids }))).toEqual([2, 3, 4, 5]);
    expect(raidSize({ raids: 50 })).toBe(RAID.size[1]);
    // Kolejna fala liczy się po każdym najeździe, także takim, którego gracz nie widział.
    let state = base({ position: { x: 300, z: 0 } });
    const seen: number[] = [];
    for (let wave = 0; wave < 3; wave++) {
      state = wait({ ...state, day: state.day + RAID.every, minute: 600, weather: "cloudy" }, 6).state;
      seen.push(state.raid!.size);
      state = wait(wait(state, RAID.warning + RAID.lookout + 1).state, RAID.stays + 1).state;
      expect(state.raid).toBeUndefined();
    }
    expect([seen, state.raids]).toEqual([[2, 3, 4], 3]);
  });
});

describe("walka o bazę", () => {
  it("skradzione rzeczy wracają po wygranej, a przepadają po przegranej", () => {
    const joined = joinRaid(base({ raid: raid() })).state, robbed = pillage(joined, 0).state;
    expect(robbed.stores[0]!.items.find(({ id }) => id === "smokedFish")!.quantity).toBe(12 - RAID.grabs);
    expect(robbed.raid!.loot).toEqual([{ id: "smokedFish", quantity: RAID.grabs }]);
    let state = robbed;
    expect(isRouted(state)).toBe(false);
    for (const nth of [0, 1, 2, 3]) while (!fallen(state).includes(nth)) state = hitCreature({ ...state, stamina: 100 }, { id: raiderId(state.raid!, nth), kind: raiderKind(nth), zone: 1 }).state;
    expect(isRouted(state)).toBe(true);
    const won = endRaid(state), count = (s: GameState) => [...s.inventory, ...s.stores.flatMap(({ items }) => items)].filter(({ id }) => id === "smokedFish").reduce((sum, { quantity }) => sum + quantity, 0);
    expect(won.events.find(({ type }) => type === "raidOver")).toMatchObject({ won: true });
    expect(count(won.state)).toBe(12);
    expect(won.state.raid).toBeUndefined();
    const lost = endRaid(robbed);
    expect(lost.events).toContainEqual({ type: "raidOver", won: false, stolen: robbed.raid!.loot });
    expect(count(lost.state)).toBe(12 - RAID.grabs);
  });
  it("ciężkiego drewna nie wynoszą", () => { expect(types(pillage(base({ raid: raid() }), 1))).toContain("actionRejected"); });
  it("znacznik palisady jest w zapisie, a wkopany odcinek z niego znika", () => {
    const spots = [{ x: 0, z: 0, turn: 0 }, { x: 2.4, z: 0, turn: 0 }], store = memoryStore();
    const state = markFence(game({ inventory: [{ id: "axe", quantity: 1 }, { id: "hammer", quantity: 1 }, { id: "wood", quantity: 4 }, { id: "twine", quantity: 4 }] }), spots);
    saveGame(store, state);
    expect(loadGame(store)!.fencePlan).toEqual(spots);
    const built = craft(state, "palisade", { x: 2.4, z: 0, turn: 0 });
    expect(built.state.buildings.map(({ id }) => id)).toEqual(["palisade"]);
    expect(built.state.fencePlan).toEqual([spots[0]]);
    expect(markFence(state, [])).not.toHaveProperty("fencePlan");
  });
  it("palisada wytrzymuje kilka uderzeń i da się ją naprawić", () => {
    let state = base({ raid: raid(), buildings: [thing("palisade", 0, 1)], inventory: [{ id: "wood", quantity: 2 }] });
    for (let i = 1; i < toughness.palisade!.hits; i++) state = batter(state, 0).state;
    const mended = mendFence(state, 0);
    expect(mended.state.buildings[0]!.hurt).toBeUndefined();
    expect(mended.state.inventory[0]!.quantity).toBe(1);
    const broken = batter(state, 0);
    expect(broken.state.buildings).toHaveLength(0);
    expect(types(broken)).toContain("fenceBroken");
  });
  it("pale ranią tylko napastników", () => {
    const state = base({ raid: raid() }), id = raiderId(state.raid!, 0);
    expect(wing(state, { id, kind: raiderKind(0), zone: 1 }).state.hunted[1]).toMatchObject([{ id, hurt: RAID.spikes }]);
    expect(types(wing(state, { id: 3, kind: "wildBoar", zone: 1 }))).toContain("actionRejected");
  });
  it("dobrej obrony nikt nie sforsuje pod nieobecność gracza", () => {
    const away = { position: { x: 400, z: 0 }, raid: raid({ left: 1 }) }, bare = wait(base(away), 2), walls = Array.from({ length: 24 }, (_, i) => thing("palisade", i - 12, 9));
    const guarded = wait(base({ ...away, buildings: [...base().buildings, ...walls, thing("watchtower", 5), thing("bell", 6)] }), 2);
    const stolen = (r: typeof bare) => r.events.flatMap((e) => (e.type === "raidReport" ? e.stolen : [])).reduce((sum, { quantity }) => sum + quantity, 0);
    expect(types(guarded)).toContain("raidReport");
    expect(stolen(bare)).toBeGreaterThan(stolen(guarded) + 4);
    expect(bare.state.raid).toBeUndefined();
  });
  it("najazd zapisuje się i wczytuje", () => {
    const store = memoryStore(), state = { ...pillage(base({ raid: raid(), raidIn: 0 }), 0).state };
    saveGame(store, state);
    expect(loadGame(store)?.raid).toEqual(state.raid);
  });
  it("dane mają sens", () => {
    expect(RAID.warning / CLOCK.perSecond).toBeGreaterThan(30);
    expect(fences).toHaveLength(3);
    for (const nth of [0, 1, 2]) expect(creatures[raiderKind(nth)].threat).toBeDefined();
  });
});

describe("po obozie idą śladem rozbitka", () => {
  const walls = Array.from({ length: 12 }, (_, i) => thing("palisade", i - 6, 9)), beds = () => [{ ...thing("bed", 1, 2), crop: { kind: "corn" as const, grown: 1, watered: false } }];
  const gone = (more: Partial<GameState> = {}) => wait(base({ position: { x: 400, z: 0 }, buildings: [...base().buildings, ...walls, ...beds()], raids: 2, raid: raid({ left: RAID.stays - RAID.plunder }), ...more }), 2);
  const fences = (state: GameState) => state.buildings.filter(({ id }) => id === "palisade").length;
  it("w obozie niszczą najwyżej kilka rzeczy: najpierw mur, a dom zostaje", () => {
    const after = gone({ raids: 0, raid: raid({ left: 1 }) });
    expect(walls.length - fences(after.state)).toBeGreaterThan(0);
    expect(walls.length - fences(after.state)).toBeLessThanOrEqual(RAID.wreck[0]);
    expect(after.state.buildings.filter(({ id }) => id !== "palisade")).toHaveLength(base().buildings.length + 1);
  });
  it("w walce też przestają burzyć i deptać po kilku zniszczeniach", () => {
    let state = base({ buildings: [...walls.map((one) => ({ ...one, hurt: toughness.palisade!.hits - 1 })), ...beds()], raid: raid({ seen: true }) });
    for (let i = 0; i < 6; i++) state = batter(state, 0).state;
    expect(walls.length - fences(state)).toBe(RAID.wreck[0]);
    expect(types(trample(state, state.buildings.length - 1))).toContain("actionRejected");
    const bed = base({ buildings: beds(), raid: raid({ seen: true }) });
    expect(trample(bed, 0).state.buildings[0]!.crop).toBeUndefined();
  });
  it("od trzeciej fali słychać bębny i dwóch rusza za graczem z tym, co zabrali", () => {
    const after = gone();
    expect(types(after)).toEqual(expect.arrayContaining(["raidReport", "raidHunt"]));
    expect(after.state.raid).toMatchObject({ hunt: true, size: RAID.trackers });
    expect(after.state.raid!.loot.length).toBeGreaterThan(0);
    expect(gone({ raids: 1, raid: raid({ left: 1 }) }).state.raid).toBeUndefined();
    const found = wait(after.state, RAID.trail);
    expect(types(found)).toContain("raidFound");
    expect(found.state.raid).toMatchObject({ seen: true, hunt: true });
  });
  it("rezygnują w wodzie i o zmroku", () => {
    const hunt = gone().state;
    for (const changes of [{ swimming: true }, { minute: CLOCK.dusk }]) {
      const water = "swimming" in changes, after = water ? paddle({ ...hunt, ...changes }, 1, false) : wait({ ...hunt, ...changes }, 1);
      expect(types(after)).toContain("raidOver");
      expect(after.state.raid).toBeUndefined();
    }
  });
  it("pokonani oddają to, co nieśli z obozu", () => {
    const hunt = wait(gone().state, RAID.trail).state, id = (nth: number) => raiderId(hunt.raid!, nth);
    const dead = { ...hunt, hunted: { 1: [0, 1].map((nth) => ({ id: id(nth), hurt: 500, day: hunt.day })) } };
    const after = endRaid(dead);
    expect(after.events.find((e) => e.type === "raidOver")).toMatchObject({ won: true });
    expect(after.state.raid).toBeUndefined();
  });
  it("pościg zapisuje się i wczytuje", () => {
    const store = memoryStore(), state = gone().state;
    saveGame(store, state);
    expect(loadGame(store)?.raid).toEqual(state.raid);
  });
});

it("napadają najbogatszy obóz i trzymają się go do końca", () => {
  const far = (id: GameState["buildings"][number]["id"], x: number) => ({ ...thing(id, x), z: 0 });
  const poor = base({ buildings: [far("workshop", 0), far("campfire", 2)], stores: [] });
  expect(baseHeart(poor)).toMatchObject({ x: 0 });
  const two = base({ buildings: [...poor.buildings, far("shelter", 200), far("campfire", 202), far("loom", 204)], stores: [box("chest", 205, [["smokedFish", 60]])] });
  expect(baseHeart(two)).toMatchObject({ x: 200 });
  expect(baseHeart({ ...two, raid: raid({ camp: { x: 0, z: 4 } }) })).toMatchObject({ x: 0, z: 4 });
  const store = memoryStore(), state = { ...two, raid: raid({ camp: { x: 200, z: 4 } }) };
  saveGame(store, state);
  expect(loadGame(store)?.raid?.camp).toEqual({ x: 200, z: 4 });
});
