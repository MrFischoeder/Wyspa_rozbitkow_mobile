import type { BufferGeometry } from "three";
import type { ItemKind } from "./fieldItems";
import type { ItemId } from "../game/data/items";
import type { Ware } from "../game/data/workshop";
import { belts, caps, gloves, shoes, trousers, vests } from "../models/armour";
import { createCarcass } from "../models/carcass";
import { creatureModels } from "../models/creatures";
import { isCarcass } from "../game/data/carcasses";
import { merge } from "../models/mesh";
import { meshy, tally } from "../models/meshy";
import { inPalm } from "../models/objects";
import { packs } from "../models/packs";
import { storeModels } from "../models/stores";
import { buildingModels } from "./campView";
import { itemModels } from "./itemMeshes";

// Skąd jest model: z Meshy, z kodu, czy trochę stąd, a trochę stąd. Nikt tego nie wpisuje: liczy się to z gotowej siatki, więc oznaczenia w wersji deweloperskiej nigdy nie są nieaktualne.

export type Origin = "meshy" | "mixed" | "code";
const known = new Map<string, Origin | null>();

const worn: Record<string, (() => BufferGeometry[]) | undefined> = {
  ...vests, ...caps, ...belts, ...packs,
  ...Object.fromEntries(Object.entries(shoes).map(([id, make]) => [id, () => make(1)])),
  ...Object.fromEntries([...Object.entries(gloves), ...Object.entries(trousers)].map(([id, make]) => [id, () => make([0, 1, 0], [0, 0, 0], 2, 1)])),
};
const itemShape = (id: ItemId): BufferGeometry => (worn[id] ? merge(worn[id]!()) : isCarcass(id) ? createCarcass(id) : id === "torch" ? meshy("torch") : inPalm(id));

function build(ware: Ware): (() => BufferGeometry | undefined) | null {
  if (ware.type === "thing") return () => itemModels[ware.kind as ItemKind]()[0]?.near;
  if (ware.type === "creature") return () => creatureModels[ware.id]();
  if (ware.type === "building") return () => buildingModels[ware.id]();
  if (ware.type === "store") return () => storeModels[ware.id]();
  if (ware.type === "item") return () => itemShape(ware.id);
  return null;
}
/** Null: tego się nie oznacza (domy, tratwy i zestawy składają się z wielu części). */
export function originOf(ware: Ware): Origin | null {
  const make = build(ware), key = JSON.stringify(ware);
  if (!make) return null;
  if (known.has(key)) return known.get(key)!;
  const before = tally.corners, shape = make(), all = shape ? (shape.index?.count ?? shape.getAttribute("position").count) : 0, share = all ? (tally.corners - before) / all : 0;
  shape?.dispose();
  const origin = !shape ? null : share >= 0.5 ? "meshy" : share > 0 ? "mixed" : "code";
  known.set(key, origin);
  return origin;
}
