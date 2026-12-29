import type { ItemId } from "./items";
import type { BuildingId } from "./recipes";

// Wiatraki: pompa, młynek i tartak. Każdy ma własne skrzydła i pracuje sam, dopóki wieje. Młyn wodny napędza rzeka, a jego koło obraca też wiatraki w pobliżu.

export type WindLevel = 0 | 1 | 2 | 3;
/** Siła wiatru: nazwa, tempo pracy maszyn i siła dla drzew, deszczu i fal. */
export const winds: Record<WindLevel, { name: string; pace: number; push: number }> = {
  0: { name: "Cisza", pace: 0, push: 0 },
  1: { name: "Lekki wiatr", pace: 0.5, push: 0.12 },
  2: { name: "Dobry wiatr", pace: 1, push: 0.35 },
  3: { name: "Wichura", pace: 1.5, push: 0.8 },
};
/** Jak często wieje cisza, lekki, dobry i wichura, w procentach. */
export const windChance = {
  sunny: [20, 38, 39, 3], cloudy: [12, 35, 48, 5], rain: [10, 32, 50, 8], storm: [0, 0, 25, 75],
} as const;

export type MillId = "windPump" | "windQuern" | "windSaw" | "waterMill";
export interface Mill {
  /** Co się wkłada i co wychodzi. Pompa bierze wodę spod ziemi, więc nic nie potrzebuje. */
  takes?: ItemId;
  gives?: ItemId;
  /** Ile sztuk wychodzi z jednej. */
  each: number;
  /** Ile sztuk mieści się w środku. */
  room: number;
  /** Tyle minut dobrego wiatru zajmuje jedna sztuka albo porcja wody. */
  pace: number;
}
export const mills: Record<MillId, Mill> = {
  windPump: { each: 1, room: 20, pace: 12 },
  windQuern: { takes: "corn", gives: "flour", each: 2, room: 12, pace: 12 },
  windSaw: { takes: "wood", gives: "plank", each: 4, room: 8, pace: 25 },
  waterMill: { takes: "corn", gives: "flour", each: 2, room: 12, pace: 12 },
};
export const isMill = (id: BuildingId | string): id is MillId => Object.hasOwn(mills, id);

/** Koło wodne: w jakiej odległości napędza inne maszyny, jak daleko może stać zapora i tempo pracy bez niej i z nią (1 to dobry wiatr). */
export const WHEEL = { reach: 26, dam: 45, pace: 1, dammed: 2 } as const;
/** Czy maszyna ma skrzydła, o które trzeba dbać. */
export const hasSails = (id: BuildingId | string): boolean => isMill(id) && id !== "waterMill";

export const MILL = {
  /** Wiatr zmienia się co tyle minut zegara. */
  block: 180,
  /** Szansa w procentach na godzinę: że wichura połamie rozwinięte skrzydła i że pracująca maszyna się zatnie. */
  snap: 14, jam: 2,
  /** Od tylu bloków przed świtem burzy przycisk radzi zwinąć skrzydła. */
  warn: 4,
  /** Wysiłek: skrzydła, odblokowanie, naprawa, wkładanie i wyjmowanie. */
  sails: 10, unjam: 12, mend: 30, load: 8,
  /** Na nowe skrzydła. */
  needs: { stick: 3, leaf: 4 },
} as const;
