import { needsList } from "../game/parts";
import { holdsCrowbar } from "../game/effects";
import { ownedNow } from "../game/crafting";
import { CAMP_RANGE } from "../game/data/balance";
import { boatName, builtTraits, seaworthy } from "../game/raftPlan";
import { boatBills, type BoatKind } from "../game/raising";
import { boatNearby } from "../game/sailing";
import type { GameState, Raft } from "../game/state";
import { countOwned, type Rejection } from "../game/turn";
import { need, reason } from "./grid";

// Wiersze o łodziach w księdze receptur, te same w zwykłej grze i na wspólnej wyspie.

/** Łódź obok, którą da się wypłynąć. */
export function raftOffer(state: GameState): { boat: Raft; index: number; detail: string } | null {
  const near = boatNearby(state);
  if (!near || Math.hypot(near.boat.x - state.position!.x, near.boat.z - state.position!.z) > CAMP_RANGE - 0.5) return null;
  return seaworthy(near.boat) ? { ...near, detail: `${boatName(near.boat)} · kadłub ${Math.ceil(near.boat.hull)}` } : null;
}

const about: Record<BoatKind, readonly [icon: string, text: string]> = {
  canoe: ["🛶", "Najprostsza i szybka łódka. Zabierasz tylko to, co masz przy sobie. W burzę łatwo z niej wypaść."],
  raft: ["⛵", "Duża i mocna, z kabiną, żaglem i dwiema skrzyniami. Tylko nią wrócisz do domu."],
};
export interface RaftRows {
  /** Dłubanka i tratwa: miejsce wybiera się przy wodzie. */
  book(state: GameState): Node[];
  /** Łódź obok gracza: stan, naprawa i rozbiórka. */
  beside(state: GameState): Node[];
}
export function createRaftRows({ button, careful, row, problem, place, repair, dismantle }: {
  button(key: string, label: string, run: () => void, problem?: Rejection | null): HTMLElement;
  careful(key: string, label: string, question: string, run: () => void): HTMLElement;
  row(icon: string, title: string, text: string, needs: Node[], side: Node[], note?: string): Node;
  /** Dlaczego nie da się tu teraz zbudować tej łodzi. */
  problem(state: GameState, kind: BoatKind): Rejection | null;
  place(kind: BoatKind): void;
  repair(): void;
  dismantle(): void;
}): RaftRows {
  return {
    book: (s) => (["canoe", "raft"] as const).map((kind) => {
      const { name, needs } = boatBills[kind], no = problem(s, kind), tool = kind === "canoe" ? "axe" : "hammer";
      return row(about[kind][0], name, about[kind][1], [...needsList(needs).map(([id, count]) => need(id, ownedNow(s, id), count)), need(tool, ownedNow(s, tool), 1)], [button(kind, "Postaw", () => place(kind), no)], no === "atSea" || no === "notOnBeach" || no === "tribalLand" ? reason(no) : undefined);
    }),
    beside(s) {
      const near = boatNearby(s);
      if (!near || near.boat.crew) return [];
      const { boat } = near, { hull } = builtTraits(boat), hurt = boat.hull < hull, wood = countOwned(s, "wood") > 0;
      return [row("🛶", boatName(boat), `Stoi obok. Kadłub ${Math.ceil(boat.hull)}/${hull}.`, [], [...(hurt ? [button("repair", "Napraw", repair, wood ? null : "missingItem")] : []), ...(holdsCrowbar(s) ? [careful("dismantle", "Rozbierz", "Na pewno?", dismantle)] : [])], hurt && !wood ? reason("missingItem") : undefined)];
    },
  };
}
