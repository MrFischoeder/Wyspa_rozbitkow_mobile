import type { CreatureId } from "../game/data/creatures";
import type { Cue } from "./mix";

// Głosy delfinów: gwizdy i terkotanie co kilka sekund, parsknięcie przy wyskoku i plusk przy powrocie do wody. Bez przeglądarki.

/** `reach`: tyle metrów niesie się po wodzie, `calls`: co ile sekund odzywa się stado, `out` i `in`: wysokość, przy której delfin wyskoczył i wpadł z powrotem. Stado skacze co chwilę, więc słychać tylko część skoków (`blow`, `plunge`). */
export const POD = { reach: 85, calls: [3, 8], out: 0.7, in: 0.1, blow: 0.25, plunge: 0.4 } as const;
interface Swimmer { x: number; z: number; y?: number; spawn: { kind: CreatureId } }

export function createPod(random: () => number = Math.random) {
  const aloft = new WeakMap<object, boolean>();
  let hush = 1;
  /** Co słychać w tej klatce i od którego delfina. Pod wodą słychać same głosy. */
  return (list: readonly Swimmer[], dt: number, under = false): { one: Swimmer; cue: Cue }[] => {
    const pod = list.filter(({ spawn }) => spawn.kind === "dolphin"), heard: { one: Swimmer; cue: Cue }[] = [];
    if (pod.length === 0) { hush = 1; return heard; }
    for (const one of pod) {
      const y = one.y ?? 0, was = aloft.get(one) ?? false, is = was ? y > POD.in : y > POD.out;
      aloft.set(one, is);
      if (is === was || under || random() > (is ? POD.blow : POD.plunge)) continue;
      heard.push({ one, cue: is ? { id: "dolphinBlow", gain: 0.4, rate: 0.95 + random() * 0.2 } : { id: "splash", gain: 0.35, rate: 1.1 + random() * 0.2 } });
    }
    if ((hush -= dt) < 0) {
      hush = POD.calls[0] + random() * (POD.calls[1] - POD.calls[0]);
      const first = Math.min(pod.length - 1, Math.floor(random() * pod.length)), one = pod[first]!;
      heard.push({ one, cue: { id: random() < 0.6 ? "dolphinWhistle" : "dolphinClicks", gain: 0.55 } });
      // Czasem drugi zaraz odpowiada.
      if (pod.length > 1 && random() < 0.4) heard.push({ one: pod[(first + 1) % pod.length]!, cue: { id: "dolphinWhistle", gain: 0.4, rate: 1.12, after: 1.1 + random() * 0.8 } });
    }
    return heard;
  };
}
