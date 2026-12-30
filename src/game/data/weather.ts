export type WeatherId = "sunny" | "cloudy" | "rain" | "downpour" | "windy" | "storm";

export interface Weather {
  name: string;
  icon: string;
  /** Tyle minut zegara trwa jeden raz, od najkrótszego do najdłuższego. */
  lasts: readonly [number, number];
  /** Co przychodzi potem, w procentach. Burza ma swój dzień, patrz `STORM` i `stormDay`. */
  then: Partial<Record<WeatherId, number>>;
  /** Jak mocno pada: 0 wcale, 1 zwykły deszcz, 2 ściana wody. */
  wet: 0 | 1 | 2;
  /** Mnożnik utraty pragnienia. Powyżej 1 działa tylko w dzień pod gołym niebem. */
  thirstMod: number;
  /** Mnożnik utraty sytości w zimnej ulewie, gdy nie ma dachu ani okrycia. */
  hungerMod?: number;
  /** Jednorazowo, gdy ta pogoda jest o świcie. */
  thirstBonus: number;
  moveDamage: number;
  /** Tyle zdrowia zabiera komuś, kto przeczekał ją pod gołym niebem. */
  soaks: number;
}

export const weathers: Record<WeatherId, Weather> = {
  sunny: { name: "Słonecznie", icon: "☀️", lasts: [240, 540], then: { cloudy: 58, windy: 22, downpour: 20 }, wet: 0, thirstMod: 1.8, thirstBonus: 0, moveDamage: 0, soaks: 0 },
  cloudy: { name: "Pochmurno", icon: "☁️", lasts: [60, 180], then: { sunny: 44, rain: 22, downpour: 22, windy: 12 }, wet: 0, thirstMod: 1, thirstBonus: 0, moveDamage: 0, soaks: 0 },
  rain: { name: "Deszcz", icon: "🌧️", lasts: [150, 360], then: { sunny: 50, cloudy: 35, downpour: 15 }, wet: 1, thirstMod: 0.5, thirstBonus: 15, moveDamage: 0, soaks: 0 },
  downpour: { name: "Tropikalna ulewa", icon: "🌦️", lasts: [50, 140], then: { sunny: 70, cloudy: 15, rain: 15 }, wet: 2, thirstMod: 0.3, hungerMod: 1.7, thirstBonus: 15, moveDamage: 0, soaks: 0 },
  windy: { name: "Silny wiatr", icon: "💨", lasts: [90, 240], then: { sunny: 60, cloudy: 30, downpour: 10 }, wet: 0, thirstMod: 1, thirstBonus: 0, moveDamage: 0, soaks: 0 },
  storm: { name: "Burza", icon: "⛈️", lasts: [150, 330], then: { sunny: 45, cloudy: 30, rain: 25 }, wet: 2, thirstMod: 0.3, hungerMod: 1.7, thirstBonus: 0, moveDamage: 5, soaks: 10 },
};
/** Czym zaczyna się dzień. */
export const mornings: Partial<Record<WeatherId, number>> = { sunny: 66, cloudy: 18, rain: 9, windy: 7 };
/** Burza zaczyna się tyle minut po świcie, a tyle wcześniej niebo zasnuwają chmury. Pierwszego dnia na wyspie długo świeci słońce. */
export const FRONT = { from: [120, 720], clouds: 90, first: 600 } as const;
/** Czy teraz pada. */
export const isWet = (weather: WeatherId): boolean => weathers[weather].wet > 0;
