import { writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { shelves } from "../src/game/data/workshop";
import { originOf } from "../src/world/origin";

it("każda rzecz na półkach wie, czy jej model jest z Meshy", () => {
  expect(originOf({ type: "item", id: "hideArmor" })).toBe("meshy");
  expect(originOf({ type: "store", id: "basket" })).toBe("meshy");
  expect(originOf({ type: "item", id: "crossbow" })).toBe("code");
  expect(originOf({ type: "raft", id: "canoe" })).toBeNull();
  const lines = shelves.filter(({ id }) => id !== "kits").map(({ name, wares }) => { const found = { meshy: [] as string[], mixed: [] as string[], code: [] as string[] }; for (const one of wares) { const from = originOf(one.ware); if (from) found[from].push(one.name); } return { name, ...found }; });
  for (const { name, meshy, mixed, code } of lines) expect(meshy.length + mixed.length + code.length, name).toBeGreaterThan(0);
  // Pełna lista na życzenie: MODELE=plik npx vitest run tests/origin.test.ts
  if (process.env.MODELE) writeFileSync(process.env.MODELE, JSON.stringify(lines, null, 1));
});
