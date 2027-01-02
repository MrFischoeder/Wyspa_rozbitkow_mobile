import type { ItemId } from "./items";
import type { SiteKind } from "./sites";
import type { BiomeId } from "./zones";

/** Stworzenia, które widać na mapie i które same się ruszają. Nocne ataki z `animals.ts` to osobna rzecz. */
export type CreatureId =
  // Groźne na lądzie.
  | "wildBoar" | "jaguar" | "crocodile" | "monitor"
  // Niegroźne.
  | "crab" | "turtle" | "parrot" | "capybara" | "monkey"
  // Potwory z podziemi.
  | "skeleton" | "zombie" | "mummy" | "bat" | "giantSpider"
  // Morze: rekin poluje na pływających wpław, reszta jest niegroźna.
  | "reefShark" | "dolphin" | "manta" | "seaTurtle"
  // Tubylcy z osady. Kto nie ma `threat`, ten nie walczy, tylko się chowa.
  | "villager" | "villagerWoman" | "villageChild" | "worker" | "workerWoman" | "warrior" | "chief"
  // Kanibale z długich łodzi. Pojawiają się tylko podczas najazdu (`raid.ts`).
  | "cannibal" | "cannibalBrute"
  // Węże (`world/snakes.ts`): żmija goni, zwykły pilnuje swojego miejsca, a trzeci zwisa z drzewa.
  | "viper" | "snake" | "treeSnake"
  // Hodowla (`farm.ts`): dzikie da się oswoić, a pszczoły krążą przy ulu.
  | "hen" | "rooster" | "chick" | "goat" | "bees"
  // Papugi większa i mniejsza od zwykłej (`world/parrots.ts`).
  | "macaw" | "parakeet"
  // Drapieżniki polujące stadem. Piranie z rzek to nie stworzenia, tylko `world/piranhas.ts`.
  | "feralDog" | "baboon" | "hyena";

/** To, co mają tylko stworzenia, które atakują gracza. */
export interface Threat {
  health: number;
  minDamage: number;
  maxDamage: number;
  /** Z tylu metrów widzi gracza, który stoi przed nim. */
  sight: number;
  /** Połowa kąta widzenia w radianach. */
  view: number;
  /** Z tylu metrów słyszy kroki, także za plecami. Skradanie prawie je wycisza, a kto stoi, tego nie słychać. */
  hearing: number;
  /** Bez światła w ręce gracza widzi tylko z tylu metrów. */
  darkSight?: number;
  /** Podpowiedź, jak go podejść. */
  habit: string;
  /** Szarżuje z taką prędkością: zbiera się chwilę, a potem pędzi prosto, więc wystarczy zejść mu z drogi. */
  charge?: number;
  /** Tak szybko goni, w metrach na sekundę. Postać chodzi 4 m/s. */
  chase: number;
  /** Po tylu sekundach pogoni opada z sił i odpuszcza. */
  stamina: number;
  /** Z tylu metrów dosięga gracza. */
  reach: number;
  /** Komunikat o ranie. */
  message: string;
  /** Co i z jaką szansą w procentach zostaje po pokonanym. */
  loot: readonly { id: ItemId; chance: number; /** Najwięcej sztuk naraz. */ most?: number; /** Znaleziona broń jest zużyta: od ilu do ilu punktów. */ worn?: readonly [number, number] }[];
  /** Po tylu dniach w to samo miejsce przychodzi następne. */
  returnDays: number;
}

export interface Creature {
  name: string;
  icon: string;
  /** Spokojny krok w metrach na sekundę. */
  pace: number;
  /** Ucieka, gdy gracz podejdzie na tyle metrów. Brak oznacza, że się nie boi. */
  shy?: number;
  /** Lata albo zrywa się do lotu. */
  flies?: true;
  swims?: true;
  /** Człowiek z osady, a nie zwierzę. Rozmawia, a nie ucieka (`tribe.ts`). */
  folk?: true;
  /** Dziecko. Nie da się go uderzyć ani w nie wycelować. */
  child?: true;
  /** Brak oznacza stworzenie bezpieczne dla gracza. */
  threat?: Threat;
  /** Zwierzę, które nie atakuje, ale da się na nie zapolować. */
  game?: Pick<Threat, "health" | "loot" | "returnDays">;
}

export const creatures: Record<CreatureId, Creature> = {
  wildBoar: { name: "Dzik", icon: "🐗", pace: 0.9, threat: { health: 60, minDamage: 7, maxDamage: 13, sight: 9, view: 1.1, hearing: 11, habit: "Ma słaby wzrok i dobry słuch.", charge: 9, chase: 5, stamina: 5, reach: 2.2, message: "Dzik uderzył cię szablami!", loot: [], returnDays: 25 } },
  jaguar: { name: "Jaguar", icon: "🐆", pace: 1.1, threat: { health: 85, minDamage: 12, maxDamage: 20, sight: 13, view: 1.5, hearing: 9, habit: "Widzi szeroko i daleko. Podchodź tylko od tyłu.", charge: 10, chase: 5.4, stamina: 6, reach: 2.5, message: "Jaguar rzucił się na ciebie!", loot: [], returnDays: 25 } },
  crocodile: { name: "Krokodyl", icon: "🐊", pace: 0.5, threat: { health: 110, minDamage: 14, maxDamage: 24, sight: 8, view: 3.2, hearing: 4, habit: "Leży i widzi wszystko dookoła. Obejdź go z daleka.", charge: 7, chase: 3.7, stamina: 5, reach: 3, message: "Krokodyl kłapnął paszczą!", loot: [], returnDays: 25 } },
  monitor: { name: "Waran", icon: "🦎", pace: 0.8, threat: { health: 40, minDamage: 5, maxDamage: 9, sight: 7, view: 1.2, hearing: 6, habit: "Czujny, ale tylko z bliska.", charge: 8, chase: 4.3, stamina: 4, reach: 2.1, message: "Ugryzł cię waran!", loot: [], returnDays: 25 } },
  viper: { name: "Żmija", icon: "🐍", pace: 0.55, threat: { health: 14, minDamage: 5, maxDamage: 14, sight: 5, view: 1.4, hearing: 6, habit: "Atakuje tylko z bliska i jest wolna. Wystarczy ją obejść.", chase: 2.3, stamina: 3, reach: 1.7, message: "Ukąsiła cię żmija!", loot: [{ id: "rawHide", chance: 30 }], returnDays: 25 } },
  snake: { name: "Wąż", icon: "🐍", pace: 0.8, threat: { health: 18, minDamage: 5, maxDamage: 13, sight: 4.2, view: 3.2, hearing: 3.5, habit: "Syczy, zanim ukąsi. Cofnij się, a zostawi cię w spokoju.", chase: 2.6, stamina: 3, reach: 2, message: "Ukąsił cię wąż!", loot: [{ id: "rawHide", chance: 30 }], returnDays: 25 } },
  treeSnake: { name: "Wąż na drzewie", icon: "🐍", pace: 0.8, threat: { health: 16, minDamage: 5, maxDamage: 13, sight: 4.2, view: 3.2, hearing: 3.5, habit: "Zwisa z konaru i syczy. Trafiony spada i odpełza.", chase: 2.6, stamina: 3, reach: 1.9, message: "Ukąsił cię wąż zwisający z drzewa!", loot: [{ id: "rawHide", chance: 30 }], returnDays: 25 } },
  crab: { name: "Krab", icon: "🦀", pace: 0.7, shy: 3, game: { health: 10, loot: [{ id: "meat", chance: 60 }], returnDays: 14 } },
  turtle: { name: "Żółw", icon: "🐢", pace: 0.25, game: { health: 45, loot: [], returnDays: 14 } },
  parrot: { name: "Papuga", icon: "🦜", pace: 0.4, shy: 6, flies: true, game: { health: 9, loot: [{ id: "meat", chance: 50 }], returnDays: 14 } },
  macaw: { name: "Ara", icon: "🦜", pace: 0.35, shy: 7, flies: true, game: { health: 16, loot: [{ id: "meat", chance: 80 }], returnDays: 14 } },
  parakeet: { name: "Papużka", icon: "🦜", pace: 0.45, shy: 4.5, flies: true, game: { health: 5, loot: [{ id: "meat", chance: 25 }], returnDays: 14 } },
  capybara: { name: "Kapibara", icon: "🦫", pace: 0.6, shy: 2.2, game: { health: 35, loot: [], returnDays: 14 } },
  monkey: { name: "Małpa", icon: "🐒", pace: 1.4, shy: 4.5, game: { health: 22, loot: [], returnDays: 14 } },
  hen: { name: "Dzika kura", icon: "🐔", pace: 0.6, shy: 1.4, game: { health: 8, loot: [{ id: "meat", chance: 100 }, { id: "feather", chance: 100, most: 3 }], returnDays: 12 } },
  rooster: { name: "Dziki kogut", icon: "🐓", pace: 0.6, shy: 1.4, game: { health: 10, loot: [{ id: "meat", chance: 100 }, { id: "feather", chance: 100, most: 4 }], returnDays: 12 } },
  chick: { name: "Pisklę", icon: "🐤", pace: 0.4 },
  goat: { name: "Dzika koza", icon: "🐐", pace: 0.7 },
  bees: { name: "Pszczoły", icon: "🐝", pace: 0.9, flies: true },
  skeleton: { name: "Szkielet", icon: "💀", pace: 0.7, threat: { health: 45, minDamage: 7, maxDamage: 12, sight: 11, view: 0.9, hearing: 6, habit: "Widzi tylko to, co ma przed sobą.", chase: 3.3, stamina: 14, reach: 1.8, message: "Szkielet ciął cię zardzewiałym ostrzem!", loot: [{ id: "bone", chance: 100, most: 3 }, { id: "cutlass", chance: 25, worn: [35, 65] }, { id: "scrap", chance: 35 }], returnDays: 8 } },
  zombie: { name: "Zombi", icon: "🧟", pace: 0.4, threat: { health: 80, minDamage: 9, maxDamage: 15, sight: 3, view: 1, hearing: 12, habit: "Prawie nie widzi, ale słyszy każdy krok.", chase: 2.3, stamina: 30, reach: 1.7, message: "Zombi cię podrapał!", loot: [{ id: "canvas", chance: 40 }], returnDays: 8 } },
  mummy: { name: "Mumia", icon: "🧻", pace: 0.4, threat: { health: 95, minDamage: 10, maxDamage: 17, sight: 9, view: 1.2, hearing: 5, darkSight: 3.5, habit: "Idzie do światła. Po ciemku widzi tylko z bliska.", chase: 2.6, stamina: 24, reach: 1.8, message: "Mumia zacisnęła na tobie bandaże!", loot: [{ id: "canvas", chance: 70 }], returnDays: 8 } },
  bat: { name: "Wielki nietoperz", icon: "🦇", pace: 1.6, flies: true, threat: { health: 14, minDamage: 3, maxDamage: 6, sight: 2.5, view: 3.2, hearing: 10, habit: "Ślepy. Słyszy ruch, więc zastygnij.", chase: 4.6, stamina: 6, reach: 1.4, message: "Ugryzł cię nietoperz!", loot: [], returnDays: 5 } },
  giantSpider: { name: "Pająk olbrzym", icon: "🕷️", pace: 0.8, threat: { health: 55, minDamage: 8, maxDamage: 14, sight: 4, view: 3.2, hearing: 9, habit: "Czuje drgania ziemi. Skradaj się powoli.", chase: 3.8, stamina: 7, reach: 2.2, message: "Pająk olbrzym wbił w ciebie kły!", loot: [{ id: "twine", chance: 60 }], returnDays: 8 } },
  reefShark: { name: "Rekin", icon: "🦈", pace: 2.2, swims: true, threat: { health: 70, minDamage: 8, maxDamage: 14, sight: 30, view: 3.2, hearing: 30, habit: "Czuje ruch w wodzie.", chase: 4.6, stamina: 8, reach: 2.2, message: "Ugryzł cię rekin!", loot: [], returnDays: 25 } },
  dolphin: { name: "Delfin", icon: "🐬", pace: 4, swims: true },
  manta: { name: "Manta", icon: "🛸", pace: 1.2, swims: true },
  seaTurtle: { name: "Żółw morski", icon: "🐢", pace: 0.8, swims: true },
  villager: { name: "Mieszkaniec osady", icon: "🧑🏽", pace: 1.1, folk: true },
  villagerWoman: { name: "Mieszkanka osady", icon: "👩🏽", pace: 1.1, folk: true },
  villageChild: { name: "Dziecko z osady", icon: "🧒🏽", pace: 1.4, folk: true, child: true },
  worker: { name: "Pracownik z bazy", icon: "🧑🏽", pace: 1.1, folk: true },
  workerWoman: { name: "Pracowniczka z bazy", icon: "👩🏽", pace: 1.1, folk: true },
  warrior: { name: "Wojownik z osady", icon: "🛡️", pace: 1.2, folk: true, threat: { health: 100, minDamage: 11, maxDamage: 19, sight: 24, view: 3.2, hearing: 14, habit: "Zostawia w spokoju każdego, kto nie krzywdzi osady.", chase: 4.4, stamina: 12, reach: 2.6, message: "Wojownik pchnął cię włócznią!", loot: [], returnDays: 3 } },
  chief: { name: "Wódz osady", icon: "👑", pace: 0.9, folk: true },
  cannibal: { name: "Kanibal z oszczepami", icon: "👹", pace: 1.6, threat: { health: 50, minDamage: 7, maxDamage: 12, sight: 40, view: 2.6, hearing: 25, habit: "Rzuca zza osłony i co chwilę ją zmienia. Traf go, gdy się wychyli albo przebiega.", chase: 4.3, stamina: 7, reach: 2, message: "Kanibal cię zranił!", loot: [{ id: "gold", chance: 45 }, { id: "twine", chance: 25 }], returnDays: 1 } },
  cannibalBrute: { name: "Kanibal z maczugą", icon: "🏏", pace: 1.5, threat: { health: 85, minDamage: 11, maxDamage: 18, sight: 40, view: 2.6, hearing: 25, habit: "Podbiega na wprost. Zejdź w bok przed zamachem i uderz, gdy się cofa.", chase: 4.1, stamina: 9, reach: 2.2, message: "Kanibal uderzył cię maczugą!", loot: [{ id: "gold", chance: 60 }, { id: "hide", chance: 35 }], returnDays: 1 } },
  feralDog: { name: "Zdziczały pies", icon: "🐕", pace: 1.2, threat: { health: 32, minDamage: 4, maxDamage: 7, sight: 13, view: 1.6, hearing: 13, habit: "Poluje watahą. Gdy jeden cię zobaczy, przybiegną wszystkie.", chase: 5.2, stamina: 8, reach: 1.9, message: "Pogryzł cię zdziczały pies!", loot: [{ id: "meat", chance: 60 }, { id: "rawHide", chance: 60 }, { id: "bone", chance: 80 }], returnDays: 20 } },
  baboon: { name: "Pawian", icon: "🦍", pace: 1.1, threat: { health: 38, minDamage: 4, maxDamage: 7, sight: 12, view: 1.8, hearing: 10, habit: "Krzykiem zwołuje stado. Ogień trzyma go z daleka.", chase: 4.8, stamina: 7, reach: 1.9, message: "Pawian wbił w ciebie kły!", loot: [{ id: "meat", chance: 70 }, { id: "bone", chance: 80 }], returnDays: 20 } },
  hyena: { name: "Hiena", icon: "🐺", pace: 1, threat: { health: 60, minDamage: 7, maxDamage: 11, sight: 12, view: 1.5, hearing: 12, habit: "Chodzi stadem i ma bardzo mocne szczęki.", chase: 4.9, stamina: 10, reach: 2.1, message: "Hiena szarpnęła cię szczękami!", loot: [{ id: "rawHide", chance: 70 }, { id: "bone", chance: 100, most: 2 }], returnDays: 25 } },
};

/** Zdrowie i zdobycz każdego, kogo da się zranić. */
export const lifeOf = (kind: CreatureId): Pick<Threat, "health" | "loot" | "returnDays"> | undefined => creatures[kind].threat ?? creatures[kind].game;

/** Rozmiar ciała tych, które po zranieniu krwawią: od niego zależą ślady na ziemi. Bez krwi są kości, bandaże, pancerzyki i wszystko, co pływa. */
export const BLOODY: Partial<Record<CreatureId, number>> = {
  wildBoar: 1.6, jaguar: 1.7, feralDog: 1.1, baboon: 1, hyena: 1.5, crocodile: 1.9, monitor: 0.9, viper: 0.4, snake: 0.4, treeSnake: 0.4, turtle: 0.8, parrot: 0.35, macaw: 0.45, parakeet: 0.25, capybara: 1.1, monkey: 0.6, bat: 0.5, warrior: 1, cannibal: 1, cannibalBrute: 1.2,
};
export const bleeds = (kind: CreatureId) => BLOODY[kind] !== undefined;

/** Skradanie i czujność stworzeń. Czujność rośnie od 0 do 1, a pełna oznacza pogoń. */
export const SNEAK = {
  /** Tempo chodu, zasięg wzroku i głośność kroków skradającego się. */
  pace: 0.45, seen: 0.6, noise: 0.22, shy: 0.45,
  /** Sekundy do zauważenia z bliska i dodatkowo na skraju zasięgu. */
  fast: 0.35, slow: 1.5,
  /** O tyle czujność opada w sekundę, gdy nic nie widać i nie słychać. */
  calm: 0.3,
  /** Z tak bliska wyczuje każdego, kto nie stanął za jego plecami. */
  touch: 1.2,
};
/** Gołe pięści. Siłę broni podaje `strike` w `items.ts`. */
export const FIST = 7;
/** Szarża: z ilu metrów się zaczyna, ile trwa zbieranie się, kiedy kierunek przestaje się zmieniać, jak blisko trafia, jak daleko przelatuje i ile potem sapie. */
export const CHARGE = { from: 7, windup: 0.8, lock: 0.5, hit: 1.3, past: 3.5, winded: 1.6 };
/** Atak z bliska: przez `lock` sekund zwierzę jeszcze się obraca, potem bije prosto przed siebie, w wycinek o połowie kąta `arc` (`near` trafia z każdej strony). Po chybieniu stoi `winded` sekund i wolno się obraca: to chwila, żeby uderzyć. */
export const LUNGE = { lock: 0.35, arc: 0.9, near: 0.7, winded: 1.2, turn: 1.2 };
export const FIGHT = {
  /** Tyle razy mocniej gryzą zwierzęta i potwory, niż mówią ich liczby. */
  fierce: 1.6,
  /** Wysiłek jednego ciosu. */
  work: 2,
  /** Tyle staminy zabiera cios, więc kto bije bez opamiętania, ten musi złapać oddech. */
  stamina: 9,
  /** Tyle sekund mija między ciosami. */
  pause: 0.65,
  /** Z tylu metrów przeciwnik zatrzymuje inne zajęcia, i ile sekund po ciosie trwa kłótnia z kimś, kto tylko ucieka. */
  engaged: 9, quarrel: 6,
  /** Z tylu metrów liczy się ktoś, kto już pędzi na gracza, i ile sekund po ostatnim ciosie przycisk nie zaczyna żadnej pracy. */
  charging: 14, calm: 1.8,
  /** Zasięg ciosu ponad odległość, z której gryzie samo stworzenie. */
  reach: 0.9,
  /** Z tylu metrów sięga się zwierzęcia, które nie atakuje. */
  game: 1.5,
  /** Tyle siły ma cios kogoś, kto nie ma już staminy. */
  weary: 0.5,
  /** Mocny cios: tyle sekund trzeba trzymać przycisk, ile razy jest silniejszy i ile zabiera staminy. */
  charge: 0.6, heavy: 1.6, heavyStamina: 20,
  /** Cios w stworzenie, które nie zauważyło gracza. */
  ambush: 2.5,
  /** Tyle razy mocniejszy jest cios w bok i w plecy. Z zaskoczeniem się nie mnoży, liczy się lepsze. */
  side: 1.35, back: 1.75,
};

/** Skąd biorą się stworzenia na heksie: ile grup, ile sztuk w grupie i jak daleko od morza. */
export interface Habitat {
  kind: CreatureId;
  groups: number;
  size: readonly [number, number];
  /** Najmniejsza i największa odległość od brzegu w metrach. */
  shore: readonly [number, number];
}
/** Ile żmij pełza po jednym heksie. */
export const VIPERS: Partial<Record<BiomeId, number>> = { jungle: 6, swamp: 7, savanna: 5, hills: 3 };
/** Ile zwiniętych węży leży na heksie i ile zwisa z drzew. */
export const COILED: Partial<Record<BiomeId, readonly [ground: number, trees: number]>> = { jungle: [9, 6], swamp: [4, 3], savanna: [3, 0], hills: [2, 0] };
/** Zwyczaje węży. */
export const SNAKES = {
  /** Od ilu do ilu sekund leży w jednym miejscu i od ilu do ilu metrów dalej się przenosi. */
  rest: [9, 26], roam: [5, 14],
  /** Tyle sekund syczy na kogoś w zasięgu kłów, zanim się zamachnie, tyle trwa zamach, a po tylu sekundach samego syczenia odpuszcza. */
  warn: 1.1, strike: 0.45, patience: 6,
  /** Trafiony ucieka przez tyle sekund i z taką prędkością. */
  flee: 6, run: 2.7,
  /** Na drzewo wraca, gdy gracz jest dalej niż tyle metrów. */
  climb: 18,
} as const;
/** Dzikie kury i kozy, które da się oswoić. Doszły później, więc `spawnLand` dodaje je na samym końcu. */
export const strays: Partial<Record<BiomeId, readonly Habitat[]>> = {
  beach: [{ kind: "hen", groups: 3, size: [1, 2], shore: [18, 200] }],
  jungle: [{ kind: "hen", groups: 4, size: [1, 3], shore: [15, 1000] }],
  savanna: [{ kind: "goat", groups: 3, size: [1, 3], shore: [20, 1000] }, { kind: "hen", groups: 2, size: [1, 2], shore: [15, 1000] }],
  hills: [{ kind: "goat", groups: 4, size: [1, 2], shore: [15, 1000] }, { kind: "hen", groups: 3, size: [1, 2], shore: [15, 1000] }],
  mountains: [{ kind: "goat", groups: 5, size: [1, 3], shore: [15, 1000] }],
};
/** Dodatkowe kury, o które trudno było wcześniej, i koguty. `spawnLand` dodaje je za wszystkim innym. */
export const moreHens: Partial<Record<BiomeId, readonly Habitat[]>> = {
  beach: [{ kind: "hen", groups: 3, size: [1, 2], shore: [15, 260] }, { kind: "rooster", groups: 2, size: [1, 1], shore: [15, 1000] }],
  jungle: [{ kind: "hen", groups: 5, size: [1, 3], shore: [12, 1000] }, { kind: "rooster", groups: 3, size: [1, 1], shore: [15, 1000] }],
  savanna: [{ kind: "hen", groups: 2, size: [1, 2], shore: [15, 1000] }, { kind: "rooster", groups: 1, size: [1, 1], shore: [15, 1000] }],
  hills: [{ kind: "hen", groups: 2, size: [1, 2], shore: [15, 1000] }, { kind: "rooster", groups: 1, size: [1, 1], shore: [15, 1000] }],
};
/** Ary latają parami, a papużki stadkami. Doszły jeszcze później niż zwierzęta do oswojenia. */
export const feathered: Partial<Record<BiomeId, readonly Habitat[]>> = {
  beach: [{ kind: "parakeet", groups: 1, size: [4, 6], shore: [25, 200] }],
  jungle: [{ kind: "macaw", groups: 4, size: [2, 2], shore: [15, 1000] }, { kind: "parakeet", groups: 3, size: [4, 7], shore: [15, 1000] }],
  swamp: [{ kind: "macaw", groups: 2, size: [2, 2], shore: [15, 1000] }],
  savanna: [{ kind: "parakeet", groups: 4, size: [4, 7], shore: [20, 1000] }],
  hills: [{ kind: "macaw", groups: 2, size: [2, 3], shore: [15, 1000] }, { kind: "parakeet", groups: 2, size: [4, 6], shore: [15, 1000] }],
  mountains: [{ kind: "macaw", groups: 4, size: [2, 3], shore: [15, 1000] }],
};
/** Kto atakuje stadem: gdy jeden rzuci się w pogoń, dołączają pobliscy tego samego gatunku. */
export const PACK: ReadonlySet<CreatureId> = new Set<CreatureId>(["wildBoar", "crocodile", "monitor", "feralDog", "baboon", "hyena"]);
/** `call`: z tylu metrów słyszą, że jeden ruszył. `biting`: tyle naraz rzuca się na gracza, reszta czeka na swoją kolej. */
export const HUNT = { call: 20, biting: 2 };
/** Do tylu sztuk rosną dawne stada i samotnicy. `spawnLand` dokłada brakujące na końcu, żeby nikt nie zmienił numeru. */
export const HERDS: Partial<Record<CreatureId, number>> = { wildBoar: 3, crocodile: 2, monitor: 2 };
/** Stada, które doszły na samym końcu. */
export const prowlers: Partial<Record<BiomeId, readonly Habitat[]>> = {
  beach: [{ kind: "feralDog", groups: 1, size: [3, 4], shore: [20, 200] }],
  jungle: [{ kind: "feralDog", groups: 1, size: [3, 5], shore: [20, 1000] }, { kind: "baboon", groups: 1, size: [4, 6], shore: [20, 1000] }],
  savanna: [{ kind: "hyena", groups: 2, size: [3, 4], shore: [25, 1000] }, { kind: "feralDog", groups: 1, size: [3, 4], shore: [20, 1000] }],
  hills: [{ kind: "baboon", groups: 2, size: [4, 6], shore: [20, 1000] }],
};
export const PARROTS: ReadonlySet<CreatureId> = new Set<CreatureId>(["parrot", "macaw", "parakeet"]);
export const habitats: Record<BiomeId, readonly Habitat[]> = {
  beach: [
    { kind: "crab", groups: 9, size: [2, 4], shore: [3, 22] },
    { kind: "turtle", groups: 5, size: [1, 2], shore: [4, 26] },
    { kind: "parrot", groups: 5, size: [2, 3], shore: [25, 200] },
    { kind: "monitor", groups: 4, size: [1, 1], shore: [18, 120] },
  ],
  jungle: [
    { kind: "parrot", groups: 8, size: [2, 4], shore: [15, 1000] },
    { kind: "capybara", groups: 6, size: [2, 4], shore: [15, 1000] },
    { kind: "monkey", groups: 6, size: [2, 3], shore: [15, 1000] },
    { kind: "wildBoar", groups: 4, size: [1, 1], shore: [15, 1000] },
  ],
  // Na bagnach krokodyle leżą wszędzie, nie tylko nad jeziorkiem.
  swamp: [
    { kind: "crocodile", groups: 6, size: [1, 1], shore: [45, 1000] },
    { kind: "monitor", groups: 5, size: [1, 1], shore: [15, 1000] },
    { kind: "parrot", groups: 5, size: [2, 3], shore: [15, 1000] },
    { kind: "capybara", groups: 7, size: [2, 4], shore: [15, 1000] },
  ],
  savanna: [
    { kind: "capybara", groups: 5, size: [4, 7], shore: [30, 1000] },
    { kind: "wildBoar", groups: 3, size: [1, 2], shore: [35, 1000] },
    { kind: "monitor", groups: 3, size: [1, 1], shore: [18, 1000] },
    { kind: "parrot", groups: 4, size: [2, 4], shore: [25, 1000] },
    { kind: "crab", groups: 5, size: [2, 4], shore: [3, 22] },
  ],
  hills: [
    { kind: "capybara", groups: 5, size: [2, 4], shore: [15, 1000] },
    { kind: "parrot", groups: 7, size: [2, 4], shore: [15, 1000] },
    { kind: "wildBoar", groups: 3, size: [1, 2], shore: [25, 1000] },
    { kind: "turtle", groups: 3, size: [1, 2], shore: [4, 26] },
  ],
  mountains: [
    { kind: "jaguar", groups: 4, size: [1, 1], shore: [40, 1000] },
    { kind: "monitor", groups: 5, size: [1, 1], shore: [20, 1000] },
    { kind: "parrot", groups: 9, size: [2, 4], shore: [15, 1000] },
  ],
  volcano: [
    { kind: "monitor", groups: 9, size: [1, 2], shore: [20, 1000] },
    { kind: "crab", groups: 9, size: [2, 4], shore: [3, 22] },
  ],
};
/** Jaguary mieszkają tylko na dalszych wyspach, krokodyle nad jeziorkami, a plaża startowa jest bezpieczna. */
export const JAGUARS = 2;
export const CROCODILES = 2;
/** Kto jeszcze czyha przy wodopoju. Na pierwszej wyspie nie ma jaguarów. */
export const DRINKERS: Record<BiomeId, readonly CreatureId[]> = {
  beach: ["monitor"], jungle: ["jaguar", "wildBoar"], swamp: ["crocodile", "crocodile", "monitor"], savanna: ["wildBoar", "monitor"],
  hills: ["wildBoar", "wildBoar"], mountains: ["jaguar", "wildBoar"], volcano: ["monitor", "monitor"],
};
/** Tyle dodatkowych krokodyli leży w rozlewiskach bagien. */
export const LURKERS = 5;

/** Kto straszy w podziemiach. */
/** Dzikie zwierzęta, które mają gniazdo w podziemiach. W pierwszej jaskini jest tylko jedno. */
export const nesting: Record<SiteKind, { kind: CreatureId; count: number }> = { cave: { kind: "monitor", count: 2 }, temple: { kind: "jaguar", count: 1 }, fort: { kind: "wildBoar", count: 2 }, bunker: { kind: "monitor", count: 2 } };
export const dwellers: Record<SiteKind, readonly { kind: CreatureId; count: number }[]> = {
  cave: [{ kind: "skeleton", count: 3 }, { kind: "bat", count: 5 }, { kind: "giantSpider", count: 2 }],
  temple: [{ kind: "mummy", count: 5 }, { kind: "bat", count: 3 }, { kind: "giantSpider", count: 1 }],
  fort: [{ kind: "skeleton", count: 7 }, { kind: "bat", count: 2 }],
  bunker: [{ kind: "zombie", count: 6 }],
};
