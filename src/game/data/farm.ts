import type { CreatureId } from "./creatures";
import type { ItemId } from "./items";
import type { BuildingId } from "./recipes";

// Hodowla: kurnik, zagroda i ul. Zwierzęta oswaja się jednym dotknięciem, a one same trafiają do domku.

export type HomeId = "coop" | "goatPen" | "hive";
export type FarmAnimal = "hen" | "rooster" | "goat";
export interface Farm {
  /** Kto tu mieszka. Pszczoły przylatują same do kwitnących grządek. */
  lives: FarmAnimal | null;
  /** Ile zwierząt się mieści. */
  holds: number;
  gives: ItemId;
  /** Tyle najwyżej czeka na zebranie. */
  room: number;
  /** Czym się je karmi: od tego, co gracz ma zwykle w nadmiarze. */
  eats: readonly ItemId[];
}
export const farms: Record<HomeId, Farm> = {
  coop: { lives: "hen", holds: 4, gives: "egg", room: 8, eats: ["corn", "sunflower", "berries", "strawberry", "tomato", "cornSeed", "sunflowerSeed"] },
  goatPen: { lives: "goat", holds: 3, gives: "milk", room: 6, eats: ["leaf", "corn", "sweetPotato", "tomato", "pumpkin"] },
  hive: { lives: null, holds: 0, gives: "honey", room: 6, eats: [] },
};
export const isHome = (id: BuildingId | string): id is HomeId => Object.hasOwn(farms, id);
export const isFarmAnimal = (kind: CreatureId | string): kind is FarmAnimal => kind === "hen" || kind === "rooster" || kind === "goat";
/** Ptaki łapie się gołymi rękami i niesie do kurnika. */
export const isBird = (kind: CreatureId | string): kind is "hen" | "rooster" => kind === "hen" || kind === "rooster";
export const birdItem = { hen: "liveHen", rooster: "liveRooster" } as const;
export const isHeldBird = (id: ItemId | null): boolean => id === "liveHen" || id === "liveRooster";
/** Do którego domku trafia zwierzę. */
export const homeOf: Record<FarmAnimal, HomeId> = { hen: "coop", rooster: "coop", goat: "goatPen" };

export const FARM = {
  /** Z tylu metrów da się złapać kurę albo zawołać kozę, i wysiłek. */
  reach: 2.4, tame: 10,
  /** Kurę trzeba dogonić: z tylu metrów da się ją chwycić. */
  grab: 1.9,
  /** Z tylu metrów pojawiają się przy kurze przyciski „Złap” i „Zabij”, a o tyle dalej niż zwykle sięga cios w kurę. */
  offer: 5, strike: 0.4,
  /** Z kurą w rękach tak blisko budowli jest się w obozie, a kurnik w tym promieniu jeszcze czeka na kurę. */
  camp: 7, yard: 30, feed: 8, collect: 8,
  /** Szansa w procentach, że u nakarmionej pary pojawi się rano młode. */
  young: 40,
  /** Szansa w procentach, że w nocy ktoś porwie kurę, i z tylu metrów chroni ogień albo palisada. */
  thief: 20, guard: 12,
  /** Z tylu metrów pszczoły latają do grządek i od ilu roślin jest dwa razy więcej miodu. */
  flight: 25, rich: 3,
  /** Tyle zdrowia zabierają pszczoły, gdy ktoś sięga po miód bez zapalonej pochodni. */
  sting: 6,
  /** Po tylu dniach w to samo miejsce przychodzi następne dzikie zwierzę. */
  back: 12,
  /** Przy kogucie jajko leży w gnieździe tyle dni, aż wykluje się pisklę, a pisklę rośnie tyle dni na dorosłą kurę. */
  hatch: 3, grow: 16,
  /** Tyle dorosłych kur najwyżej żyje w kurniku z własnego chowu i tyle jajek i piskląt naraz czeka. */
  flock: 8, brood: 4,
  /** Tyle mięsa daje kura z kurnika. */
  meat: 2, feathers: 2,
} as const;
