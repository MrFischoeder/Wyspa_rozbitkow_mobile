import { craftWear } from "./crafting";
import { needsList } from "./parts";
import { moduleBills, TOOL_USE } from "./raising";
import { moduleCount, raftPieces, traitsOf, withModule, type RaftModule } from "./raftPlan";
import type { GameState, Raft } from "./state";
import { countOwned, isNear, spend, takeTurn, useTool, type Rejection, type TurnResult } from "./turn";

// Dokładanie do tratwy żagla, steru, kabiny i dużych skrzyń.

/** Najbliższa tratwa z modułów w zasięgu. Dłubanka stojąca bliżej jej nie zasłania. */
export function raftNearby(state: GameState): { index: number; boat: Raft } | null {
  const { position } = state, away = ({ boat }: { boat: Raft }) => Math.hypot(boat.x - position!.x, boat.z - position!.z);
  const near = state.boats.map((boat, index) => ({ index, boat })).filter(({ boat }) => boat.plan.modular && !boat.crew && isNear(state, boat));
  return position ? near.sort((a, b) => away(a) - away(b))[0] ?? null : null;
}
/** Dlaczego nie da się teraz dołożyć tego modułu do tratwy obok. */
export function moduleProblem(state: GameState, kind: RaftModule): Rejection | null {
  if (state.sailing !== null) return "atSea";
  const near = raftNearby(state);
  if (!near) return "farFromBoat";
  if (!withModule(near.boat.plan, kind)) return "alreadyBuilt";
  if (kind === "rudder" && !moduleCount(near.boat.plan, "sail").have) return "needsSail";
  if (needsList(moduleBills[kind].needs).some(([id, count]) => countOwned(state, id) < count)) return "missingMaterials";
  return countOwned(state, "hammer") ? null : "needsHammer";
}
/** Dokłada moduł do tratwy obok. Reszta tratwy, ładunek i kadłub zostają takie, jakie były. */
export function addModule(state: GameState, kind: RaftModule): TurnResult {
  const { work, needs } = moduleBills[kind];
  return takeTurn(state, { work }, (turn) => {
    const no = moduleProblem(state, kind);
    if (no) return no;
    for (const [id, count] of needsList(needs)) if (!spend(turn, id, count)) return "missingMaterials";
    if (!useTool(turn, "hammer", craftWear("hammer", TOOL_USE))) return "needsHammer";
    const boat = turn.state.boats[raftNearby(state)!.index]!, plan = withModule(boat.plan, kind)!;
    boat.plan = plan;
    boat.built = raftPieces(plan).map(({ id }) => id);
    boat.hull = Math.min(boat.hull, traitsOf(plan).hull);
    turn.state.stats.itemsCrafted++;
    turn.events.push({ type: "moduleAdded", module: kind });
  });
}
