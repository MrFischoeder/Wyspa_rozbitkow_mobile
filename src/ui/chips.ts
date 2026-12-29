import { items, type ItemId } from "../game/data/items";
import type { Rejection } from "../game/turn";
import { rejections } from "./hud";

// Małe klocki, z których składają się okna gry.

export const make = (tag: string, className = "", ...children: (Node | string)[]): HTMLElement => {
  const made = document.createElement(tag);
  if (className) made.className = className;
  made.append(...children);
  return made;
};
/** Ile czego trzeba, a ile gracz ma. */
export const need = (id: ItemId, have: number, wanted: number) => make("span", have >= wanted ? "need ok" : "need", `${items[id].icon} ${items[id].name} ${Math.min(have, 99)}/${wanted}`);
/** Brak materiałów widać już po liczbach, więc go nie powtarzamy. */
export const reason = (problem: Rejection | null) => (problem === null || problem === "missingMaterials" || problem === "missingItem" ? "" : rejections[problem] ?? "");
