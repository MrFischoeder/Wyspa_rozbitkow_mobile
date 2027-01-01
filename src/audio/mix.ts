import { isDrink } from "../game/data/meals";
import type { BiomeId } from "../game/data/zones";
import type { CreatureId } from "../game/data/creatures";
import { isWet, type WeatherId } from "../game/data/weather";
import type { GameEvent } from "../game/effects";
import { isMedicine, items } from "../game/data/items";
import pack from "./pack.json";

/** Co i jak głośno słychać. Same liczby, bez przeglądarki, więc da się to sprawdzić w testach. */
export type SoundId = keyof typeof pack;
export const loops = ["waves", "storm", "wind", "rain", "rainSoft", "rainHeavy", "rainShifting", "night", "cave", "fire", "underwater", "leaves", "cicadas", "drums"] as const satisfies readonly SoundId[];
export type LoopId = (typeof loops)[number];
export type ShotId = Exclude<SoundId, LoopId>;
export interface Cue { id: ShotId; gain?: number; /** Szybkość odtwarzania: poniżej 1 niżej i wolniej. */ rate?: number; /** Opóźnienie w sekundach. */ after?: number }

/** Otoczenie gracza, z którego składa się tło. */
export interface Scene {
  /** Metry do wodospadu, gdy jest jakiś na mapie. */
  falls?: number;
  /** Metry do najbliższego kanibala, gdy wiadomo, że nadchodzą. */
  drums?: number;
  place: "land" | "site" | "dive";
  /** Odległość od brzegu, na morzu ujemna. */
  shore: number;
  /** Wysokość nad morzem. */
  height: number;
  weather: WeatherId;
  /** Dzień gry: od niego zależy, jak brzmi zwykły deszcz. */
  day?: number;
  dark: boolean;
  /** Rośnie tu dżungla. */
  lush: boolean;
  indoors: boolean;
  /** Metry do najbliższego płonącego ognia. */
  fire: number;
  /** Podmuch wiatru od 0 do 1, ten sam, który porusza liśćmi. */
  gust?: number;
  /** Fala cykania: 0 to cisza, 1 to pełny głos. */
  buzz?: number;
}
/** Tyle metrów w głąb lądu słychać fale. */
export const SEA_REACH = 50;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** Kto ma własną głośność w menu: kroki, postać i jej praca, przyroda. */
export type Bus = "steps" | "body" | "nature";
/** Głosy delfinów (`pod.ts`). */
export const dolphinVoices = ["dolphinWhistle", "dolphinClicks", "dolphinBlow"] as const satisfies readonly SoundId[];
const natural: ReadonlySet<SoundId> = new Set<SoundId>([...loops, "gull", ...dolphinVoices, "songbird", "whistler", "parrots", "toucan", "monkeys", "howler", "frog", "rustle", "woodpecker", "kookaburra", "magpie", "rooster", "hen", "thunder", "boar", "snake", "jaguar", "predator", "crocodile", "zombie"]);
/** Gwizdanie i mruczenie przy dłuższej pracy: męskie i żeńskie. */
export const tunes = { man: ["whistleMan", "humMan"], woman: ["whistleWoman", "humWoman"] } as const satisfies Record<string, readonly SoundId[]>;
/** Po tylu sekundach pracy można się odezwać, a po melodii tyle jest ciszy. Krótsza praca mija bez niej. */
export const WHISTLE = { long: 6, after: [1.5, 4], rest: [20, 45], gain: 0.4 } as const;
/** Ptactwo: kogut pieje głównie o poranku (przez `morning` minut gry od świtu), w dzień z rzadka, a w nocy wcale. Kura gdacze cicho i tylko z bliska (życzenie właściciela). Przerwy w sekundach, zasięg w metrach. */
export const FOWL = { morning: 150, rooster: { reach: 110, least: 0.12, gain: 0.55, dawn: [14, 30], day: [200, 420] }, hen: { reach: 16, gain: 0.16, every: [35, 90] } } as const;
export const fowl = ["rooster", "hen"] as const satisfies readonly SoundId[];
export const busOf = (id: SoundId): Bus => (id.startsWith("step") ? "steps" : natural.has(id) ? "nature" : "body");
type Span = readonly [least: number, most: number];
/** Głos dżungli nad szumem liści. Liczby `lush` i `open` mówią, jak często wypada w dżungli i poza nią, względem pozostałych. */
export interface Layer { id: ShotId; lush: number; open?: number; gain: Span; /** Szansa, że drugi odpowie z innej strony. */ answers?: number; /** Kiedy się odzywa. Bez tego tylko w dzień. */ hours?: "night" | "always"; /** Rzadki gość: po nim przez tyle sekund nie odezwie się żaden rzadki głos. */ rest?: number }
/** Nowe nagranie zwierzęcia wystarczy dopisać tutaj. Właściciel wybrał wszystkie głosy na zmianę. */
export const layers: readonly Layer[] = [
  { id: "songbird", lush: 3, open: 4, gain: [0.12, 0.3], answers: 0.3 },
  { id: "whistler", lush: 3, open: 2, gain: [0.12, 0.28], answers: 0.3 },
  { id: "parrots", lush: 2, open: 1, gain: [0.1, 0.26] },
  { id: "toucan", lush: 2, gain: [0.1, 0.24], answers: 0.2 },
  { id: "monkeys", lush: 2, gain: [0.1, 0.24] },
  { id: "woodpecker", lush: 1.5, open: 1, gain: [0.1, 0.24] },
  // Goście z Australii: charakterystyczne, więc mają być rzadko (życzenie właściciela).
  { id: "kookaburra", lush: 0.8, gain: [0.09, 0.2], rest: 180 },
  { id: "magpie", lush: 0.8, gain: [0.09, 0.2], rest: 180 },
  { id: "howler", lush: 1, gain: [0.08, 0.18], hours: "always" },
  { id: "rustle", lush: 1.5, open: 1, gain: [0.1, 0.22], hours: "always" },
  { id: "frog", lush: 3, open: 2, gain: [0.1, 0.24], answers: 0.4, hours: "night" },
];
/** Tyle sekund ciszy mija między głosami, żeby nie nudziły. */
export const GAPS: Record<"lush" | "open" | "night", Span> = { lush: [8, 26], open: [20, 50], night: [16, 45] };
/** Następny głos: losowy, ale nigdy ten sam dwa razy z rzędu. `luck` to liczba od 0 do 1, a `rare` mówi, czy może już wypaść rzadki. */
export function nextVoice({ lush, dark }: { lush: boolean; dark: boolean }, last: ShotId | null, luck: number, rare = true): Layer | null {
  const heard = layers.filter(({ id, hours, rest }) => id !== last && (rare || !rest) && (hours === "always" || (hours === "night") === dark)), share = (one: Layer) => (lush ? one.lush : one.open ?? 0);
  let left = luck * heard.reduce((sum, one) => sum + share(one), 0);
  return heard.find((one) => share(one) > 0 && (left -= share(one)) < 0) ?? null;
}
/** Cykady grają falami: tyle sekund granie, a tyle cisza. */
export const CICADAS = { sings: [8, 18], rests: [25, 70], fade: 4 } as const;
/** Nocne świerszcze: bardzo cicho i też falami, bo gwiżdżą wysoko i szybko męczą. Pętla gra wolniej, więc niżej, a `soften` ścisza najwyższe tony, w decybelach (życzenie właściciela). */
export const CRICKETS = { least: 0.015, most: 0.11, rate: 0.82, soften: -12 } as const;
/** Bębny kanibali: z daleka ciche i stłumione, a im bliżej, tym głośniejsze i wyraźniejsze (życzenie właściciela). */
export const DRUMS = { near: 15, far: 220, quiet: 0.16, loud: 0.95, dull: 350, bright: 9000 } as const;
export const drumsAt = (away: number | undefined): number => (away === undefined ? 0 : DRUMS.quiet + (DRUMS.loud - DRUMS.quiet) * clamp((DRUMS.far - away) / (DRUMS.far - DRUMS.near)));
/** Do jakiej częstotliwości słychać bębny o danej głośności: to, co dalej, tłumi dżungla. */
export const drumsMuffle = (level: number): number => DRUMS.dull + (DRUMS.bright - DRUMS.dull) * clamp((level - DRUMS.quiet) / (DRUMS.loud - DRUMS.quiet)) ** 2;
/** Głośność każdej pętli, od 0 do 1. */
export function ambience(scene: Scene): Record<LoopId, number> {
  const { place, shore, height, weather, dark, lush, indoors, gust = 0.5, buzz = 0.5, falls } = scene, fire = clamp(1 - scene.fire / 14) ** 2 * 0.8;
  const quiet = { waves: 0, storm: 0, wind: 0, rain: 0, rainSoft: 0, rainHeavy: 0, rainShifting: 0, night: 0, cave: 0, fire: 0, underwater: 0, leaves: 0, cicadas: 0, drums: drumsAt(scene.drums) };
  if (place === "dive") return { ...quiet, drums: 0, underwater: 0.9 };
  if (place === "site") return { ...quiet, drums: 0, cave: 0.75, fire };
  const wall = indoors ? 0.45 : 1, near = shore < 0 ? 1 : clamp(1 - shore / SEA_REACH) ** 2, bad = isWet(weather), gale = weather === "storm", blows = gale || weather === "windy";
  const falling = bad ? (gale ? 0.85 : weather === "downpour" ? 0.95 : 0.42) * (indoors ? 0.6 : 1) : 0;
  // Zwykły deszcz brzmi każdego dnia trochę inaczej, a w ulewę i burzę gra najmocniejszy. Wodospad szumi jak ulewa, tym głośniej, im bliżej.
  const drizzle = (["rainSoft", "rain", "rainShifting"] as const)[(scene.day ?? 1) % 3]!, pouring = gale || weather === "downpour";
  return {
    ...quiet,
    ...(!pouring && { [drizzle]: falling }),
    rainHeavy: Math.max(place === "land" ? Math.max(0, 1 - (falls ?? Infinity) / 90) ** 2 : 0, pouring ? falling : 0),
    waves: near * (gale ? 0.4 : 0.7) * wall,
    storm: gale ? clamp(1 - Math.max(0, shore) / 60) * 0.85 * wall : 0,
    wind: Math.min(0.9, (gale ? 0.75 : blows ? 0.62 : weather === "sunny" ? 0.05 : weather === "downpour" ? 0.3 : 0.16) + clamp((height - 8) / 26) * 0.45) * wall,
    night: dark && !bad ? (CRICKETS.least + (CRICKETS.most - CRICKETS.least) * buzz) * (1 - near * 0.5) * wall : 0,
    leaves: shore > 0 ? (lush ? 0.22 : 0.11) * (weather === "sunny" ? 1 : blows ? 1.7 : 1.3) * (0.45 + 0.9 * gust) * (1 - near * 0.5) * wall : 0,
    cicadas: !dark && !bad && shore > 0 ? (lush ? 0.12 : 0.05) * buzz * (1 - near * 0.7) * wall : 0,
    fire,
  };
}

export type Surface = "stepSand" | "stepGrass" | "stepStone" | "stepWood" | "stepWater";
/** Po czym idzie postać. `deck` to deski pod nogami, `above` to metry nad gruntem (mur albo ruiny), a `deep` głębokość wody. */
export function surfaceOf({ place, deck, above, deep, shore, biome }: { place: Scene["place"]; deck: boolean; above: number; deep: number; shore: number; biome: BiomeId }): Surface {
  if (deck) return "stepWood";
  if (deep > 0.06) return "stepWater";
  if (place === "site" || above > 0.15) return "stepStone";
  if (biome === "beach" ? shore < 45 : shore < 14) return "stepSand";
  return biome === "mountains" || biome === "volcano" ? "stepStone" : "stepGrass";
}

/** Dźwięk jednego ruchu przy pracy. Praca samymi rękami szeleści. */
const jobCues: Record<string, Cue> = {
  axe: { id: "axe" }, split: { id: "axe", rate: 0.92 }, hammer: { id: "hammer", gain: 0.8 }, pickaxe: { id: "pick" }, sledge: { id: "pick", rate: 0.85 }, crowbar: { id: "pick", rate: 1.2, gain: 0.5 },
  carve: { id: "stepGrass", gain: 0.5, rate: 1.7 }, knap: { id: "pick", gain: 0.4, rate: 1.35 }, skewer: { id: "stepGrass", gain: 0.35, rate: 1.2 }, twist: { id: "stepGrass", gain: 0.35, rate: 1.4 }, join: { id: "hammer", gain: 0.3, rate: 1.25 },
  bite: { id: "eat", gain: 0.7 }, gnaw: { id: "eat", gain: 0.7 }, munch: { id: "eat", gain: 0.6 }, spoon: { id: "eat", gain: 0.55 }, sip: { id: "drink", gain: 0.4 }, crackNut: { id: "gulp", gain: 0.4, after: 2.4 },
  shovel: { id: "shovel", gain: 0.8 }, saw: { id: "saw", gain: 0.6 }, anvil: { id: "anvil", gain: 0.6 }, water: { id: "stepWater", gain: 0.7 },
};
/** Skorupa kokosa pęka z cichym puknięciem, a dopiero potem słychać łyk. Sekundy od początku posiłku. */
export const NUT_CRACK: Cue = { id: "hammer", gain: 0.22, rate: 1.2, after: 1.7 };
export const jobCue = (job: string | null): Cue => (job && jobCues[job]) || { id: "stepGrass", rate: 0.9, gain: 0.4 };

const voices: Partial<Record<CreatureId, Cue>> = {
  wildBoar: { id: "boar" }, feralDog: { id: "predator", rate: 1.35 }, baboon: { id: "monkeys", rate: 0.7 }, hyena: { id: "predator", rate: 0.9 }, viper: { id: "snake" }, snake: { id: "snake" }, treeSnake: { id: "snake" }, jaguar: { id: "jaguar" }, crocodile: { id: "crocodile" }, monitor: { id: "snake", rate: 0.8 }, zombie: { id: "zombie" }, mummy: { id: "zombie", rate: 0.82 }, giantSpider: { id: "snake", rate: 1.25 },
};
/** Głos stworzenia, które zauważyło gracza. */
export const voiceOf = (kind: CreatureId): Cue | null => voices[kind] ?? null;

/** Skrzydło drzwi albo bramy: otwiera się lekko, a zamyka mocnym stukiem. */
export const doorCue = (kind: "house" | "gate" | "hatch", opens: boolean): Cue => ({ id: "door", gain: opens ? 0.35 : 0.7, rate: (kind === "gate" ? 0.8 : kind === "hatch" ? 0.7 : 1) * (opens ? 1.15 : 1) });

/** Co słychać przy zdarzeniu. `armed`: gracz ma broń w ręce, `shielded`: tarczę. */
export function cueOf(event: GameEvent, { armed, shielded }: { armed: boolean; shielded: boolean }): Cue | null {
  switch (event.type) {
    case "creatureHit": case "creatureSlain": return armed ? { id: "blade", after: 0.12 } : { id: "punch", after: 0.12 };
    case "damaged": return event.cause in voices || event.cause === "skeleton" || event.cause === "warrior" || event.cause === "cannibal" || event.cause === "cannibalBrute" ? (shielded ? { id: "shield" } : { id: "punch", rate: 0.85 }) : event.cause === "eruption" ? { id: "rock" } : null;
    case "shot": return event.itemId === "spear" || !/arrow|bolt|harpoon/i.test(event.itemId) ? { id: "swing" } : { id: "bow" };
    case "boxOpened": return { id: "chest" };
    case "attackAvoided": return { id: event.animal === "panther" ? "jaguar" : "boar", gain: 0.4 };
    case "tremor": case "eruptionStarted": return { id: "thunder", rate: 0.5 };
    case "houseStruck": return { id: "rock" };
    case "capsized": return { id: "splash" };
    case "buildingBuilt": case "storeBuilt": case "housePiecesBuilt": case "boatBuilt": case "moduleAdded": return { id: "hammer" };
    // Woda i sok z drzewa nie szeleszczą w plecaku.
    case "itemFound": return event.itemId === "water" || event.itemId === "dirtyWater" || event.itemId === "latex" ? null : { id: "pickup", gain: 0.45 };
    case "consumed": return event.itemId === "coconut" ? { id: "gulp", gain: 0.4 } : isDrink(event.itemId) ? { id: "drink", gain: 0.4 } : items[event.itemId].restores?.hunger && !isMedicine(event.itemId) ? { id: "eat", gain: 0.7 } : null;
    case "drank": return { id: "drink", gain: 0.4 };
    case "raidFound": case "raidLanded": return { id: "warcry", gain: 0.55 };
    case "buildingFolded": return { id: "chest", rate: 0.9 };
    default: return null;
  }
}
