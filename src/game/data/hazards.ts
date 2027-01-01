/** Rzeczy, na które lepiej nie nadepnąć. Każda rani tylko raz, a potem znika z mapy. */
export type HazardKind = "spider" | "dartTrap" | "brokenFloor" | "mine" | "vent"
  // Tylko pod wodą. Pływają, więc trzeba je omijać.
  | "jellyfish" | "shark" | "barracuda" | "moray";

export interface Hazard {
  name: string;
  icon: string;
  /** Co się stało, gdy gracz na to nadepnął. */
  message: string;
  minDamage: number;
  maxDamage: number;
}

/** Ławica w rzece (`world/piranhas.ts`) to nie rzecz na mapie: gryzie, dopóki stoisz w wodzie obok niej. */
export const PIRANHA = { name: "piranie", icon: "🐟", message: "Piranie szarpią cię za nogi! Wyjdź z wody.", minDamage: 2, maxDamage: 4 };

export const hazards: Record<HazardKind, Hazard> = {
  spider: { name: "jadowity pająk", icon: "🕷️", message: "Ukąsił cię pająk!", minDamage: 6, maxDamage: 14 },
  dartTrap: { name: "pułapka z zatrutymi strzałkami", icon: "🏹", message: "Pułapka! Trafiły cię strzałki.", minDamage: 10, maxDamage: 20 },
  brokenFloor: { name: "zapadnięta podłoga", icon: "🕳️", message: "Podłoga się pod tobą załamała!", minDamage: 8, maxDamage: 18 },
  mine: { name: "stara mina", icon: "💥", message: "Stara mina!", minDamage: 20, maxDamage: 32 },
  vent: { name: "gorąca szczelina", icon: "♨️", message: "Oparzyła cię gorąca para!", minDamage: 8, maxDamage: 15 },
  jellyfish: { name: "meduza", icon: "🪼", message: "Poparzyła cię meduza!", minDamage: 6, maxDamage: 12 },
  shark: { name: "rekin", icon: "🦈", message: "Ugryzł cię rekin i odpłynął!", minDamage: 11, maxDamage: 18 },
  barracuda: { name: "barakuda", icon: "🐟", message: "Barakuda chlasnęła cię zębami!", minDamage: 8, maxDamage: 14 },
  moray: { name: "murena", icon: "🐍", message: "Murena wyskoczyła z kryjówki!", minDamage: 9, maxDamage: 15 },
};
