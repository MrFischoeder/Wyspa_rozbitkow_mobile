import { peekable } from "./peek";
import { INDOOR } from "../game/data/sizes";
import type { WindLevel } from "../game/data/mills";
import { holdsPot } from "../game/kettle";
import { createKettle } from "../models/stations";
import { BoxGeometry, type BufferGeometry, Color, Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PointLight, Vector3 } from "three";
import type { BuildingId } from "../game/data/recipes";
import type { GameState, Place, Position, Store } from "../game/state";
import { createRaft } from "../models/boats";
import { stageOf } from "../game/growth";
import { createGate, createPalisade, defenceModels, fenceMarks } from "../models/defences";
import { createCropRows, createGutter } from "../models/garden";
import { createCharcoalPile, createRack, quenched, stationModels, waterModels } from "../models/stations";
import { pileStage } from "../game/charcoal";
import { runsOf } from "../game/gutters";
import { farmStage, barrelLevel, millStage, waterLevel } from "./levels";
import { hasSails, isMill } from "../game/data/mills";
import { isDammed, spinOf, wheelFor } from "../game/mills";
import { createBelt, createWheel, createSails, HUB, millModels, POST } from "../models/mills";
import { isHome } from "../game/data/farm";
import { farmModels } from "../models/farm";
import { isDry } from "../game/rot";
import { isTrap } from "../game/data/traps";
import { isSet } from "../game/trapping";
import type { TrapState } from "../game/state";
import { createBuoy, createTrap, SUNK, trapModels, type TrapLook } from "../models/traps";
import type { StoreKind } from "../game/data/stores";
import { heightOf } from "../game/shelving";
import { barrelModels, openModels, plainModels, shelfScale, storeModels } from "../models/stores";
import { merge, part } from "../models/mesh";
import { createBridge, createPier, createDam } from "../models/pier";
import { HEARTH } from "../game/data/balance";
import { burns, isFurnace } from "../game/effects";
import { burnsFor } from "../game/hearth";
import { createCampfire, createShelter } from "../models/camp";
import { createFlames, flameMaterial } from "../models/flames";
import type { Ground, Land } from "./field";
import type { Point } from "./hex";
import { palette } from "./palette";
import { deckOf, overWater, WHEEL_AT, wheelOf } from "./pier";
import { createRiverRun, waterTime, waveAt } from "./water";
import { backwater } from "./river";
import { lie } from "./shore";

export interface CampView {
  object: Group;
  /** Budowle widać, a pod ziemią zostaje samo światło. */
  reveal(on: boolean): void;
  /** Jedyne ruchome światło w grze: ognisko albo pochodnia gracza. */
  light: PointLight;
  /** Ustawia budowle i łodzie z całej mapy. */
  show(field: Ground, state: GameState, footing: (p: Position) => number, ajar: (store: Store) => boolean): void;
  /** Siła wiatru, z którą kręcą się skrzydła. */
  breeze(level: WindLevel): void;
  /** Rzeczy z piętra znikają, gdy gracz jest pod nim. */
  upstairs(visible: boolean): void;
  /** Ogień migocze i po zmierzchu oświetla okolicę. */
  update(now: number, dark: number, player: Point, still: boolean): void;
}

export const lookOf = ({ prey, left, bait }: TrapState): TrapLook => prey ?? (left <= 0 ? "broken" : bait ? "baited" : "set");
/** Kształt każdej budowli. Tym samym rysuje się jej cień, zanim stanie. */
export const buildingModels: Record<BuildingId, () => BufferGeometry> = { shelter: createShelter, campfire: () => createCampfire(0), fireRing: () => createCampfire(1), spit: () => createCampfire(2), pier: createPier, bridge: () => createBridge(9), dam: () => createDam(9), ...stationModels, ...trapModels, ...defenceModels };

/** Tyle najbliższych pojemników rysuje się dokładnie, następne prościej, a najdalsze jako zwykłe pudełka. */
const CLOSE = 12, PLAIN = 90;
/** Pudełko w miejsce dalekiego pojemnika: ta sama wielkość i główny kolor. */
function crateOf(shape: BufferGeometry): BufferGeometry {
  shape.computeBoundingBox();
  const { min, max } = shape.boundingBox!, colors = shape.getAttribute("color"), points = shape.getAttribute("position"), areas = new Map<number, number>(), [a, b, c] = [new Vector3(), new Vector3(), new Vector3()], color = new Color();
  // Liczy się kolor, który zajmuje najwięcej miejsca, bo średnia z desek i okuć jest bura.
  for (let i = 0; i < points.count; i += 3) {
    a.fromBufferAttribute(points, i); b.fromBufferAttribute(points, i + 1); c.fromBufferAttribute(points, i + 2);
    const hex = color.fromBufferAttribute(colors, i).getHex();
    areas.set(hex, (areas.get(hex) ?? 0) + b.sub(a).cross(c.sub(a)).length());
  }
  const main = [...areas].reduce((most, one) => (one[1] > most[1] ? one : most))[0];
  return part(new BoxGeometry(max.x - min.x, max.y - min.y, max.z - min.z), main, { at: [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2] });
}

export function createCampView(hearths: readonly { x: number; y: number; z: number }[] = []): CampView {
  const object = new Group(), standing = new Group();
  const material = peekable(new MeshLambertMaterial({ vertexColors: true, flatShading: true }), true), blazing = flameMaterial();
  const flames = createFlames();
  // Światło istnieje cały czas, bo dodanie go później zmusiłoby telefon do przebudowy shaderów.
  const light = new PointLight(palette.flame, 0, 22, 1.4);
  object.add(standing, light);
  /** Bojki nad klatkami: jedna siatka, a każda kołysze się osobno. Gdy coś się złapało, bojka szarpie. */
  const BUOYS = 24, buoys = new InstancedMesh(createBuoy(), material, BUOYS), bob = new Object3D();
  let floats: { x: number; z: number; turn: number; depth: number; tugged: boolean }[] = [];
  buoys.frustumCulled = false;
  buoys.count = 0;
  object.add(buoys);
  /** Skrzydła wiatraków: po jednej siatce na każdy wygląd, a każde kręcą się w swoim tempie. */
  const MILLS = 12, sails = (["open", "furled", "broken"] as const).map((look) => ({ look, mesh: new InstancedMesh(createSails(look), material, MILLS), at: [] as { x: number; y: number; z: number; turn: number; jammed?: true }[] })), hub = new Object3D();
  hub.rotation.order = "YXZ";
  let wind: WindLevel = 1, spin = 0, pace = 0, spun = 0;
  for (const { mesh } of sails) { mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.castShadow = true; object.add(mesh); }
  /** Koła młynów wodnych: kręcą się z prądem, a przy zaporze dwa razy szybciej. */
  const WHEELS = 8, wheels = new InstancedMesh(createWheel(), material, WHEELS);
  let mills: { x: number; y: number; z: number; turn: number; speed: number }[] = [], turned = 0;
  wheels.frustumCulled = false;
  wheels.castShadow = true;
  wheels.count = 0;
  wheels.visible = false;
  object.add(wheels);
  /** Dym z mielerzy: kłęby unoszą się, rosną i nikną. Jedna siatka, tylko gdy coś się tli. */
  const PUFFS = 8, HEAPS = 4, smoke = new InstancedMesh(new IcosahedronGeometry(0.3, 1), new MeshLambertMaterial({ color: 0xc9ccd0, transparent: true, opacity: 0.4, depthWrite: false, flatShading: true }), PUFFS * HEAPS);
  let heaps: { x: number; y: number; z: number }[] = [];
  smoke.frustumCulled = false;
  smoke.visible = false;
  object.add(smoke);
  let fires: Object3D[] = [], outdoors = true;
  /** Ogniska, które palą się zawsze, na przykład w osadzie. Rysuje je mapa, a stąd biorą tylko światło. */
  const steady = hearths.map(({ x, y, z }) => { const spot = new Object3D(); spot.position.set(x, y, z); return spot; });
  /** Siatki łodzi zależą od gry, więc powstają na nowo przy każdej zmianie. */
  const hulls: BufferGeometry[] = [];
  /** Wszystkie pojemniki to najwyżej trzy siatki: najbliższe `CLOSE` dokładne, następne prostsze, a reszta jako zwykłe pudełka, żeby setki skrzyń nie spowalniały gry. */
  let boxed: { stores: (Store & { y: number; open?: true })[]; at: Point | null } = { stores: [], at: null }, piles: { mesh: Mesh; ground: number }[] = [], above = true;
  /** Na półce skrzynia jest odrobinę mniejsza, żeby się zmieściła. */
  const shrink = ({ kind, shelf }: Store): [number, number, number] => { const k = shelf === undefined ? 1 : shelfScale(kind); return [k, k, k]; };
  const fillStores = (player: Point) => {
    for (const { mesh } of piles) { standing.remove(mesh); mesh.geometry.dispose(); }
    piles = [];
    boxed.at = { x: player.x, z: player.z };
    const away = ({ x, z }: Point) => Math.hypot(x - player.x, z - player.z), sorted = [...boxed.stores].sort((a, b) => away(a) - away(b));
    for (const [list, fine, look] of [[sorted.slice(0, CLOSE), true, boxes], [sorted.slice(CLOSE, PLAIN), true, plain], [sorted.slice(PLAIN), false, crude]] as const) {
      if (!list.length) continue;
      // Te z piętra są na końcu, więc wystarczy ich nie dorysować.
      const parts = [...list].sort((a, b) => (a.level ?? 0) - (b.level ?? 0)).map((store) => ({ level: store.level ?? 0, shape: ((fine && (barrel(store, look === plain) || (store.open && (ajar[store.kind] ??= openModels[store.kind]?.())))) || look[store.kind]).clone().scale(...shrink(store)).rotateY(store.turn).translate(store.x, store.y, store.z) }));
      const size = (some: typeof parts) => some.reduce((sum, { shape }) => sum + (shape.index?.count ?? shape.getAttribute("position").count), 0);
      const mesh = new Mesh(merge(parts.map(({ shape }) => shape)), material), ground = size(parts.filter(({ level }) => level === 0));
      for (const { shape } of parts) shape.dispose();
      mesh.castShadow = fine;
      mesh.receiveShadow = true;
      if (!above) mesh.geometry.setDrawRange(0, ground);
      piles.push({ mesh, ground });
      standing.add(mesh);
    }
  };
  const shapes: Partial<Record<BuildingId, BufferGeometry>> = {}, rows: Record<string, BufferGeometry> = {}, boxes = Object.fromEntries(Object.entries(storeModels).map(([kind, model]) => [kind, model()])) as Record<StoreKind, BufferGeometry>;
  const ajar: Partial<Record<StoreKind, BufferGeometry>> = {};
  /** Beczka stoi otwarta, więc widać, ile w niej zostało. */
  const barrel = (store: Store, far: boolean) => { const model = barrelModels[store.kind]; if (!model) return null; const { level, dirty } = barrelLevel(store); return (rows[`${store.kind}-${level}-${dirty}-${far}`] ??= model(level, dirty, far)); };
  const plain = Object.fromEntries(Object.entries(boxes).map(([kind, shape]) => [kind, plainModels[kind as StoreKind]?.() ?? shape])) as typeof boxes;
  const crude = Object.fromEntries(Object.entries(boxes).map(([kind, shape]) => [kind, crateOf(shape)])) as typeof boxes;

  /** Na jakiej wysokości woda wypływa z budowli albo do niej wpada. */
  const tops = (id: BuildingId) => (id === "windPump" ? 2.6 : id === "aqueduct" ? POST : id === "basin" ? 0.85 : id === "well" ? 0.92 : id === "bed" ? 0.52 : 0.62);
  /** Rynienki idą od brzegu studni albo grządki do brzegu następnej grządki. */
  const gutters = (buildings: GameState["buildings"], ground: (x: number, z: number) => number): BufferGeometry[] => {
    const dry = new Set<number>();
    return runsOf(buildings).map(({ bed, from, well }) => {
      const a = buildings[from]!, b = buildings[bed]!, away = Math.hypot(b.x - a.x, b.z - a.z) || 1, way = { x: (b.x - a.x) / away, z: (b.z - a.z) / away }, rim = (id: typeof a.id) => Math.min(id === "bed" ? 1.45 : id === "aqueduct" ? 0.05 : id === "basin" ? 0.8 : 0.7, away * 0.4);
      const blocked = b.clogged === true || dry.has(from);
      if (blocked && b.id !== "basin") dry.add(bed);
      const start = { x: a.x + way.x * rim(a.id), z: a.z + way.z * rim(a.id) }, end = { x: b.x - way.x * rim(b.id), z: b.z - way.z * rim(b.id) };
      const low = ground(b.x, b.z) + tops(b.id), high = Math.max(ground(a.x, a.z) + tops(a.id), low + 0.1);
      // Nad garbem terenu cała rynienka idzie wyżej.
      const lift = Math.max(0, ...[0.25, 0.5, 0.75].map((t) => ground(start.x + (end.x - start.x) * t, start.z + (end.z - start.z) * t) + 0.25 - (high + (low - high) * t)));
      return createGutter({ ...start, y: high + lift }, { ...end, y: low + lift }, !blocked && (buildings[well]!.water ?? 0) >= 1, b.clogged === true, ground);
    });
  };
  /** Lina napędowa od młyna wodnego do każdego wiatraka, który napędza jego koło. */
  const belts = (buildings: GameState["buildings"], ground: (x: number, z: number) => number): BufferGeometry[] => buildings.flatMap((one) => {
    const mill = hasSails(one.id) ? wheelFor(buildings, one) : null;
    return mill ? [createBelt({ x: mill.x, y: deckOf(mill) + 3.45, z: mill.z }, { x: one.x, y: ground(one.x, one.z) + 3.35, z: one.z })] : [];
  });
  const put = (geometry: BufferGeometry, place: Place, field: Ground, look: MeshLambertMaterial | MeshBasicMaterial = material) => {
    const mesh = new Mesh(geometry, look);
    mesh.position.set(place.x, Math.max(0, field.heightAt(place.x, place.z)), place.z);
    mesh.rotation.y = place.turn;
    mesh.castShadow = mesh.receiveShadow = look === material;
    standing.add(mesh);
    return mesh;
  };
  return {
    object,
    reveal(on) { standing.visible = buoys.visible = on; for (const { mesh } of sails) mesh.visible = on && mesh.count > 0; wheels.visible = on && wheels.count > 0; smoke.visible = on && heaps.length > 0; },
    breeze(level) { wind = level; },
    light,
    upstairs(visible) {
      above = visible;
      for (const { mesh, ground } of piles) mesh.geometry.setDrawRange(0, visible ? Infinity : ground);
    },
    show(field, state, footing, isAjar) {
      for (const { mesh } of piles) mesh.geometry.dispose();
      piles = [];
      boxed = { stores: [], at: null };
      standing.clear();
      for (const old of hulls.splice(0)) old.dispose();
      fires = [];
      outdoors = field.place === "land";
      floats = outdoors ? state.buildings.filter((one) => one.id === "cage" && isSet(one)).slice(0, BUOYS).map((one) => {
        const x = one.x + Math.cos(one.turn) * 0.7, z = one.z - Math.sin(one.turn) * 0.7;
        return { x, z, turn: one.turn, depth: -field.heightAt(x, z), tugged: !!one.trap?.prey };
      }) : [];
      buoys.count = floats.length;
      for (const one of sails) {
        one.at = outdoors ? state.buildings.filter(({ id, sails: set }) => hasSails(id) && (set ?? "open") === one.look).slice(0, MILLS).map(({ x, z, turn, jammed }) => ({ x: x + Math.sin(turn) * HUB.z, y: Math.max(0, field.heightAt(x, z)) + HUB.y, z: z + Math.cos(turn) * HUB.z, turn, ...(jammed && { jammed }) })) : [];
        one.mesh.count = one.at.length;
        one.mesh.visible = standing.visible && one.at.length > 0;
      }
      const land = field as Ground & Partial<Pick<Land, "streamAt" | "rivers">>;
      mills = outdoors ? state.buildings.filter(({ id }) => id === "waterMill").slice(0, WHEELS).map((one) => {
        const { x, z } = wheelOf(one), flow = land.streamAt?.(x, z)?.way;
        // Woda pcha dolne łopatki, więc strona obrotu zależy od tego, na którym brzegu stoi młyn.
        const along = flow ? flow.x * Math.cos(one.turn) - flow.z * Math.sin(one.turn) : 1;
        return { x, y: deckOf(one) + WHEEL_AT.axle, z, turn: one.turn, speed: (along < 0 ? -1 : 1) * (isDammed(state.buildings, one) ? 1.7 : 0.85) };
      }) : [];
      wheels.count = mills.length;
      wheels.visible = standing.visible && mills.length > 0;
      heaps = outdoors ? state.buildings.filter((one) => one.id === "charcoalPile" && pileStage(one) === "smoulders").slice(0, HEAPS).map(({ x, z }) => ({ x, y: Math.max(0, field.heightAt(x, z)) + 1.4, z })) : [];
      smoke.count = heaps.length * PUFFS;
      smoke.visible = standing.visible && heaps.length > 0;
      if (!outdoors) return;
      // Przed zaporą woda stoi wyżej, a za nią spada.
      for (const one of state.buildings) if (one.id === "dam" && land.rivers) {
        const heap = backwater(land.rivers, one);
        if (!heap) continue;
        const water = createRiverRun(heap);
        hulls.push(water.geometry);
        standing.add(water);
      }
      // Wszystkie budowle to jedna siatka, bo rozbudowany obóz ma ich kilkanaście. Osobno są tylko płomienie, bo się ruszają.
      if (state.fencePlan?.length) {
        const height = (p: Point) => Math.max(0, field.heightAt(p.x, p.z)), geometry = fenceMarks(state.fencePlan, height), mesh = new Mesh(geometry, material);
        mesh.castShadow = true;
        hulls.push(geometry);
        standing.add(mesh);
      }
      if (state.buildings.length > 0) {
        const placed = (geometry: BufferGeometry, { x, z, turn }: Place, y = Math.max(0, field.heightAt(x, z))) => geometry.clone().rotateY(turn).translate(x, y, z);
        const geometry = merge(state.buildings.flatMap((building) => {
          const { id, crop } = building;
          if (id !== "kitchen" && burns(building)) {
            const fire = put(flames, building, field, blazing);
            // Dogasający ogień jest niski.
            if (burnsFor(building) <= HEARTH.low) fire.userData.low = 0.55;
            // Płomień liże garnek od spodu, zamiast przechodzić przez zupę.
            if (building.pot && id !== "tripod") fire.userData.flat = 0.55;
            fires.push(fire);
          }
          const look = isSet(building) ? lookOf(building.trap) : null, parts = [placed(id === "gate" ? (rows[`gate-${!!building.hurt}`] ??= createGate(!!building.hurt, false)) : building.hurt && id === "palisade" ? (rows["palisade-broken"] ??= createPalisade(true)) : look && isTrap(id) ? (rows[`${id}-${look}`] ??= createTrap(id, look)) : id === "rack" && building.hides ? (rows[`rack-${building.hides.count}-${isDry(building)}`] ??= createRack(building.hides.count, isDry(building))) : id in waterModels ? (rows[`${id}-${waterLevel(building)}`] ??= waterModels[id as "well"](waterLevel(building))) : isMill(id) ? (rows[`${id}-${millStage(building)}-${building.sails === "broken"}`] ??= millModels[id](millStage(building), building.sails === "broken")) : isHome(id) ? (rows[`${id}-${farmStage(building.goods)}`] ??= farmModels[id](farmStage(building.goods))) : id === "charcoalPile" ? (rows[`${id}-${pileStage(building)}`] ??= createCharcoalPile(pileStage(building))) : building.cold && isFurnace(id) ? (rows[`${id}-cold`] ??= quenched(buildingModels[id]())) : id === "bridge" ? (rows[`bridge-${building.span}`] ??= createBridge(building.span!)) : id === "dam" ? (rows[`dam-${building.span}`] ??= createDam(building.span!)) : (shapes[id] ??= buildingModels[id]()), building, overWater(building) ? deckOf(building) : id === "cage" && look !== "broken" ? -SUNK : INDOOR[id] ? Math.max(0, footing(building)) : undefined)];
          if (building.pot && holdsPot(id)) { const full = Boolean(building.pot.dish || building.pot.inside.length); parts.push(placed(rows[`kettle-${id}-${full}`] ??= createKettle(id as "tripod", full), building)); }
          if (crop) parts.push(placed(rows[`${crop.kind}${stageOf(crop)}`] ??= createCropRows(crop.kind, stageOf(crop)), building));
          return parts;
        }).concat(gutters(state.buildings, (x, z) => Math.max(0, field.heightAt(x, z))), belts(state.buildings, (x, z) => Math.max(0, field.heightAt(x, z))))), mesh = new Mesh(geometry, material);
        mesh.castShadow = mesh.receiveShadow = true;
        hulls.push(geometry);
        standing.add(mesh);
      }
      // Pojemniki dorysuje `update`, gdy wiadomo, które są blisko gracza.
      boxed = { stores: state.stores.map((store) => ({ ...store, y: Math.max(0, footing(store)) + (store.shelf === undefined ? 0 : heightOf(store.shelf)), ...(store.shelf === undefined && isAjar(store) && { open: true as const }) })), at: null };
      for (const [index, raft] of state.boats.entries()) {
        if (index === state.sailing || raft.crew) continue;
        const geometry = createRaft(raft, true), mesh = put(geometry, raft, field), { y, pitch, roll } = lie(field, raft.plan, raft);
        hulls.push(geometry);
        mesh.position.y = y;
        mesh.rotation.set(pitch, raft.turn, roll, "YXZ");
      }
    },
    update(now, darkness, player, still) {
      if (boxed.stores.length && (!boxed.at || (boxed.stores.length > CLOSE && Math.hypot(boxed.at.x - player.x, boxed.at.z - player.z) > 6))) fillStores(player);
      const distance = (fire: Object3D) => Math.hypot(fire.position.x - player.x, fire.position.z - player.z);
      for (const [i, { x, z, turn, depth, tugged }] of floats.entries()) {
        const beat = still ? 0 : now * (tugged ? 7 : 1.6) + i * 2, dip = tugged ? Math.max(0, Math.sin(beat)) * 0.14 : 0;
        bob.position.set(x, waveAt(x, z, waterTime.value, depth) - dip, z);
        bob.rotation.set(Math.sin(beat) * (tugged ? 0.3 : 0.12), turn, Math.cos(beat * 0.8) * (tugged ? 0.26 : 0.1));
        bob.updateMatrix();
        buoys.setMatrixAt(i, bob.matrix);
      }
      if (floats.length) buoys.instanceMatrix.needsUpdate = true;
      const past = Math.min(0.1, Math.max(0, now - spun));
      spun = now;
      pace += (spinOf({}, wind) - pace) * Math.min(1, past * 0.6);
      if (!still) spin += past * pace * 2.4;
      for (const { look, mesh, at } of sails) {
        if (!at.length) continue;
        // Zwinięte i zacięte stoją skosem, a zacięte jeszcze szarpią.
        for (const [i, { x, y, z, turn, jammed }] of at.entries()) { hub.position.set(x, y, z); hub.rotation.set(0, turn, look === "open" && !jammed ? -spin - i * 0.7 : 0.78 + (jammed && !still ? Math.sin(now * 9) * 0.05 * pace : 0)); hub.updateMatrix(); mesh.setMatrixAt(i, hub.matrix); }
        mesh.instanceMatrix.needsUpdate = true;
      }
      if (!still) turned += past;
      for (const [i, { x, y, z, turn, speed }] of mills.entries()) { hub.position.set(x, y, z); hub.rotation.set(0, turn, turned * speed); hub.updateMatrix(); wheels.setMatrixAt(i, hub.matrix); }
      if (mills.length) wheels.instanceMatrix.needsUpdate = true;
      if (smoke.visible) {
        for (const [h, { x, y, z }] of heaps.entries()) for (let i = 0; i < PUFFS; i++) {
          const t = ((still ? 0 : now * 0.11) + i / PUFFS + h * 0.37) % 1, sway = 0.5 + wind * 0.75;
          hub.position.set(x + t * t * sway + Math.sin(i * 2.4 + t * 4) * 0.14, y + t * 3.4, z + t * t * sway * 0.5 + Math.cos(i * 1.7 + t * 3) * 0.14);
          hub.rotation.set(t * 2, i, 0);
          hub.scale.setScalar(Math.sin(Math.min(1, t * 1.05) * Math.PI) * (0.7 + t * 1.3));
          hub.updateMatrix();
          smoke.setMatrixAt(h * PUFFS + i, hub.matrix);
        }
        hub.scale.setScalar(1);
        smoke.instanceMatrix.needsUpdate = true;
      }
      const nearest = [...fires, ...(outdoors ? steady : [])].reduce<Object3D | null>((best, fire) => (!best || distance(fire) < distance(best) ? fire : best), null);
      const flicker = still ? 0 : Math.sin(now * 11) * 0.08 + Math.sin(now * 7.3) * 0.06;
      for (const fire of fires) fire.scale.set(1 - flicker * 0.5, (1 + flicker) * ((fire.userData.flat as number | undefined) ?? 1), 1 - flicker * 0.5).multiplyScalar((fire.userData.low as number | undefined) ?? 1);
      light.intensity = 0;
      if (!nearest) return;
      const dark = Math.max(0.12, darkness);
      light.position.copy(nearest.position).y += 1.3;
      light.intensity = 26 * dark * (1 + flicker);
    },
  };
}
