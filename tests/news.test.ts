import { describe, expect, it } from "vitest";
import { version } from "../package.json";
import { news } from "../src/game/data/news";

describe("lista zmian", () => {
  it("zaczyna się od wydawanej wersji", () => {
    expect(news[0]!.version).toBe(version);
    for (const one of news) expect(one.changes.length).toBeGreaterThan(0);
  });
});
