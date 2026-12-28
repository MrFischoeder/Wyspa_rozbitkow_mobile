import { describe, expect, it } from "vitest";
import type { ItemId } from "../src/game/data/items";
import { placeIslands } from "../src/game/data/zones";
import { finished, oceanGoing, raftCost, raftPieces, raftProblem, raftTemplates, setDeck, setStrong, tidyRaft, traitsOf } from "../src/game/raftPlan";
import { buildRaft, missingRaftPieces } from "../src/game/sailing";
import { game, raftOf, rejection } from "./helpers";
import { rollLayout } from "../src/game/layout";

// Wraki z drugiej połowy listy leżą tylko na większych wyspach.
placeIslands(rollLayout(7));

const slot = (id: ItemId, quantity = 1) => ({ id, quantity });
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
  it("buduje się tylko z piłą", () => {
    const plan = shell(small), { needs } = raftCost(raftPieces(plan)), goods = Object.keys(needs).map((id) => slot(id as ItemId, 60));
    const start = (...own: ItemId[]) => game({ inventory: [...goods, ...own.map((id) => slot(id))], boats: [raftOf("small", { plan, built: [], hull: 0 })] });
    expect(rejection(buildRaft(start("hammer")))).toBe("missingMaterials");
    let state = start("hammer", "saw");
    for (let i = 0; i < 10 && missingRaftPieces(state.boats[0]!).length; i++) state = { ...buildRaft(state).state, stamina: 100 };
    expect(missingRaftPieces(state.boats[0]!)).toEqual([]);
    expect(state.boats[0]!.hull).toBe(traitsOf(plan).hull);
  });
});

