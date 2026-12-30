import { describe, expect, it } from "vitest";
import { craft } from "../src/game/actions";
import { items } from "../src/game/data/items";
import { shooters, spears } from "../src/game/data/ranged";
import { countItem } from "../src/game/effects";
import { game } from "./helpers";

describe("włócznia z kamiennym grotem", () => {
  it("powstaje z kija, kamiennego ostrza i sznurka, bez narzędzi", () => {
    const { state } = craft(game({ inventory: [{ id: "stick", quantity: 1 }, { id: "stone", quantity: 2 }, { id: "fiber", quantity: 3 }] }), "stoneSpear");
    expect(countItem(state, "stoneSpear")).toBe(1);
  });
  it("jest między zaostrzonym kijem a obsydianową i da się nią rzucić", () => {
    expect(items.stoneSpear.strike).toBeGreaterThan(items.stickSpear.strike!);
    expect(items.stoneSpear.strike).toBeLessThan(items.spear.strike!);
    expect(shooters.stoneSpear!.power).toBeGreaterThan(shooters.stickSpear!.power);
    expect(spears.has("stoneSpear")).toBe(true);
  });
});
