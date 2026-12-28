import { describe, expect, it } from "vitest";
import { placeIslands } from "../src/game/data/zones";
import { finished, oceanGoing, raftProblem, tidyRaft, traitsOf } from "../src/game/raftPlan";
import { raftTemplates, setDeck, setStrong } from "./fixtures";
import { rollLayout } from "../src/game/layout";

// Wraki z drugiej połowy listy leżą tylko na większych wyspach.
placeIslands(rollLayout(7));

const { small: { plan: small }, home: { plan: home } } = raftTemplates;
const shell = (plan: typeof home) => plan.deck.reduce((made, cell) => setDeck(made, cell, true, "shell"), plan);

describe("kadłub łodzi", () => {
  it("jest lżejszy i mocniejszy od kłód, a w całości wystarcza na ocean", () => {
    const boat = shell(home);
    expect([boat.shell, boat.strong]).toEqual([home.deck, []]);
    expect(raftProblem(boat)).toBeNull();
    expect(traitsOf(boat).speed).toBeGreaterThan(traitsOf(home).speed);
    expect(traitsOf(shell(small)).hull).toBe(2 * traitsOf(small).hull);
    expect(oceanGoing(finished(boat))).toBe(true);
    expect(oceanGoing(finished(shell(raftTemplates.small.plan)))).toBe(false);
  });
  it("pole ma zawsze jeden materiał", () => {
    const cell = home.deck[0]!, boat = shell(home);
    for (const one of [boat, setDeck(boat, cell, true, "bamboo"), setStrong(boat, cell, true), setDeck(boat, cell, true)]) {
      expect(tidyRaft(one)).toEqual(one);
      expect([one.shell, one.bamboo, one.strong].filter((list) => list?.includes(cell)).length).toBeLessThanOrEqual(1);
    }
    expect(setStrong(boat, cell, true).strong).toContain(cell);
  });
});
