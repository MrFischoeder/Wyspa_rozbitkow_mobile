import { WELL } from "../game/data/crops";
import type { Point } from "../world/hex";
import { houseCost, houseNearby, missingPieces, nextPieces } from "../game/house";
import { ownedNow } from "../game/crafting";
import { items } from "../game/data/items";
import { razer } from "../game/effects";
import { ladderAt } from "../game/joining";
import { needsList, type Needs } from "../game/parts";
import { houseMaterials, levelNames, materialOf, piecesOf, pieceType, type HouseMaterial, type Level, cellCenter, fromPlan, ways } from "../game/plan";
import { hutBills, hutMaterials } from "../game/raising";
import type { GameState, House } from "../game/state";
import type { Rejection } from "../game/turn";
import type { ShoreProblem } from "../world/shore";
import type { SiteProblem } from "../world/home";
import { need, reason } from "./chips";
import { duration } from "./hud";

// Domy na ekranie: co proponuje duży przycisk i co widać w księdze. To samo w zwykłej grze i na wspólnej wyspie.

export type SpotProblem = SiteProblem | ShoreProblem | "salty" | "nearWell" | "apart";
/** Dlaczego nie da się tu czegoś postawić. */
export const siteProblems: Record<SpotProblem, string> = { thing: "Coś tu leży albo rośnie. Zbierz to albo przejdź dalej.", indoors: "Tu się nie zmieści. Ustaw to na wolnej podłodze.", doorway: "Za blisko drzwi.", salty: "Za blisko morza, woda byłaby słona. Odejdź w głąb wyspy.", nearWell: `Za blisko innej studni. Studnie muszą dzielić co najmniej ${WELL.apart} m.`, apart: "Za daleko od rzeczy albo stanowiska, których do tego potrzebujesz.", farFromSea: "Za daleko od wody.", deep: "Za głęboko.", steep: "Za stromo.", water: "Za blisko wody.", edge: "Za blisko skraju mapy.", tree: "Drzewo przeszkadza. Zetnij je albo przejdź dalej.", rock: "Skała przeszkadza.", building: "Coś już tu stoi." };
/** Następne części domu, przy którym stoi gracz. Null, gdy nie ma czego albo z czego budować. */
export function houseOffer(state: GameState): { index: number; house: House; effort: number; detail: string } | null {
  const index = houseNearby(state), house = state.houses[index], pieces = house ? nextPieces(state, house) : [];
  if (!house || !pieces.length) return null;
  const { work: effort } = houseCost(house, pieces), { name } = pieceType(pieces[0]!.kind, materialOf(house.plan));
  return { index, house, effort, detail: `${name}${pieces.length > 1 ? ` i ${pieces.length - 1} dalej` : ""} · ${duration(effort)}` };
}
export const wants = (needs: Needs) => `Potrzeba: ${needsList(needs).map(([id, count]) => `${items[id].icon} ${items[id].name.toLowerCase()} ${count}`).join(", ")}.`;
/** Czego brakuje do dokończenia domu obok. */
export function houseLack(state: GameState): string | null {
  const house = state.houses[houseNearby(state)], left = house ? missingPieces(house) : [];
  return !house || left.length === 0 || nextPieces(state, house).length ? null : `🏠 Duża chata ${house.built.length}/${house.built.length + left.length}. ${wants(houseCost(house, left).needs)}`;
}
/** Drabina przy graczu w gotowym domu, napis na przycisku i miejsce, w którym się na niej stoi. */
export function ladderOffer(state: GameState): { level: Level; away: number; verb: string; detail: string; stand: Point; face: number } | null {
  const { position } = state, found = position ? state.houses.flatMap((house) => { const ladder = ladderAt(house, position); return ladder ? [{ house, ladder }] : []; })[0] : undefined;
  if (!found) return null;
  const { house, ladder } = found, o = cellCenter(ladder.cell), [dx, dz] = ways[ladder.way]!, out = (far: number) => fromPlan(house.place, { x: o.x + dx * far, z: o.z + dz * far });
  // Drabina stoi przy ścianie: metr i dwadzieścia od środka pokoju.
  const stand = out(0.86), rungs = out(1.2);
  return { level: ladder.level, away: ladder.away, verb: ladder.up ? "Wejdź" : "Zejdź", detail: `Na ${levelNames[ladder.level].toLowerCase()}`, stand, face: Math.atan2(rungs.x - stand.x, rungs.z - stand.z) };
}

export interface HouseRows {
  /** Chatka w księdze receptur: z czego ją postawić, a przy stojącej jej stan i rozbiórka. */
  book(state: GameState): Node[];
}
export function createHouseRows({ button, careful, row, problem, place, demolish }: {
  button(key: string, label: string, run: () => void, problem?: Rejection | null): HTMLElement;
  /** Przycisk, który czeka na drugie dotknięcie. */
  careful(key: string, label: string, question: string, run: () => void): HTMLElement;
  row(icon: string, title: string, text: string, needs: Node[], side: Node[], note?: string): Node;
  /** Dlaczego nie da się tu teraz postawić chatki z tego materiału. */
  problem(state: GameState, material: HouseMaterial): Rejection | null;
  /** Wybór miejsca na chatkę. */
  place(material: HouseMaterial): void;
  demolish(): void;
}): HouseRows {
  return {
    book(s) {
      const house = s.houses[houseNearby(s)], all = house ? piecesOf(house.plan).length : 0;
      return [
        ...(house ? [row("🏠", `Twoja duża chata ${house.built.length}/${all}`, house.built.length < all ? "Stań obok i naprawiaj dużym przyciskiem." : "Stoi cała. Rozbierzesz ją z młotkiem albo łomem w ręce, a materiały wrócą.", [], razer(s) ? [careful("raze-house", "Rozbierz", "Na pewno?", demolish)] : [])] : []),
        ...hutMaterials.map((material) => {
          const { name, needs } = hutBills[material], no = problem(s, material);
          return row(houseMaterials[material].icon, name, houseMaterials[material].about, [...needsList(needs).map(([id, count]) => need(id, ownedNow(s, id), count)), need("hammer", ownedNow(s, "hammer"), 1)], [button(`hut-${material}`, "Postaw", () => place(material), no)], no && no !== "missingMaterials" && no !== "needsHammer" ? reason(no) : undefined);
        }),
      ];
    },
  };
}
