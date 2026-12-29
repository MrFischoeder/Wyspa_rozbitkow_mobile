import { expect, test } from "vitest";
import { gloves } from "../src/models/armour";

test("rękawica leży na przedramieniu i dłoni bez względu na to, czy ręka wskazuje trochę w górę, czy w dół", () => {
  // W pozie wyjściowej ręce są poziomo, więc o kierunku nie może decydować drobna różnica wysokości.
  for (const side of [-1, 1]) for (const drop of [-0.02, 0, 0.02]) {
    const [glove] = gloves.hideGloves([side * 0.4, 1.2, 0], [side * 0.7, 1.2 + drop, 0], 0, 0.2), at = glove!.getAttribute("position");
    const out = Array.from({ length: at.count }, (_, i) => at.getX(i) * side);
    expect(Math.min(...out)).toBeGreaterThan(0.45);
    expect(Math.max(...out)).toBeGreaterThan(0.75);
  }
});
