import { expect, it } from "vitest";
import { canCatchRain, catchRain } from "../src/game/actions";
import { fillings, countItem } from "../src/game/effects";
import { game } from "./helpers";
import type { GameState } from "../src/game/state";

const thirsty = (extra: Partial<GameState> = {}): GameState => ({ ...game(), weather: "rain", hand: "coconutCup", inventory: [{ id: "bottle", quantity: 1 }, { id: "coconutCup", quantity: 2 }], ...extra });
const cup = (state: GameState) => fillings(state.inventory).find(({ id }) => id === "coconutCup")!;

it("deszcz napełnia po jednym kokosie, choć butelka leży w plecaku wcześniej", () => {
  let state = thirsty();
  expect(canCatchRain(state)).toBe(true);
  for (const full of [1, 2]) {
    state = catchRain(state).state;
    expect(countItem(state, "water")).toBe(full);
    expect(cup(state).wet).toBe(full);
    expect(fillings(state.inventory).find(({ id }) => id === "bottle")!.empty).toBe(1);
  }
  expect(canCatchRain(state)).toBe(false);
  expect(catchRain(state).events).toContainEqual({ type: "actionRejected", reason: "needsEmptyVessel" });
});

it("tylko w deszczu, pod gołym niebem i z kokosem w ręce, a pragnienie może być dowolne", () => {
  expect(canCatchRain(thirsty({ thirst: 100 }))).toBe(true);
  expect(canCatchRain(thirsty({ weather: "sunny" }))).toBe(false);
  expect(canCatchRain(thirsty({ swimming: true }))).toBe(false);
  expect(canCatchRain(thirsty({ hand: null }))).toBe(false);
  expect(canCatchRain(thirsty({ hand: "bottle" }))).toBe(false);
  expect(catchRain(thirsty({ weather: "sunny" })).state.inventory).toEqual(thirsty().inventory);
});

it("woda w butelce zostaje w butelce, a deszcz trafia do kokosa", () => {
  const state = catchRain(thirsty({ inventory: [{ id: "bottle", quantity: 1 }, { id: "coconutCup", quantity: 1 }, { id: "water", quantity: 2 }] })).state;
  expect([countItem(state, "water"), cup(state).inside.water, fillings(state.inventory).find(({ id }) => id === "bottle")!.inside.water]).toEqual([3, 1, 2]);
});
