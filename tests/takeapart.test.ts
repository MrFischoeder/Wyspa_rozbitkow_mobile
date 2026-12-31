import { describe, expect, it } from "vitest";
import { buildings, recipes, type BuildingId, type RecipeId } from "../src/game/data/recipes";
import { breakDown } from "../src/game/moving";
import { dismantleStore } from "../src/game/storage";
import { game } from "./helpers";

const spot = { zone: 0, x: 0, z: 1.5, turn: 0 };
const armed = (hand: "hammer" | "crowbar", extra: object) => game({ hand, inventory: [{ id: hand, quantity: 1 }], position: { x: 0, z: 0 }, ...extra });

describe("rozbieranie na części", () => {
  it("każdą budowlę rozbiera się młotkiem albo łomem, a materiały wracają", () => {
    for (const id of Object.keys(buildings) as BuildingId[]) for (const hand of ["hammer", "crowbar"] as const) {
      const { state, events } = breakDown(armed(hand, { buildings: [{ ...spot, id, cold: true }] }), 0, { x: 0, y: 0, z: 0 });
      expect(state.buildings, id).toEqual([]);
      expect(events.some((event) => event.type === "buildingTaken" && event.returned.length > 0), id).toBe(true);
    }
  });
  it("tak samo każdy zrobiony pojemnik i mebel", () => {
    for (const id of Object.keys(recipes) as RecipeId[]) {
      const { result } = recipes[id];
      if (result.kind !== "store") continue;
      const { state, events } = dismantleStore(armed("hammer", { stores: [{ ...spot, kind: result.id, items: [] }] }), 0, { x: 0, y: 0, z: 0 });
      expect(state.stores, id).toEqual([]);
      expect(events.some((event) => event.type === "storeTaken" && event.returned.length > 0), id).toBe(true);
    }
  });
});
