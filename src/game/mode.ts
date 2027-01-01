import { items as allItems, type ItemId } from "./data/items";
import type { GameState } from "./state";

// Trzy tryby gry. Wybiera się je raz, przy nowej grze.

/** Na luzie (`easy`): kolejny rozbitek i wszystkie podpowiedzi. Trudny: kolejny rozbitek bez podpowiedzi. Realistyczny: bez podpowiedzi i jedno życie. */
export const modes = ["easy", "hard", "real"] as const;
export type Mode = (typeof modes)[number];

export const isMode = (value: unknown): value is Mode => modes.includes(value as Mode);

/** Ustawia tryb nowej gry. Kolejnych rozbitków nie ma tylko w realistycznym. */
export function withMode(state: GameState, mode: Mode): GameState {
  const { heirs: _heirs, ...rest } = state;
  return { ...rest, mode, inventory: startsWith(mode, state.inventory), ...(mode === "real" ? {} : { heirs: 0 }) };
}

/** Duży plecak na start dostaje rozbitek tylko w trybie „Na luzie”. W pozostałych pierwsze miejsca daje to, co sam znajdzie albo zrobi (życzenie właściciela). */
export const startsWith = <T extends { id: ItemId }>(mode: Mode | undefined, items: readonly T[]): T[] => items.filter(({ id }) => tells({ mode }) || !allItems[id].carry);

/** Czy gra podaje graczowi czasy, liczby i zastosowania rzeczy. Gry sprzed wyboru trybu podają je dalej. */
export const tells = ({ mode }: Pick<GameState, "mode">) => mode === undefined || mode === "easy";

/** Tyle razy mocniej biją przeciwnicy: w trybie „Na luzie” trochę, w pozostałych o połowę. */
export const fury = (state: Pick<GameState, "mode">) => (tells(state) ? 1.2 : 1.5);

export const modeNames: Record<Mode, { icon: string; name: string; about: string }> = {
  easy: { icon: "🏝️", name: "Na luzie", about: "Zaczynasz z dużym plecakiem. Po śmierci budzi się kolejny rozbitek na tej samej wyspie. Gra podpowiada, do czego służą rzeczy i na ile wystarczą." },
  hard: { icon: "🌴", name: "Trudny", about: "Kolejny rozbitek na tej samej wyspie, ale bez podpowiedzi. Czasy i zastosowania rzeczy trzeba odkryć. Zaczynasz bez plecaka." },
  real: { icon: "💀", name: "Realistyczny", about: "Bez plecaka na start, bez podpowiedzi i z jednym życiem. Śmierć kasuje ten świat, a następna gra zaczyna się w nowym." },
};
