import type { GameState } from "../game/state";
import { art } from "./stamps";

// Kompas na ekranie: widać go zawsze i nie zajmuje miejsca w plecaku. Północ to -z, a wschód to +x, tak samo jak w podpowiedziach i na mapie morza.

const names = ["północ", "północny wschód", "wschód", "południowy wschód", "południe", "południowy zachód", "zachód", "północny zachód"] as const;
const CIRCLE = 2 * Math.PI;
/** W którą stronę patrzy kamera, od 0 do 7, zgodnie z ruchem wskazówek od północy. Kąt kamery rośnie w lewo. */
export const facingName = (yaw: number): string => names[((Math.round((-yaw / CIRCLE) * 8) % 8) + 8) % 8]!;
/** Kąt na tarczy od północy, zgodnie z ruchem wskazówek, do miejsca oddalonego o (x, z). */
export const bearing = (x: number, z: number): number => Math.atan2(x, -z);

/** Najbliższy dom albo schronienie gracza, bo do niego zwykle się wraca. */
export function homeOf({ houses, buildings }: GameState, at: { x: number; z: number }): { x: number; z: number } | null {
  const away = (one: { x: number; z: number }) => Math.hypot(one.x - at.x, one.z - at.z);
  return [...houses.filter(({ built }) => built.length > 0).map(({ place }) => place), ...buildings.filter(({ id }) => id === "shelter")].sort((a, b) => away(a) - away(b))[0] ?? null;
}

/** Znacznik wroga: czerwone kółko z czaszką, zawsze prosto. */
const SKULL = `<circle r="7.5" fill="#c23a1e" stroke="#fff3d6" stroke-width="1.4"/><path d="M0-4.6a4.3 4 0 0 0-4.3 4c0 1.4.7 2.4 1.7 3v1.8h5.2v-1.8c1-.6 1.7-1.6 1.7-3a4.3 4 0 0 0-4.3-4Z" fill="#fff3d6"/><circle cx="-1.8" cy="-.6" r="1.2" fill="#2a170c"/><circle cx="1.8" cy="-.6" r="1.2" fill="#2a170c"/>`;
const degrees = (angle: number) => ((angle * 180) / Math.PI).toFixed(1);
export function createCompass(element: HTMLElement) {
  element.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="#f3e3b8"/><image href="${art("ring")}" x="0" y="0" width="100" height="100"/>
<g class="rose"><image href="${art("rose")}" x="28" y="28" width="44" height="44"/>
<g font-size="15" text-anchor="middle" fill="#2a170c"><text x="50" y="27" fill="#a62c12" font-size="18">N</text><text x="50" y="27" transform="rotate(90 50 50)">E</text><text x="50" y="27" transform="rotate(180 50 50)">S</text><text x="50" y="27" transform="rotate(270 50 50)">W</text></g>
<g class="home"><path d="M50 0 59 10 55 10 55 16 45 16 45 10 41 10Z" fill="#ffc850" stroke="#2a170c" stroke-width="1.5"/></g><g class="foes"></g></g><path d="M50 13 45 2 55 2Z" fill="#c23a1e" stroke="#2a170c" stroke-width="1.5"/></svg><b></b>`;
  const rose = element.querySelector<SVGGElement>(".rose")!, home = element.querySelector<SVGGElement>(".home")!, foes = element.querySelector<SVGGElement>(".foes")!, text = element.querySelector("b")!;
  let shown = "", last = "";
  return {
    /** Tarcza obraca się tak, że na górze jest to, na co patrzy gracz. `enemies` to napastnicy, których trzeba znaleźć. */
    update(state: GameState, yaw: number, at: { x: number; z: number }, enemies: readonly { x: number; z: number }[] = []) {
      if (element.hidden) { element.hidden = false; document.body.classList.add("compass"); }
      const camp = homeOf(state, at), near = camp && Math.hypot(camp.x - at.x, camp.z - at.z) > 12 ? camp : null;
      // Dalsi pod spodem, żeby najbliższy był widoczny w całości.
      const marks = enemies.map((one) => ({ angle: Math.round((bearing(one.x - at.x, one.z - at.z) * 180) / Math.PI), far: Math.hypot(one.x - at.x, one.z - at.z) })).sort((a, b) => b.far - a.far);
      const next = `${degrees(yaw)}|${near ? degrees(bearing(near.x - at.x, near.z - at.z)) : ""}|${marks.map(({ angle }) => angle).join(",")}`;
      if (next === last) return;
      last = next;
      rose.setAttribute("transform", `rotate(${degrees(yaw)} 50 50)`);
      home.style.display = near ? "" : "none";
      if (near) home.setAttribute("transform", `rotate(${degrees(bearing(near.x - at.x, near.z - at.z))} 50 50)`);
      foes.innerHTML = marks.map(({ angle }, i) => `<g class="foe" transform="rotate(${angle} 50 50) translate(50 8) rotate(${-(angle + (yaw * 180) / Math.PI)}) scale(${i === marks.length - 1 ? 1.2 : 0.9})">${SKULL}</g>`).join("");
      const name = facingName(yaw);
      if (name !== shown) { shown = name; text.textContent = name; element.setAttribute("aria-label", `Kompas: patrzysz na ${name}`); }
    },
  };
}
