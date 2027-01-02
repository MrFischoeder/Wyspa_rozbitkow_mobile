import type { ItemId } from "./items";

export type CropId = "sweetPotato" | "corn" | "pineapple" | "strawberry" | "tomato" | "pumpkin" | "watermelon" | "sunflower" | "gourd" | "fiber" | "aloe" | "agave" | "bamboo";

export interface Crop {
  name: string;
  /** Po tylu dobrych dniach można zbierać. */
  days: number;
  /** Ile sztuk daje jedna grządka. Nasiona liczą się osobno. */
  yields: number;
  /** Co się sadzi: nasiona, sadzonki albo szczepki. Bez tego roślina rośnie tylko dziko. */
  seed?: ItemId;
  /** Rośnie tylko dziko. */
  wild?: true;
}

/** Uprawy: numer uprawy jest też numerem plonu, a sadzi się `seed`. */
export const crops: Record<CropId, Crop> = {
  sweetPotato: { name: "Bataty", days: 5, yields: 6, seed: "potatoSlip" },
  corn: { name: "Kukurydza", days: 4, yields: 6, seed: "cornSeed" },
  pineapple: { name: "Ananasy", days: 7, yields: 6, seed: "pineappleCrown" },
  strawberry: { name: "Truskawki", days: 3, yields: 8, seed: "strawberryRunner" },
  tomato: { name: "Pomidory", days: 4, yields: 8, seed: "tomatoSeed" },
  pumpkin: { name: "Dynie", days: 6, yields: 5, seed: "pumpkinSeed" },
  watermelon: { name: "Arbuzy", days: 6, yields: 5, seed: "watermelonSeed" },
  sunflower: { name: "Słoneczniki", days: 5, yields: 6, seed: "sunflowerSeed" },
  gourd: { name: "Tykwy", days: 5, yields: 5, seed: "gourdSeed" },
  fiber: { name: "Włóknista trawa", days: 3, yields: 8, seed: "grassSeed" },
  aloe: { name: "Aloes", days: 4, yields: 6, seed: "aloePup" },
  bamboo: { name: "Bambus", days: 3, yields: 8, seed: "bambooShoot" },
  agave: { name: "Agawa", days: 6, yields: 5, wild: true },
};
export const isCrop = (id: ItemId | string): id is CropId => Object.hasOwn(crops, id);

/** Wzrost na dobę: na podlanej ziemi, na suchej i premia za kompost. */
export const GROWTH = { wet: 1, dry: 0.4, compost: 0.5 };
/** Studnie: zasady wspólne dla wszystkich trzech. */
export const WELL = { /** W deszcz woda podchodzi tyle razy szybciej. */ rain: 2, /** Wysiłek: czerpanie z dołka i spuszczenie wiadra na dno. */ scoop: 5, bucket: 14, /** Tyle metrów od morza woda nie jest słona. */ inland: 35, /** Tyle metrów musi dzielić dwie studnie. */ apart: 200 };
/** Ile porcji mieści każda studnia, ile ma od razu i w ile minut zegara napełniają się od zera. */
export const WELLS = { waterHole: { holds: 2, start: 0, fills: 8 * 60, /** Świeżo wykopany napełnia się po tylu minutach. */ first: 2 * 60 }, dugWell: { holds: 5, start: 2, fills: 12 * 60 }, well: { holds: 14, start: 7, fills: 14 * 60 }, /** Zbiornik pompy napełnia wiatr, a kamienny zbiornik akwedukt. Same z ziemi się nie napełniają. */ windPump: { holds: 20, start: 0, fills: Infinity }, basin: { holds: 24, start: 0, fills: Infinity } } as const;
/** Rynienki: najdłuższy odcinek w metrach, porcje wody na grządkę dziennie, szansa w procentach, że burza zatka je liśćmi, materiał i wysiłek. */
export const GUTTER = { span: 12, /** Do słupa akweduktu i od niego woda płynie dalej. */ far: 20, /** Wysokie korytka na słupach rzadziej się zatykają. */ clogsHigh: 12, sip: 1, clogs: 35, needs: "bamboo", count: 3, work: 30, clear: 12 } as const;
export type WellKind = "waterHole" | "dugWell" | "well" | "windPump" | "basin";
/** Rośliny, które da się posadzić w grządce. */
export const sown = (Object.keys(crops) as CropId[]).filter((id) => !crops[id].wild);
/** Co wyrośnie z tych nasion albo sadzonek. */
export const cropOf = (seed: ItemId | string): CropId | null => sown.find((id) => crops[id].seed === seed) ?? null;
/** Ile nasion wypada przy zbieraniu: z dzikiej rośliny od jednego do dwóch, z kępy bambusa kilka, a z grządki zawsze dwa, więc ogród da się powiększać. */
export const SEEDS = { wild: [1, 2], bamboo: [2, 3], bed: 2 } as const;
export const isSown = (id: ItemId | string): id is CropId => isCrop(id) && !crops[id].wild;
