import { describe, expect, it } from "vitest";
import { airIn, airText, nextTank, sortTanks } from "../src/game/air";
import { drop, gather, wait } from "../src/game/actions";
import { DIVE } from "../src/game/data/balance";
import type { InventorySlot } from "../src/game/state";
import { putAway, takeOut } from "../src/game/storage";
import { game } from "./helpers";

const at = { x: 0, z: 0, zone: 0, turn: 0 };
const tank = (wear?: number): InventorySlot => ({ id: "airTank", quantity: 1, ...(wear !== undefined && { wear }) });
const airs = (list: readonly InventorySlot[]) => list.filter(({ id }) => id === "airTank").map((one) => Math.round(airIn(one)));

describe("butle", () => {
  it("najpierw schodzi powietrze z napoczętej butli", () => {
    const list = [tank(), tank(100), tank(60), tank(30)];
    expect(airIn(nextTank(list)!)).toBe(DIVE.tank * 0.4);
    expect(airText(list)).toBe(`${DIVE.tank} s, ${DIVE.tank * 0.7} s, ${DIVE.tank * 0.4} s, pusta`);
    sortTanks(list, "empty");
    expect(airs(list)).toEqual([0, 0.4, 0.7, 1].map((part) => part * DIVE.tank));
  });
  it("znaleziona butla rzadko jest pełna, ale nigdy pusta", () => {
    const found = Array.from({ length: 60 }, (_, i) => airs(gather(game({ rng: i * 7919 + 3 }), { id: 5, kind: "airRack" }).state.inventory)[0]!);
    expect(Math.min(...found)).toBeGreaterThanOrEqual(DIVE.found.left[0]);
    const full = found.filter((air) => air === DIVE.tank).length;
    expect(full).toBeGreaterThan(5);
    expect(full).toBeLessThan(30);
  });
  it("ze skrzyni bierze się pełną butlę, a odkłada pustą", () => {
    const state = game({ position: { x: 0, z: 0 }, inventory: [tank(50), tank(100)], stores: [{ kind: "chest", items: [tank(80), tank()], ...at }] }), ref = { kind: "store" as const, index: 0 };
    expect(airs(takeOut(state, ref, "airTank", 1).state.inventory)).toContain(DIVE.tank);
    const put = putAway(state, ref, "airTank", 1).state;
    expect(airs(put.inventory)).toEqual([DIVE.tank / 2]);
    expect(airs(put.stores[0]!.items)).toContain(0);
    expect(drop(state, "airTank").state.dropped[0]).toMatchObject({ itemId: "airTank", wear: 100 });
  });
  it("przez noc butle napełniają się same", () => {
    const state = game({ minute: 355, inventory: [tank(50)], worn: { back: tank(100) }, stores: [{ kind: "chest", items: [tank(80)], ...at }] }), next = wait(state, 10).state;
    expect([next.inventory[0]!.wear, next.worn!.back!.wear, next.stores[0]!.items[0]!.wear]).toEqual([undefined, undefined, undefined]);
  });
});
