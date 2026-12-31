import { describe, expect, it } from "vitest";
import { hitCreature } from "../src/game/fight";
import { loot } from "../src/game/remains";
import { bagUsed, packed, pileSize, slotsUsed } from "../src/game/effects";
import { hold } from "../src/game/actions";
import { game, rejection } from "./helpers";

const kill = (state: ReturnType<typeof game>, kind: "crab" | "cannibal") => {
  for (let i = 0; i < 40 && !state.slain?.length; i++) state = hitCreature({ ...state, stamina: 100 }, { id: 3, kind }).state;
  return state;
};

describe("ciała, ręce i stosy", () => {
  it("krab nie wpada do plecaka: oprawia się go nożem trzymanym w ręce", () => {
    for (let rng = 1; rng < 30; rng++) {
      const dead = kill(game({ rng, inventory: [] }), "crab");
      if (!dead.slain?.length) continue;
      expect(dead.inventory).toEqual([]);
      expect(rejection(loot(dead, 0))).toBe("needsKnife");
      const knife = hold({ ...dead, inventory: [{ id: "knife", quantity: 1 }] }, "knife").state, done = loot(knife, 0).state;
      expect(done.slain).toEqual([]);
      expect(done.inventory.some(({ id }) => id === "meat")).toBe(true);
      return;
    }
    throw new Error("żaden krab nie miał mięsa");
  });
  it("kanibal zostaje na ziemi, nawet gdy nic przy nim nie ma, a przeszukanie go zabiera", () => {
    const dead = kill(game({ inventory: [] }), "cannibal");
    expect(dead.slain).toHaveLength(1);
    expect(loot(dead, 0).state.slain).toEqual([]);
  });
  it("rzecz w ręce nie zajmuje miejsca w plecaku", () => {
    const bag = game({ inventory: [{ id: "knife", quantity: 1 }, { id: "stick", quantity: 1 }] }), used = bagUsed(bag), held = hold(bag, "knife").state;
    expect(bagUsed(held)).toBe(used - 1);
    expect(packed(held).some(({ id }) => id === "knife")).toBe(false);
  });
  it("w trudniejszych trybach narzędzia się nie układają w stosy, a patyków jest po 10", () => {
    expect([pileSize("axe", true), pileSize("stick", true), pileSize("sheet", true), pileSize("arrow", true)]).toEqual([1, 10, 5, 20]);
    expect(slotsUsed([{ id: "knife", quantity: 3 }, { id: "stick", quantity: 25 }], true)).toBe(6);
  });
});
