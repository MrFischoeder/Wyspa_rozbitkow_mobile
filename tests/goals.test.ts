import { finishedHut } from "../src/game/raising";
import { expect, it } from "vitest";
import { goalsOf, nextGoal } from "../src/game/goals";
import { milestoneIds } from "../src/game/data/milestones";
import { newGame } from "../src/game/state";
import { raftOf } from "./helpers";

it("cele prowadzą od noża do rejsu do domu i odhaczają się same", () => {
  const fresh = newGame(7), place = { zone: 0, x: 0, z: 0, turn: 0 };
  expect(nextGoal(fresh)!.text).toBe("Zrób nóż.");
  expect(goalsOf(fresh).at(-1)!.text).toContain("Wróć do domu");
  expect(goalsOf(fresh).every(({ done }) => !done)).toBe(true);
  // Zrobiona siekiera nie zasłania ogniska, które gracz pominął.
  expect(nextGoal({ ...fresh, milestones: ["knife", "axe"] })!.text).toBe("Rozpal ognisko.");
  const ready = { ...fresh, boats: [raftOf("home", { food: 999 })] };
  expect(goalsOf(ready).slice(-3, -1).every(({ done }) => done)).toBe(true);
  expect(nextGoal({ ...ready, milestones: [...milestoneIds], houses: [finishedHut("palm", place)], status: "won" })).toBeNull();
});
