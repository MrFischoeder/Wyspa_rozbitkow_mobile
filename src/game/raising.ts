import { placeFor, type Spot } from "./actions";
import { craftWear } from "./crafting";
import { isCoastal } from "./data/zones";
import { isTribal } from "./data/tribe";
import { needsList, type PartType } from "./parts";
import { hut, materialIds, piecesOf, pieceType, withMaterial, type HouseMaterial } from "./plan";
import { baseRaft, canoePlan, finished, isCanoe, moduleCount, raftCost, raftModules, raftPieces, type RaftModule } from "./raftPlan";
import type { GameState, House, Place, Raft } from "./state";
import { countOwned, spend, takeTurn, useTool, type Rejection, type TurnResult } from "./turn";

// Chatka i łodzie: wybiera się miejsce, a budowla staje od razu cała, za jednym razem.

export const hutBills: Record<HouseMaterial, PartType> = {
  palm: { name: "Duża chata z liści", work: 90, needs: { wood: 4, stick: 30, leaf: 30, twine: 15 } },
  bamboo: { name: "Duża chata z bambusa", work: 100, needs: { wood: 4, bamboo: 30, leaf: 24, twine: 15 } },
  wood: { name: "Duża chata z desek", work: 110, needs: { plank: 36, stick: 12, leaf: 20, twine: 12 } },
  brick: { name: "Duża chata z cegły", work: 130, needs: { brick: 36, clay: 8, plank: 12, leaf: 20 } },
};
export type BoatKind = "raft" | "canoe";
export const boatPlans = { raft: baseRaft, canoe: canoePlan } as const;
export const boatBills: Record<BoatKind, PartType> = {
  raft: { name: "Tratwa z wiosłem", work: 80, needs: { wood: 8, plank: 2, stick: 2, twine: 6 } },
  canoe: { name: "Dłubanka z pływakiem", ...raftCost(raftPieces(canoePlan)) },
};
/** Moduły dokładane do gotowej tratwy, każdy jednym dotknięciem. */
export const moduleBills: Record<RaftModule, PartType> = {
  sail: { name: "Żagiel", work: 40, needs: { wood: 2, twine: 3, sailcloth: 1 } },
  rudder: { name: "Ster", work: 25, needs: { plank: 4, stick: 2, twine: 3 } },
  cabin: { name: "Kabina", work: 50, needs: { stick: 6, leaf: 12, twine: 3 } },
  bigChest: { name: "Duża skrzynia", work: 30, needs: { plank: 8, twine: 6 } },
};
/** Z dawnej tratwy, postawionej od razu w całości, wraca tyle. */
const oldRaft: PartType["needs"] = { wood: 10, plank: 12, leaf: 12, twine: 12, sailcloth: 1 };
/** Co wraca z rozbiórki łodzi: wszystko, z czego ją zrobiono. */
export function boatParts(boat: Pick<Raft, "plan">): PartType["needs"] {
  if (isCanoe(boat)) return boatBills.canoe.needs;
  if (!boat.plan.modular) return oldRaft;
  const all: PartType["needs"] = { ...boatBills.raft.needs };
  for (const kind of raftModules) for (const [id, count] of needsList(moduleBills[kind].needs)) { const { have } = moduleCount(boat.plan, kind); if (have) all[id] = (all[id] ?? 0) + count * have; }
  return all;
}
export const TOOL_USE = 4, boatTool = { raft: "hammer", canoe: "axe" } as const;

export const hutPlan = (material: HouseMaterial) => withMaterial(hut, material);
/** Gotowa chatka z wybranego materiału. */
export function finishedHut(material: HouseMaterial, place: Place): House {
  const plan = hutPlan(material), pieces = piecesOf(plan), made = material === "wood" ? {} : Object.fromEntries(pieces.filter(({ kind }) => pieceType(kind, material) !== pieceType(kind)).map(({ id }) => [id, material]));
  return { place, plan, built: pieces.map(({ id }) => id), ...(Object.keys(made).length && { made }) };
}
/** Z czego jest chatka: decyduje jej plan. */
export const billOf = ({ plan }: Pick<House, "plan">) => hutBills[plan.material ?? "wood"];
export const hutMaterials = materialIds;

const lacks = (state: GameState, { needs }: PartType) => needsList(needs).some(([id, count]) => countOwned(state, id) < count);
/** Dlaczego nie da się teraz postawić chatki. Miejsce sprawdza świat. */
export function hutProblem(state: GameState, material: HouseMaterial): Rejection | null {
  if (state.sailing !== null) return "atSea";
  if (state.site !== null) return "insideSite";
  if (isTribal(state.zone)) return "tribalLand";
  // Duża chata to dalszy etap: na początek jest szałas, a chatę stawia ten, kto ma już warsztat.
  if (!state.buildings.some(({ id }) => id === "workshop")) return "noWorkshopYet";
  if (lacks(state, hutBills[material])) return "missingMaterials";
  return countOwned(state, "hammer") ? null : "needsHammer";
}
export function boatProblem(state: GameState, kind: BoatKind): Rejection | null {
  if (state.sailing !== null) return "atSea";
  if (state.site !== null || !isCoastal(state.zone)) return "notOnBeach";
  if (lacks(state, boatBills[kind])) return "missingMaterials";
  return countOwned(state, boatTool[kind]) ? null : kind === "canoe" ? "needsAxe" : "needsHammer";
}

export function raiseHut(state: GameState, material: HouseMaterial, { x, z, turn: way }: Omit<Place, "zone">): TurnResult {
  const { work, needs } = hutBills[material];
  return takeTurn(state, { work }, (turn) => {
    const no = hutProblem(state, material);
    if (no) return no;
    for (const [id, count] of needsList(needs)) if (!spend(turn, id, count)) return "missingMaterials";
    if (!useTool(turn, "hammer", craftWear("hammer", TOOL_USE))) return "needsHammer";
    const house = finishedHut(material, { zone: state.zone, x, z, turn: way });
    turn.state.houses.push(house);
    turn.events.push({ type: "housePiecesBuilt", count: house.built.length, left: 0 });
  });
}
export function raiseBoat(state: GameState, kind: BoatKind, spot?: Spot): TurnResult {
  const { work, needs } = boatBills[kind], tool = boatTool[kind];
  return takeTurn(state, { work }, (turn) => {
    const no = boatProblem(state, kind);
    if (no) return no;
    for (const [id, count] of needsList(needs)) if (!spend(turn, id, count)) return "missingMaterials";
    if (!useTool(turn, tool, craftWear(tool, TOOL_USE))) return tool === "axe" ? "needsAxe" : "needsHammer";
    turn.state.boats.push({ ...placeFor(state, spot), ...finished(boatPlans[kind]) });
    turn.state.stats.itemsCrafted++;
    turn.events.push({ type: "boatBuilt", canoe: kind === "canoe" });
  });
}
