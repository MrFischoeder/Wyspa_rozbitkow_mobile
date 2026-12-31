import { describe, expect, it } from "vitest";
import { CANOE } from "../src/game/data/balance";
import { raiseBoat } from "../src/game/raising";
import { raftTemplates } from "./fixtures";
import { builtTraits, canoePlan, finished, isCanoe, raftPieces, raftProblem, tidyRaft, traitsOf } from "../src/game/raftPlan";
import { dismantleRaft, embark, sail } from "../src/game/sailing";
import { loadGame, saveGame } from "../src/game/save";
import type { GameState, Raft } from "../src/game/state";
import { countItem, countOwned } from "../src/game/turn";
import { eventsOf, game, memoryStore, raftOf } from "./helpers";

const canoe = (changes: Partial<Raft> = {}): Raft => ({ ...finished(canoePlan), zone: 0, x: 0, z: 0, turn: 0, ...changes });
const beach = (changes: Partial<GameState> = {}): GameState => game({ position: { x: 0, z: 2 }, ...changes });

describe("dłubanka z pływakiem", () => {
  it("powstaje siekierą z dwóch pni, kijów, liny i wiosła", () => {
    const wood = [["stick", 5], ["twine", 3], ["plank", 1], ["axe", 1]] as const;
    const state = beach({ carrying: "trunk", dropped: [{ itemId: "trunk", quantity: 1, site: null, x: 1, y: 0, z: 1, turn: 0 }], inventory: wood.map(([id, quantity]) => ({ id, quantity })) });
    const zone = state.zone;
    const made = raiseBoat(state, "canoe", { x: 0, z: 0, turn: 0 });
    expect(eventsOf(made, "boatBuilt")).toEqual([{ type: "boatBuilt", canoe: true }]);
    expect(made.state.boats[0]!.hull).toBe(CANOE.traits.hull);
    expect([countOwned(made.state, "trunk"), countItem(made.state, "twine"), made.state.zone]).toEqual([0, 0, zone]);
    expect(embark(made.state, { x: 0, z: 0 }).state.sailing).toBe(0);
    expect(dismantleRaft(made.state).state.boats).toHaveLength(0);
  });
  it("jest szybka i lekka, a niedokończona nie pływa", () => {
    expect(traitsOf(canoePlan).speed).toBeGreaterThan(traitsOf(raftTemplates.small.plan).speed);
    expect(raftProblem(canoePlan)).toBeNull();
    expect(tidyRaft(canoePlan)).toEqual(canoePlan);
    expect(builtTraits(canoe({ built: raftPieces(canoePlan).slice(0, 2).map(({ id }) => id) })).hull).toBe(0);
  });
  it("w burzę w końcu wywraca się i zostawia gracza w wodzie obok łódki, a w pogodę nigdy", () => {
    const at = { x: 500, z: 500 }, voyage = (weather: GameState["weather"], boat: Raft) => {
      let state = game({ boats: [boat], sailing: 0, position: at, weather, health: 100 });
      for (let i = 0; i < 70 && state.sailing !== null; i++) state = sail({ ...state, hunger: 100, thirst: 100, minute: 600 }, 5, 0).state;
      return state;
    };
    const wet = voyage("storm", canoe({ hull: 9000 }));
    expect([wet.sailing, wet.swimming, wet.boats.length]).toEqual([null, true, 1]);
    expect(wet.boats[0]).toMatchObject(at);
    expect(embark(wet, at).state).toMatchObject({ sailing: 0, swimming: false });
    expect(voyage("sunny", canoe()).sailing).toBe(0);
    expect(voyage("storm", raftOf("small", { hull: 9000 })).swimming).toBe(false);
    expect(eventsOf(embark(beach({ boats: [canoe()], weather: "storm" }), at), "canoeWobbles")).toHaveLength(1);
  });
  it("zostaje w zapisie", () => {
    const state = beach({ boats: [canoe()] }), store = memoryStore();
    saveGame(store, state);
    expect(loadGame(store)?.boats.map(isCanoe)).toEqual([true]);
  });
});
