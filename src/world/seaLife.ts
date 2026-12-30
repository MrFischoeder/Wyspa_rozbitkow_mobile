import { creatures, type CreatureId } from "../game/data/creatures";
import { createRng } from "../game/rng";
import { wake, type Animal } from "./creatures";
import type { Point } from "./hex";
import { DIVE_RADIUS, type Underwater } from "./underwater";

// Rekiny przy pływających wpław, delfiny przy tratwie i niegroźne stworzenia pod wodą. Bez Three.js.

/**
 * Sekundy i metry. Rekina widać z daleka: przypływa z `far` metrów, krąży coraz bliżej i dopiero po `patience` atakuje, więc jest czas, żeby zawrócić.
 * Czasem kręci się też przy brzegu, pomoście albo tratwie (`lurk` to szansa na pół minuty), i widać go z góry, zanim ktoś wejdzie do wody.
 */
/** `wary`: tyle sekund odpływa trafiony, zanim wróci. `after`: tyle spokoju po upolowanym. */
export const HUNT = { wary: 7, after: 240, deep: -14, soak: 8, patience: 16, far: 46, circle: 12, back: 26, bite: 1.9, leave: -7, lurk: 0.3, lurks: 45, coast: 14 };
/** `shore` i `out`: stado widać też z plaży, gdy przepływa w tej odległości od gracza. */
const DOLPHINS = { every: 45, stay: 26, speed: 2, shore: 50, out: 38, pace: 4.5 };

export interface AtSea {
  player: Point;
  swimming: boolean;
  /** Tratwa pod graczem. */
  ship: { heading: number; speed: number } | null;
  shoreAt(x: number, z: number): number;
  waveAt(x: number, z: number): number;
}

export interface SeaLife {
  near(): readonly Animal[];
  /** Prawda, gdy rekin właśnie ugryzł. */
  update(dt: number, sea: AtSea): boolean;
  /** Trafiony harpunem rekin odpływa na dłużej. */
  repel(): void;
  /** Rany krążącego rekina, a `strike` je zmienia: dostaje nowe po trafieniu i odskakuje, a zabity znika. */
  wounds(): number;
  strike(hurt: number): void;
  slay(): void;
  /** Czy rekin krąży albo atakuje. */
  threatened(): boolean;
  /** Czy rekin kręci się w pobliżu, choć nikt nie pływa. */
  lurks(): boolean;
}

const born = (kind: CreatureId, id: number, p: Point): Animal => ({ ...wake({ id, kind, x: p.x, z: p.z }), y: -1 });

export function createSeaLife(seed: number): SeaLife {
  const rng = createRng(seed + 120_011);
  let shark: Animal | null = null, soaked = 0, angle = 0, idle = 0, wounds = 0, calm = 0, home: Point = { x: 0, z: 0 }, phase: "lurk" | "circle" | "charge" | "away" = "circle", time = 0;
  let pod: Animal[] = [], since = 25, side = 1, passing: (Point & { heading: number }) | null = null;
  const near = () => (shark ? [shark, ...pod] : pod);
  const moveTo = (one: Animal, to: Point, speed: number, dt: number) => {
    const dx = to.x - one.x, dz = to.z - one.z, away = Math.hypot(dx, dz), step = Math.min(away, speed * dt);
    if (away < 0.01) return;
    one.x += (dx / away) * step;
    one.z += (dz / away) * step;
    const turn = Math.atan2(dx, dz) - one.heading;
    one.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 5);
    one.speed = step / dt;
  };
  /** Miejsce w głębokiej wodzie wokół gracza. */
  const deepSpot = (player: Point, away: number, shoreAt: AtSea["shoreAt"], deep: number = HUNT.deep): Point | null => {
    for (let i = 0, from = rng() * Math.PI * 2; i < 12; i++) { const a = from + i * 0.524, p = { x: player.x + Math.sin(a) * away, z: player.z + Math.cos(a) * away }; if (shoreAt(p.x, p.z) < deep) return p; }
    return null;
  };
  const hunt = (dt: number, { player, swimming, ship, shoreAt, waveAt }: AtSea): boolean => {
    const shore = shoreAt(player.x, player.z), deep = swimming && shore < HUNT.deep;
    soaked = deep ? soaked + dt : 0;
    calm = Math.max(0, calm - dt);
    if (!shark) {
      if (calm > 0) return false;
      wounds = 0;
      idle += dt;
      const lurks = !swimming && (ship || shore < HUNT.coast) && idle > 30;
      if (soaked < HUNT.soak && !lurks) return false;
      if (lurks) { idle = 0; if (rng() > HUNT.lurk) return false; }
      const spot = deepSpot(player, lurks ? 24 : HUNT.far, shoreAt);
      if (!spot) return false;
      angle = Math.atan2(spot.x - player.x, spot.z - player.z);
      shark = born("reefShark", 0, spot);
      home = spot;
      phase = lurks ? "lurk" : "circle";
      time = 0;
    }
    time += dt;
    let bitten = false;
    const speed = creatures.reefShark.threat!.chase, gap = Math.hypot(shark.x - player.x, shark.z - player.z);
    if (phase === "lurk" && deep) { phase = "circle"; time = 0; angle = Math.atan2(shark.x - player.x, shark.z - player.z); }
    // Na płyciznę i pod tratwę rekin nie podpływa.
    if (phase !== "lurk" && (!swimming || shore > HUNT.leave)) { if (phase !== "away") { phase = "away"; time = 0; } if (time > 8) { shark = null; idle = 0; return false; } }
    if (phase === "lurk") {
      // Krąży leniwie w jednym miejscu, tuż pod powierzchnią.
      angle += dt * 0.32;
      const to = { x: home.x + Math.sin(angle) * 7, z: home.z + Math.cos(angle) * 7 };
      if (shoreAt(to.x, to.z) < -8) moveTo(shark, to, creatures.reefShark.pace * 1.3, dt);
      if (time > HUNT.lurks || gap > 80) phase = "away", time = 0;
    } else if (phase === "circle") {
      const r = Math.max(HUNT.circle, HUNT.far - ((HUNT.far - HUNT.circle) * time) / (HUNT.patience * 0.6));
      angle += (dt * speed * 0.7) / Math.max(r, HUNT.circle);
      moveTo(shark, { x: player.x + Math.sin(angle) * Math.min(r, gap + 1), z: player.z + Math.cos(angle) * Math.min(r, gap + 1) }, speed, dt);
      if (time > HUNT.patience && gap < HUNT.circle * 1.6) { phase = "charge"; time = 0; }
    } else if (phase === "charge") {
      moveTo(shark, player, speed, dt);
      if (Math.hypot(shark.x - player.x, shark.z - player.z) < HUNT.bite) { bitten = true; phase = "away"; time = 0; }
    } else {
      moveTo(shark, { x: shark.x + ((shark.x - player.x) / (gap || 1)) * 5, z: shark.z + ((shark.z - player.z) / (gap || 1)) * 5 }, speed * (gap < 34 ? 1 : 0.15), dt);
      if (time > HUNT.back) { phase = "circle"; time = 0; angle = Math.atan2(shark.x - player.x, shark.z - player.z); }
    }
    shark.mood = phase === "charge" ? "chase" : "calm";
    // Z wody wystaje sama płetwa, a resztę widać przez wodę. Po ugryzieniu rekin schodzi głębiej.
    const level = waveAt(shark.x, shark.z) - (phase === "away" ? 2.4 : phase === "lurk" ? 0.9 : phase === "charge" ? 0.35 : 0.65);
    shark.y = shark.y! + (level - shark.y!) * Math.min(1, dt * 2.5);
    return bitten;
  };
  const play = (dt: number, { player, ship, shoreAt, waveAt }: AtSea) => {
    since += dt;
    if (pod.length === 0) {
      const shore = shoreAt(player.x, player.z), beside = ship !== null && ship.speed >= DOLPHINS.speed && shore < -50;
      if (since < DOLPHINS.every || (!beside && shore > DOLPHINS.shore)) return;
      since = 0;
      if (!beside) {
        // Przepływają wzdłuż brzegu, w głębokiej wodzie przed graczem.
        const spot = deepSpot(player, DOLPHINS.out, shoreAt, -24);
        if (!spot) return;
        const out = Math.atan2(shoreAt(spot.x - 6, spot.z) - shoreAt(spot.x + 6, spot.z), shoreAt(spot.x, spot.z - 6) - shoreAt(spot.x, spot.z + 6)), way = rng() < 0.5 ? 1 : -1;
        const starts = [way, -way].map((sign) => { const heading = out + sign * (Math.PI / 2); return { x: spot.x - Math.sin(heading) * 45, z: spot.z - Math.cos(heading) * 45, heading }; });
        passing = starts.find(({ x, z }) => shoreAt(x, z) < -20) ?? null;
        if (!passing) return;
        // Odpływają zawsze w stronę otwartego morza.
        side = Math.sin(out - passing.heading) > 0 ? 1 : -1;
        pod = [0, 1, 2].map((i) => born("dolphin", 1 + i, { x: passing!.x - Math.sin(passing!.heading) * i * 3, z: passing!.z - Math.cos(passing!.heading) * i * 3 }));
        return;
      }
      passing = null;
      side = rng() < 0.5 ? -1 : 1;
      const back = ship.heading + Math.PI;
      pod = [0, 1, 2].map((i) => born("dolphin", 1 + i, { x: player.x + Math.sin(back) * (22 + i * 3), z: player.z + Math.cos(back) * (22 + i * 3) }));
    }
    if (passing) {
      // Przed płycizną stado skręca w otwarte morze.
      const ahead = { x: passing.x + Math.sin(passing.heading) * 22, z: passing.z + Math.cos(passing.heading) * 22 };
      if (shoreAt(ahead.x, ahead.z) > -26) { const turn = Math.atan2(shoreAt(passing.x - 6, passing.z) - shoreAt(passing.x + 6, passing.z), shoreAt(passing.x, passing.z - 6) - shoreAt(passing.x, passing.z + 6)) - passing.heading; passing.heading += Math.sign(Math.atan2(Math.sin(turn), Math.cos(turn))) * dt * 1.2; }
      passing.x += Math.sin(passing.heading) * DOLPHINS.pace * dt;
      passing.z += Math.cos(passing.heading) * DOLPHINS.pace * dt;
    }
    const lead = passing ?? player, pace = passing ? DOLPHINS.pace : ship?.speed ?? 0, leaving = (!ship && !passing) || since > DOLPHINS.stay, heading = passing?.heading ?? ship?.heading ?? pod[0]!.heading;
    for (const [i, one] of pod.entries()) {
      // Płyną obok burty, a na koniec skręcają w morze.
      const along = 15 - i * 3.4, aside = side * (3.2 + (i % 2) * 1.6) * (leaving ? 6 : 1), cos = Math.cos(heading), sin = Math.sin(heading);
      moveTo(one, { x: lead.x + sin * along + cos * aside, z: lead.z + cos * along - sin * aside }, (pace || 3) + 3.5, dt);
      if (pace > 1 && !leaving) one.heading += Math.atan2(Math.sin(heading - one.heading), Math.cos(heading - one.heading)) * Math.min(1, dt * 4);
      // Skok: przód w górę przy wyjściu z wody i w dół przy powrocie.
      const beat = (since * 0.42 + i * 0.31) % 1, leap = beat < 0.45 ? Math.sin((beat / 0.45) * Math.PI) : 0;
      one.y = waveAt(one.x, one.z) - 0.45 + leap * 2.1;
      one.pitch = beat < 0.45 ? Math.cos((beat / 0.45) * Math.PI) * 0.8 : 0;
    }
    if (since > DOLPHINS.stay + 7) { pod = []; passing = null; }
  };
  return {
    near,
    update(dt, sea) {
      let bitten = false;
      for (let left = dt; left > 0; left -= 0.1) {
        const step = Math.min(left, 0.1);
        bitten = hunt(step, sea) || bitten;
        play(step, sea);
      }
      return bitten;
    },
    repel() { phase = "away"; time = -HUNT.back; },
    wounds: () => wounds,
    strike(hurt) { wounds = hurt; phase = "away"; time = HUNT.back - HUNT.wary; },
    slay() { shark = null; idle = 0; calm = HUNT.after; },
    threatened: () => shark !== null && (phase === "circle" || phase === "charge"),
    lurks: () => shark !== null && phase === "lurk",
  };
}

/** Manty i żółwie morskie, które spokojnie krążą wokół wraku. Zwraca je w chwili `time`. */
export function visitorsOf(sea: Pick<Underwater, "seed" | "wreck" | "center" | "depth" | "heightAt">): (time: number) => readonly Animal[] {
  const rng = createRng(sea.seed * 7 + sea.wreck * 977 + 31), { center, depth } = sea;
  const paths = (["manta", "seaTurtle", "seaTurtle", ...(depth > 10 ? (["manta"] as const) : [])] as const).map((kind, i) => {
    const r = (kind === "manta" ? 0.62 : 0.45) * DIVE_RADIUS + rng() * 7;
    return { one: born(kind, i, center), r, turn: rng() * 6.28, way: rng() < 0.5 ? -1 : 1, y: -Math.min(depth - 3, 2.5 + rng() * (depth - 5)), pace: creatures[kind].pace / r };
  });
  return (time) => paths.map(({ one, r, turn, way, y, pace }) => {
    const a = turn + time * pace * way;
    one.x = center.x + Math.sin(a) * r;
    one.z = center.z + Math.cos(a) * r;
    one.y = Math.max(sea.heightAt(one.x, one.z) + 1.2, y + Math.sin(time * 0.3 + turn) * 0.8);
    one.heading = a + (way * Math.PI) / 2;
    return one;
  });
}
