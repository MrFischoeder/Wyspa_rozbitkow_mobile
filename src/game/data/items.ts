import { DIVE } from "./balance";
import type { NodeKind } from "./nodes";

export type ItemId =
  | "crowbar" | "gourd" | "gourdFlask" | "waterskin" | "sealedSkin" | "coconut" | "fish" | "tuna" | "tunaSteak" | "mussels" | "cookedMussels" | "berries" | "water" | "dirtyWater" | "greenCoffee" | "roastedCoffee" | "coffee" | "cookedFish" | "skewers" | "meat" | "roastMeat" | "cannedFood" | "medkit" | "aloe" | "guaco" | "redBerries" | "darkBerries" | "mint" | "plantain" | "bolete" | "amanita" | "reishi" | "mooncap" | "strongAntidote" | "moonElixir" | "herbBandage" | "mintTea" | "toadDrops" | "strongBrew" | "nightSalve" | "elixir" | "bandage" | "poultice" | "salve" | "antidote" | "pills" | "balm"
  | "egg" | "flour" | "milk" | "honey" | "omelette" | "cheese" | "pancakes" | "strawberry" | "tomato" | "pumpkin" | "watermelon" | "sunflower" | "banana" | "mango" | "pineapple" | "driedFruit" | "smokedFish" | "smokedMeat" | "cornBread" | "roast" | "fruitSalad" | "stew" | "compote" | "bakedPotato" | "roastedCorn" | "soup"
  | "trunk" | "sledge" | "wood" | "stick" | "branch" | "plank" | "fiber" | "twine" | "vine" | "weave" | "blade" | "obsidianBlade" | "bamboo" | "reed" | "bark" | "resin" | "latex" | "rawRubber" | "rubber" | "clay" | "brick" | "canvas" | "charcoal" | "compost" | "sweetPotato" | "corn" | "potatoSlip" | "cornSeed" | "pineappleCrown" | "strawberryRunner" | "tomatoSeed" | "pumpkinSeed" | "watermelonSeed" | "sunflowerSeed" | "gourdSeed" | "aloePup" | "bambooShoot" | "scrap" | "metal" | "nails" | "sheet" | "salt" | "jar" | "saltedFish" | "saltedMeat" | "jam" | "pickles" | "fishSoup" | "hunterStew" | "pottedMeal" | "mush" | "burntMeal" | "stone" | "leaf" | "shell" | "obsidian" | "hardwood" | "sailcloth" | "gold" | "pearl"
  | "axe" | "hammer" | "cutlass" | "woodShield" | "fishingRod" | "castNet" | "knife" | "torch" | "lighter" | "matches" | "fireSteel" | "tinder" | "shellBlade" | "sharpStick" | "stoneSpear" | "grassSeed" | "liveHen" | "liveRooster" | "feather" | "featherArrow" | "fishOnStick" | "lobsterOnStick" | "meatOnStick" | "potatoOnStick" | "cornOnStick" | "rawSkewer" | "shavings" | "spear" | "stickSpear" | "bambooSpear" | "bow" | "arrow" | "obsidianArrow" | "obsidianClub" | "crossbow" | "bolt" | "harpoon" | "speargun"
  | "snorkel" | "airTank" | "fins" | "backpack" | "hideJacket" | "pocketVest" | "kevlar" | "cuirass" | "morion" | "sandals" | "hideBoots" | "sack" | "palmBasket" | "bigSack" | "hidePack" | "shovel" | "pickaxe" | "needle" | "sewingKit" | "pot" | "lobster" | "cookedLobster" | "coconutCup" | "bottle" | "bucket" | "coat" | "saw" | "pliers" | "wrench"
  | "hide" | "boarCarcass" | "jaguarCarcass" | "crocodileCarcass" | "monitorCarcass" | "capybaraCarcass" | "monkeyCarcass" | "turtleCarcass" | "rawHide" | "oldHide" | "scrapedHide" | "bone" | "sinew" | "agave" | "barkArmor" | "hideArmor" | "plateArmor" | "hideCap" | "helmet"
  | "hideGloves" | "hidePants" | "pocketJacket" | "diveBag"
  | "ropeBelt" | "belt" | "knifeBelt" | "pouchBelt" | "pouchKnifeBelt" | "bigBelt" | "bigKnifeBelt" | "sheath" | "beltPouch";

/** Miejsca na ciele. `back` i `spare` to dwa uchwyty na butle: na plecach jest albo plecak, albo butle. */
export type ArmourSlot = "head" | "face" | "body" | "hands" | "legs" | "feet" | "waist" | "back" | "spare";

export interface Item {
  name: string;
  icon: string;
  category: "food" | "material" | "tool";
  /** Ile sztuk mieści się w jednym miejscu ekwipunku albo skrzyni. */
  stack: number;
  /** Za duże do plecaka i skrzyni: nosi się to w obu rękach. */
  heavy?: true;
  /** Ile przywraca po zjedzeniu lub wypiciu. */
  /** Ciepły posiłek: przez tyle minut na zegarze stamina wraca szybciej. */
  hearty?: number;
  /** Co ten lek od razu zatrzymuje. */
  cures?: readonly Ailment[];
  /** Trujące na surowo: kto to zje, dostaje zatrucia. Pracownicy tego nie ruszą, a na tratwę się nie liczy. */
  poisons?: true;
  restores?: { hunger?: number; thirst?: number; health?: number; stamina?: number };
  /** Tyle minut na zegarze siły ubywają wolniej (kawa). */
  boost?: number;
  /** Do czego służy, jeśli nie widać tego gdzie indziej. */
  purpose?: string;
  /** Świeże jedzenie psuje się w nocy. */
  spoils?: boolean;
  /** Co daje w ręce: światło albo broń. Broń zmniejsza rany od zwierząt, podana liczba to ich mnożnik. */
  hold?: "light" | number;
  /** Tarcza: przez tyle mnoży się ranę, gdy trzyma się ją w lewej ręce. */
  block?: number;
  /** Trzyma się oburącz, więc lewa ręka musi być pusta. */
  /** `light`: w lewej ręce zmieści się obok niej światło. */
  both?: true | "light";
  /** Siła ciosu zadanego stworzeniu, gdy trzyma się to w ręce. */
  strike?: number;
  /** Co ile sekund można tym uderzyć i o ile metrów dalej sięga cios. */
  swing?: number;
  lunge?: number;
  /** O ile punktów ze 100 zużywa się narzędzie przy jednym zbieraniu, jednej robocie i jednym ciosie. Brak oznacza, że się nie zużywa. */
  wear?: { gather?: number; craft?: number; hit?: number };
  /** Pancerz: ile procent rany zatrzymuje i o ile punktów ze 100 zużywa go jeden cios. Ciężki szybciej męczy pływaka. */
  /** Ile miejsc dodaje na plecach. Liczy się tylko największy plecak, a sam nie zajmuje miejsca. */
  carry?: number;
  /** Sprzęt, który się zakłada, a który nie chroni przed ranami. */
  on?: ArmourSlot;
  /** Pas: miejsca na małe rzeczy i pochwa na nóż. */
  belt?: { small: number; knife?: true };
  guard?: { slot: ArmourSlot; blocks: number; wear: number; heavy?: true; /** Miejsca w kieszeniach. */ pockets?: number; /** Burza nie rani nocą pod gołym niebem. */ storm?: true; /** Taka część rany zostaje po ukąszeniu węża albo pająka. */ snakes?: number };
  /** Premia do zbierania, gdy narzędzie jest w ekwipunku. */
  gatherBonus?: {
    /** Dodatkowe sztuki z danej rzeczy na mapie. */
    quantity?: Partial<Record<NodeKind, number>>;
    /** Punkty procentowe dodane do szansy na dany przedmiot. */
    chance?: Partial<Record<ItemId, number>>;
  };
}

export const items: Record<ItemId, Item> = {
  gourd: { name: "Tykwa", icon: "🧃", category: "food", stack: 6, restores: { hunger: 14, thirst: 4 }, purpose: "Długo się nie psuje, a po zjedzeniu zostaje z niej naczynie na wodę." },
  coconut: { name: "Kokos", icon: "🥥", category: "food", stack: 8, restores: { hunger: 25, thirst: 10 }, purpose: "Otworzysz go kamieniem, nożem albo młotkiem." },
  fish: { name: "Ryba", icon: "🐟", category: "food", stack: 6, restores: { hunger: 35 }, spoils: true },
  tuna: { name: "Tuńczyk", icon: "🍣", category: "food", stack: 3, restores: { hunger: 55 }, spoils: true, purpose: "Duża ryba z otwartego morza. Na ognisku usmażysz z niej dwa steki." },
  tunaSteak: { name: "Stek z tuńczyka", icon: "🥡", category: "food", stack: 6, restores: { hunger: 65, health: 8 } },
  mussels: { name: "Surowe małże", icon: "🦑", category: "material", stack: 12, spoils: true, purpose: "Surowych nie da się zjeść. Ugotuj je na ognisku." },
  cookedMussels: { name: "Gotowane małże", icon: "🍝", category: "food", stack: 8, restores: { hunger: 45, health: 6 } },
  lobster: { name: "Homar", icon: "🦞", category: "food", stack: 4, restores: { hunger: 20 }, spoils: true, purpose: "Upiecz go na ognisku." },
  berries: { name: "Jagody", icon: "🫐", category: "food", stack: 12, restores: { hunger: 15 }, spoils: true },
  dirtyWater: { name: "Brudna woda", icon: "🫧", category: "material", stack: 5, purpose: "Z rzeki albo z bagna. Przepuść ją przez filtr, a będzie do picia. Bez filtra nadaje się tylko do podlewania." },
  water: { name: "Woda pitna", icon: "💧", category: "food", stack: 5, restores: { thirst: 50 } },
  meat: { name: "Surowe mięso", icon: "🥩", category: "food", stack: 6, restores: { hunger: 18 }, spoils: true },
  roastMeat: { name: "Pieczone mięso", icon: "🍖", category: "food", stack: 8, restores: { hunger: 40, health: 5 } },
  skewers: { name: "Szaszłyki", icon: "🍢", category: "food", stack: 8, restores: { hunger: 65, health: 10 }, hearty: 180 },
  cookedFish: { name: "Gotowana ryba", icon: "🍗", category: "food", stack: 8, restores: { hunger: 60, health: 5 } },
  cookedLobster: { name: "Pieczony homar", icon: "🍤", category: "food", stack: 6, restores: { hunger: 72, health: 8 } },
  cannedFood: { name: "Konserwa", icon: "🥫", category: "food", stack: 8, restores: { hunger: 50 } },
  banana: { name: "Banan", icon: "🍌", category: "food", stack: 12, restores: { hunger: 12 }, spoils: true },
  mango: { name: "Mango", icon: "🥭", category: "food", stack: 12, restores: { hunger: 8, thirst: 15 }, spoils: true },
  pineapple: { name: "Ananas", icon: "🍍", category: "food", stack: 8, restores: { hunger: 10, thirst: 20 }, spoils: true },
  strawberry: { name: "Truskawki", icon: "🍓", category: "food", stack: 12, restores: { hunger: 8, thirst: 5, health: 1 }, spoils: true, purpose: "Dojrzewają najszybciej ze wszystkich upraw." },
  tomato: { name: "Pomidor", icon: "🍅", category: "food", stack: 12, restores: { hunger: 8, thirst: 10 }, spoils: true },
  pumpkin: { name: "Dynia", icon: "🎃", category: "food", stack: 6, restores: { hunger: 26 }, purpose: "Długo się nie psuje." },
  watermelon: { name: "Arbuz", icon: "🍉", category: "food", stack: 6, restores: { hunger: 12, thirst: 34 }, purpose: "Pełen wody i długo się nie psuje." },
  sunflower: { name: "Słonecznik", icon: "🌻", category: "food", stack: 12, restores: { hunger: 14 }, purpose: "Dobry zapas na drogę, nie psuje się." },
  driedFruit: { name: "Suszone owoce", icon: "🌰", category: "food", stack: 16, restores: { hunger: 14 }, purpose: "Lekki zapas, nie psuje się." },
  smokedFish: { name: "Wędzona ryba", icon: "🥓", category: "food", stack: 12, restores: { hunger: 70, health: 5 }, purpose: "Najlepszy zapas na drogę." },
  egg: { name: "Jajko", icon: "🥚", category: "food", stack: 12, restores: { hunger: 9 }, purpose: "Z kurnika. Zrobisz z niego jajecznicę i placki. Nie psuje się." },
  milk: { name: "Kozie mleko", icon: "🍼", category: "food", stack: 8, restores: { hunger: 12, thirst: 18 }, spoils: true, purpose: "Syci i poi. Zrób z niego ser, a się nie zepsuje." },
  honey: { name: "Miód", icon: "🧈", category: "food", stack: 8, restores: { hunger: 14, health: 10 }, purpose: "Syci, leczy i nigdy się nie psuje." },
  omelette: { name: "Jajecznica", icon: "🧇", category: "food", stack: 6, restores: { hunger: 34, health: 4 }, spoils: true },
  cheese: { name: "Kozi ser", icon: "🧀", category: "food", stack: 10, restores: { hunger: 32, health: 3 }, purpose: "Dobry zapas na drogę, nie psuje się." },
  pancakes: { name: "Placki z miodem", icon: "🥞", category: "food", stack: 6, restores: { hunger: 42, health: 8 }, hearty: 150, spoils: true },
  smokedMeat: { name: "Wędzone mięso", icon: "🌮", category: "food", stack: 12, restores: { hunger: 46, health: 5 }, purpose: "Dobry zapas na drogę, nie psuje się." },
  cornBread: { name: "Chleb kukurydziany", icon: "🍞", category: "food", stack: 12, restores: { hunger: 26 }, purpose: "Nie psuje się." },
  roast: { name: "Pieczeń z batatami", icon: "🍛", category: "food", stack: 6, restores: { hunger: 42, health: 6 }, hearty: 200, spoils: true },
  fruitSalad: { name: "Sałatka owocowa", icon: "🥗", category: "food", stack: 6, restores: { hunger: 25, thirst: 25 }, spoils: true },
  stew: { name: "Gulasz rybny", icon: "🍲", category: "food", stack: 6, restores: { hunger: 55, thirst: 20, health: 8 }, hearty: 180, spoils: true },
  compote: { name: "Kompot", icon: "🍹", category: "food", stack: 6, restores: { thirst: 60 }, purpose: "Nie psuje się." },
  bakedPotato: { name: "Pieczony batat", icon: "🥔", category: "food", stack: 8, restores: { hunger: 28 }, spoils: true },
  roastedCorn: { name: "Pieczona kukurydza", icon: "🍿", category: "food", stack: 8, restores: { hunger: 24 }, spoils: true },
  soup: { name: "Zupa warzywna", icon: "🥣", category: "food", stack: 6, restores: { hunger: 40, thirst: 25, health: 4 }, hearty: 150, spoils: true },
  saltedFish: { name: "Solona ryba", icon: "🐠", category: "food", stack: 12, restores: { hunger: 45, thirst: -10 }, purpose: "Nie psuje się, ale chce się po niej pić." },
  saltedMeat: { name: "Suszone mięso", icon: "🥙", category: "food", stack: 12, restores: { hunger: 32, thirst: -6 }, purpose: "Lekki zapas, nie psuje się." },
  jam: { name: "Dżem", icon: "🍯", category: "food", stack: 8, restores: { hunger: 20 }, purpose: "Owoce w słoiku, nie psują się." },
  pickles: { name: "Warzywa w słoiku", icon: "🥒", category: "food", stack: 8, restores: { hunger: 24 }, purpose: "Nie psują się." },
  fishSoup: { name: "Zupa rybna", icon: "🍜", category: "food", stack: 6, restores: { hunger: 45, thirst: 25, health: 6 }, hearty: 180, spoils: true },
  hunterStew: { name: "Gulasz myśliwski", icon: "🥘", category: "food", stack: 6, restores: { hunger: 50, thirst: 15, health: 10 }, hearty: 240, spoils: true },
  pottedMeal: { name: "Danie w słoiku", icon: "🍱", category: "food", stack: 6, restores: { hunger: 45, thirst: 10, health: 4 }, purpose: "Ugotowane na zapas, nie psuje się." },
  mush: { name: "Breja", icon: "🫕", category: "food", stack: 6, restores: { hunger: 18 }, spoils: true },
  burntMeal: { name: "Przypalone resztki", icon: "🍘", category: "material", stack: 6, purpose: "Zwęglone. Nie da się tego zjeść, możesz najwyżej wyrzucić." },
  medkit: { name: "Apteczka", icon: "🩹", category: "food", stack: 5, restores: { health: 40 }, cures: ["bleeding", "venom", "poison"], purpose: "Zatrzymuje krwawienie, jad i zatrucie." },
  aloe: { name: "Aloes", icon: "🪷", category: "food", stack: 12, restores: { health: 4 }, purpose: "Sam pomaga słabo. Zrób z niego okład albo maść." },
  guaco: { name: "Guako", icon: "☘️", category: "material", stack: 12, purpose: "Zioło na jad z dżungli. Zagotuj je na odtrutkę." },
  bandage: { name: "Opatrunek", icon: "🐑", category: "food", stack: 8, restores: { health: 8 }, cures: ["bleeding"], purpose: "Zatrzymuje krwawienie." },
  redBerries: { name: "Czerwone jagody", icon: "🍒", category: "food", stack: 12, restores: { hunger: 1, health: 3 }, hearty: 60, purpose: "Dodają energii: przez godzinę stamina wraca szybciej. Składnik wywaru i eliksiru." },
  darkBerries: { name: "Wilcze jagody", icon: "🍇", category: "food", stack: 12, restores: { hunger: 4 }, poisons: true, purpose: "Trujące na surowo! Z ziołami dają mocną maść na rany." },
  bolete: { name: "Brązowy grzyb", icon: "🧆", category: "food", stack: 10, restores: { hunger: 1 }, spoils: true, purpose: "Jadalny, ale mało syci. Składnik wywaru wzmacniającego." },
  amanita: { name: "Czerwony grzyb", icon: "🍄", category: "food", stack: 10, restores: { hunger: 4 }, poisons: true, purpose: "Muchomor, trujący na surowo! Dobrze przyrządzony zwalcza jad i zatrucie." },
  mint: { name: "Listki mięty", icon: "🍃", category: "material", stack: 16, purpose: "Napar z nich pomaga na zatrucie." },
  plantain: { name: "Listki babki", icon: "🍀", category: "material", stack: 16, purpose: "Zatrzymują krew. Zrób z nich opatrunek albo maść." },
  herbBandage: { name: "Opatrunek ziołowy", icon: "🧣", category: "food", stack: 8, restores: { health: 12 }, cures: ["bleeding"], purpose: "Zatrzymuje krwawienie." },
  reishi: { name: "Lakownica", icon: "🫘", category: "material", stack: 10, purpose: "Twardy grzyb z pnia drzewa. Składnik mocnej odtrutki i księżycowego eliksiru." },
  mooncap: { name: "Księżycowy grzyb", icon: "🌚", category: "material", stack: 10, purpose: "Świeci w ciemności, rośnie tylko w jaskiniach. Składnik najmocniejszego leku." },
  strongAntidote: { name: "Mocna odtrutka", icon: "🧫", category: "food", stack: 6, restores: { health: 30 }, cures: ["venom", "poison"], purpose: "Zatrzymuje jad i zatrucie, a przy tym dobrze leczy." },
  moonElixir: { name: "Księżycowy eliksir", icon: "🔮", category: "food", stack: 4, restores: { health: 55 }, cures: ["bleeding", "venom", "poison"], hearty: 240, purpose: "Najmocniejszy lek, jaki da się zrobić samemu. Pomaga na wszystko i na długo oddaje siły." },
  greenCoffee: { name: "Zielone ziarna kawy", icon: "🫛", category: "material", stack: 20, purpose: "Rosną tylko na dzikich krzewach na wzgórzach. Wypal je w kamiennym piecu." },
  roastedCoffee: { name: "Palona kawa", icon: "🤎", category: "material", stack: 20, purpose: "Zagotuj w garnku z wodą." },
  coffee: { name: "Kawa", icon: "☕", category: "food", stack: 6, restores: { stamina: 50, thirst: 8 }, boost: 360, purpose: "Od razu oddaje siły, a potem ubywają dwa razy wolniej. Można ją wypić w środku walki." },
  mintTea: { name: "Napar z mięty", icon: "🧉", category: "food", stack: 6, restores: { health: 10 }, cures: ["poison"], purpose: "Leczy zatrucie po jagodach i grzybach." },
  toadDrops: { name: "Krople z muchomora", icon: "🧪", category: "food", stack: 6, restores: { health: 14 }, cures: ["venom", "poison"], purpose: "Zatrzymują jad i zatrucie." },
  strongBrew: { name: "Wywar wzmacniający", icon: "🍵", category: "food", stack: 6, restores: { health: 18 }, hearty: 240, purpose: "Leczy i przez cztery godziny szybciej oddaje siły." },
  nightSalve: { name: "Maść z wilczych jagód", icon: "💜", category: "food", stack: 6, restores: { health: 34 }, cures: ["bleeding"], purpose: "Mocna maść. Zatrzymuje krwawienie." },
  elixir: { name: "Eliksir zielarza", icon: "⚗️", category: "food", stack: 4, restores: { health: 50 }, cures: ["bleeding", "venom", "poison"], purpose: "Mocny lek z ziół i grzybów. Pomaga na wszystko." },
  poultice: { name: "Okład z aloesu", icon: "🎗️", category: "food", stack: 6, restores: { health: 16 }, cures: ["bleeding"], purpose: "Zatrzymuje krwawienie." },
  salve: { name: "Maść na rany", icon: "💙", category: "food", stack: 6, restores: { health: 28 }, cures: ["bleeding"], purpose: "Zatrzymuje krwawienie." },
  antidote: { name: "Odtrutka", icon: "💉", category: "food", stack: 6, restores: { health: 6 }, cures: ["venom"], purpose: "Zatrzymuje jad węży i pająków." },
  pills: { name: "Tabletki", icon: "💊", category: "food", stack: 8, restores: { health: 22 }, purpose: "Uśmierzają ból, ale nie zatrzymują krwawienia ani jadu." },
  balm: { name: "Balsam szamana", icon: "🧁", category: "food", stack: 4, restores: { health: 60 }, cures: ["bleeding", "venom", "poison"], purpose: "Najmocniejszy lek. Robią go tylko w osadzie." },
  trunk: { name: "Pień", icon: "🪾", category: "material", stack: 1, heavy: true, purpose: "Ze ściętego drzewa. Nosisz go w obu rękach. Siekierą porąbiesz go na patyki, z młotkiem rozłupiesz na kłody, a piłą potniesz na deski." },
  wood: { name: "Kłoda", icon: "🪵", category: "material", stack: 10, purpose: "Rozłupany pień. Na palisadę, części tratwy i deski." },
  stick: { name: "Patyk", icon: "🥢", category: "material", stack: 20, hold: 1, strike: 7, purpose: "Na uchwyty narzędzi, ognisko i lekkie ściany. Wzięty do ręki nadaje się do rzucania." },
  branch: { name: "Gałąź", icon: "🍂", category: "material", stack: 20, purpose: "Zostaje po ścięciu drzewa. Nożem zrobisz z niej 3 patyki." },
  plank: { name: "Deska", icon: "📏", category: "material", stack: 20, purpose: "Na dom, tratwę i skrzynie." },
  fiber: { name: "Włókno", icon: "🌾", category: "material", stack: 20, purpose: "Z trawy, liany, kory albo agawy. Na sznurek, płótno i do szycia. Nici z zestawów do szycia to to samo." },
  twine: { name: "Sznurek", icon: "🪀", category: "material", stack: 10, purpose: "Wiąże narzędzia, tratwy i ściany." },
  vine: { name: "Liana", icon: "➰", category: "material", stack: 12, purpose: "Jedna liana to sznurek albo 3 włókna." },
  weave: { name: "Plecionka", icon: "🟩", category: "material", stack: 10, purpose: "Na kosz, plecak i żagiel." },
  obsidianBlade: { name: "Obsydianowe ostrze", icon: "🔸", category: "material", stack: 20, purpose: "Na mocniejszy nóż, siekierę, strzały i maczugę." },
  blade: { name: "Kamienne ostrze", icon: "🔻", category: "material", stack: 20, purpose: "Na nóż i siekierę." },
  bamboo: { name: "Bambus", icon: "🎋", category: "material", stack: 20, purpose: "Na rynienki, które prowadzą wodę do grządek, i do budowania. Możesz go sadzić." },
  reed: { name: "Trzcina", icon: "🎍", category: "material", stack: 20, purpose: "Z czterech trzcin jest plecionka." },
  bark: { name: "Kora", icon: "🟤", category: "material", stack: 20, purpose: "Na hubkę. Nożem zrobisz z niej 3 włókna." },
  latex: { name: "Sok kauczukowca", icon: "🥛", category: "material", stack: 8, purpose: "Kapie z naciętego kauczukowca do kubka. Nad ogniskiem gęstnieje na kauczuk." },
  rawRubber: { name: "Kauczuk", icon: "🟣", category: "material", stack: 8, purpose: "Miękki i wodoszczelny. Na rurkę do nurkowania i izolację przewodów. Wypalony w ogniu staje się gumą." },
  rubber: { name: "Guma", icon: "🥾", category: "material", stack: 8, purpose: "Mocna i sprężysta. Na płetwy, kable, uszczelki i podwodną kuszę." },
  resin: { name: "Żywica", icon: "🫒", category: "material", stack: 8, purpose: "Dobrze się pali i uszczelnia. Na pochodnie, maści i beczki." },
  clay: { name: "Glina", icon: "🟠", category: "material", stack: 12, purpose: "Na piec, cegły i naczynia. Kopie się ją łopatą na Wyspie Żółwia." },
  brick: { name: "Cegła", icon: "🧱", category: "material", stack: 20, purpose: "Na murowany dom, w którym najlepiej się śpi." },
  canvas: { name: "Płótno", icon: "⬜", category: "material", stack: 10, purpose: "Prosto z krosna. Na żagiel, płaszcz i apteczkę." },
  charcoal: { name: "Węgiel drzewny", icon: "⚫", category: "material", stack: 20, purpose: "Najlepszy opał: jeden kawałek pali się dłużej niż cała kłoda. Przyda się też na filtr do wody. Zrobisz go w mielerzu." },
  compost: { name: "Kompost", icon: "🌑", category: "material", stack: 10, purpose: "Trafia do grządki przy sadzeniu, a rośliny rosną o połowę szybciej." },
  sweetPotato: { name: "Batat", icon: "🍠", category: "material", stack: 12, purpose: "Upiecz go. Nie psuje się." },
  potatoSlip: { name: "Sadzonki batata", icon: "🥬", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  grassSeed: { name: "Nasiona trawy włóknistej", icon: "🪹", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu włóknistej trawy." },
  liveHen: { name: "Żywa kura", icon: "🐔", category: "material", stack: 1, heavy: true, purpose: "Trzymasz ją oburącz. Zanieś do kurnika, bo inaczej ucieknie." },
  liveRooster: { name: "Żywy kogut", icon: "🐓", category: "material", stack: 1, heavy: true, purpose: "Trzymasz go oburącz. Zanieś do kurnika, bo inaczej ucieknie." },
  feather: { name: "Pióra", icon: "🪶", category: "material", stack: 20, purpose: "Z upolowanej kury i z kurnika. Na lotki do strzał." },
  featherArrow: { name: "Strzała z lotkami", icon: "🪄", category: "tool", stack: 20, purpose: "Do łuku. Leci dalej i prościej niż zwykła. Łuk bierze ją przed zwykłą." },
  cornSeed: { name: "Ziarna kukurydzy", icon: "🫑", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  pineappleCrown: { name: "Czubki ananasa", icon: "🌵", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  strawberryRunner: { name: "Sadzonki truskawek", icon: "🌷", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  tomatoSeed: { name: "Nasiona pomidora", icon: "🌸", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  pumpkinSeed: { name: "Pestki dyni", icon: "🌼", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  watermelonSeed: { name: "Pestki arbuza", icon: "🥦", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  sunflowerSeed: { name: "Pestki słonecznika", icon: "🥕", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  gourdSeed: { name: "Pestki tykwy", icon: "🍈", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  aloePup: { name: "Szczepki aloesu", icon: "🧅", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  bambooShoot: { name: "Sadzonki bambusa", icon: "🪻", category: "material", stack: 20, purpose: "Do posadzenia w grządce. Wypada przy zbieraniu tej rośliny." },
  flour: { name: "Mąka", icon: "🍚", category: "material", stack: 20, purpose: "Z wiatraka z młynkiem. Na chleb i placki. Nie psuje się." },
  corn: { name: "Kukurydza", icon: "🌽", category: "material", stack: 12, purpose: "Upiecz ją albo nakarm nią kury i kozy. Nie psuje się." },
  scrap: { name: "Złom", icon: "🔩", category: "material", stack: 15, purpose: "Z dwóch kawałków jest metal. Leży przy wrakach." },
  metal: { name: "Metal", icon: "⬛", category: "material", stack: 12, purpose: "Na gwoździe, blachę i mocne narzędzia." },
  nails: { name: "Gwoździe", icon: "📌", category: "material", stack: 40, purpose: "Na kadłub łodzi, wzmocnioną skrzynię i łóżko." },
  sheet: { name: "Blacha", icon: "🪟", category: "material", stack: 10, purpose: "Na wzmocnioną skrzynię." },
  salt: { name: "Sól", icon: "🧂", category: "material", stack: 20, purpose: "Z wody morskiej. Solone ryby i mięso się nie psują." },
  jar: { name: "Gliniany słoik", icon: "🫙", category: "material", stack: 10, purpose: "Na dżem, warzywa i gotowe dania na zapas." },
  stone: { name: "Kamień", icon: "🪨", category: "material", stack: 10, hold: 1, strike: 9, purpose: "Na narzędzia i budowę. Wzięty do ręki nadaje się do rzucania." },
  leaf: { name: "Liść palmowy", icon: "🌿", category: "material", stack: 20, purpose: "Na pochodnie, dachy i plecionki. Leży pod palmami, a co kilka dni spadają nowe." },
  shell: { name: "Muszla", icon: "🐚", category: "material", stack: 20, hold: 1, purpose: "Weź ją do ręki i uderz o skałę albo głaz, a zostanie ostrze na jedną robotę." },
  boarCarcass: { name: "Tusza dzika", icon: "🐗", category: "material", stack: 1, heavy: true, purpose: "Opraw ją nożem na miejscu albo zanieś do obozu. Do rana się zepsuje." },
  jaguarCarcass: { name: "Tusza jaguara", icon: "🐆", category: "material", stack: 1, heavy: true, purpose: "Opraw ją nożem na miejscu albo zanieś do obozu. Do rana się zepsuje." },
  crocodileCarcass: { name: "Tusza krokodyla", icon: "🐊", category: "material", stack: 1, heavy: true, purpose: "Opraw ją nożem na miejscu albo zanieś do obozu. Do rana się zepsuje." },
  monitorCarcass: { name: "Tusza warana", icon: "🦎", category: "material", stack: 1, heavy: true, purpose: "Opraw ją nożem na miejscu albo zanieś do obozu. Do rana się zepsuje." },
  capybaraCarcass: { name: "Tusza kapibary", icon: "🦫", category: "material", stack: 1, heavy: true, purpose: "Opraw ją nożem na miejscu albo zanieś do obozu. Do rana się zepsuje." },
  monkeyCarcass: { name: "Tusza małpy", icon: "🐒", category: "material", stack: 1, heavy: true, purpose: "Opraw ją nożem na miejscu albo zanieś do obozu. Do rana się zepsuje." },
  turtleCarcass: { name: "Tusza żółwia", icon: "🐢", category: "material", stack: 1, heavy: true, purpose: "Opraw ją nożem na miejscu albo zanieś do obozu. Do rana się zepsuje." },
  rawHide: { name: "Surowa skóra", icon: "🐄", category: "material", stack: 6, purpose: "Oczyść ją nożem, zanim zgnije. Po dwóch nocach jest bezużyteczna." },
  oldHide: { name: "Skóra, która gnije", icon: "🐃", category: "material", stack: 6, purpose: "Śmierdzi. Oczyść ją nożem jeszcze dziś, bo rano będzie do wyrzucenia." },
  scrapedHide: { name: "Oczyszczona skóra", icon: "🐂", category: "material", stack: 6, purpose: "Już nie zgnije. Powieś ją na stojaku, a po dwóch suchych dniach będzie gotowa." },
  hide: { name: "Wyprawiona skóra", icon: "🦬", category: "material", stack: 6, purpose: "Na pancerz, czapkę i ubrania. Schnie na stojaku." },
  bone: { name: "Kość", icon: "🦴", category: "material", stack: 10, purpose: "Z oprawionych zwierząt. Na igłę i harpun." },
  sinew: { name: "Ścięgno", icon: "🦵", category: "material", stack: 10, purpose: "Zastępuje włókno przy szyciu skór." },
  agave: { name: "Liść agawy", icon: "🪴", category: "material", stack: 12, purpose: "Z kolca na jego końcu jest igła, a ze środka włókno do szycia. Rośnie tylko dziko." },
  obsidian: { name: "Obsydian", icon: "💎", category: "material", stack: 10, purpose: "Odłupiesz z niego najostrzejsze ostrza. Leży po erupcjach, na skałach wulkanu i w świątyniach." },
  hardwood: { name: "Twarde drewno", icon: "🟫", category: "material", stack: 8, purpose: "Wzmacnia pokład tratwy." },
  sailcloth: { name: "Płótno żaglowe", icon: "🏳️", category: "material", stack: 4, purpose: "Na żagle tratwy." },
  gold: { name: "Złote monety", icon: "🪙", category: "material", stack: 50, purpose: "Skarb z zatopionych statków. Zabierz go do domu." },
  pearl: { name: "Perła", icon: "⚪", category: "material", stack: 20, purpose: "Skarb z małży na dnie morza. Zabierz go do domu." },
  axe: { name: "Siekiera", icon: "🪓", category: "tool", stack: 1, hold: 0.85, strike: 24, swing: 0.8, purpose: "Weź ją do ręki, żeby ścinać drzewa. Do robienia desek wystarczy mieć ją przy sobie.", wear: { gather: 4, craft: 8, hit: 5 } },
  hammer: { name: "Młotek", icon: "🔨", category: "tool", stack: 1, hold: 0.9, strike: 16, purpose: "Potrzebny do budowania domu, tratwy, szałasu i skrzyń.", wear: { craft: 2 } },
  woodShield: { name: "Drewniana tarcza", icon: "🔰", category: "tool", stack: 1, hold: 1, block: 0.55, wear: { hit: 5 }, purpose: "Trzyma się ją w lewej ręce. Zatrzymuje prawie połowę ciosu, a prawa ręka dalej walczy." },
  castNet: { name: "Rzutka", icon: "🕸️", category: "tool", stack: 1, hold: 1, both: true, wear: { gather: 5 }, purpose: "Okrągła sieć do rzucania. Nakrywa dużo wody, więc łapie kilka ryb naraz. Weź ją do ręki, żeby łowić nią zamiast wędką." },
  fishingRod: { name: "Wędka", icon: "🎣", category: "tool", stack: 1, hold: 1, both: true, wear: { gather: 4 } },
  knife: { name: "Nóż", icon: "🔪", category: "tool", stack: 1, hold: 0.9, strike: 17, swing: 0.42, purpose: "Więcej liści, włókien i lian. Potrzebny przy wielu robotach.", wear: { gather: 2, craft: 3, hit: 5 }, gatherBonus: { quantity: { leafPlant: 1, vine: 1, fiberPlant: 2 } } },
  lighter: { name: "Zapalniczka", icon: "🔆", category: "tool", stack: 1, purpose: "Starcza na 20 zapaleń. Działa nawet w burzy.", wear: { craft: 5 } },
  fireSteel: { name: "Krzesiwo", icon: "⚡", category: "tool", stack: 1, purpose: "Krzesze iskry. Do każdego zapalenia potrzebna jest hubka.", wear: { craft: 4 } },
  sharpStick: { name: "Zaostrzony patyk", icon: "📍", category: "material", stack: 10, hold: 1, strike: 12, purpose: "Nabijasz na niego rybę albo mięso i pieczesz nad ogniskiem. To też prosta broń i gotowe pale." },
  fishOnStick: { name: "Ryba na patyku", icon: "🎏", category: "material", stack: 4, hold: 1, spoils: true, purpose: "Podejdź z tym do ognia, żeby upiec." },
  lobsterOnStick: { name: "Homar na patyku", icon: "🦐", category: "material", stack: 4, hold: 1, spoils: true, purpose: "Podejdź z tym do ognia, żeby upiec." },
  meatOnStick: { name: "Mięso na patyku", icon: "🍡", category: "material", stack: 4, hold: 1, spoils: true, purpose: "Podejdź z tym do ognia, żeby upiec." },
  potatoOnStick: { name: "Batat na patyku", icon: "🍭", category: "material", stack: 4, hold: 1, spoils: true, purpose: "Podejdź z tym do ognia, żeby upiec." },
  cornOnStick: { name: "Kukurydza na patyku", icon: "🍦", category: "material", stack: 4, hold: 1, spoils: true, purpose: "Podejdź z tym do ognia, żeby upiec." },
  rawSkewer: { name: "Surowy szaszłyk", icon: "🌭", category: "material", stack: 4, hold: 1, spoils: true, purpose: "Podejdź z nim do rusztu, trójnogu albo kuchni." },
  shavings: { name: "Wióry", icon: "🌀", category: "material", stack: 20, purpose: "Łapią iskry z krzesiwa." },
  tinder: { name: "Hubka", icon: "🟡", category: "material", stack: 10, purpose: "Łapie iskry z krzesiwa." },
  matches: { name: "Zapałki", icon: "🧨", category: "material", stack: 10, purpose: "Jedna zapałka to jedno zapalenie. Działają nawet w burzy." },
  shellBlade: { name: "Ostrze z muszli", icon: "🦪", category: "tool", stack: 5, hold: 0.97, strike: 13, swing: 0.42, purpose: "Zastępuje nóż przy jednej robocie, a potem pęka." },
  torch: { name: "Pochodnia", icon: "🕯️", category: "tool", stack: 6, hold: "light", purpose: "W użyciu świeci w ciemności: nocą, w jaskiniach i ruinach. Zapala się od ogniska, innej pochodni, zapalniczki, zapałek, krzesiwa albo dwóch patyków. Woda ją gasi. Rzucona pali się na ziemi i odstrasza zwierzęta." },
  stickSpear: { name: "Zaostrzony kij", icon: "✏️", category: "tool", stack: 1, hold: 0.7, strike: 20, swing: 0.65, lunge: 0.35, wear: { hit: 13 }, purpose: "Najprostsza włócznia: krótka, ale szybka. Można nią dźgać i rzucać." },
  bambooSpear: { name: "Bambusowa włócznia", icon: "🖊️", category: "tool", stack: 1, hold: 0.6, strike: 25, swing: 0.8, lunge: 0.9, wear: { hit: 12 }, purpose: "Długa, więc sięga najdalej. Można nią dźgać i rzucać." },
  stoneSpear: { name: "Włócznia z kamiennym grotem", icon: "🥌", category: "tool", stack: 1, hold: 0.6, strike: 26, swing: 0.7, lunge: 0.6, wear: { hit: 11 }, purpose: "Kij z przywiązanym kamiennym ostrzem. Mocniejsza niż sam zaostrzony kij. Można nią dźgać i rzucać." },
  spear: { name: "Włócznia", icon: "🔱", category: "tool", stack: 1, hold: 0.5, strike: 32, swing: 0.75, lunge: 0.6, wear: { hit: 10 }, purpose: "O połowę zmniejsza rany od zwierząt i mocno uderza. W walce wyjmuje się sama. Można nią też rzucić." },
  bow: { name: "Łuk", icon: "🏹", category: "tool", stack: 1, hold: 0.95, both: "light", purpose: "Przytrzymaj przycisk, żeby naciągnąć cięciwę. Potrzebuje strzał. W tej samej dłoni co łuk zmieści się pochodnia albo latarka." },
  cutlass: { name: "Stary kordelas", icon: "⚔️", category: "tool", stack: 1, hold: 0.7, strike: 30, swing: 0.55, lunge: 0.2, wear: { hit: 9 }, purpose: "Zardzewiała szabla szkieletu. Tnie szybko i mocno, ale zaraz się złamie. Czasem zostaje po szkielecie." },
  obsidianClub: { name: "Maczuga z obsydianem", icon: "🪥", category: "tool", stack: 1, hold: 0.7, strike: 46, swing: 0.95, lunge: 0.2, wear: { hit: 3 }, purpose: "Drewniana maczuga z ostrzami po bokach. Bije najmocniej ze wszystkich broni do ręki." },
  arrow: { name: "Strzała", icon: "➶", category: "tool", stack: 20, purpose: "Do łuku. Podnieś ją i użyj znowu, wytrzyma kilka strzałów." },
  crossbow: { name: "Kusza", icon: "🎯", category: "tool", stack: 1, hold: 0.9, both: true, purpose: "Strzela zawsze z pełną siłą, ale długo się ładuje. Potrzebuje bełtów." },
  obsidianArrow: { name: "Strzała z obsydianem", icon: "🪃", category: "tool", stack: 20, purpose: "Do łuku. Rani dużo mocniej niż zwykła i wytrzymuje więcej strzałów. Łuk bierze ją pierwszą." },
  bolt: { name: "Bełt", icon: "🧷", category: "tool", stack: 20, purpose: "Do kuszy. Podnieś go i użyj znowu, wytrzyma kilka strzałów." },
  harpoon: { name: "Harpun", icon: "🪝", category: "tool", stack: 1, hold: 0.6, strike: 28, swing: 0.85, lunge: 0.5, wear: { hit: 6 }, purpose: "Działa też w wodzie. Jest na linie, więc po rzucie zawsze wraca." },
  speargun: { name: "Podwodna kusza", icon: "🔫", category: "tool", stack: 1, hold: 0.8, both: true, wear: { hit: 4 }, purpose: "Strzela w wodzie dalej i mocniej niż harpun, ale długo się ładuje. Grot jest na lince." },
  snorkel: { name: "Rurka do nurkowania", icon: "🤿", category: "tool", stack: 1, on: "face", purpose: "Załóż na twarz: oddychasz przez nią do 3 metrów pod wodą." },
  airTank: { name: "Butla tlenowa", icon: "🧯", category: "tool", stack: 1, on: "back", purpose: `Działa, gdy masz ją na plecach, zamiast plecaka. Mieszczą się tam dwie. Pełna daje ${DIVE.tank} sekund powietrza, a na dużej głębokości ${DIVE.tank / 2}. Otwiera się sama, gdy pod wodą skończy się wdech. Pustą napełnisz przy sprężarce.` },
  fins: { name: "Płetwy", icon: "🐸", category: "tool", stack: 1, on: "feet", purpose: "Załóż na stopy: pływasz szybciej o prawie połowę. Z gumy albo ze skóry powleczonej żywicą." },
  sack: { name: "Mały worek", icon: "🛍️", category: "tool", stack: 1, carry: 8, purpose: "8 miejsc na rzeczy. Nosisz go na plecach, a pusty schowasz do większego plecaka. Możesz go powiększyć kawałkiem skóry." },
  diveBag: { name: "Worek nurkowy", icon: "🩱", category: "tool", stack: 1, carry: 16, purpose: "16 miejsc na rzeczy. Lekki worek z gumy, który nosisz na plecach." },
  palmBasket: { name: "Kosz na plecy", icon: "🗑️", category: "tool", stack: 1, carry: 12, purpose: "12 dodatkowych miejsc na rzeczy. Z liści palmy." },
  backpack: { name: "Plecak z plecionki", icon: "🎒", category: "tool", stack: 1, carry: 16, purpose: "16 dodatkowych miejsc na rzeczy." },
  bigSack: { name: "Powiększony worek", icon: "👜", category: "tool", stack: 1, carry: 20, purpose: "20 dodatkowych miejsc na rzeczy. Stary worek z doszytą skórą." },
  hidePack: { name: "Plecak ze skóry", icon: "💼", category: "tool", stack: 1, carry: 30, purpose: "30 dodatkowych miejsc na rzeczy, najwięcej ze wszystkich plecaków." },
  shovel: { name: "Łopata", icon: "🥄", category: "tool", stack: 1, hold: 0.85, strike: 18, swing: 1, lunge: 0.2, purpose: "Wykopiesz nią glinę.", wear: { gather: 8, craft: 5 } },
  sledge: { name: "Młot kamieniarski", icon: "🦯", category: "tool", stack: 1, hold: 0.8, both: true, strike: 34, swing: 1.25, purpose: "Rozbija głazy szybciej niż kilof i daje więcej kamieni. W walce bije mocno, ale wolno.", wear: { gather: 3, hit: 4 }, gatherBonus: { quantity: { boulder: 4, obsidianRock: 1, oreVein: 1 } } },
  pickaxe: { name: "Kilof", icon: "⛏️", category: "tool", stack: 1, hold: 0.85, strike: 26, swing: 1.1, purpose: "Rozbijesz nim skałki na kamienie.", wear: { gather: 8 } },
  needle: { name: "Igła", icon: "🪡", category: "tool", stack: 1, purpose: "Do szycia. Starcza na 5 szyć, a potem się łamie.", wear: { craft: 20 } },
  sewingKit: { name: "Zestaw do szycia", icon: "✂️", category: "tool", stack: 10, purpose: "Znaleziona igła z nitką. Zastępuje igłę przy jednym szyciu." },
  pot: { name: "Naczynie gliniane", icon: "🏺", category: "tool", stack: 4, purpose: "Pijąc ze zbiornika, nabierasz do niego 2 porcje wody na drogę." },
  bottle: { name: "Butelka", icon: "🍾", category: "tool", stack: 4, purpose: "Mieści 2 porcje wody. Leży w skrzyniach, walizkach i beczkach, zwykle z wodą w środku." },
  coconutCup: { name: "Pusty kokos", icon: "🍨", category: "tool", stack: 6, purpose: "Mieści 1 porcję wody. Zostaje po zjedzonym kokosie. Napełnisz go tylko, trzymając go w ręce." },
  gourdFlask: { name: "Naczynie z tykwy", icon: "🔵", category: "tool", stack: 4, purpose: "Mieści 3 porcje wody. Zostaje po zjedzonej tykwie." },
  waterskin: { name: "Skórzany worek na wodę", icon: "🫗", category: "tool", stack: 2, purpose: "Mieści 3 porcje wody. Szwy trochę puszczają: wysmaruj je żywicą, a zmieści 6." },
  sealedSkin: { name: "Uszczelniony worek na wodę", icon: "👝", category: "tool", stack: 2, purpose: "Mieści 6 porcji wody, najwięcej ze wszystkich naczyń." },
  bucket: { name: "Wiadro", icon: "🪣", category: "tool", stack: 2, purpose: "Mieści 5 porcji wody." },
  barkArmor: { name: "Pancerz z kory", icon: "🦺", category: "tool", stack: 1, guard: { slot: "body", blocks: 12, wear: 9 } },
  hideArmor: { name: "Pancerz ze skóry", icon: "🥋", category: "tool", stack: 1, guard: { slot: "body", blocks: 22, wear: 5 } },
  plateArmor: { name: "Pancerz z blachy", icon: "🤖", category: "tool", stack: 1, guard: { slot: "body", blocks: 35, wear: 3, heavy: true } },
  hideJacket: { name: "Kurtka skórzana", icon: "🧥", category: "tool", stack: 1, guard: { slot: "body", blocks: 14, wear: 5, storm: true }, purpose: "Lekka osłona. Burza cię w niej nie rani." },
  pocketVest: { name: "Kamizelka z kieszeniami", icon: "👕", category: "tool", stack: 1, guard: { slot: "body", blocks: 10, wear: 6, pockets: 4 }, purpose: "4 dodatkowe miejsca na rzeczy, ale chroni słabiej niż pancerz." },
  kevlar: { name: "Kamizelka kuloodporna", icon: "🎖️", category: "tool", stack: 1, guard: { slot: "body", blocks: 42, wear: 2 }, purpose: "Najlepszy pancerz i lekki w wodzie. Leży tylko w bunkrach." },
  cuirass: { name: "Kirys konkwistadora", icon: "🤺", category: "tool", stack: 1, guard: { slot: "body", blocks: 38, wear: 2, heavy: true }, purpose: "Hiszpańska stal sprzed wieków. Stoi tylko w fortach." },
  morion: { name: "Hełm konkwistadora", icon: "🎩", category: "tool", stack: 1, guard: { slot: "head", blocks: 15, wear: 2, heavy: true }, purpose: "Hiszpański hełm z grzebieniem. Stoi tylko w fortach." },
  pocketJacket: { name: "Kurtka z kieszeniami", icon: "👔", category: "tool", stack: 1, guard: { slot: "body", blocks: 14, wear: 5, pockets: 6, storm: true }, purpose: "6 miejsc w kieszeniach. Burza cię w niej nie rani, a pasuje także pod butle." },
  ropeBelt: { name: "Pas ze sznurka", icon: "🎽", category: "tool", stack: 1, on: "waist", belt: { small: 1 }, purpose: "Przypniesz do niego 1 małą rzecz: igłę, zapałki albo lek." },
  belt: { name: "Pas skórzany", icon: "🩳", category: "tool", stack: 1, on: "waist", belt: { small: 2 }, purpose: "Przypniesz do niego 2 małe rzeczy. Możesz doszyć pochwę na nóż i kieszonki." },
  knifeBelt: { name: "Pas z pochwą", icon: "🎀", category: "tool", stack: 1, on: "waist", belt: { small: 2, knife: true }, purpose: "Nóż wisi w pochwie, a obok mieszczą się 2 małe rzeczy. Możesz doszyć kieszonki." },
  pouchBelt: { name: "Pas z kieszonkami", icon: "👖", category: "tool", stack: 1, on: "waist", belt: { small: 4 }, purpose: "Miejsce na 4 małe rzeczy. Możesz doszyć pochwę na nóż i kolejne kieszonki." },
  pouchKnifeBelt: { name: "Pas z kieszonkami i pochwą", icon: "🧦", category: "tool", stack: 1, on: "waist", belt: { small: 4, knife: true }, purpose: "Nóż w pochwie i miejsce na 4 małe rzeczy. Możesz doszyć kolejne kieszonki." },
  bigBelt: { name: "Pas podróżnika", icon: "🩲", category: "tool", stack: 1, on: "waist", belt: { small: 6 }, purpose: "Kieszonki dookoła: miejsce na 6 małych rzeczy. Możesz doszyć pochwę na nóż." },
  bigKnifeBelt: { name: "Pas podróżnika z pochwą", icon: "👙", category: "tool", stack: 1, on: "waist", belt: { small: 6, knife: true }, purpose: "Nóż w pochwie i miejsce na 6 małych rzeczy." },
  sheath: { name: "Pochwa na nóż", icon: "🔖", category: "material", stack: 6, purpose: "Doszyj ją do pasa." },
  beltPouch: { name: "Kieszonka do pasa", icon: "👛", category: "material", stack: 6, purpose: "Doszyj po dwie do pasa." },
  hideGloves: { name: "Rękawice ze skóry", icon: "🧤", category: "tool", stack: 1, guard: { slot: "hands", blocks: 4, wear: 6 }, purpose: "Osłaniają dłonie i przedramiona." },
  hidePants: { name: "Spodnie ze skóry", icon: "🐮", category: "tool", stack: 1, guard: { slot: "legs", blocks: 8, wear: 5, snakes: 0.75 }, purpose: "Osłaniają nogi. Ukąszenia węży i pająków są trochę słabsze." },
  sandals: { name: "Sandały z plecionki", icon: "👡", category: "tool", stack: 1, guard: { slot: "feet", blocks: 2, wear: 8, snakes: 0.75 }, purpose: "Ukąszenia węży i pająków są trochę słabsze." },
  hideBoots: { name: "Buty ze skóry", icon: "👢", category: "tool", stack: 1, guard: { slot: "feet", blocks: 5, wear: 5, snakes: 0.4 }, purpose: "Węże i pająki prawie nie przegryzają ich skóry." },
  hideCap: { name: "Czapka ze skóry", icon: "🧢", category: "tool", stack: 1, guard: { slot: "head", blocks: 7, wear: 5 } },
  helmet: { name: "Hełm z blachy", icon: "⛑️", category: "tool", stack: 1, guard: { slot: "head", blocks: 13, wear: 3, heavy: true } },
  coat: { name: "Płaszcz", icon: "👘", category: "tool", stack: 1, purpose: "Burza cię nie rani, nawet pod gołym niebem." },
  saw: { name: "Piła", icon: "🪚", category: "tool", stack: 1, hold: 0.95, strike: 11, purpose: "W warsztacie robi z kłody 3 deski zamiast 2.", wear: { craft: 3 } },
  pliers: { name: "Szczypce", icon: "🗜️", category: "tool", stack: 1, purpose: "Do obróbki złomu i metalu.", wear: { craft: 3 } },
  crowbar: { name: "Łom", icon: "🔗", category: "tool", stack: 1, hold: 0.7, strike: 20, swing: 0.95, lunge: 0.1, purpose: "Trzymany w ręce rozbiera rzeczy na części dwa razy szybciej niż młotek.", wear: { hit: 2, craft: 3 } },
  wrench: { name: "Klucz", icon: "🔧", category: "tool", stack: 1, purpose: "Odkręcisz nim blachę z wraków.", wear: { gather: 5, craft: 4 } },
};

/** Krwawienie po głębokiej ranie i jad po ukąszeniu. */
export type Ailment = "bleeding" | "venom" | "poison";
/** Lek: przywraca tylko zdrowie. Nie je się go i nie wrzuca do garnka. */
/** Małe rzeczy, które da się przypiąć do pasa, poza lekami. */
const trinkets: ReadonlySet<ItemId> = new Set(["needle", "sewingKit", "fiber", "lighter", "matches", "fireSteel", "tinder", "pearl", "gold"]);
export const isSmall = (id: ItemId) => trinkets.has(id) || isMedicine(id);
export const isMedicine = (id: ItemId) => { const { restores } = items[id]; return restores?.health !== undefined && !restores.hunger && !restores.thirst; };
