import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import manFile from "../assets/rozbitek.glb?url";
import cookFile from "../assets/kucharz.glb?url";
import womanFile from "../assets/rozbitka.glb?url";
import type { LookId } from "../game/data/looks";
import { type Body, bodyOf } from "../models/looks";

const files: Record<Body, string> = { man: manFile, woman: womanFile, cook: cookFile };

/** Model ze szkieletem dla wybranej postaci. Przy słabym zasięgu próbuje jeszcze raz. */
export const loadBody = (look: LookId) => {
  const file = files[bodyOf(look)], load = () => new GLTFLoader().loadAsync(file);
  return load().catch(load);
};

/** Pobiera wszystkie modele do pamięci przeglądarki, gdy gracz jeszcze wybiera postać. */
export const fetchBodies = () => { for (const file of Object.values(files)) void fetch(file).then((answer) => answer.blob()).catch(() => { /* Model pobierze się po wyborze. */ }); };
