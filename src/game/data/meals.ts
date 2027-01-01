import { items, isMedicine, type ItemId } from "./items";

/** Jak się coś je: gryzie z ręki, garściami, łyżką z miski, pije, trzyma oburącz, rozbija kokos albo opatruje ranę. */
export type MealMove = "bite" | "munch" | "spoon" | "sip" | "gnaw" | "crackNut" | "dress";
/** Ruch samych rąk przy wytwarzaniu: struganie nożem, łupanie, nabijanie na patyk, skręcanie, składanie i pokazanie gotowej rzeczy. */
export const handMoves = ["carve", "knap", "skewer", "twist", "join", "show", "catch"] as const;
export type HandMove = (typeof handMoves)[number];
export const isHandMove = (id: string): id is HandMove => (handMoves as readonly string[]).includes(id);
/** Ile sekund to trwa. Kokos najpierw się rozbija, a potem z niego pije. */
export const mealSeconds: Readonly<Record<MealMove, number>> = { bite: 2.4, munch: 2.19, spoon: 2.8, sip: 2, gnaw: 2.61, crackNut: 3.6, dress: 2.19 };
const ways: Partial<Record<ItemId, MealMove>> = {
  coconut: "crackNut",
  water: "sip", dirtyWater: "sip", compote: "sip", milk: "sip", mintTea: "sip", coffee: "sip", toadDrops: "sip", antidote: "sip", strongAntidote: "sip", strongBrew: "sip", elixir: "sip", moonElixir: "sip",
  berries: "munch", redBerries: "munch", darkBerries: "munch", strawberry: "munch", driedFruit: "munch", sunflower: "munch", bolete: "munch", amanita: "munch", pills: "munch", mint: "munch", plantain: "munch", reishi: "munch", mooncap: "munch",
  soup: "spoon", fishSoup: "spoon", stew: "spoon", hunterStew: "spoon", mush: "spoon", jam: "spoon", honey: "spoon", pickles: "spoon", pottedMeal: "spoon", cannedFood: "spoon", fruitSalad: "spoon", omelette: "spoon", roast: "spoon",
  tuna: "gnaw", tunaSteak: "gnaw", cookedMussels: "spoon", fish: "gnaw", cookedFish: "gnaw", smokedFish: "gnaw", saltedFish: "gnaw", lobster: "gnaw", cookedLobster: "gnaw", roastMeat: "gnaw", skewers: "gnaw", roastedCorn: "gnaw", watermelon: "gnaw", pineapple: "gnaw", pumpkin: "gnaw", gourd: "gnaw",
};
export const mealMove = (id: ItemId): MealMove => ways[id] ?? (isMedicine(id) ? "dress" : "bite");
export const isDrink = (id: ItemId) => mealMove(id) === "sip";

/** Kokosa nie da się otworzyć gołymi rękami. Nóż zastępuje też ostrze z muszli. */
export const openers = ["stone", "hammer", "knife"] as const satisfies readonly ItemId[];
export const needsOpening = (id: ItemId) => id === "coconut";
export const mealName = (id: ItemId) => items[id].name.toLowerCase();
/** Co postać je i czym otwiera kokosa. */
/** Przy wytwarzaniu `id` to rzecz w lewej dłoni, `opener` w prawej, a `made` to gotowa rzecz, którą postać pokazuje po `until` sekundach. */
export interface Meal { id: ItemId; opener?: ItemId; made?: ItemId; until?: number }
