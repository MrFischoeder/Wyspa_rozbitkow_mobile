import { canoePlan, finished, fullRaft } from "../src/game/raftPlan";
import { describe, expect, it } from "vitest";
import { walkable, walkDeck } from "../src/game/deckWalk";
import type { ItemId } from "../src/game/data/items";
import { cellUnderDeck, column, COLS, deckAt, deckCenter, builtPlan, helmCell, PAGE, rowOf, ROWS } from "../src/game/raftPlan";
import { landShot, readyShooter, shoot } from "../src/game/shooting";
import { countItem } from "../src/game/turn";
import { eventsOf, game, raftOf, rejection } from "./helpers";

const slot = (id: ItemId, quantity = 1) => ({ id, quantity });
const base = { zone: 0, x: 0, z: 0, turn: 0.5 };
describe("siatka planu", () => {
  it("pola z pięciu dawnych kolumn mają te same numery co zawsze", () => {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < PAGE; c++) expect(deckAt(c, r)).toBe(r * 5 + c);
    const all = Array.from({ length: COLS * ROWS }, (_, cell) => cell);
    for (const cell of all) expect(deckAt(column(cell), rowOf(cell))).toBe(cell);
    expect(deckAt(COLS, 0)).toBe(-1);
  });
});

describe("chodzenie po pokładzie", () => {
  it("mała tratwa jest za ciasna, a po większych da się chodzić", () => {
    expect(walkable(raftOf("small", base))).toBe(false);
    for (const kind of ["home", "big"] as const) expect(walkable(raftOf(kind, base))).toBe(true);
  });
  it.each(["home", "big"] as const)("nie da się wypaść za burtę ani wejść w kajutę (%s)", (kind) => {
    const raft = raftOf(kind, base), { deck, tops } = builtPlan(raft), start = deckCenter(raft.plan, helmCell(raft.plan)), seen = new Set<number>();
    for (let a = 0; a < 60; a++) {
      let p = start;
      for (let i = 0; i < 400; i++) {
        p = walkDeck(raft, p, Math.sin(a * 0.7 + i / 23) * 0.08, Math.cos(a * 0.7 + i / 23) * 0.08);
        expect(deck).toContain(cellUnderDeck(raft.plan, p));
        for (const [cell, top] of Object.entries(tops)) if (top === "cabin") { const o = deckCenter(raft.plan, Number(cell)); expect(Math.hypot(p.x - o.x, p.z - o.z)).toBeGreaterThan(0.7); }
        seen.add(cellUnderDeck(raft.plan, p));
      }
    }
    // Obejść da się większą część pokładu.
    expect(seen.size).toBeGreaterThan(deck.length / 2);
  });
});

describe("pełna tratwa z modułów", () => {
  it("prawą burtą przechodzi się od steru do dziobu obok kabiny i skrzyń", () => {
    const raft = { ...raftOf("small", base), ...finished(fullRaft) };
    let p = deckCenter(raft.plan, helmCell(raft.plan));
    // Ku dziobowi z jest coraz większe, a prawa burta to malejące x.
    const goal = deckCenter(raft.plan, deckAt(3, 2)), side = deckCenter(raft.plan, deckAt(3, 5));
    for (const to of [side, goal]) for (let i = 0; i < 200 && Math.hypot(to.x - p.x, to.z - p.z) > 0.1; i++) { const away = Math.hypot(to.x - p.x, to.z - p.z); p = walkDeck(raft, p, ((to.x - p.x) / away) * 0.08, ((to.z - p.z) / away) * 0.08); }
    expect(cellUnderDeck(raft.plan, p)).toBe(deckAt(3, 2));
  });
});

describe("rzucanie z pokładu", () => {
  const armed = (kind: "small" | "home") => game({ sailing: 0, position: { x: 900, z: 400 }, hand: "spear", inventory: [slot("spear")], boats: [raftOf(kind)] });
  it("z dużej tratwy włócznia jest na lince, więc po rzucie wraca i trochę się zużywa", () => {
    const state = armed("home"), thrown = shoot(state);
    expect(readyShooter(state)).not.toBeNull();
    expect(eventsOf(thrown, "shot")).toEqual([{ type: "shot", itemId: "spear" }]);
    expect(countItem(thrown.state, "spear")).toBe(1);
    const back = landShot(thrown.state, { itemId: "spear", site: null, x: 905, y: 0, z: 400 }, { lost: true }).state;
    expect(back.dropped).toEqual([]);
    expect(back.inventory).toEqual([{ id: "spear", quantity: 1, wear: 1 }]);
  });
  it("rzuca się z każdej tratwy, tylko w dłubance się siedzi", () => {
    const small = armed("small"), canoe = { ...small, boats: small.boats.map((boat) => ({ ...boat, plan: canoePlan })) };
    expect(readyShooter(small)).not.toBeNull();
    expect(readyShooter(canoe)).toBeNull();
    expect(rejection(shoot(canoe))).toBe("atSea");
  });
});
