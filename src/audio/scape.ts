import type { CreatureId } from "../game/data/creatures";
import { isWet, type WeatherId } from "../game/data/weather";
import { windAt } from "../world/wind";
import { ambience, CICADAS, FOWL, GAPS, jobCue, NUT_CRACK, nextVoice, voiceOf, type Scene, type ShotId, type Surface } from "./mix";
import { createPod, POD } from "./pod";
import type { Sound } from "./sound";

interface Point { x: number; z: number }
export interface Moment {
  dt: number;
  player: Point;
  /** Kierunek „w prawo” na ekranie: z której strony coś słychać. */
  right: Point;
  /** Metry przebyte w tej klatce po ziemi. */
  moved: number;
  running: boolean;
  sneaking: boolean;
  /** Postać jest w powietrzu. */
  leaping: boolean;
  swimming: boolean;
  diving: boolean;
  /** Jasność błyskawicy w tej chwili. */
  flash: number;
  weather: WeatherId;
  /** Praca, którą widać: narzędzie, sekundy od początku i czas jednego ruchu. */
  work: { job: string | null; time: number; beat: number } | null;
  surface(): Surface;
  scene(): Scene;
}
/** Jak daleko niesie się dźwięk, w metrach. */
const EARSHOT = 32, STRIDE = { walk: 1.05, run: 1.5 };

/** Łączy to, co dzieje się na mapie, z dźwiękami: kroki, tło, pracę, zwierzęta i grzmoty. Ten sam dla zwykłej gry i wspólnej wyspy. */
const isMeal = ({ id }: { id: ShotId }) => id === "eat" || id === "drink" || id === "gulp";

export function createScape(sound: Sound) {
  let gone = 0, look = 0, strokes = 0, task = 0, /** Posiłek już zabrzmiał przy pierwszym kęsie, więc nie powtarza się, gdy rzecz znika z plecaka. */ fed = false, flashed = false, lush = false, dark = false, wild = false, singing = false, song = 5, buzz = 0, wet: boolean | null = null, under = false, /** Ile sekund temu postać była w powietrzu. */ landed = 9, levels: ReturnType<typeof ambience> | null = null, here: Moment | null = null;
  let /** Sekundy, przez które nie odezwie się żaden rzadki ptak. */ rest = 60, hush = 6 + Math.random() * 8, spoke: ShotId | null = null;
  const within = ([least, most]: readonly [number, number]) => least + Math.random() * (most - least);
  const moods = new WeakMap<object, boolean>(), pod = createPod();
  /** Sekundy do następnego piania i gdakania. */
  let crow = 3, cluck = 15;
  const from = (at: Point, reach = EARSHOT) => {
    if (!here) return { gain: 1, pan: 0 };
    const x = at.x - here.player.x, z = at.z - here.player.z, away = Math.hypot(x, z);
    return { gain: Math.max(0, 1 - away / reach) ** 1.5, pan: away < 1 ? 0 : (x * here.right.x + z * here.right.z) / away * Math.min(1, away / 8) };
  };
  return {
    play(cue: Parameters<Sound["play"]>[0]) {
      if (isMeal(cue) && fed) { fed = false; return; }
      sound.play(cue);
    },
    /** Dźwięk z miejsca na mapie. */
    at: (at: Point, cue: Parameters<Sound["play"]>[0], reach?: number, skip?: number) => sound.play(cue, { ...from(at, reach), ...(skip && { skip }) }),
    frame(now: Moment) {
      here = now;
      look -= now.dt;
      if (look <= 0 || !levels) {
        look = 0.4;
        const clock = performance.now() / 1000, scene = { ...now.scene(), gust: windAt(clock, 0).gust, buzz };
        ({ lush, dark } = scene);
        // Dżunglę słychać tylko na lądzie i przy znośnej pogodzie.
        wild = scene.place === "land" && scene.shore > 0 && !scene.indoors && !isWet(scene.weather);
        levels = ambience(scene);
        sound.ambient(levels);
      }
      // Szum liści gra cały czas, a cykady przychodzą falami i cichną na dłużej.
      if ((song -= now.dt) < 0) { singing = !singing; song = within(singing ? CICADAS.sings : CICADAS.rests); }
      buzz = Math.max(0, Math.min(1, buzz + (singing ? now.dt : -now.dt) / CICADAS.fade));
      // Zwierzęta odzywają się na zmianę: za każdym razem inne, z innej strony i z innej odległości, a czasem drugie odpowiada.
      rest -= now.dt;
      if (wild && (hush -= now.dt) < 0) {
        hush = within(GAPS[dark ? "night" : lush ? "lush" : "open"]);
        const layer = nextVoice({ lush, dark }, spoke, Math.random(), rest < 0);
        if (layer) {
          const pan = Math.random() * 1.6 - 0.8, gain = within(layer.gain);
          spoke = layer.id;
          if (layer.rest) rest = layer.rest;
          sound.play({ id: layer.id, gain, rate: 0.93 + Math.random() * 0.14 }, { pan });
          if (Math.random() < (layer.answers ?? 0)) sound.play({ id: layer.id, gain: gain * 0.5, after: 2.5 + Math.random() * 2 }, { pan: -pan });
        }
      }
      landed = now.leaping ? 0 : landed + now.dt;
      const soaked = now.swimming || now.diving;
      // Skok do wody słychać głośno, a samo wejście i zanurzenie cicho.
      if (wet !== null && soaked && !wet) sound.play({ id: "splash", gain: landed < 0.4 ? 1 : 0.35 });
      else if (wet && soaked && now.diving !== under) sound.play({ id: "splash", gain: 0.3, rate: 0.85 });
      wet = soaked;
      under = now.diving;
      if (!now.leaping && !now.swimming) gone += now.moved;
      if (gone >= (now.running ? STRIDE.run : STRIDE.walk)) { gone = 0; sound.play({ id: now.surface(), gain: now.sneaking ? 0.1 : now.running ? 0.34 : 0.22 }); }
      if (now.work) {
        if (now.work.time < task) strokes = 0;
        task = now.work.time;
        const cue = jobCue(now.work.job);
        // Jedzenie i picie to jedno nagranie na cały posiłek, od razu z pierwszym kęsem.
        if (isMeal(cue)) { if (!strokes) { strokes = 1; fed = true; if (now.work.job === "crackNut") sound.play(NUT_CRACK); sound.play(cue); } }
        else {
          fed = false;
          const done = Math.floor(task / now.work.beat);
          if (done > strokes) { strokes = done; sound.play(cue); }
        }
      } else strokes = task = 0;
      // Najpierw błysk, a grzmot dochodzi chwilę później.
      if (now.flash > 0.5 && !flashed) sound.play({ id: "thunder", gain: 0.9, after: 0.7 + Math.random() * 1.6 });
      flashed = now.flash > 0;
    },
    /** Delfiny, które płyną przy powierzchni: gwiżdżą, parskają i pluskają. */
    dolphins(list: Parameters<typeof pod>[0]) {
      if (here) for (const { one, cue } of pod(list, here.dt, here.diving)) sound.play(cue, from(one, POD.reach));
    },
    /** Koguty i kury w pobliżu. `since` to minuty gry od świtu, a `dark` to noc. Po pianiu da się koguta znaleźć. */
    fowl(list: readonly (Point & { spawn: { kind: CreatureId }; mood: string; hidden?: boolean })[], since: number, night: boolean) {
      if (!here) return;
      const nearest = (kind: CreatureId) => { let best: Point | null = null, closest = Infinity; for (const one of list) { if (one.spawn.kind !== kind || one.mood === "dead" || one.hidden) continue; const away = Math.hypot(one.x - here!.player.x, one.z - here!.player.z); if (away < closest) { closest = away; best = one; } } return best && { at: best, away: closest }; };
      const dawn = !night && since < FOWL.morning, { rooster, hen } = FOWL;
      // O świcie kogut odzywa się od razu, a nie dopiero po dziennej przerwie.
      if (dawn) crow = Math.min(crow, rooster.dawn[1]);
      crow -= here.dt;
      cluck -= here.dt;
      if (crow < 0) {
        const one = night ? null : nearest("rooster");
        if (one && one.away < rooster.reach) {
          const { pan } = from(one.at, rooster.reach);
          sound.play({ id: "rooster", gain: Math.max(rooster.least, rooster.gain * (1 - one.away / rooster.reach)) }, { pan });
          crow = within(dawn ? rooster.dawn : rooster.day);
        } else crow = 5;
      }
      if (cluck < 0) {
        const one = night ? null : nearest("hen");
        if (one && one.away < hen.reach) { sound.play({ id: "hen", gain: hen.gain }, from(one.at, hen.reach)); cluck = within(hen.every); } else cluck = 4;
      }
    },
    /** Zwierzę warczy raz, gdy zauważy gracza. */
    beasts(list: readonly (Point & { spawn: { kind: CreatureId }; mood: string })[]) {
      for (const one of list) {
        const angry = one.mood === "alert" || one.mood === "chase" || one.mood === "lunge", voice = angry && !moods.get(one) ? voiceOf(one.spawn.kind) : null;
        moods.set(one, angry);
        if (voice) sound.play(voice, from(one));
      }
    },
  };
}
export type Scape = ReturnType<typeof createScape>;
