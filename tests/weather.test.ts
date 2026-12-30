import { describe, expect, it } from "vitest";
import { STORM } from "../src/game/data/balance";
import { FRONT, isWet, mornings, weathers, type WeatherId } from "../src/game/data/weather";
import { windAhead } from "../src/game/mills";
import { doze } from "../src/game/night";
import { newGame } from "../src/game/state";
import { passTime } from "../src/game/turn";
import type { GameState } from "../src/game/state";
import { plannedAt, skyPlan } from "../src/game/weather";
import { game, seeds } from "./helpers";

const DAY = 24 * 60, plans = seeds(40).flatMap((seed) => Array.from({ length: 30 }, (_, i) => skyPlan({ seed, day: i + 2, stormDay: 0 })));
const pass = (state: GameState, minutes: number, effort: "light" | "sleep" = "light") => { const turn = { state: structuredClone(state), events: [] as ReturnType<typeof doze>["events"] }; passTime(turn, minutes, effort); return turn; };

describe("pogoda", () => {
  it("plan wypełnia całą dobę, a szanse sumują się do 100", () => {
    for (const plan of plans) {
      expect([plan[0]!.from, plan.at(-1)!.to]).toEqual([0, DAY]);
      plan.forEach((one, i) => { expect(one.to).toBeGreaterThan(one.from); if (i) expect(one.from).toBe(plan[i - 1]!.to); });
    }
    for (const chances of [mornings, ...Object.values(weathers).map(({ then }) => then)]) expect(Object.values(chances).reduce((a, b) => a + b, 0)).toBe(100);
  });
  it("przeważa słońce, a każda pogoda czasem się trafia", () => {
    const share: Record<WeatherId, number> = { sunny: 0, cloudy: 0, rain: 0, downpour: 0, windy: 0, storm: 0 };
    for (const { from, to, weather } of plans.flat()) share[weather] += ((to - from) / DAY / plans.length) * 100;
    expect(share.sunny).toBeGreaterThan(50);
    for (const id of ["cloudy", "rain", "downpour", "windy"] as const) { expect(share[id], id).toBeGreaterThan(3); expect(share[id], id).toBeLessThan(22); }
    expect(share.storm).toBe(0);
    // W ciągu doby pogoda zmienia się po kilka razy.
    expect(plans.reduce((sum, plan) => sum + plan.length, 0) / plans.length).toBeGreaterThan(4);
  });
  it("ulewa jest krótka i ma losową długość, a słabszy deszcz trwa dłużej", () => {
    const long = (id: WeatherId) => plans.flat().filter(({ weather, to }) => weather === id && to < DAY).map(({ from, to }) => to - from), mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    expect(Math.max(...long("downpour"))).toBeLessThanOrEqual(weathers.downpour.lasts[1]);
    expect(new Set(long("downpour")).size).toBeGreaterThan(6);
    expect(mean(long("rain"))).toBeGreaterThan(mean(long("downpour")) * 2);
  });
  it("w dniu burzy najpierw się chmurzy, a burza mija przed nocą", () => {
    for (const seed of seeds(80)) {
      const plan = skyPlan({ seed, day: 7, stormDay: 7 }), at = plan.findIndex(({ weather }) => weather === "storm"), storm = plan[at]!;
      expect(plan.filter(({ weather }) => weather === "storm")).toHaveLength(1);
      expect(plan[at - 1]).toMatchObject({ weather: "cloudy", from: storm.from - FRONT.clouds });
      expect(storm.from).toBeGreaterThanOrEqual(FRONT.from[0]);
      expect(storm.to).toBeLessThan(DAY);
    }
  });
  it("pierwszy dzień zaczyna się słońcem", () => {
    for (const seed of seeds(50)) { expect(newGame(seed).weather).toBe("sunny"); expect(plannedAt({ seed, day: 1, stormDay: 4 }, FRONT.first - 1)).toBe("sunny"); }
  });
  it("zegar prowadzi pogodę według planu, małymi i dużymi krokami tak samo", () => {
    for (const seed of seeds(12)) {
      let slow = newGame(seed);
      for (let i = 0; i < 6 * 24; i++) {
        slow = { ...pass({ ...slow, hunger: 100, thirst: 100, health: 100 }, 10).state, stormDay: slow.stormDay };
        if (slow.minute % 60 === 5) expect(slow.weather).toBe(plannedAt(slow, (slow.minute - 360 + DAY) % DAY));
      }
      const fast = pass(newGame(seed), 6 * 24 * 10, "sleep").state;
      expect(fast.weather).toBe(slow.weather);
    }
  });
  it("mówi o zmianie na dworze, a śpiącemu i w jaskini nie", () => {
    const seed = seeds(200).find((one) => skyPlan({ seed: one, day: 3, stormDay: 9 })[1]!.weather === "downpour")!, from = skyPlan({ seed, day: 3, stormDay: 9 })[1]!.from, before = game({ seed, day: 3, stormDay: 9, weather: "sunny", minute: 360 + from - 5 });
    expect(pass(before, 10).events).toContainEqual({ type: "skyChanged", weather: "downpour", after: "sunny" });
    expect(pass(before, 10).state.weather).toBe("downpour");
    for (const quiet of [pass({ ...before, site: 0 }, 10), pass(before, 10, "sleep")]) { expect(quiet.events.some(({ type }) => type === "skyChanged")).toBe(false); expect(quiet.state.weather).toBe("downpour"); }
  });
  it("w trakcie deszczu grządki same się podlewają", () => {
    const bed = { id: "bed" as const, zone: 0, x: 1, z: 0, turn: 0, crop: { kind: "corn" as const, grown: 0, watered: false } };
    for (const weather of ["sunny", "rain", "downpour"] as const) expect(pass(game({ weather, minute: 600, buildings: [bed] }), 1).state.buildings[0]!.crop!.watered, weather).toBe(isWet(weather));
  });
  it("burza moczy tylko tego, kto nie ma dachu, i raz na burzę", () => {
    const seed = 5, plan = skyPlan({ seed, day: 7, stormDay: 7 }), { to } = plan.find(({ weather }) => weather === "storm")!, at = (more: Partial<GameState>) => pass(game({ seed, day: 7, stormDay: 7, weather: "storm", minute: (360 + to - 5) % DAY, position: { x: 0, z: 0 }, ...more }), 10);
    expect(at({}).events.filter((one) => one.type === "damaged" && one.cause === "storm")).toHaveLength(1);
    expect(at({ buildings: [{ id: "shelter", zone: 0, x: 1, z: 0, turn: 0 }] }).events.some((one) => one.type === "damaged")).toBe(false);
  });
  it("po burzy o świcie leżą nowe rzeczy, a następna przychodzi za kilka dni", () => {
    const { state, events } = pass(game({ day: 7, stormDay: 7, weather: "sunny", minute: 350, buildings: [] }), 20);
    expect(events.some(({ type }) => type === "stormPassed")).toBe(true);
    expect(state.stormDay - 7).toBeGreaterThanOrEqual(STORM.every[0]);
    expect(state.stormDay - 7).toBeLessThanOrEqual(STORM.every[1]);
  });
  it("silny wiatr to prawie zawsze wichura, także nocą", () => {
    let gales = 0, all = 0;
    for (const seed of seeds(40)) for (const minute of [600, 1300]) { all++; if (windAhead({ seed, day: 3, minute, weather: "windy", stormDay: 9 }) === 3) gales++; }
    expect(gales / all).toBeGreaterThan(0.75);
  });
});
