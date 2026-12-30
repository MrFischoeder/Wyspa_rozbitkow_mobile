import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { items } from "../src/game/data/items";
import { buildings } from "../src/game/data/recipes";
import { stores } from "../src/game/data/stores";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
/** Znaki, które telefon narysowałby jako kolorowe emoji, bez dopisków zmieniających ich wygląd. */
const emoji = /(?:\p{Extended_Pictographic}|✕|↻)(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200d\p{Extended_Pictographic}\uFE0F?)*/gu;
const plain = (sign: string) => sign.replace(/\uFE0F|\p{Emoji_Modifier}/gu, "");

test("każda ikona w grze i w poradniku ma własny rysunek", () => {
  const drawn = new Set(read("tools/icons/icons.txt").split("\n").filter((line) => line && !line.startsWith("#")).map((line) => plain(line.split(" ")[0]!)));
  const files = readdirSync(new URL("../src", import.meta.url), { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".ts")).map((name) => `src/${name}`);
  // Znaki z tablic wyspiarzy to pismo, a nie ikony.
  const signs = [...(/SIGNS = \[\.\.\."(.*?)"/.exec(read("src/game/journal.ts"))?.[1] ?? "")];
  const missing = new Set([...files, "index.html"].flatMap((name) => [...read(name).replace(/\\u200d/g, "\u200d").matchAll(emoji)].map(([sign]) => plain(sign))).filter((sign) => !drawn.has(sign) && !signs.includes(sign) && !/[©®™]/.test(sign)));
  expect([...missing]).toEqual([]);
});

test("każda ikona z listy ma obrazek, a każdy obrazek jest na liście", () => {
  const listed = read("tools/icons/icons.txt").split("\n").filter((line) => line && !line.startsWith("#")).map((line) => `${line.split(" ")[1]}.webp`).sort();
  expect(readdirSync(new URL("../tools/icons/obrazki", import.meta.url)).sort()).toEqual(listed);
});

test("każdy obrazek drewna i skóry jest w pliku i w użyciu", () => {
  const css = read("src/ui/style.css"), names = [...css.matchAll(/--([a-z]+): url\("\.\/img\/([a-z]+)\.webp"\)/g)];
  // Podkatalog map to kawałki mapy i kompasu, a tych pilnuje stamps.test.ts.
  expect(names.map((name) => `${name[2]}.webp`).sort()).toEqual(readdirSync(new URL("../src/ui/img", import.meta.url)).filter((file) => file.endsWith(".webp")).sort());
  for (const [, name] of names) expect(css, name).toContain(`var(--${name})`);
});

test("jeden znak ma na liście tylko jeden rysunek", () => {
  const signs = read("tools/icons/icons.txt").split("\n").filter((line) => line && !line.startsWith("#")).map((line) => plain(line.split(" ")[0]!));
  expect(signs.filter((sign, i) => signs.indexOf(sign) !== i)).toEqual([]);
});

test("każda rzecz, budowla i pojemnik ma własną ikonę", () => {
  // Plecak na ziemi to ta sama rzecz co w ręku, więc ma tę samą ikonę.
  const all = [...Object.entries(items), ...Object.entries(buildings), ...Object.entries(stores).filter(([id]) => !(id in items))];
  const seen = new Map<string, string[]>();
  for (const [id, { icon }] of all) seen.set(plain(icon), [...(seen.get(plain(icon)) ?? []), id]);
  expect([...seen.values()].filter((ids) => ids.length > 1)).toEqual([]);
});
