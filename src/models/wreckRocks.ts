import type { BufferGeometry } from "three";
import { merge } from "./mesh";
import { meshy } from "./meshy";
import { createMast } from "./sea";

// Skały, na których tkwią urwane kawałki zatopionych wraków. Zero to poziom morza.

const crag = () => [
  meshy("rockA", { at: [0, -3.6, 0], scale: [6.4, 9, 6] }),
  meshy("rockB", { at: [1.9, -2.6, 1.4], rotate: [0, 1.9, 0.12], scale: [3.6, 5.6, 3.4] }),
  meshy("rockRound", { at: [-2.1, -1.9, -1.2], rotate: [0, 0.7, -0.1], scale: [3.4, 3.6, 3] }),
  meshy("rockRound", { at: [-0.6, -1.3, 2.4], rotate: [0, 2.8, 0], scale: [2, 2.2, 1.9] }),
];
const pieces = {
  tail: () => [meshy("markTail", { at: [0.2, 2.2, 0], rotate: [-0.16, 0.5, 0.12], scale: 5.2 })],
  nose: () => [meshy("markNose", { at: [0, 1.25, 0], rotate: [0.22, 0.6, 0.2], scale: 8 })],
  bow: () => [meshy("markBow", { at: [0, 1.5, 0.4], rotate: [-0.42, 0.4, 0.16], scale: 6 })],
  stern: () => [meshy("markStern", { at: [0, 2, 0], rotate: [0.08, 0.3, -0.2], scale: 6.2 })],
  tower: () => [meshy("markTower", { at: [0, 1.8, 0], rotate: [0.06, 0.4, 0.16], scale: 5 })],
  mast: () => [createMast().rotateZ(0.28).translate(0.8, -2.2, 0)],
};

export const createWreckRock = (piece: keyof typeof pieces): BufferGeometry => merge([...crag(), ...pieces[piece]()]);
