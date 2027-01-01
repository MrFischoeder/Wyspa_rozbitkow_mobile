import { BufferAttribute, type BufferGeometry } from "three";
import type { CreatureId } from "../game/data/creatures";
import type { SeabirdKind } from "../world/seabirds";
import { boned, createBat, createBees, createBaboon, createBoarBeast, createFeralDog, createHyena, createCapybara, createCrab, createGoat, createChick, createHen, createRooster, createJaguar, createManta, createMonkey, createParrot, createReptile, createShark, createSpider, createTurtle } from "./beasts";
import { meshy } from "./meshy";
import { createPerson, type PersonLook } from "./people";
import type { RiggedKind } from "./rigs";
import { createCrawlingSnake, createHangingSnake, createSnake } from "./snakes";

// Każde stworzenie to jedna siatka zwrócona w stronę +z. Zwierzęta mają szkielet (`joint`, opis w `rigs.ts`), a węże atrybut `limb`,
// więc rusza nimi karta graficzna, a cały gatunek rysuje się za jednym razem. `glow` to świecenie w ciemności.

/** `bends` to ciało węża: pełznącego falą szeroką na `swing`, zwiniętego albo zwisającego z drzewa. */
function moving(geometry: BufferGeometry, bends: "crawl" | "coil" | "hang", swing = 0): BufferGeometry {
  const { count } = geometry.getAttribute("position"), limb = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) limb.set([0, 0, swing, { crawl: 2, coil: 3, hang: 4 }[bends]], i * 4);
  geometry.setAttribute("limb", new BufferAttribute(limb, 4));
  geometry.setAttribute("glow", new BufferAttribute(new Float32Array(count), 1));
  return geometry;
}

/** Delfin według projektu z Meshy, pyskiem w stronę +z. */
const dolphin = () => meshy("dolphinBody", { at: [0, -0.42, 0], rotate: [0, -Math.PI / 2, 0], scale: 2.2 });

/** Które stworzenia są ludźmi albo tym, co z nich zostało. Ruszają się na zgiętych łokciach i kolanach (`folkMoves.ts`). */
export const personLooks = {
  skeleton: "skeleton", zombie: "zombie", mummy: "mummy", villager: "villager", villagerWoman: "woman", villageChild: "child", worker: "worker", workerWoman: "workerWoman",
  warrior: "guard", chief: "chief", cannibal: "hunter", cannibalBrute: "brute",
} as const satisfies Partial<Record<CreatureId, PersonLook>>;
export type PersonKind = keyof typeof personLooks;
export const isPerson = (kind: CreatureId): kind is PersonKind => Object.hasOwn(personLooks, kind);

const rigged: Record<Exclude<RiggedKind, SeabirdKind>, () => BufferGeometry> = {
  wildBoar: createBoarBeast, feralDog: createFeralDog, baboon: createBaboon, hyena: createHyena, jaguar: () => createJaguar(), crocodile: () => createReptile("crocodile"), monitor: () => createReptile("monitor"), capybara: createCapybara, goat: createGoat, hen: createHen, rooster: createRooster, chick: createChick, monkey: createMonkey, bees: createBees,
  macaw: () => createParrot("macaw"), parrot: () => createParrot("parrot"), parakeet: () => createParrot("parakeet"), crab: createCrab, turtle: () => createTurtle(true), bat: createBat, giantSpider: createSpider,
  reefShark: createShark, dolphin, manta: createManta, seaTurtle: () => createTurtle(false),
};
export const creatureModels: Record<CreatureId, () => BufferGeometry> = {
  viper: () => moving(createCrawlingSnake(), "crawl", 0.2), snake: () => moving(createSnake(), "coil"), treeSnake: () => moving(createHangingSnake(), "hang"),
  ...(Object.fromEntries(Object.entries(rigged).map(([kind, make]) => [kind, () => boned(kind as RiggedKind, make())])) as typeof rigged),
  ...(Object.fromEntries(Object.entries(personLooks).map(([kind, look]) => [kind, () => createPerson(look)])) as Record<PersonKind, () => BufferGeometry>),
};
