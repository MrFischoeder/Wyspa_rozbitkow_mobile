import { describe, expect, it } from "vitest";
import { gather } from "../src/game/actions";
import { gatherNodes } from "../src/game/data/nodes";
import { countItem } from "../src/game/effects";
import { stores } from "../src/game/data/stores";
import { armsPace, canLift, weightOf } from "../src/game/hauling";
import { fitsShelf } from "../src/game/shelving";
import { game, rejection } from "./helpers";

describe("beczka z wraku", () => {
  const opened = () => gather(game({ position: { x: 5, z: 5 } }), { id: 3, kind: "barrel", at: { x: 6, z: 5, turn: 0 } }).state;
  it("zostaje beczką z wodą, a nic nie trafia luzem do plecaka", () => {
    const state = opened(), [barrel] = state.stores;
    expect(barrel!.kind).toBe("oldBarrel");
    expect(barrel!.items.map(({ id }) => id)).toEqual(["water"]);
    expect(barrel!.items[0]!.quantity).toBeGreaterThanOrEqual(gatherNodes.barrel.liquid!.min);
    expect(barrel!.items[0]!.quantity).toBeLessThanOrEqual(stores.oldBarrel.holds!.water!);
    expect(countItem(state, "water")).toBe(0);
    expect(rejection({ state, events: [] })).toBeUndefined();
  });
  it("da się ją nieść, pełną dużo wolniej niż pustą, i nie stoi na regale", () => {
    const state = opened(), empty = { ...state, stores: [{ ...state.stores[0]!, items: [] }] }, load = { kind: "store", index: 0 } as const;
    expect(canLift("oldBarrel")).toBe(true);
    expect(fitsShelf("oldBarrel")).toBe(false);
    expect(armsPace(weightOf(state, load)!, "oldBarrel")).toBeLessThan(armsPace(weightOf(empty, load)!, "oldBarrel") - 0.15);
  });
});
