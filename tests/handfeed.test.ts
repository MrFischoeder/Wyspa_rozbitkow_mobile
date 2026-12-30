import { describe, expect, it } from "vitest";
import { feedHearth, handFeed } from "../src/game/fire";
import { countOwned } from "../src/game/effects";
import { game, nearby } from "./helpers";

describe("opał w garści przy ogniu", () => {
  const hearth = { ...nearby("campfire"), fuel: 100 };
  it("patyk w ręce przy ognisku można dołożyć", () => {
    const state = game({ hand: "stick", inventory: [{ id: "stick", quantity: 2 }], buildings: [hearth] });
    const offer = handFeed(state);
    expect(offer).toEqual({ index: 0, log: "stick" });
    const after = feedHearth(state, offer!.index, offer!.log).state;
    expect(countOwned(after, "stick")).toBe(1);
    expect(after.buildings[0]!.fuel!).toBeGreaterThan(100);
  });
  it("bez opału w ręce, bez ognia i przy pełnym ognisku nic się nie pojawia", () => {
    const inventory = [{ id: "stick" as const, quantity: 2 }];
    expect(handFeed(game({ inventory, buildings: [hearth] }))).toBeNull();
    expect(handFeed(game({ hand: "stick", inventory }))).toBeNull();
    expect(handFeed(game({ hand: "stick", inventory, buildings: [{ ...hearth, fuel: 600 }] }))).toBeNull();
  });
});
