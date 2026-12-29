import { expect, test } from "vitest";
import { KNOCK, knockWave } from "../src/audio/knock";

test("stuknięcie w drewno jest krótkie, nie trzeszczy i zaraz cichnie", () => {
  for (let kind = 0; kind < KNOCK.kinds; kind++) {
    const wave = [...knockWave(48000, kind)], loud = (from: number, to: number) => Math.max(...wave.slice(from, to).map(Math.abs));
    expect(loud(0, wave.length)).toBeGreaterThan(0.3);
    expect(loud(0, wave.length)).toBeLessThan(1);
    expect(loud(wave.length >> 1, wave.length)).toBeLessThan(0.05);
    expect(Math.abs(wave[0]!)).toBe(0);
  }
  expect(knockWave(48000, 0)).not.toEqual(knockWave(48000, 1));
});
