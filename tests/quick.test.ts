import { describe, expect, it } from "vitest";
import { pinQuick, quickSlots } from "../src/game/quick";
import { loadGame, saveGame } from "../src/game/save";
import { game, memoryStore } from "./helpers";

describe("pasek szybkiego dostępu", () => {
  const carried = () => game({ inventory: [{ id: "fiber", quantity: 3 }, { id: "axe", quantity: 1 }, { id: "knife", quantity: 1 }] });

  it("sam wypełnia się narzędziami, a materiałów nie bierze", () => {
    expect(quickSlots(carried())).toEqual(["axe", "knife", null, null, null, null]);
  });

  it("gracz przestawia narzędzia, a zajęte miejsce zamienia się z poprzednim", () => {
    const moved = pinQuick(carried(), 4, "axe");
    expect(quickSlots(moved)[4]).toBe("axe");
    expect(quickSlots(pinQuick(moved, 0, "axe")).indexOf("axe")).toBe(0);
    expect(quickSlots(moved).filter((id) => id === "knife")).toHaveLength(1);
  });

  it("czego gracz już nie ma, tego na pasku nie ma, a wybór zostaje w zapisie", () => {
    const moved = pinQuick(carried(), 3, "knife"), store = memoryStore();
    expect(quickSlots({ ...moved, inventory: [] })).toEqual([null, null, null, null, null, null]);
    saveGame(store, moved);
    expect(loadGame(store)!.quick).toEqual(moved.quick);
  });
});
