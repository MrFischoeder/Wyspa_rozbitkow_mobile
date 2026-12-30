import type { CreatureId } from "./creatures";
import type { ItemId } from "./items";

/** Budowle, które chronią bazę. */
export type DefenceId = "palisade" | "gate" | "spikes" | "watchtower" | "bell" | "rattle" | "scarecrow" | "slinger";
/** Wszystko, co broni bazy. Tego nie liczy się do jej wartości. */
export const isDefenceId = (id: string) => isFence(id) || ["watchtower", "bell", "rattle", "scarecrow", "slinger"].includes(id);
/** Te stawia się odcinkami w jednej linii. */
export const fences: readonly DefenceId[] = ["palisade", "gate", "spikes"];
/** Tyle uderzeń wytrzyma odcinek i co jest potrzebne, żeby go naprawić. */
export const toughness: Partial<Record<DefenceId, { hits: number; mend: Partial<Record<ItemId, number>> }>> = {
  palisade: { hits: 10, mend: { wood: 1 } },
  gate: { hits: 8, mend: { wood: 1, twine: 1 } },
};
/** Wysiłek naprawy odcinka. */
export const MEND = 14;
export const isFence = (id: string): id is "palisade" | "gate" | "spikes" => fences.includes(id as DefenceId);

/** Najazdy kanibali. Czas w minutach gry, odległości w metrach. */
export const RAID = {
  /** Tyle odcinków muru można zaznaczyć na ziemi naraz. */
  plan: 80,
  /** Przypływają co tyle dni, pierwszy raz tego dnia. */
  every: 7,
  /** Przypływają tylko o tych godzinach. */
  hours: [10, 17],
  /** Tyle wcześniej widać łodzie, a tyle dłużej z wieży strażniczej. */
  warning: 45, lookout: 45,
  /** Tyle najwyżej są na brzegu. Dłużej czekają tylko na gracza, który uciekł daleko. */
  stays: 600,
  /** Ilu ich jest w pierwszej fali i najwyżej, i ilu przybywa z każdą następną. Najwyżej 10, bo tyle numerów ma najazd. */
  size: [2, 10], grows: 1,
  /** Gdy ubędzie taka część, reszta ucieka. Łodzie odpłynęły, więc walczą do ostatniego. */
  rout: 1,
  /** Tak blisko bazy gracz broni jej sam. */
  near: 75,
  /**
   * Tyle najwyżej niszczą w jednym najeździe (odcinki muru i grządki z uprawą): na początku, i z dwiema falami o jedno więcej.
   * Najpierw płoty, potem uprawy, a domu nie ruszają.
   */
  wreck: [2, 5],
  /**
   * Gdy gracza nie ma, po obozie idą jego śladem, od tej fali (liczonej od zera): tylu ich idzie, po tylu minutach ich słychać
   * w obozie i po tylu dochodzą. O zmroku i gdy gracz wejdzie do wody, rezygnują.
   */
  tracksFrom: 2, trackers: 2, plunder: 60, trail: 90,
  /** Rana od zaostrzonych pali. */
  spikes: 16,
  /** Ile porcji zabiera jeden napastnik. */
  grabs: 5,
  /** Co mają przy sobie pokonani. */
  gold: [6, 14], pearl: 40,
} as const;

/** Kołatki słychać z tylu metrów od bazy. */
export const RATTLE = 170;
/** Strach: z jak bliska działa, ile sekund ktoś się go boi i ile strachów robi na nim wrażenie. */
export const SCARE = { reach: 13, seconds: 5, most: 2 } as const;
/** Miotacz: ile mieści kamieni, co ile sekund rzuca, jak daleko i jak mocno trafia, i wysiłek ładowania. */
export const SLINGER = { room: 20, every: 3.2, reach: 24, near: 3, hurts: 20, work: 6 } as const;
/** Ile dokładają do obrony, gdy gracza nie ma. Więcej niż dwa razy to samo już nie pomaga. */
export const GUARD = { scarecrow: 5, slinger: 10, most: 2, spends: 4 } as const;

/** Kto przypływa: co trzeci ma maczugę i idzie na wprost, a reszta rzuca oszczepami zza osłony. */
export const raiderKind = (nth: number): Extract<CreatureId, "cannibal" | "cannibalBrute"> => (nth % 3 === 1 ? "cannibalBrute" : "cannibal");
/** Tych rzeczy nie da się unieść w biegu. */
export const tooHeavy: readonly ItemId[] = ["wood", "hardwood", "stone"];
