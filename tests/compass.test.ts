import { items } from "../src/game/data/items";
import { loadGame, SAVE_VERSION } from "../src/game/save";
import { newGame } from "../src/game/state";
import { describe, expect, it } from "vitest";
import { bearing, facingName, homeOf } from "../src/ui/compass";
import { game } from "./helpers";

describe("kompas", () => {
  it("pokazuje strony świata tak samo jak podpowiedzi: północ to -z, a wschód to +x", () => {
    // Kamera patrzy w stronę (-sin, -cos) swojego kąta.
    for (const [yaw, name] of [[0, "północ"], [-Math.PI / 2, "wschód"], [Math.PI, "południe"], [-Math.PI, "południe"], [Math.PI / 2, "zachód"], [7 * Math.PI + Math.PI / 4, "południowy wschód"]] as const) expect(facingName(yaw), String(yaw)).toBe(name);
    expect([bearing(0, -5), bearing(5, 0)]).toEqual([0, Math.PI / 2]);
  });
  it("wskazuje najbliższy dach gracza", () => {
    const shelter = { id: "shelter" as const, zone: 0, x: 10, z: 0, turn: 0 };
    expect(homeOf(game(), { x: 0, z: 0 })).toBeNull();
    expect(homeOf(game({ buildings: [{ ...shelter, x: 90 }, shelter] }), { x: 0, z: 0 })).toBe(shelter);
  });
  it("mapa i kompas nie są rzeczami, a z dawnego zapisu znikają z plecaka, skrzyń i ziemi", () => {
    const old = JSON.parse(JSON.stringify(newGame(7)));
    old.inventory.push({ id: "compass", quantity: 1 }, { id: "map", quantity: 1 });
    old.hand = "compass";
    old.mastered = ["knife", "map"];
    old.stores.push({ kind: "basket", zone: 0, x: 0, z: 0, turn: 0, items: [{ id: "map", quantity: 1 }, { id: "stone", quantity: 2 }] });
    old.dropped.push({ itemId: "compass", site: null, x: 0, y: 0, z: 0, quantity: 1 });
    const back = loadGame({ getItem: () => JSON.stringify({ version: SAVE_VERSION, state: old }), setItem: () => {}, removeItem: () => {} })!;
    expect(back.inventory).toEqual(newGame(7).inventory);
    expect([back.hand, back.dropped, back.stores[0]!.items]).toEqual([null, [], [{ id: "stone", quantity: 2 }]]);
    expect(Object.keys(items)).not.toContain("compass");
  });
});
