import type { CreatureId } from "./creatures";
import type { BiomeId } from "./zones";

export type AnimalId = "boar" | "panther";

export interface Animal {
  name: string;
  icon: string;
  /** Szansa w procentach, że podejdzie nocą do kogoś, kto śpi bez żadnej ochrony. */
  chance: number;
}

export const animals: Record<AnimalId, Animal> = {
  boar: { name: "Dzik", icon: "🐗", chance: 45 },
  panther: { name: "Pantera", icon: "🐆", chance: 70 },
};

/** Kto grasuje nocą w danym miejscu. */
export const nightAnimals: Record<BiomeId, AnimalId> = { beach: "boar", savanna: "boar", hills: "boar", swamp: "boar", jungle: "panther", mountains: "panther", volcano: "panther" };

/** Kto naprawdę podchodzi w nocy: wataha albo samotny drapieżnik. Zależnie od dnia przychodzi kto inny. */
export const nightPacks: Record<BiomeId, readonly { kind: CreatureId; count: number }[]> = {
  beach: [{ kind: "feralDog", count: 3 }, { kind: "wildBoar", count: 2 }],
  savanna: [{ kind: "hyena", count: 3 }, { kind: "feralDog", count: 3 }],
  hills: [{ kind: "feralDog", count: 3 }, { kind: "wildBoar", count: 2 }, { kind: "baboon", count: 3 }],
  swamp: [{ kind: "wildBoar", count: 2 }, { kind: "hyena", count: 2 }],
  jungle: [{ kind: "jaguar", count: 1 }, { kind: "feralDog", count: 3 }, { kind: "baboon", count: 3 }],
  mountains: [{ kind: "jaguar", count: 1 }, { kind: "hyena", count: 3 }],
  volcano: [{ kind: "hyena", count: 3 }, { kind: "jaguar", count: 1 }],
};

/** Mnożniki ochrony. Ognisko razem z szałasem chroni całkowicie. */
export const PROTECTION = {
  campfireChance: 0.35,
  shelterChance: 0.6,
  /** Przez ściany z liści coś czasem się przedrze. */
  palmHouseChance: 0.12,
  /** Pochodnia albo latarka w ręce czuwającego gracza. */
  lightChance: 0.4,
  /** Kto nocą chodzi, ten zwraca na siebie uwagę częściej niż śpiący. */
  awakeFactor: 1.5,
};
