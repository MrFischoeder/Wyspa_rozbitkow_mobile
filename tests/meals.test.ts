import { describe, expect, it } from "vitest";
import { items, isMedicine, type ItemId } from "../src/game/data/items";
import { mealMove, mealSeconds, type MealMove } from "../src/game/data/meals";
import { jobTime, working } from "../src/models/moves";

const eaten = (Object.keys(items) as ItemId[]).filter((id) => items[id].restores), moves = Object.keys(mealSeconds) as MealMove[];

describe("jedzenie na ekranie", () => {
  it("różne jedzenie je się różnie, a każdy ruch do czegoś służy", () => {
    expect(new Set(eaten.map(mealMove))).toEqual(new Set(moves));
    expect([mealMove("coconut"), mealMove("soup"), mealMove("berries"), mealMove("water"), mealMove("cookedFish"), mealMove("mango")]).toEqual(["crackNut", "spoon", "munch", "sip", "gnaw", "bite"]);
    // Opatrunków się nie je.
    for (const id of eaten.filter((id) => mealMove(id) === "dress")) expect(isMedicine(id), id).toBe(true);
  });
  it("trwa krótko, a ruch zaczyna się tam, gdzie się kończy, i nie skacze", () => {
    for (const move of moves) {
      expect(mealSeconds[move], move).toBeLessThanOrEqual(4);
      // Do końca pracy mieści się całkowita liczba ruchów, więc nic nie urywa się w pół kęsa.
      const times = mealSeconds[move] / jobTime(move);
      expect(Math.abs(times - Math.round(times)), move).toBeLessThan(0.02);
      const all = Array.from({ length: 101 }, (_, i) => working(move, i / 100));
      if (move !== "crackNut") expect(all[0]!.grip).toEqual(all[100]!.grip);
      all.forEach(({ grip }, i) => i && expect(Math.hypot(...grip!.map((v, k) => v - all[i - 1]!.grip![k]!)), `${move} ${i}`).toBeLessThan(0.15));
      // Dłoń dochodzi do ust, chyba że to opatrunek.
      if (move !== "dress") expect(Math.max(...all.map(({ grip }) => grip![1])), move).toBeGreaterThan(1.44);
    }
  });
});
