// Postacie do wyboru na początku gry. Różnią się tylko wyglądem.

export const looks = {
  bearded: { name: "Kapitan", about: "Broda i lniana koszula" },
  cook: { name: "Kucharz", about: "Czerwona chustka i fartuch" },
  sailor: { name: "Żeglarz", about: "Krótkie włosy i granatowa koszulka" },
  curly: { name: "Podróżniczka", about: "Blond loki i niebieska koszula" },
  doctor: { name: "Lekarka", about: "Czarny warkocz i czerwona koszula" },
} as const;
export type LookId = keyof typeof looks;
export const lookIds = Object.keys(looks) as LookId[];
/** Zapasowe postacie: zostają w grze i w zapisach, które je mają, ale przy nowej grze nie da się ich wybrać (życzenie właściciela). */
const spare: readonly LookId[] = ["sailor", "doctor"];
export const choices = lookIds.filter((id) => !spare.includes(id));
export const isLook = (id: unknown): id is LookId => typeof id === "string" && Object.hasOwn(looks, id);
