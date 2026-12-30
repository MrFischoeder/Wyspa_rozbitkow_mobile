import { describe, expect, it } from "vitest";
import { roast } from "../src/game/cooking";
import { STICK } from "../src/game/data/balance";
import { isWeapon } from "../src/game/hands";
import { countOwned } from "../src/game/effects";
import type { GameState } from "../src/game/state";
import { game, nearby } from "./helpers";

const fire = { buildings: [nearby("campfire")] };

describe("zaostrzony patyk", () => {
  it("wytrzymuje wiele pieczeń, zużywa się po trochu i w końcu pęka", () => {
    const rounds = Math.ceil(100 / STICK.roast);
    let state: GameState = game({ ...fire, inventory: [] });
    let broke = false;
    for (let i = 0; i < rounds; i++) {
      state = { ...state, inventory: [{ id: "fishOnStick", quantity: 1 }] };
      const result = roast(state, "fishOnStick", "good");
      state = result.state;
      broke = result.events.some((e) => e.type === "toolBroke");
      expect(countOwned(state, "sharpStick")).toBe(i < rounds - 1 ? 1 : 0);
    }
    expect(broke).toBe(true);
    expect(state.stickWear).toBeUndefined();
  });
  it("trzymany w ręce wraca po pieczeni do ręki", () => {
    const after = roast(game({ ...fire, hand: "fishOnStick", inventory: [{ id: "fishOnStick", quantity: 1 }] }), "fishOnStick", "good").state;
    expect(after.hand).toBe("sharpStick");
    expect(after.stickWear).toBe(STICK.roast);
  });
  it("da się go wybrać jako broń", () => {
    expect(isWeapon("sharpStick")).toBe(true);
  });
});
