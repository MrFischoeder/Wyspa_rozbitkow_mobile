import type { Point } from "./hex";
import { lerp, smoothstep, type Noise2D } from "./noise";

// Rzeki: dwie na wyspę, od najwyższego miejsca do ujścia w morzu. Czysta matematyka, bez Three.js. Bieg wynika z terenu, więc nie ma go w zapisie.

/** Połowa szerokości strumienia u źródła i rzeki przy ujściu, głębokość i oczko siatki, na której szuka się drogi. */
export const RIVER = { spring: 2.9, mouth: 7.5, depth: 0.62, bank: 0.45, step: 18, /** Dłuższa rzeka nie jest już lepsza. */ long: 700, /** Tak daleko przed gracza sięga nabieranie wody. */ reach: 2.6, /** Tyle metrów od źródła woda jest czysta. */ clean: 35 };
/** Wodospad: tyle metrów w poziomie pokonuje spadająca woda i tyle co najmniej ma wysokości. */
export const FALL = { run: 3.5, least: 9, /** Na tylu odcinkach powyżej zbiera się spadek. */ span: 16 };

/** Próg wodospadu: krawędź, stopa i kierunek nurtu. */
export interface Fall extends Point { top: number; bottom: number; half: number; way: Point }

/** Punkt koryta: poziom lustra, połowa szerokości, zasięg skarpy i to, jak wysoki brzeg trzyma wodę (przy morzu wcale). */
export interface Bend extends Point { level: number; half: number; slope: number; lift: number; /** Droga od źródła. */ along: number; /** Jak bardzo widać wodę; bez tego całkiem. */ veil?: number }
export interface River { island: number; bends: readonly Bend[]; fall?: Fall; /** Druga rzeka wyspy. */ twin?: true }
/** Miejsce przy rzece: odległość od środka nurtu i cechy koryta w tym miejscu. */
export interface Stream { off: number; /** Głębokość w tym miejscu: raz głęboczek, raz bystrze. */ deep: number; level: number; half: number; slope: number; lift: number; along: number; /** Kierunek nurtu. */ way: Point }
export interface Keep extends Point { r: number }

interface Ask { island: number; box: { x0: number; x1: number; z0: number; z1: number }; heightAt(x: number, z: number): number; shoreAt(x: number, z: number): number; /** Miejsca, które rzeka omija. */ keeps: readonly Keep[]; /** Plaża, na której zaczyna się gra. */ home?: Point | null; noise: Noise2D; /** Czy na rzece ma być wodospad. */ falls?: boolean }

/** Wytycza bieg rzeki od najwyższego miejsca wyspy do jednego ujścia. */
export function createRiver({ island, box, heightAt, shoreAt, keeps, home, noise, falls }: Ask): River | null {
  const { step } = RIVER, w = Math.ceil((box.x1 - box.x0) / step) + 1, h = Math.ceil((box.z1 - box.z0) / step) + 1;
  const px = (i: number) => box.x0 + (i % w) * step, pz = (i: number) => box.z0 + Math.floor(i / w) * step;
  const high = new Float32Array(w * h), cost = new Float32Array(w * h).fill(Infinity), long = new Float32Array(w * h), up = new Int32Array(w * h).fill(-1);
  const heap: number[] = [], keys: number[] = [];
  const push = (node: number, key: number) => { let i = heap.length; heap.push(node); keys.push(key); while (i > 0) { const over = (i - 1) >> 1; if (keys[over]! <= key) break; heap[i] = heap[over]!; keys[i] = keys[over]!; i = over; } heap[i] = node; keys[i] = key; };
  const pop = () => { const top = heap[0]!, node = heap.pop()!, key = keys.pop()!; if (heap.length) { let i = 0; for (;;) { let next = i * 2 + 1; if (next >= heap.length) break; if (next + 1 < heap.length && keys[next + 1]! < keys[next]!) next++; if (keys[next]! >= key) break; heap[i] = heap[next]!; keys[i] = keys[next]!; i = next; } heap[i] = node; keys[i] = key; } return top; };
  const near = (list: readonly Keep[], x: number, z: number) => list.some((o) => Math.hypot(o.x - x, o.z - z) < o.r);
  let spring = -1;
  for (let i = 0; i < w * h; i++) {
    const x = px(i), z = pz(i), shore = shoreAt(x, z);
    if (shore < -30 || near(keeps, x, z)) { high[i] = NaN; continue; }
    if (shore < 0) { high[i] = -1; continue; }
    // Rozlewiska bagien leżą niżej niż morze, ale to dalej ląd.
    high[i] = Math.max(0.01, heightAt(x, z));
    if (shore > 90 && (spring < 0 || high[i]! > high[spring]!)) spring = i;
  }
  if (spring < 0) return null;
  // Od źródła w dół: droga jest długa, ale woda prawie nigdy nie przebija się przez wzniesienie.
  cost[spring] = 0;
  push(spring, 0);
  let mouth = -1, best = -Infinity;
  while (heap.length) {
    const key = keys[0]!, i = pop(), x = i % w, mine = cost[i]!;
    if (key > mine) continue;
    if (high[i]! < 0) {
      // Najlepsze ujście jest daleko od źródła, a na wyspie ze statkiem niedaleko plaży, na której budzi się rozbitek.
      const worth = Math.min(long[i]!, RIVER.long) - (mine - long[i]!) * 0.8 - (home ? Math.abs(Math.hypot(home.x - px(i), home.z - pz(i)) - 130) * 2 : 0);
      if (worth > best) { best = worth; mouth = i; }
      continue;
    }
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dz) || x + dx < 0 || x + dx >= w) continue;
      const j = i + dz * w + dx;
      if (j < 0 || j >= w * h || Number.isNaN(high[j]!)) continue;
      const far = Math.hypot(dx, dz) * step, next = mine + far * (1 + (noise(px(j) / 70, pz(j) / 70) + 1) * 0.2) + Math.max(0, high[j]! - high[i]!) * 45;
      if (next < cost[j]!) { cost[j] = next; long[j] = long[i]! + far; up[j] = i; push(j, next); }
    }
  }
  if (mouth < 0) return null;
  let path: Point[] = [];
  for (let i = mouth; i >= 0; i = up[i]!) path.unshift({ x: px(i), z: pz(i) });
  // Zakręty jak od linijki łagodnieją, a potem rzeka trochę meandruje.
  for (let round = 0; round < 3; round++) path = [path[0]!, ...path.slice(1).flatMap((p, i) => { const o = path[i]!; return [{ x: o.x * 0.75 + p.x * 0.25, z: o.z * 0.75 + p.z * 0.25 }, { x: o.x * 0.25 + p.x * 0.75, z: o.z * 0.25 + p.z * 0.75 }]; }), path.at(-1)!];
  const even: Point[] = [path[0]!];
  for (const p of path) for (;;) { const o = even.at(-1)!, d = Math.hypot(p.x - o.x, p.z - o.z); if (d < 5) break; even.push({ x: o.x + ((p.x - o.x) / d) * 5, z: o.z + ((p.z - o.z) / d) * 5 }); }
  const total = even.length - 1;
  const winding = even.map((p, i) => { const a = even[Math.max(0, i - 2)]!, b = even[Math.min(total, i + 2)]!, d = Math.hypot(b.x - a.x, b.z - a.z) || 1, side = noise(i / 9, island * 7.3) * 9 * smoothstep(0, 8, Math.min(i, total - i)); return { x: p.x - ((b.z - a.z) / d) * side, z: p.z + ((b.x - a.x) / d) * side }; });
  let level = Infinity;
  const bends = winding.map((p, i): Bend => {
    const ground = heightAt(p.x, p.z), shore = shoreAt(p.x, p.z), t = i / total;
    level = Math.max(0, Math.min(level - 0.02, ground - 0.45));
    return { ...p, level, half: lerp(RIVER.spring, RIVER.mouth, t ** 1.3), slope: 7 + Math.min(40, Math.abs(ground - level) * 2.3), lift: smoothstep(2, 24, shore), along: i * 5 };
  });
  // Skarpa zmienia się płynnie, żeby wąwóz nie miał uskoków.
  for (let round = 0; round < 6; round++) for (let i = 1; i < total; i++) bends[i]!.slope = Math.max(bends[i]!.slope, (bends[i - 1]!.slope + bends[i + 1]!.slope) / 2);
  if (falls) settle(bends);
  const fall = falls ? cascade(bends) : null;
  return { island, bends, ...(fall && { fall }) };
}

/** Na tylu odcinkach od źródła woda stoi płasko. */
const POOL = 3;

/**
 * Przesuwa źródło w dół, na pierwsze w miarę płaskie miejsce: na stromym stoku woda przy źródle byłaby po szyję,
 * a dojść do niej trudno. Ma to być spokojne oczko, z którego da się pić.
 */
function settle(bends: Bend[]): void {
  const gentle = (i: number) => [0, 1, 2, 3, 4, 5].every((n) => bends[i + n]!.level - bends[i + n + 1]!.level < 5 * 0.22);
  let start = 0;
  // Niżej już nie schodzi, żeby wodospad miał z czego spadać.
  while (start < bends.length / 3 && !gentle(start) && bends[start + 1]!.level > 22) start++;
  const from = bends[start]!.along;
  bends.splice(0, start);
  for (const [i, one] of bends.entries()) { one.along -= from; one.half = Math.max(one.half, RIVER.spring); if (i < 8) one.slope = Math.max(one.slope, 9); }
  // Samo oczko jest płaskie: w stoku powstaje niecka, z której woda dopiero dalej rusza w dół.
  const pool = bends[POOL]!.level;
  for (let i = 0; i < POOL; i++) bends[i]!.level = pool + (POOL - i) * 0.02;
}

/**
 * Zbiera spadek z kawałka rzeki w jeden próg: powyżej woda zostaje, jak płynęła, a niżej koryto wcina się w zbocze aż do poziomu,
 * na którym rzeka i tak by się znalazła. Teren tylko ubywa, więc nic nie wyrasta spod rzeczy.
 */
function cascade(bends: Bend[]): Fall | null {
  let lip = -1, foot = -1, best = -Infinity;
  for (let i = POOL + 2; i < bends.length - 8; i++) for (let j = i + 3; j <= i + FALL.span && j < bends.length - 8; j++) {
    const drop = bends[i]!.level - bends[j]!.level, worth = drop - (j - i) * 0.25;
    if (bends[i]!.level > FALL.least && bends[j]!.lift >= 1 && worth > best) { best = worth; lip = i; foot = j; }
  }
  if (lip < 0) return null;
  const top = bends[lip]!, next = bends[lip + 1]!, long = Math.hypot(next.x - top.x, next.z - top.z) || 1, way = { x: (next.x - top.x) / long, z: (next.z - top.z) / long };
  const bottom = Math.max(0, Math.min(bends[foot]!.level, top.level - FALL.least));
  if (top.level - bottom < FALL.least * 0.5) return null;
  // Pod progiem ściany stoją stromo jak skała, a dalej wąwóz się otwiera. Poziom rośnie z powrotem tylko do tego, co już było.
  for (let i = lip + 1; i < bends.length; i++) {
    const one = bends[i]!, past = (i - lip - 1) / (foot - lip + 6);
    if (i <= foot) one.level = bottom; else one.level = Math.min(one.level, bottom);
    if (past < 1) one.slope = lerp(8, one.slope, past * past);
  }
  bends.splice(lip + 1, 0, { ...top, x: top.x + way.x * FALL.run, z: top.z + way.z * FALL.run, level: bottom, along: top.along + FALL.run, slope: 8 });
  // Dalsze punkty nie mogą leżeć przed stopą wodospadu.
  for (let i = lip + 2; i < bends.length; i++) if (bends[i]!.along <= top.along + FALL.run) { bends.splice(i, 1); i--; }
  return { x: top.x, z: top.z, top: top.level, bottom, half: top.half, way };
}

/** Każdy brzeg ma własne zatoczki i przewężenia, więc koryto nie jest równe jak rynna. `side` to -1 albo 1. */
export const ragged = (along: number, side: number) => 1 + 0.24 * Math.sin(along / 10.3 + side * 2.1) + 0.13 * Math.sin(along / 4.4 + side * 5.3) + 0.06 * Math.sin(along / 2.6 - side * 1.7);
/** Najszersze miejsce koryta względem średniego. */
const WIDEST = 1.43;
const depthAt = (along: number) => RIVER.depth * (0.88 + 0.26 * Math.sin(along / 13.7 + 1.1) + 0.02 * Math.sin(along / 5));

const GRID = 32;
/** Szybkie pytanie, czy w tym miejscu jest rzeka albo jej brzeg. */
export function streamFinder(rivers: readonly River[]): (x: number, z: number) => Stream | null {
  const cells = new Map<number, [Bend, Bend][]>(), key = (i: number, j: number) => (i + 5000) * 10000 + j + 5000;
  for (const { bends } of rivers) for (let n = 1; n < bends.length; n++) {
    const a = bends[n - 1]!, b = bends[n]!, r = Math.max(a.half * WIDEST + a.slope, b.half * WIDEST + b.slope) + 2;
    for (let i = Math.floor((Math.min(a.x, b.x) - r) / GRID); i <= Math.floor((Math.max(a.x, b.x) + r) / GRID); i++) for (let j = Math.floor((Math.min(a.z, b.z) - r) / GRID); j <= Math.floor((Math.max(a.z, b.z) + r) / GRID); j++) { const k = key(i, j), list = cells.get(k); if (list) list.push([a, b]); else cells.set(k, [[a, b]]); }
  }
  return (x, z) => {
    const list = cells.get(key(Math.floor(x / GRID), Math.floor(z / GRID)));
    if (!list) return null;
    let best = Infinity, from: Bend | null = null, to: Bend | null = null, share = 0;
    for (const [a, b] of list) {
      const dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
      if (d < best) { best = d; from = a; to = b; share = t; }
    }
    const a = from!, b = to!, mix = (pick: "level" | "half" | "slope" | "lift" | "along") => lerp(a[pick], b[pick], share), along = mix("along"), side = (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) < 0 ? -1 : 1, half = mix("half") * ragged(along, side), slope = mix("slope");
    if (best > half + 2 + slope) return null;
    const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    // Na progu wodospadu nie ma pochylni: woda i koryto są albo na górze, albo od razu na dole.
    const level = a.level - b.level > FALL.least * 0.5 && long <= FALL.run + 0.5 ? (share < 0.12 ? a.level : b.level) : mix("level");
    return { off: best, deep: depthAt(along), level, half, slope, lift: mix("lift"), along, way: { x: (b.x - a.x) / long, z: (b.z - a.z) / long } };
  };
}

/** Teren z wyżłobionym korytem: płaskie dno, niski brzeg i skarpa, która przechodzi w dawny grunt. */
export function carved(ground: number, { off, deep, level, half, slope, lift }: Stream): number {
  const bed = Math.min(ground, level - deep), bank = lerp(Math.min(ground, level + RIVER.bank), level + RIVER.bank, lift);
  return off < half + 1.6 ? lerp(bed, bank, smoothstep(half * 0.62, half + 1.6, off)) : lerp(bank, ground, smoothstep(half + 1.6, half + 2 + slope, off));
}
/** Czy w tym miejscu płynie woda, a nie jest sucho. */
export const isWet = (stream: Stream | null, ground: number): stream is Stream => stream !== null && stream.off < stream.half + 1.6 && ground < stream.level - 0.04;

/** Spiętrzona woda przed zaporą: najwyżej przy ścianie, a za nią spada z powrotem do rzeki. */
export function backwater(rivers: readonly River[], dam: Point, long = 16, rise = 0.46): Bend[] | null {
  let best = 12, run: readonly Bend[] = [], at = 0;
  for (const { bends } of rivers) bends.forEach((p, i) => { const d = Math.hypot(p.x - dam.x, p.z - dam.z); if (d < best) { best = d; run = bends; at = i; } });
  const a = run[Math.max(0, at - 1)], b = run[Math.min(run.length - 1, at + 1)];
  if (!a || !b || a === b) return null;
  const mid = run[at]!, far = Math.hypot(b.x - a.x, b.z - a.z), way = { x: (b.x - a.x) / far, z: (b.z - a.z) / far };
  // Zapora stoi na nurcie, ale jej środek bywa przesunięty w bok, więc liczy się tylko miejsce wzdłuż rzeki.
  const slip = (dam.x - mid.x) * way.x + (dam.z - mid.z) * way.z, wall = { ...mid, x: mid.x + way.x * slip, z: mid.z + way.z * slip, along: mid.along + slip };
  const next = (d: number, level: number): Bend => ({ ...wall, x: wall.x + way.x * d, z: wall.z + way.z * d, along: wall.along + d, level });
  const above = run.filter(({ along }) => along < wall.along - 1.5 && along > wall.along - long).map((one) => ({ ...one, veil: smoothstep(long, long * 0.45, wall.along - one.along), level: Math.max(one.level + 0.02, lerp(wall.level + rise, one.level + 0.02, smoothstep(long * 0.55, long, wall.along - one.along))) }));
  return [...above, next(-0.3, wall.level + rise), next(1.15, wall.level + rise), next(1.4, wall.level + rise - 0.08), next(1.62, wall.level + 0.05), next(2.5, wall.level + 0.03), { ...next(4.5, wall.level + 0.02), veil: 0 }];
}
