import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("ekran wczytywania ma pismo gry w samej stronie, a ikona gry istnieje w każdej podanej wielkości", () => {
  for (const page of ["index.html", "razem/index.html"]) expect(readFileSync(page, "utf8")).toContain("<!--pismo-->");
  expect(readFileSync("src/ui/fonts/start.woff2").length).toBeLessThan(8_000);
  const { icons } = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as { icons: { src: string; sizes: string; purpose: string }[] };
  expect(icons.map(({ purpose }) => purpose)).toContain("maskable");
  for (const { src, sizes } of icons) {
    const file = readFileSync(`public/${src}`);
    expect(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`).toBe(sizes);
  }
  for (const page of ["index.html", "razem/index.html", "poradnik/index.html", "poradnik/pl/index.html"]) {
    for (const [, name] of readFileSync(page, "utf8").matchAll(/%BASE_URL%([\w-]+\.png)/g)) expect(existsSync(`public/${name}`)).toBe(true);
  }
});
