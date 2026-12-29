import { describe, expect, it } from "vitest";
import { craft } from "../src/game/actions";
import { planCraft } from "../src/game/crafting";
import { items, type ItemId } from "../src/game/data/items";
import { isHandMove } from "../src/game/data/meals";
import { recipes, type RecipeId } from "../src/game/data/recipes";
import { craftSteps, handworkOf, STEP } from "../src/game/steps";
import { countItem } from "../src/game/turn";
import { isMeal, jobTime, stageOf, working } from "../src/models/moves";
import { game, rejection } from "./helpers";

const having = (list: Partial<Record<ItemId, number>>) => game({ inventory: Object.entries(list).map(([id, quantity]) => ({ id: id as ItemId, quantity })) });

describe("wytwarzanie krok po kroku", () => {
  it("nóż: najpierw ostrze i sznurek, a dopiero z nich nóż", () => {
    let state = having({ stone: 2, stick: 1, fiber: 3 });
    const steps = craftSteps(state, "knife");
    expect(steps.map(({ id }) => id)).toEqual(["blade", "twine", "knife"]);
    for (const { id, times, seconds } of steps) {
      expect(seconds).toBeGreaterThanOrEqual(STEP.least);
      state = craft(state, id, undefined, times).state;
      expect(countItem(state, recipes[id].result.id as ItemId), id).toBe(1);
    }
    expect(state.inventory.map(({ id }) => id)).toEqual(["knife"]);
  });
  it("mięso na patyku: struganie, a potem nabicie jednego kawałka", () => {
    let state = having({ stick: 3, knife: 1, meat: 2 });
    const steps = craftSteps(state, "meatOnStick");
    expect(steps.map(({ id }) => id)).toEqual(["carveStick", "meatOnStick"]);
    expect(steps.map(({ id }) => handworkOf(state, id).job)).toEqual(["carve", "skewer"]);
    for (const { id } of steps) state = craft(state, id).state;
    expect([countItem(state, "meatOnStick"), countItem(state, "meat"), countItem(state, "stick")]).toEqual([1, 1, 2]);
  });
  it("gotowy półprodukt skraca drogę, a z niczego nie robi się nic", () => {
    expect(craftSteps(having({ blade: 1, stick: 1, twine: 1 }), "knife")).toHaveLength(1);
    expect(craftSteps(having({}), "knife")).toHaveLength(1);
  });
  it("każda receptura rozłożona na kroki daje to samo, co zrobiona naraz", () => {
    let split = 0;
    for (const id of Object.keys(recipes) as RecipeId[]) {
      if (recipes[id].result.kind !== "item" || recipes[id].station) continue;
      // Same surowce: to, z czego powstają półprodukty.
      const plan = planCraft(having({ knife: 1, axe: 1, hammer: 1, saw: 1, needle: 1, shovel: 1 }), id), have = having({ knife: 1, axe: 1, hammer: 1, saw: 1, needle: 1, shovel: 1, ...Object.fromEntries(Object.entries(plan.missing).filter(([one]) => !items[one as ItemId].heavy)) });
      const whole = craft(have, id);
      if (rejection(whole) !== null && rejection(whole) !== undefined) continue;
      const steps = craftSteps(have, id);
      let now = have;
      for (const step of steps) { const next = craft(now, step.id, undefined, step.times, step.set); expect(rejection(next) ?? null, `${id}: ${step.id}`).toBeNull(); now = next.state; }
      const sum = (s: typeof now) => { const all: Record<string, number> = {}; for (const one of s.inventory) all[one.id] = (all[one.id] ?? 0) + one.quantity; return all; };
      expect(sum(now), id).toEqual(sum(whole.state));
      if (steps.length > 1) split++;
    }
    expect(split).toBeGreaterThan(15);
  });
});

describe("ruchy przy wytwarzaniu", () => {
  it("każda rzecz robiona w rękach ma swój ruch, a na końcu ją widać", () => {
    for (const id of Object.keys(recipes) as RecipeId[]) {
      const { result } = recipes[id], { job, food } = handworkOf(having({}), id, undefined, 4);
      expect(jobTime(job), id).toBeGreaterThan(0);
      if (result.kind !== "item" || !food) continue;
      const end = stageOf(3.9, job, food);
      expect([end.job, end.food?.id], id).toEqual(["show", result.id]);
      expect(stageOf(1, job, food).job, id).toBe(job);
      if (isHandMove(job)) expect(isMeal(job)).toBe(true);
    }
  });
  it("dłonie w każdej chwili są przed postacią i w zasięgu ramion", () => {
    for (const job of ["carve", "knap", "skewer", "twist", "join", "show"] as const) for (let i = 0; i <= 10; i++) {
      const { grip, left, shaft } = working(job, i / 10);
      for (const spot of [grip!, ...(left?.grip ? [left.grip] : [])]) {
        expect(spot[2], job).toBeGreaterThan(0.15);
        expect(Math.hypot(spot[0], spot[1] - 1.35, spot[2]), job).toBeLessThan(0.85);
      }
      expect(Math.hypot(...shaft!)).toBeGreaterThan(0.5);
    }
  });
});
