import type { ItemId } from "./items";

export type CropId = "sweetPotato" | "corn" | "pineapple" | "strawberry" | "tomato" | "pumpkin" | "watermelon" | "sunflower" | "gourd" | "aloe" | "agave";

export interface Crop {
  name: string;
  /** Po tylu dobrych dniach można zbierać. */
  days: number;
  /** Ile sztuk daje jedna grządka. Jedna idzie na następne sadzenie. */
  yields: number;
  /** Rośnie tylko dziko. */
  wild?: true;
}

/** Uprawy: numer rzeczy, którą się sadzi, jest też numerem plonu. */
export const crops: Record<CropId, Crop> = {
  sweetPotato: { name: "Bataty", days: 5, yields: 6 },
  corn: { name: "Kukurydza", days: 4, yields: 6 },
  pineapple: { name: "Ananasy", days: 7, yields: 6 },
  strawberry: { name: "Truskawki", days: 3, yields: 8 },
  tomato: { name: "Pomidory", days: 4, yields: 8 },
  pumpkin: { name: "Dynie", days: 6, yields: 5 },
  watermelon: { name: "Arbuzy", days: 6, yields: 5 },
  sunflower: { name: "Słoneczniki", days: 5, yields: 6 },
  gourd: { name: "Tykwy", days: 5, yields: 5 },
  aloe: { name: "Aloes", days: 4, yields: 6 },
  agave: { name: "Agawa", days: 6, yields: 5, wild: true },
};
export const isCrop = (id: ItemId | string): id is CropId => Object.hasOwn(crops, id);

/** Wzrost na dobę: na podlanej ziemi, na suchej i premia za kompost. */
export const GROWTH = { wet: 1, dry: 0.4, compost: 0.5 };
/** Studnie: zasady wspólne dla wszystkich trzech. */
export const WELL = { /** W deszcz woda podchodzi tyle razy szybciej. */ rain: 2, /** Wysiłek: czerpanie z dołka i spuszczenie wiadra na dno. */ scoop: 5, bucket: 14, /** Tyle metrów od morza woda nie jest słona. */ inland: 35 };
/** Ile porcji mieści każda studnia, ile ma od razu i w ile minut zegara napełniają się od zera. */
export const WELLS = { waterHole: { holds: 2, start: 1, fills: 8 * 60 }, dugWell: { holds: 5, start: 2, fills: 12 * 60 }, well: { holds: 14, start: 7, fills: 14 * 60 } } as const;
/** Rynienki: najdłuższy odcinek w metrach, porcje wody na grządkę dziennie, szansa w procentach, że burza zatka je liśćmi, materiał i wysiłek. */
export const GUTTER = { span: 12, sip: 1, clogs: 35, needs: "bamboo", count: 3, work: 30, clear: 12 } as const;
export type WellKind = "waterHole" | "dugWell" | "well";
/** Rośliny, które da się posadzić w grządce. */
export const sown = (Object.keys(crops) as CropId[]).filter((id) => !crops[id].wild);
export const isSown = (id: ItemId | string): id is CropId => isCrop(id) && !crops[id].wild;
