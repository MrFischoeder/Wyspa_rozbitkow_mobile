import { FISHING, isPole, type FishingTool } from "../game/fishing";
import type { Land } from "./field";
import type { Point } from "./hex";

/** Miejsce na wodzie, na które gracz zarzuci: tam, gdzie patrzy, albo najbliżej tego kierunku. Null, gdy przed nim nie ma morza. `open` sprawdza jeszcze, czy nic tam nie pływa. */
export function castSpot(land: Pick<Land, "heightAt" | "shoreAt"> & Partial<Pick<Land, "streamAt">>, tool: FishingTool, from: Point, way: Point, open: (at: Point) => boolean = () => true): Point | null {
  const facing = Math.atan2(way.x, way.z), far = isPole(tool) ? FISHING.reach.pole : FISHING.reach[tool as "fishingRod" | "castNet"], deep = isPole(tool) ? FISHING.deep.pole : FISHING.deep.line;
  // Strumień jest wąski, więc sięga się też bliżej niż na plaży.
  const near = land.streamAt?.(from.x + way.x * 3, from.z + way.z * 3) ? [...far, 4.5, 3.2, 2.4] : far;
  for (let i = 0; i < 24; i++) {
    const angle = facing + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12);
    for (const d of near) {
      const at = { x: from.x + Math.sin(angle) * d, z: from.z + Math.cos(angle) * d };
      const stream = land.streamAt?.(at.x, at.z);
      // W rzece spławik pada blisko nurtu, a nie przy samym brzegu.
      if (stream && stream.off < stream.half * 0.6 && land.heightAt(at.x, at.z) < stream.level - Math.max(0.2, deep) && open(at)) return at;
      if (land.shoreAt(at.x, at.z) < 0 && land.heightAt(at.x, at.z) < -deep && open(at)) return at;
    }
  }
  return null;
}
