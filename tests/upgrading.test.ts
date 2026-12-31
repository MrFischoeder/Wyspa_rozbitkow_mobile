import { describe, expect, it } from "vitest";
import { takeTurn } from "../src/game/turn";
import { craft } from "../src/game/actions";
import { wellOffer } from "../src/game/chores";
import { breakDown } from "../src/game/moving";
import { loadGame, saveGame } from "../src/game/save";
import { addTrunk, stillNeeded, trunkGoesTo, upgradeNear } from "../src/game/upgrading";
import { game } from "./helpers";
import type { ItemId } from "../src/game/data/items";
import type { GameState } from "../src/game/state";

const inventory = (has: Partial<Record<ItemId, number>>) => Object.entries(has).map(([id, quantity]) => ({ id: id as ItemId, quantity: quantity! }));

/** Studzienka obok gracza i wszystko na studnię poza kłodami. */
const atWell = (more: Partial<GameState> = {}): GameState => {
  const state = game();
  return { ...state, position: { x: 1, z: 0 }, buildings: [{ id: "dugWell", zone: state.zone, x: 0, z: 0, turn: 0, water: 5 }], inventory: inventory({ stone: 8, plank: 6, twine: 9, bucket: 1, shovel: 1, hammer: 1 }), ...more };
};

describe("rozbudowa z pniem w rękach", () => {
  it("pełną studnię też da się pogłębić, a zwykły przycisk służy do wody", () => {
    const state = atWell({ thirst: 20 });
    expect(upgradeNear(state)?.recipe).toBe("well");
    expect(wellOffer(state, true)?.dig).toBeUndefined();
  });

  it("niesiony pień zostaje przy studni i nie trzeba już kłód", () => {
    let state = atWell({ carrying: "trunk" });
    expect(trunkGoesTo(state)?.recipe).toBe("well");
    state = addTrunk(state).state;
    expect(state.carrying).toBeNull();
    expect(state.buildings[0]!.added).toEqual({ wood: 2 });
    expect(stillNeeded(state, "well")).toContainEqual(["wood", 1]);
    state = addTrunk({ ...state, carrying: "trunk" }).state;
    // Potrzebne były trzy kłody, więc z drugiego pnia jedna wraca.
    expect(state.buildings[0]!.added).toEqual({ wood: 3 });
    expect(state.inventory.find((one) => one.id === "wood")?.quantity).toBe(1);
    expect(trunkGoesTo({ ...state, carrying: "trunk" })).toBeNull();
    state = craft(state, "well").state;
    expect(state.buildings[0]!.id).toBe("well");
    expect(state.buildings[0]!.added).toBeUndefined();
  });

  it("dołożone kłody przeżywają zapis i wracają przy rozbiórce", () => {
    const state = addTrunk(atWell({ carrying: "trunk" })).state;
    let saved = "";
    const store = { getItem: () => saved, setItem: (_: string, text: string) => void (saved = text), removeItem: () => void (saved = "") };
    saveGame(store, state);
    expect(loadGame(store)?.buildings[0]!.added).toEqual({ wood: 2 });
    const down = breakDown({ ...state, inventory: inventory({ crowbar: 1 }), hand: "crowbar" }, 0);
    expect(down.state.buildings).toHaveLength(0);
    expect(down.state.inventory.find((one) => one.id === "wood")?.quantity).toBeGreaterThanOrEqual(2);
  });
});

describe("pogoda i praca a głód i pragnienie", () => {
  const after = (changes: Partial<GameState>, effort: "light" | "hard" | "walk" = "walk") => {
    const state = game({ minute: 12 * 60, hunger: 90, thirst: 90, stamina: 100, ...changes }), next = takeTurn(state, { minutes: 60, effort }, () => undefined).state;
    return { hunger: state.hunger - next.hunger, thirst: state.thirst - next.thirst };
  };
  it("w słońcu szybciej chce się pić, w ulewie jeść, a przy pracy jedno i drugie", () => {
    const calm = after({ weather: "cloudy" });
    expect(after({ weather: "sunny" }).thirst).toBeGreaterThan(calm.thirst * 1.5);
    expect(after({ weather: "downpour" }).hunger).toBeGreaterThan(calm.hunger * 1.5);
    expect(after({ weather: "downpour", inventory: inventory({ coat: 1 }) }).hunger).toBeCloseTo(calm.hunger);
    const work = after({ weather: "cloudy" }, "hard");
    expect(work.hunger).toBeGreaterThan(calm.hunger * 3);
    expect(work.thirst).toBeGreaterThan(calm.thirst * 3);
  });
});
