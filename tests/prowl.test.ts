import { describe, expect, it } from "vitest";
import { nightPacks } from "../src/game/data/animals";
import { creatures } from "../src/game/data/creatures";

describe("nocni łowcy", () => {
  it("w każdym terenie przychodzi więcej niż jeden gatunek i każdy umie walczyć", () => {
    for (const packs of Object.values(nightPacks)) {
      expect(new Set(packs.map(({ kind }) => kind)).size).toBeGreaterThan(1);
      for (const { kind, count } of packs) { expect(creatures[kind].threat).toBeDefined(); expect(count).toBeLessThanOrEqual(3); }
    }
  });
});
