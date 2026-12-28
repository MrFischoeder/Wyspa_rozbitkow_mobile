import { milestones, type MilestoneId } from "./data/milestones";
import { oceanGoing } from "./raftPlan";
import { provisionsNeeded } from "./sailing";
import type { GameState } from "./state";

// Cele w dzienniku: droga od pierwszego noża do domu. Wynikają ze stanu gry, więc nie ma ich w zapisie.

export interface Goal { icon: string; text: string; how: string; done: boolean }

/** Kroki milowe na głównej drodze i wskazówka do każdego. Reszta kroków jest w księdze receptur. */
const way: readonly [MilestoneId, string][] = [
  ["knife", "Zbierz patyki, kamienie i włókna. Nóż ułożysz na siatce craftingu w plecaku."],
  ["fire", "Ułóż ognisko z patyków, a potem rozpal je liściem palmowym i dwoma patykami."],
  ["axe", "Siekierą zetniesz drzewa i palmy."],
  ["hammer", "Bez młotka nie postawisz domu ani warsztatu."],
  ["camp", "Pod dachem nocne zwierzęta są mniej groźne."],
  ["workshop", "W warsztacie zrobisz kilof, łóżka i palisadę."],
  ["kiln", "Piec wypala cegły i gliniane naczynia. Włóż do niego drewno i rozpal go. Potem zbudujesz kuźnię."],
  ["forge", "Kuźnia topi złom z wraków na metal."],
];

export function goalsOf(state: GameState): Goal[] {
  const has = (id: GameState["buildings"][number]["id"]) => state.buildings.some((one) => one.id === id);
  return [
    ...way.map(([id, how]) => ({ icon: milestones[id].icon, text: milestones[id].goal, how, done: state.milestones.includes(id) })),
    { icon: "📐", text: "Postaw stół projektowy.", how: "Przy nim narysujesz dom i łódź.", done: has("drafting") },
    { icon: "🛶", text: "Zbuduj tratwę na ocean.", how: "Potrzeba mocnego pokładu, żagla, steru i kabiny. Twarde drewno i płótno są na innych wyspach, a dopłyniesz tam dłubanką.", done: state.boats.some(oceanGoing) },
    { icon: "🧺", text: "Zapakuj jedzenie na drogę.", how: "Weź to, co się nie psuje: wędzone ryby, konserwy i kokosy.", done: state.boats.some((raft) => oceanGoing(raft) && raft.food >= provisionsNeeded(state)) },
    { icon: "🏁", text: "Wróć do domu.", how: "Stań przy gotowej tratwie, otwórz „Łodzie” i dotknij „Wróć do domu”.", done: state.status === "won" },
  ];
}
/** Pierwszy cel, którego gracz jeszcze nie zrobił. */
export const nextGoal = (state: GameState): Goal | null => goalsOf(state).find(({ done }) => !done) ?? null;
