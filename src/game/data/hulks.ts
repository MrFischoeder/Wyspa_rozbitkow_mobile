import type { NodeKind } from "./nodes";

/** Wrak na lądzie: rozbity samolot, kuter albo frachtowiec wyrzucony na plażę albo kontener. */
export type HulkKind = "plane" | "ship" | "freighter" | "container";

export interface Hulk {
  name: string;
  kind: HulkKind;
  /** Heks, na którym leży. Dokładne miejsce wynika z seeda. */
  zone: number;
  /** Co leży obok niego. */
  loot: readonly NodeKind[];
  /** Rzadkie części dołożone później. `scatterField` rozstawia je na samym końcu, więc numery innych rzeczy się nie zmieniają. */
  spare?: readonly NodeKind[];
}
/** Płótno zostaje na swojej wyspie (Fortów), więc tu ich nie ma. Kolejność i łupy ustalają numery rzeczy zapisane w grze, więc na danym heksie nowe dopisuj na końcu. */
export const hulks: readonly Hulk[] = [
  { name: "Rozbity samolot", kind: "plane", zone: 3, loot: ["shipBox", "suitcase", "suitcase", "suitcase", "crate", "suitcase"], spare: ["toolbox"] },
  { name: "Kontener", kind: "container", zone: 2, loot: ["shipBox", "suitcase"] },
  { name: "Kontener", kind: "container", zone: 4, loot: ["shipBox", "shipBox"] },
  { name: "Wrak kutra", kind: "ship", zone: 5, loot: ["shipBox", "shipBox", "barrel", "barrel", "crate"], spare: ["toolbox"] },
  { name: "Wrak frachtowca", kind: "freighter", zone: 8, loot: ["shipBox", "shipBox", "barrel", "crate", "barrel"], spare: ["scrapPile"] },
  { name: "Rozbity samolot", kind: "plane", zone: 9, loot: ["suitcase", "suitcase", "crate", "crate", "shipBox", "suitcase"], spare: ["toolbox", "scrapPile"] },
  { name: "Kontener", kind: "container", zone: 13, loot: ["shipBox", "barrel"] },
  { name: "Kontener", kind: "container", zone: 14, loot: ["crate", "shipBox"] },
  { name: "Wrak kutra", kind: "ship", zone: 16, loot: ["shipBox", "barrel", "barrel", "crate"], spare: ["toolbox"] },
  { name: "Kontener", kind: "container", zone: 16, loot: ["shipBox", "suitcase"] },
  { name: "Kontener", kind: "container", zone: 20, loot: ["shipBox", "barrel"] },
  { name: "Rozbity samolot", kind: "plane", zone: 22, loot: ["suitcase", "suitcase", "crate", "shipBox"], spare: ["toolbox"] },
  // Na terenach, które mają tylko większe wyspy.
  { name: "Kontener", kind: "container", zone: 27, loot: ["shipBox", "suitcase"] },
  { name: "Wrak kutra", kind: "ship", zone: 31, loot: ["shipBox", "barrel", "crate"] },
  { name: "Wrak kutra", kind: "ship", zone: 36, loot: ["shipBox", "barrel", "suitcase"] },
  { name: "Rozbity samolot", kind: "plane", zone: 37, loot: ["suitcase", "crate", "shipBox"], spare: ["toolbox"] },
  { name: "Rozbity samolot", kind: "plane", zone: 40, loot: ["suitcase", "suitcase", "shipBox"] },
  { name: "Kontener", kind: "container", zone: 48, loot: ["shipBox", "barrel"] },
];

/**
 * Dodatkowe statki do zwiedzania, tylko w nowych światach (`isSplit`). `scatterField` stawia je na samym końcu, więc numery innych rzeczy się nie zmieniają.
 */
export const strandings: readonly Hulk[] = [
  { name: "Wrak kutra", kind: "ship", zone: 24, loot: ["shipBox", "barrel", "suitcase"] },
  { name: "Wrak frachtowca", kind: "freighter", zone: 39, loot: ["shipBox", "shipBox", "barrel", "crate"] },
  { name: "Wrak kutra", kind: "ship", zone: 42, loot: ["shipBox", "shipBox", "crate"] },
  { name: "Wrak kutra", kind: "ship", zone: 45, loot: ["shipBox", "barrel", "suitcase"] },
  { name: "Wrak frachtowca", kind: "freighter", zone: 48, loot: ["shipBox", "shipBox", "barrel", "suitcase"] },
];

/** Wraki, które naprawdę leżą na wyspach. Kontenery przynosi teraz sztorm (`crates.ts`). */
export const standing = hulks.filter(({ kind }) => kind !== "container");
export const isHulk = (kind: string): kind is HulkKind => kind === "plane" || kind === "ship" || kind === "freighter" || kind === "container";
/** Statki leżą przy samej wodzie i widać je z daleka. */
export const isStranded = (kind: string) => kind === "ship" || kind === "freighter";
export const hulkName = (zone: number, kind: string) => [...hulks, ...strandings].find((hulk) => hulk.zone === zone && hulk.kind === kind)?.name ?? "Wrak";
