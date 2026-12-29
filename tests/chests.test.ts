import { expect, it } from "vitest";
import type { StoreKind } from "../src/game/data/stores";
import { storeModels, openModels, plainModels } from "../src/models/stores";

const size = (make: () => ReturnType<(typeof storeModels)["chest"]>) => { const shape = make(); shape.computeBoundingBox(); return { box: shape.boundingBox!, triangles: (shape.index?.count ?? shape.getAttribute("position").count) / 3 }; };

it.each(Object.keys(plainModels) as StoreKind[])("%s: skrzynia z Meshy stoi na ziemi i ma lżejszą wersję", (kind) => {
  const full = size(storeModels[kind]), plain = size(plainModels[kind]!);
  expect(Math.abs(full.box.min.y)).toBeLessThan(0.03);
  expect(full.box.max.x - full.box.min.x).toBeLessThan(1.45);
  expect(full.triangles).toBeLessThanOrEqual(840);
  expect(plain.triangles).toBeLessThanOrEqual(150);
  // Kosz ma pokrywę na stałe. U reszty wieko odchyla się do tyłu, a dół zostaje na miejscu.
  if (kind !== "basket") {
    const open = size(openModels[kind]!);
    expect(open.box.max.y).toBeGreaterThan(full.box.max.y + 0.1);
    expect(open.box.min.z).toBeLessThan(full.box.min.z);
  }
  // Z daleka nie widać, że skrzynia się zmniejsza.
  for (const axis of ["x", "y", "z"] as const) expect(Math.abs(plain.box.max[axis] - full.box.max[axis])).toBeLessThan(0.08);
});
