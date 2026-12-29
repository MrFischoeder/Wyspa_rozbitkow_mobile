import { needsList } from "../game/parts";
import { razer } from "../game/effects";
import { ownedNow } from "../game/crafting";
import { CAMP_RANGE } from "../game/data/balance";
import { BIG_CHEST } from "../game/data/stores";
import { moduleProblem, raftNearby } from "../game/modules";
import { boatName, builtTraits, moduleCount, raftModules, raftParts, seaworthy, type RaftModule } from "../game/raftPlan";
import { boatBills, moduleBills, type BoatKind } from "../game/raising";
import { boatNearby } from "../game/sailing";
import type { GameState, Raft } from "../game/state";
import { countOwned, type Rejection } from "../game/turn";
import { need, reason } from "./chips";

// Wiersze o łodziach w księdze receptur, te same w zwykłej grze i na wspólnej wyspie.

/** Łódź obok, którą da się wypłynąć. */
export function raftOffer(state: GameState): { boat: Raft; index: number; detail: string } | null {
  const near = boatNearby(state);
  if (!near || Math.hypot(near.boat.x - state.position!.x, near.boat.z - state.position!.z) > CAMP_RANGE - 0.5) return null;
  return seaworthy(near.boat) ? { ...near, detail: `${boatName(near.boat)} · kadłub ${Math.ceil(near.boat.hull)}` } : null;
}

const about: Record<BoatKind, readonly [icon: string, text: string]> = {
  canoe: ["🛶", "Najprostsza i szybka łódka. Zabierasz tylko to, co masz przy sobie. W burzę łatwo z niej wypaść."],
  raft: ["⛵", "Duży pokład i jedno długie wiosło. Potem dołożysz żagiel, ster, kabinę i cztery duże skrzynie. Tylko nią wrócisz do domu."],
};
const uses: Record<RaftModule, string> = {
  sail: "Tratwa płynie prawie dwa razy szybciej.",
  rudder: "Zastępuje wiosło na rufie i ułatwia skręcanie.",
  cabin: "Śpisz w niej bezpiecznie, nawet na morzu.",
  bigChest: `${BIG_CHEST} miejsc na rzeczy. Tonie razem z tratwą.`,
};
export interface RaftRows {
  /** Co da się jeszcze dołożyć do tratwy obok, każda część jednym dotknięciem. */
  modules(state: GameState): Node[];
  /** Dłubanka i tratwa: miejsce wybiera się przy wodzie. */
  book(state: GameState): Node[];
  /** Łódź obok gracza: stan, naprawa i rozbiórka. */
  beside(state: GameState): Node[];
}
export function createRaftRows({ button, careful, row, problem, place, repair, dismantle, add }: {
  button(key: string, label: string, run: () => void, problem?: Rejection | null): HTMLElement;
  careful(key: string, label: string, question: string, run: () => void): HTMLElement;
  row(icon: string, title: string, text: string, needs: Node[], side: Node[], note?: string): Node;
  /** Dlaczego nie da się tu teraz zbudować tej łodzi. */
  problem(state: GameState, kind: BoatKind): Rejection | null;
  place(kind: BoatKind): void;
  repair(): void;
  dismantle(): void;
  add(kind: RaftModule): void;
}): RaftRows {
  const modules = (s: GameState): Node[] => {
    const plan = raftNearby(s)?.boat.plan;
    if (!plan || s.sailing !== null) return [];
    return raftModules.map((kind) => ({ kind, ...moduleCount(plan, kind) })).filter(({ have, room }) => have < room).map(({ kind, have, room }) => {
      const { name, needs } = moduleBills[kind], no = moduleProblem(s, kind);
      return row(raftParts[kind].icon, room > 1 ? `${name} ${have}/${room}` : name, uses[kind], [...needsList(needs).map(([id, count]) => need(id, ownedNow(s, id), count)), need("hammer", ownedNow(s, "hammer"), 1)], [button(`module-${kind}`, "Dołóż", () => add(kind), no)], no === "needsSail" ? reason(no) : undefined);
    });
  };
  return {
    modules,
    book: (s) => (["canoe", "raft"] as const).map((kind) => {
      const { name, needs } = boatBills[kind], no = problem(s, kind), tool = kind === "canoe" ? "axe" : "hammer";
      return row(about[kind][0], name, about[kind][1], [...needsList(needs).map(([id, count]) => need(id, ownedNow(s, id), count)), need(tool, ownedNow(s, tool), 1)], [button(kind, "Postaw", () => place(kind), no)], no === "atSea" || no === "notOnBeach" || no === "tribalLand" ? reason(no) : undefined);
    }),
    beside(s) {
      const near = boatNearby(s);
      if (!near || near.boat.crew) return modules(s);
      const { boat } = near, { hull } = builtTraits(boat), hurt = boat.hull < hull, wood = countOwned(s, "wood") > 0;
      return [row("🛶", boatName(boat), `Stoi obok. Kadłub ${Math.ceil(boat.hull)}/${hull}.`, [], [...(hurt ? [button("repair", "Napraw", repair, wood ? null : "missingItem")] : []), ...(razer(s) ? [careful("dismantle", "Rozbierz", "Na pewno?", dismantle)] : [])], hurt && !wood ? reason("missingItem") : undefined), ...modules(s)];
    },
  };
}
