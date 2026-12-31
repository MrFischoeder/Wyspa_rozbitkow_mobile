import { items, type ItemId } from "./items";

/** Pojemniki, które gracz stawia na ziemi albo w domu. */
export type StoreKind = "basket" | "chest" | "strongChest" | "bunk" | "cot" | "cellar" | "shelves" | "wideShelves" | "bundle" | "woodBarrel" | "metalBarrel" | "woodshed" | PackKind | FoundBox;
/** Zdjęte plecaki. Nazywają się tak samo jak rzeczy, które nosi się na plecach. */
export type PackKind = "sack" | "palmBasket" | "backpack" | "bigSack" | "hidePack" | "diveBag";
const pack = (id: PackKind, size: number) => ({ name: items[id].name, icon: items[id].icon, slots: items[id].carry!, size });
/** Pojemniki, których się nie robi: zostają po otwarciu skrzyń i walizek znalezionych na wyspach. */
export type FoundBox = "oldChest" | "suitcase" | "shipBox" | "crate" | "strongbox" | "toolbox" | "firstAidBox" | "oldBarrel";

export const stores: Record<StoreKind, { name: string; icon: string; slots: number; /** Beczka: co i ile porcji się w niej mieści. Naraz tylko jeden płyn. */ holds?: Partial<Record<ItemId, number>>; /** Ile miejsca zajmuje, w metrach od środka. */ size: number; /** Prostokąt na ziemi: szerokość i głębokość w metrach. Takie rzeczy ustawiają się pod kątem prostym, równo obok siebie. */ box?: readonly [number, number] }> = {
  basket: { name: "Kosz", icon: "🧺", slots: 6, size: 0.45, box: [0.94, 0.78] },
  chest: { name: "Skrzynia", icon: "📦", slots: 16, size: 0.6, box: [1.08, 0.72] },
  strongChest: { name: "Wzmocniona skrzynia", icon: "🧳", slots: 28, size: 0.7, box: [1.26, 0.82] },
  woodBarrel: { name: "Drewniana beczka", icon: "🍶", slots: 1, holds: { water: 20, dirtyWater: 20 }, size: 0.45, box: [0.82, 0.82] },
  metalBarrel: { name: "Metalowa beczka", icon: "🥁", slots: 1, holds: { water: 40, dirtyWater: 40 }, size: 0.45, box: [0.76, 0.76] },
  /** Mebel, w którym nic się nie trzyma. */
  bunk: { name: "Łóżko", icon: "🛏️", slots: 0, size: 0.75, box: [1.94, 0.94] },
  /** Najprostsze łóżko, dla pracownika. */
  cot: { name: "Legowisko", icon: "🛌", slots: 0, size: 0.75, box: [2.04, 1.08] },
  /** Dół wyłożony kamieniami. Chłodzi, ale nie da się go przesunąć. */
  cellar: { name: "Piwniczka", icon: "🧊", slots: 12, size: 0.8 },
  /** Regał: sam nic nie mieści, ale na każdej półce stoi skrzynia. Zasady są w `shelving.ts`. */
  shelves: { name: "Regał na skrzynie", icon: "🏬", slots: 0, size: 0.7, box: [1.52, 0.86] },
  wideShelves: { name: "Szeroki regał na skrzynie", icon: "🏢", slots: 0, size: 1.5, box: [2.9, 0.86] },
  /** Wspólne pojemniki: biorą z nich i odkładają do nich pracownicy. */
  woodshed: { name: "Składzik", icon: "🏚️", slots: 24, size: 1, box: [2, 1.48] },
  /** To, co miał przy sobie poprzedni rozbitek. */
  bundle: { name: "Rzeczy rozbitka", icon: "🧸", slots: 40, size: 0.45 },
  /** Plecaki położone na ziemi, z całą zawartością. Nigdy nie znikają same. */
  sack: pack("sack", 0.35), palmBasket: pack("palmBasket", 0.35), backpack: pack("backpack", 0.35), bigSack: pack("bigSack", 0.35), hidePack: pack("hidePack", 0.4), diveBag: pack("diveBag", 0.35),
  oldChest: { name: "Stara skrzynia", icon: "🗄️", slots: 16, size: 0.6, box: [1.14, 0.76] },
  suitcase: { name: "Walizka", icon: "🛅", slots: 6, size: 0.4, box: [0.8, 0.56] },
  shipBox: { name: "Skrzynia ładunkowa", icon: "🚢", slots: 14, size: 0.55, box: [1.04, 0.86] },
  crate: { name: "Skrzynka wojskowa", icon: "📮", slots: 10, size: 0.5, box: [1, 0.7] },
  strongbox: { name: "Skrzynia kapitana", icon: "⚱️", slots: 20, size: 0.7, box: [1.3, 0.86] },
  toolbox: { name: "Skrzynka na narzędzia", icon: "🗃️", slots: 6, size: 0.4, box: [0.82, 0.48] },
  firstAidBox: { name: "Apteczka", icon: "🚑", slots: 4, size: 0.35, box: [0.64, 0.48] },
  /** Beczka z wraku. Płynu nie da się zabrać luzem: przelewa się go do naczyń albo niesie całą beczkę. */
  oldBarrel: { name: "Beczka z wraku", icon: "🛢️", slots: 1, holds: { water: 20, dirtyWater: 20 }, size: 0.45, box: [0.82, 0.82] },
  /** Stalowa kratownica z wraku. Nie da się jej nosić, tylko pchać i holować. */
};
/** Co zostaje ze znalezionej skrzyni po rozebraniu. */
export const boxParts: Record<FoundBox, Partial<Record<ItemId, number>>> = {
  oldChest: { plank: 2 }, shipBox: { plank: 2, nails: 2 }, crate: { plank: 1, nails: 2 }, strongbox: { plank: 2, metal: 1 }, suitcase: { canvas: 1 }, toolbox: { scrap: 1 }, firstAidBox: { scrap: 1 }, oldBarrel: { plank: 2, scrap: 1 },
};
export const isFound = (kind: StoreKind): kind is FoundBox => ["oldChest", "suitcase", "shipBox", "crate", "strongbox", "toolbox", "firstAidBox", "oldBarrel"].includes(kind);
const packKinds: readonly string[] = ["sack", "palmBasket", "backpack", "bigSack", "hidePack", "diveBag"];
export const isPack = (kind: StoreKind | ItemId): kind is PackKind => packKinds.includes(kind);
export const isBed = (kind: StoreKind) => kind === "bunk" || kind === "cot";
/** Tyle miejsc daje jedna skrzynia na tratwie. */
export const RAFT_CHEST = 12;
/** A tyle duża skrzynia na tratwie z modułów, tak jak wzmocniona. */
export const BIG_CHEST = 28;
