import { archipelago, islands, zoneCenter, zones } from "../game/data/zones";
import type { GameState } from "../game/state";
import type { Point } from "../world/hex";
import type { IslandOutline } from "../world/outline";
import { islandCenters, seaCenter } from "../world/ocean";
import { art, islandStamps } from "./stamps";

const NS = "http://www.w3.org/2000/svg";
export const shape = <K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>, text = ""): SVGElementTagNameMap[K] => {
  const made = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  if (text) made.textContent = text;
  return made;
};
const known = (state: GameState, island: number) => zones.some((zone, id) => zone.island === island && state.discovered[id]);

/** Jaskinia, ruiny albo wrak na lądzie. */
export interface Landmark extends Point { zone: number; icon: string; /** Czy gracz już tam był: takie miejsce widać na mapie wyspy zawsze. */ known?: boolean }

export interface Chart {
  element: SVGSVGElement;
  /** Zaznacza miejsca nad wrakami. */
  mark(spots: readonly Point[]): void;
  /** Przesuwa strzałkę gracza i odkrywa wyspy. */
  update(state: GameState, at: { x: number; z: number; heading: number }, landmarks?: readonly Landmark[]): void;
}

/** Gładka linia przez środki odcinków. */
/** Rzeka na mapie: niebieska linia od źródła do morza. */
export const riverLine = (river: readonly Point[]) => shape("path", { d: river.map(({ x, z }, i) => `${i ? "L" : "M"}${x.toFixed(0)} ${z.toFixed(0)}`).join(""), class: "river" });
export const trace = (lines: readonly (readonly Point[])[]) => lines.map((line) => {
  const at = (i: number) => line[i % line.length]!, middle = (i: number) => `${((at(i).x + at(i + 1).x) / 2).toFixed(0)} ${((at(i).z + at(i + 1).z) / 2).toFixed(0)}`;
  return `M${middle(0)}${line.map((_, i) => `Q${at(i + 1).x.toFixed(0)} ${at(i + 1).z.toFixed(0)} ${middle(i + 1)}`).join("")}Z`;
}).join("");

/** Miejsca na dwuwierszowe nazwy: pod wyspą, nad nią albo z boku, tam, gdzie najdalej do innych lądów i nazw, i zawsze w kadrze. */
function placeNames(unit: number, size: number): Point[] {
  const taken = zones.map((_, id) => ({ ...zoneCenter(id), wide: 0 }));
  return islands.map(({ name }, island) => {
    const own = zones.flatMap((zone, id) => (zone.island === island ? [zoneCenter(id)] : [])), middle = islandCenters[island]!, half = Math.max(...name.split(" ").map((word) => word.length)) * 24 * unit;
    const top = Math.min(...own.map((o) => o.z)), bottom = Math.max(...own.map((o) => o.z)), left = Math.min(...own.map((o) => o.x)), right = Math.max(...own.map((o) => o.x));
    const fit = (x: number) => Math.min(Math.max(x, seaCenter.x - size + half), seaCenter.x + size - half);
    const options = [{ x: middle.x, z: bottom + 185 * unit }, { x: middle.x, z: top - 205 * unit }, { x: right + 120 * unit + half, z: middle.z }, { x: left - 120 * unit - half, z: middle.z }].map(({ x, z }) => ({ x: fit(x), z }));
    const room = (p: Point) => Math.min(...taken.map((o) => Math.hypot(Math.max(0, Math.abs(o.x - p.x) - half - o.wide), o.z - p.z - 38 * unit)));
    const best = options.find((p) => room(p) > 125 * unit) ?? options.reduce((a, b) => (room(b) > room(a) ? b : a));
    taken.push({ x: best.x, z: best.z + 38 * unit, wide: half });
    return best;
  });
}

/** Mapa morza. Każda wyspa to jeden ląd o prawdziwym kształcie. Nieodwiedzone są szare i mają znak zapytania, a na dużej mapie widać też nazwy. Krzyżyki to zatopione wraki. */
export function createChart(names: boolean, outlines: readonly IslandOutline[]): Chart {
  const size = archipelago.radius * (names ? 0.92 : 1), unit = archipelago.radius / 1250, svg = shape("svg", { viewBox: `${seaCenter.x - size} ${seaCenter.z - size} ${size * 2} ${size * 2}`, class: names ? "chart big" : "chart", role: "img", "aria-label": "Mapa archipelagu" });
  svg.append(shape("circle", { cx: seaCenter.x, cy: seaCenter.z, r: archipelago.radius, class: "sea" }));
  // Ozdoby na otwartym morzu dużej mapy: rogi kartki są zawsze dalej niż wyspy.
  if (names) for (const [name, dx, dz] of [["serpent", -0.66, -0.5], ["whale", 0.68, -0.44], ["ship", -0.56, 0.68], ["rose", 0.56, 0.68]] as const) {
    const wide = 190 * unit;
    svg.append(shape("image", { href: art(name), x: seaCenter.x + dx * size - wide / 2, y: seaCenter.z + dz * size - wide / 2, width: wide, height: wide }));
  }
  const spots = names ? placeNames(unit, size) : [];
  const labels = islandCenters.map((center, island) => {
    const { coast, terrains, rivers } = outlines[island]!, lands = [shape("path", { d: trace(coast), class: "coast" }), ...terrains.map(({ biome, areas }) => shape("path", { d: trace(areas), class: `terrain ${biome}` })), ...rivers.map(riverLine)];
    const spot = names ? spots[island]! : { x: center.x, z: center.z + 45 * unit };
    const label = shape("text", { x: spot.x, y: spot.z, "font-size": (names ? 76 : 150) * unit, "text-anchor": "middle" }), group = shape("g", {}), scenery = shape("g", { class: "scenery" });
    group.append(...lands, scenery, label);
    svg.append(group);
    return { group, label, scenery };
  });
  const crosses = shape("g", { class: "wreck" });
  svg.append(crosses);
  const marks = shape("g", { class: "marks" });
  svg.append(marks);
  const arrow = shape("path", { d: names ? "M0 70 L42 -48 L0 -22 L-42 -48 Z" : "M0 130 L80 -90 L0 -40 L-80 -90 Z", class: "me" });
  svg.append(arrow);
  let shown = "";
  return {
    element: svg,
    mark(spots) {
      const r = (names ? 26 : 38) * unit;
      crosses.replaceChildren(...spots.map(({ x, z }) => shape("path", { d: `M${x - r} ${z - r} L${x + r} ${z + r} M${x + r} ${z - r} L${x - r} ${z + r}` })));
    },
    update(state, at, landmarks = []) {
      // Z radia znane są wszystkie miejsca, a mapa pokazuje tylko te z odkrytych terenów.
      const seen = landmarks.filter(({ zone }) => state.discovered[zone]);
      marks.replaceChildren(...seen.map(({ x, z, icon }) => shape("text", { x, y: z, "font-size": 64 * unit, "text-anchor": "middle", "dominant-baseline": "central" }, icon)));
      const now = islands.map((_, island) => Number(known(state, island))).join("");
      if (now !== shown) labels.forEach(({ group, label, scenery }, island) => {
        group.setAttribute("class", known(state, island) ? "known" : "");
        // Duża mapa rysuje na odwiedzonej wyspie te same kawałki co mapa lądu.
        if (names && known(state, island) && !scenery.childElementCount) scenery.append(...islandStamps(outlines[island]!, 80 * unit).map(({ name, x, z, size }) => shape("image", { href: art(name), x: x - size * 0.75, y: z - size * 0.75, width: size * 1.5, height: size * 1.5 })));
        const [first, second] = islands[island]!.name.split(" "), x = label.getAttribute("x")!;
        if (names && known(state, island)) label.replaceChildren(shape("tspan", { x }, first), shape("tspan", { x, dy: "1em" }, second));
        else label.textContent = names || !known(state, island) ? "?" : "";
      });
      shown = now;
      arrow.setAttribute("transform", `translate(${at.x.toFixed(1)} ${at.z.toFixed(1)}) rotate(${((-at.heading * 180) / Math.PI).toFixed(1)}) scale(${unit})`);
    },
  };
}
