import { sinceDawn } from "./game/weather";
import { isMill, type MillId } from "./game/data/mills";
import { windAhead } from "./game/mills";
import { millNews } from "./game/milling";
import { waterLook } from "./world/levels";
import { yardOf } from "./world/yard";
import { FARM, isBird, isFarmAnimal, isHeldBird } from "./game/data/farm";
import { breaksFree, coopAtHand, foodFor, houseHen, isTamed, tame } from "./game/farm";
import { makeOf } from "./game/data/upkeep";
import { tapLabel } from "./game/tapping";
import { burnsFor, fuelIn, type Log } from "./game/hearth";
import { canKindle, crackShell, feedHearth, fireSource, handFeed, hearthSource, isCold, KINDLE, lightHearth, lightTorch } from "./game/fire";
import { carcassIds, carcassOf, HIDES, isCarcass } from "./game/data/carcasses";
import { dress } from "./game/hides";
import { isSearched, loot, slainNear, REMAINS } from "./game/remains";
import { isTrap, TRAPPING, traps } from "./game/data/traps";
import { isSet } from "./game/trapping";
import { putOn, takeOff as takeArmour } from "./game/dressing";
import { hone, mend } from "./game/upkeep";
import { UPKEEP } from "./game/data/upkeep";
import "./ui/style.css";
import { crops, sown, WELL, WELLS } from "./game/data/crops";
import { crowdsWell } from "./game/wells";
import { emptyBed, plantable } from "./game/garden";
import { daysLeft, isRipe } from "./game/growth";
import { nibble, chooseWeapon, consume, openerOf, craft, drink, canCatchRain, catchRain, drop, enterSite, enterZone, enterWater, gather, hold, jump, leaveSite, scoopBog, paddle, stepOn, wait, walk } from "./game/actions";
import { ARMS, HANDS, CAMP_RANGE, CLOCK, COLLECTOR, COOKING, DIVE, ERUPTION, JUMP, LIGHT, PLACING, RUN, TIRED_SPEED, WORK, RAIN_CUP } from "./game/data/balance";
import { treeKinds, gatherNodes, type NodeKind } from "./game/data/nodes";
import { isPack, stores, type StoreKind } from "./game/data/stores";
import { insideKey, siteAt, sites } from "./game/data/sites";
import { biomes, everyZone, islands, isMurky, placeIslands, zoneAt, zoneCenter, zones, zoneUnder } from "./game/data/zones";
import { isDiveSpot, wreckAt, wreckKey } from "./game/data/wrecks";
import { BUNKER_WORK, isRunning, isUnbolted, openHatch, startGenerator } from "./game/bunker";
import { heirsAllowed, nextCastaway } from "./game/castaway";
import { isYoung } from "./game/tides";
import { isStation } from "./ui/station";
import { CRATER_ZONE, fromCrater, rockPause, seismograph, volcanoPhase } from "./game/eruption";
import { rockLands } from "./game/rockfall";
import { createFallout } from "./world/fallout";
import { gaugeOf, GIFT_STONE } from "./world/ruins";
import { HEART_WORK, isAtRest, returnHeart, truth } from "./game/journal";
import { hasHint, hasKey, isUnlocked, unlock, UNLOCK_WORK } from "./game/locks";
import { locks, type LockId } from "./game/data/locks";
import { isDrink, isHandMove, mealMove, mealName, mealSeconds } from "./game/data/meals";
import type { Meal } from "./game/data/meals";
import { CLIMB, isJob, jobTime, type Job } from "./models/moves";
import { lightning } from "./world/weatherView";
import { climbAboard, dive, emerge, holdBreath, swim } from "./game/diving";
import { berthOf, BERTHS, claimBed, nightRisk } from "./game/night";
import { nightPacks } from "./game/data/animals";
import { isCircling, flankOf } from "./world/creatures";
import { items, type ItemId } from "./game/data/items";
import { planCraft } from "./game/crafting";
import { needsList } from "./game/parts";
import { craftSteps, handworkOf, recipeName, type CraftStep } from "./game/steps";
import { inSlots } from "./game/furnace";
import { buildings, recipes, type BuildingId, isCrossing, onRiver, type RecipeId } from "./game/data/recipes";
import { INDOOR, SIZE } from "./game/data/sizes";
import { addTrunk, trunkGoesTo, upgradeNear } from "./game/upgrading";
import { digOffer, choreWork, doChore, farmOffer, millOffer, gardenOffer, rackOffer, pileOffer, filterOffer, rainOffer, slingerOffer, trapOffer, wellOffer, type Chore, type Offer } from "./game/chores";
import { loadGame, saveGame, startNewGame, type SaveStore } from "./game/save";
import { boatNearby, dismantleRaft, embark, hitRock, land, packFood, repairBoat, sail, sailHome } from "./game/sailing";
import { bigRaft, fullRaft, boatName, isCanoe, cellUnderDeck, DECK, deckCenter, deckSpots, helmCell, builtPlan, builtTraits, finished, seaworthy } from "./game/raftPlan";
import { joinPile, splitPile, moveBetween, dismantleStore, putAway, putMaterials, pourHeld, fillHeld, barrelWork, heldVessel, sip, takeOut } from "./game/storage";
import { buildHouse, demolishHouse, houseNearby } from "./game/house";
import { boatBills, boatPlans, boatProblem, finishedHut, hutBills, hutMaterials, hutPlan, hutProblem, moduleBills, raiseBoat, raiseHut, type BoatKind } from "./game/raising";
import { addModule } from "./game/modules";
import { edgeEnds, fromPlan, toPlan, STOREY, wallsOf, type HouseMaterial } from "./game/plan";
import { newGame, placeKey, type Building, type GameState, type HousePlan, type Place, type Position, type Raft, type RaftPlan, type Store } from "./game/state";
import { containersNearby, countItem, countOwned, hasTool, wornPack, hasLight, houseCover, burns, hasSlots, isHearth, isHot, takesWood, isNight, jobSeconds, fullness, waterRoom, type Rejection, type TurnResult, climate } from "./game/turn";
import { outlineIsland } from "./world/outline";
import { createChart } from "./ui/chart";
import { createControls } from "./ui/controls";
import { BLOODY, creatures, lifeOf, FIGHT, SNEAK, type CreatureId } from "./game/data/creatures";
import type { HazardKind } from "./game/data/hazards";
import { createBites, shoalsOf, type Shoal } from "./world/piranhas";
import { shooterFor, shooters, type Shooter, spears } from "./game/data/ranged";
import { holdable, razer, razing } from "./game/effects";
import { canHold } from "./game/turn";
import { atBog, atSpring, heldWater, pileName } from "./ui/piles";
import { chosenBow, drawWeapon, emptyHands, emptyVessel, ignores, inHand, isHeld, setHand, sideOf, toTake, vesselToFill, weaponOf } from "./game/hands";
import { handful, harpoonHazard, knockNut, laidNear, landShot, lyingNear, onRaft, pickUp, pullOf, putDown, readyShooter, shoot, spearShark, throwerOf, waterWeapon } from "./game/shooting";
import { aimedAt, bodyOf, fly, launch, lineOfSight, WATER_DRAG, type Flight, type Mark } from "./world/projectiles";
import { endFishing, fishingTool, fishOn, isPole, startAngling, strikeFish, tiredness, waterOf, type Angling } from "./game/fishing";
import type { FishingTool } from "./game/fishing";
import { castSpot } from "./world/angling";
import { createAnglingBar } from "./ui/angling";
import { QUICK, pinQuick } from "./game/quick";
import { createQuickbar } from "./ui/quickbar";
import { hitCreature, hurtOf, lungeOf, swingOf, isSlain, sufferBite, vigor, type Beast } from "./game/fight";
import { createRoute } from "./world/routes";
import { canoes, createRaiders, landingFor, trailFor, type Landing } from "./world/raiders";
import { putOnPack, takeOffPack, tuckPack } from "./game/packs";
import { stash } from "./game/bins";
import { airIn, tanksIn, tanksOn } from "./game/air";
import { placeOn, wears, wornIds } from "./game/armour";
import { breakDown, losesLife, canBreak, canFoldNow, foldUp, foldWork, setUp } from "./game/moving";
import { cellUnder, corridorsSeen } from "./world/caveMap";
import { fenceAhead, fenceBlocks, fenceFits } from "./world/fences";
import { createFencing, fenceOffer } from "./ui/fencing";
import { lookOf } from "./world/campView";
import type { TrapLook } from "./models/traps";
import { bridgeBlocks, bridgeSpot, millBlocks, waterMillSpot, wheelOf, decksOf, mooring, offEdge, ontoPier, PIER, pierBlocks, pierEnds, pierSpot, piersOf, isPier, pierUnder } from "./world/pier";
import { isFence, RAID, SLINGER } from "./game/data/raid";
import { knows } from "./game/milestones";
import { baseHeart, wreckLeft, fallen, isWarned, raiderId } from "./game/raid";
import { batter, endRaid, joinRaid, markFence, mendFence, pelt, pillage, trample, sling as hurl, wing } from "./game/defence";
import { buy, sell } from "./game/trade";
import { amendsFor, apologize, feast, greet, isArmed, isFriend, lineOf, give } from "./game/tribe";
import { isTribal, people, roles, TRIBE, VILLAGE_ZONE, welcome } from "./game/data/tribe";
import { createFolk } from "./world/folk";
import { createBlood, type Bleeder } from "./world/blood";
import { havensOf } from "./world/havens";
import { isSnake } from "./world/snakes";
import { attackerOf, createHerd, isHunting, isPerson, SPAWN_NEAR, spawnInside, spawnLand, wake, type Animal, type Herd, type Spawn } from "./world/creatures";
import { createSeaLife, sharkLairs, visitorsOf } from "./world/seaLife";
import { GULLS } from "./world/seabirds";
import { waterTime, waveAt } from "./world/water";
import type { AnimalId } from "./game/data/animals";
import { isWet, weathers, type WeatherId } from "./game/data/weather";
import { findsOn, keepsOff, hangingOn, type HangingNut } from "./world/finds";
import { landingsOf, type Landing as Fallen } from "./world/felling";
import { track, tumbles, type Tumbler } from "./world/tumble";
import { createStoveBar } from "./ui/stove";
import { createCompass } from "./ui/compass";
import { createStarName } from "./ui/starName";
import { boxLabel, canLight, causes, CLOSED, rejections, createHud, describe, hoursOf, describeRisk, duration, timed, sapling, tideNotice } from "./ui/hud";
import { stayAwake } from "./ui/awake";
import { goFullscreen } from "./ui/fullscreen";
import { createSound } from "./audio/sound";
import { bodyOf as buildOf } from "./models/looks";
import { createPresses } from "./ui/press";
import { createMusic } from "./audio/music";
import { songOf } from "./audio/songs";
import { createScape } from "./audio/scape";
import { cueOf, doorCue, surfaceOf, tunes, voiceOf, WHISTLE } from "./audio/mix";
import { createVolumeRows } from "./ui/volumeRow";
import { createPanel } from "./ui/panel";
import { createWorkshop } from "./ui/workshop";
import { originOf } from "./world/origin";
import { choices, isLook, lookIds, looks } from "./game/data/looks";
import { createMenu } from "./ui/menu";
import { portraits } from "./ui/portraits";
import { putReady, roomFor } from "./game/workshop";
import type { Listed } from "./game/data/workshop";
import { milestoneIds } from "./game/data/milestones";
import { freeSpot, roomOfThing, thingsAt } from "./world/showcase";
import { houseLack, houseOffer, ladderOffer, siteProblems, type SpotProblem } from "./ui/homes";
import { clearRuins } from "./world/relocate";
import { beforeDoor, doorwaysOf, goesIn, goesOut, interiorBelow, moveBelow } from "./world/doors";
import { addPin, removePin, renamePin, survey, surveyCave } from "./game/explore";
import { nextGoal } from "./game/goals";
import { modeNames, modes, tells, withMode, type Mode } from "./game/mode";
import { buryWorld } from "./game/slots";
import { rollLayout } from "./game/layout";
import { buries } from "./world/headland";
import { bogNear, createLand, crowds, depthInZone, floods, riverNear, VOLCANO, WADE_DEPTH } from "./world/field";
import { isAttached } from "./world/crates";
import { cratesAshore, noteCrate } from "./game/crates";
import { hulkName, isHulk, isStranded } from "./game/data/hulks";
import { clings, fungiOn, hostOf, idInZone, isAway, scatterField, worldId, zoneOf, type FieldItem } from "./world/fieldItems";
import { fetchBodies } from "./world/bodies";
import { createFieldView, type World } from "./world/fieldView";
import type { Point } from "./world/hex";
import { createInterior, furnish, barsOf, treasuresOf, TILE, type Interior, type Shaft } from "./world/interior";
import { atSurface, wreckMark, wreckMiddle, DIVE_LOOK, swimWay, createDiver, type Diver, type Point3, DUCK, SHOAL } from "./world/underwater";
import { createOcean, galeAt, DIVE_RANGE, DOCK, islandCenters, launchPoint, nearestShore, besideBoat, seaward, steer, type Voyage } from "./world/ocean";
import { scatterAll } from "./world/scatter";
import { beachRaft, boxFits, isAfloat, layBox, raftFits } from "./world/hauling";
import { bakeProblem, isStuck, lightStove, rawOf, roast, roastFire, roastLook, roastProblem, roastSeconds, stoveOn, toRoast, verdict, type Stove, type Stuck } from "./game/cooking";
import { tendPot, type PotJob } from "./game/kettle";
import { createSeabed, isSeabedId, seabedId, seabedThing } from "./world/seabed";
import { ladderFoot, onLadder, onDeck as onDeckOf, towerBeside, towersOf, towerUnder } from "./world/tower";
import { plotOf } from "./game/joining";
import { walkable, walkDeck } from "./game/deckWalk";
import { BAY, freeShelf, isShelves, onShelves, pickShelf, shelfAhead } from "./game/shelving";
import { snap, squareTurn, type Rect } from "./world/furnish";
import { armsPace, canLift, lug, setStore, haulPace, shiftLoad, strain, weightOf, type Load } from "./game/hauling";
import { raftBlocks, shoreProblem, wetSpot } from "./world/shore";
import { BOX_FIRST, createLids, gaze, LID } from "./world/boxes";
import { createWalker, isEmptied, SWIM_PACE, WALK_SPEED, type Block, type Target } from "./world/walker";
import { checkIcons } from "./ui/iconsCheck";

void checkIcons().catch(() => undefined);
const directions = ["wschodzie", "południowym wschodzie", "południu", "południowym zachodzie", "zachodzie", "północnym zachodzie", "północy", "północnym wschodzie"] as const;
const DEFAULT_SEED = 7;
/** Rzeczy z heksów, które leżą bliżej niż tyle metrów, muszą być gotowe od razu na starcie. */
const AT_ONCE = 60;
/** Tak głęboko trzeba wejść na nowy heks, żeby się liczył. Dzięki temu na granicy nic nie miga. */
const CROSSED = 3;
/** Tyle sekund łódź zsuwa się na wodę albo wjeżdża na brzeg. */
const GLIDE_SECONDS = 1.6;

/** Do tego miejsca sięga pasek gotowania. Tu danie spada z ognia samo. */
/** Z tylu metrów duży przycisk proponuje pracę przy ognisku i łodzi. */
const AT_HAND = 4.5;
/** Z tak bliska otwiera się skrzynię. */
const OPENING = 1.8;
/** Większa tratwa i tak wjedzie na brzeg, najwyżej wystaje trochę nad wodę. */
const LARGEST_SPOT = 4;
/** Tyle wnętrz i wraków naraz trzymamy w pamięci. */
const KEPT_MAPS = 6;
/** Z tylu metrów gracz zauważa wejście do jaskini albo ruin. */
const SPOTTED = 75;
/** Z takiej odległości widać przez drzwi schody do podziemi. */
const DOOR_SEEN = 45;
/** Wielkie ruiny wystają ponad drzewa, więc widać je wcześniej. */
const TOWERING = 170;
/** Z tylu metrów widać z łodzi maszt albo skałę z kawałkiem wraku. */
const WRECK_SPOTTED = 170;
/** Co tyle sekund liczymy oddech pod wodą. */
const BREATH_STEP = 0.4;
const SAIL_SECONDS = 6;
/** Tyle trwa przylot helikoptera. */
/** Godzina ostrzeżenia przed nocą. */
const EVENING = CLOCK.dusk - 60;

/** Pod tą nazwą przeglądarka pamięta wybrany widok. */
const VIEW_KEY = "wyspa-mobile-widok";
/** Znak dla następnego wczytania strony, że gracz wybrał już grę w menu. */
const ENTER_KEY = "wyspa-mobile-wejscie";

/** Sama próba sięgnięcia do localStorage może się nie udać, więc robimy to dopiero w środku funkcji. */
const browserStore: SaveStore = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: (key) => localStorage.removeItem(key),
};
const noStore: SaveStore = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Brak elementu #${id}`);
  return found as T;
}
const isTree = (kind: string) => treeKinds.has(kind);
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

element("version").textContent = __APP_VERSION__;

// Budowanie mapy zajmuje chwilę, więc najpierw pozwalamy narysować napis „Wczytuję wyspę…”.
requestAnimationFrame(() => setTimeout(() => {
  try {
    start();
  } catch (error) {
    console.error(error);
    element("fade-text").textContent = "Nie udało się wyświetlić wyspy. Ta przeglądarka nie potrafi pokazać grafiki 3D. Spróbuj w aktualnym Chrome.";
  }
}));

function start(): void {
  const params = new URLSearchParams(location.search);
  // ?warsztat: wersja deweloperska. Pusta mapa z równą polaną i menu, z którego stawia się przed graczem wszystko, co jest w grze.
  const lab = params.has("warsztat") ? { undying: true, frozen: true, peaceful: false, next: 0, placed: new Map<number, FieldItem[]>() } : null;
  if (lab) for (const [name, value] of [["heks", "3"], ["x", "40"], ["z", "-62"], ["kat", "0"], ["godzina", "10"]] as const) if (!params.has(name)) params.set(name, value);
  const number = (name: string, fallback: number) => { const n = Number(params.get(name) ?? NaN); return Number.isFinite(n) ? n : fallback; };
  // Adres testowy nie czyta ani nie psuje prawdziwego zapisu.
  const testing = ["seed", "heks", "miejsce", "x", "z", "kat", "godzina", "morze", "nurkuj", "stwor", "osada", "baza", "pomost", "warsztat"].some((name) => params.has(name));
  const store = testing ? noStore : browserStore;
  const saved = loadGame(store);
  // Każda nowa gra to inny świat. Tylko adresy do testów i podglądu mają stały.
  let state = saved ?? newGame(testing || params.has("debug") ? Math.trunc(number("seed", DEFAULT_SEED)) : Math.floor(Math.random() * 1_000_000));
  // Rozbitek, który nie zrobił jeszcze ani kroku, dopiero się budzi. Adresy do testów i podglądu to pomijają.
  const fresh = !testing && !params.has("debug") && state.position === null && state.site === null && state.sailing === null;
  // ?heks=..&x=..&z=..&kat=..&godzina=.. ustawia postać w dowolnym miejscu i czasie, do testów i zrzutów ekranu.
  if (testing) state = { ...state, day: Math.max(1, number("dzien", state.day)), minute: (((number("godzina", CLOCK.dawn / 60) * 60) % 1440) + 1440) % 1440 };
  // Wersja deweloperska zaczyna z największym plecakiem, zwykła gra bez żadnego.
  if (lab) state = { ...state, milestones: [...milestoneIds], inventory: [...state.inventory, { id: "hidePack", quantity: 1 }] };
  // ?osada stawia postać w osadzie tubylców: `x`, `z` i `kat` liczą się w jej układzie. ?osada=gniew zaczyna od jej gniewu, a ?osada=przyjazn od przyjaźni.
  const settling = params.get("osada");
  if (settling === "gniew" || settling === "przyjazn") state = { ...state, tribe: { met: true, trust: settling === "gniew" ? 0 : 60, angry: settling === "gniew" } };
  const startZone = number("heks", settling === null ? state.zone : VILLAGE_ZONE);
  // ?miejsce=.. zaczyna od razu we wnętrzu, z kilkoma pochodniami.
  const startSite = sites[number("miejsce", -1)];
  if (everyZone[startZone]) state = { ...state, zone: startZone, discovered: state.discovered.map((known, id) => known || id === startZone) };
  if (startSite) state = { ...state, zone: startSite.zone, site: sites.indexOf(startSite), light: params.has("ciemno") ? 0 : LIGHT.torch, offhand: params.has("ciemno") ? null : "torch", inventory: [...state.inventory, { id: "torch", quantity: params.has("ciemno") ? 0 : 3 }].filter(({ quantity }) => quantity > 0) as typeof state.inventory };

  // ?mam=spear daje rzecz do plecaka, a broń i światło do ręki.
  // &prad: w bunkrze winda jest już nakręcona.
  if (startSite && params.has("prad")) state = startGenerator(state).state;
  // Kilka rzeczy po przecinku: ?mam=axe,woodShield. Do łuku i kuszy dochodzi zapas pocisków.
  for (const gift of testing ? (params.get("mam") ?? "").split(",") : []) {
    if (!Object.hasOwn(items, gift)) continue;
    const id = gift as ItemId, ammo = shooters[id]?.ammo;
    const gifts = [{ id, quantity: Math.min(items[id].stack, 6) }, ...(ammo && ammo !== id ? [{ id: ammo, quantity: 8 }] : [])];
    state = { ...state, ...(id === "torch" && { light: params.has("ciemno") ? 0 : number("pali", LIGHT.torch) }), ...(holdable(id) && { [sideOf(id) === "left" ? "offhand" : "hand"]: id }), inventory: [...state.inventory, ...gifts] };
  }

  // ?morze=home zaczyna rejs tratwą z gotowego planu o tej nazwie.
  // ?nosze=plateArmor,helmet zakłada pancerz.
  for (const id of (params.get("nosze") ?? "").split(",")) { const slot = Object.hasOwn(items, id) ? placeOn(id as ItemId) : null; if (slot) state = { ...state, ...(slot === "back" && { inventory: state.inventory.filter((one) => !isPack(one.id as StoreKind)) }), worn: { ...state.worn, [slot === "back" && state.worn?.back ? "spare" : slot]: { id: id as ItemId, quantity: 1 } } }; }
  const volcanoes: Record<string, number> = { drzenie: ERUPTION.warning + 1, erupcja: 1, spokoj: 5000 }, stirred = volcanoes[params.get("wulkan") ?? ""];
  if (stirred !== undefined) state = { ...state, volcano: stirred };
  const sky = params.get("pogoda") ?? "";
  if (Object.hasOwn(weathers, sky)) state = { ...state, weather: sky as WeatherId };
  if (params.has("poburzy")) state = { ...state, storms: 1, stormed: 9, day: 9 };
  // Skały po erupcji, która była tyle dni temu.
  if (params.has("poerupcji")) { const age = Number(params.get("poerupcji")) || 0; state = { ...state, day: 30, eruptions: [{ id: 0, day: 30 - age }] }; }
  const testBoat = params.get("morze");
  const testPlans = { ...boatPlans, home: fullRaft, old: bigRaft };
  if (testBoat && Object.hasOwn(testPlans, testBoat)) state = { ...state, sailing: 0, boats: [{ ...finished(testPlans[testBoat as keyof typeof testPlans]), zone: state.zone, x: 0, z: 0, turn: 0 }] };

  const settle = (rivers: boolean, capes: boolean, falls: boolean, twin = true) => { placeIslands(state.scattered ? rollLayout(state.seed, state.wide === true, state.split === true, state.deep === true, rivers, capes, falls, state.homely === true, twin) : null); return createLand(state.seed); };
  let isles = settle(true, true, true);
  // Dawny świat też dostaje rzeki, chyba że w korycie coś już stoi.
  if (!state.rivers && state.scattered) { if (floods(isles, state)) isles = settle(false, true, true); else state = { ...state, rivers: true }; }
  // Druga rzeka też dochodzi, jeśli w jej korycie nic nie stoi.
  const twin = () => state.twin === true;
  if (!state.twin && state.rivers && state.scattered) { if (floods(isles, state)) isles = settle(true, true, true, false); else state = { ...state, twin: true }; }
  // To samo ze skalistymi cyplami.
  if (!state.capes && state.scattered) { if (buries(isles.capeAt, state)) isles = settle(state.rivers === true, false, true, twin()); else state = { ...state, capes: true }; }
  // Wodospad przebudowuje zbocze, więc w dawnym świecie pojawia się tylko, gdy nic tam nie stoi.
  if (!state.falls && state.scattered) { if (crowds(isles, state)) isles = settle(state.rivers === true, state.capes === true, false, twin()); else state = { ...state, falls: true }; }
  const sea = createOcean(isles), seabed = createSeabed(state.seed, isles, sea.wrecks, sea.items);
  if (saved) state = clearRuins(state, isles, (zone) => scatterField(isles, zone));
  // ?baza stawia dookoła gracza (albo `&oboz=-40` metrów dalej) duży obóz. Drzew nie omija, więc trzeba wybrać polanę.
  if (testing && params.has("baza")) {
    const center = zoneCenter(state.zone), at = (dx: number, dz: number, turn = 0) => ({ zone: state.zone, x: center.x + number("x", 0) + dx, z: center.z + number("z", 0) + number("oboz", 0) + dz, turn });
    const filled = (list: [ItemId, number][]) => list.map(([id, quantity]) => ({ id, quantity }));
    const bed = (dx: number, grown: number) => ({ id: "bed" as const, ...at(dx, -9), crop: { kind: "corn" as const, grown, watered: false } });
    state = {
      ...state,
      stores: [{ kind: "strongChest", items: filled([["smokedFish", 12], ["corn", 6], ["fish", 6]]), ...at(0, -5) }, { kind: "woodshed", items: filled([["wood", 10], ["stick", 12]]), ...at(5, -5) }, ...[-8, -4, 0, 4, 8].map((dx) => ({ kind: "cot" as const, items: [], ...at(dx, 2.4) }))],
      buildings: [{ id: "campfire", ...at(-4, -4) }, { id: "workshop", ...at(8, -2) }, bed(-4, 3), bed(0, 1), bed(4, 4), { id: "snare", ...at(-9, -8), trap: { left: 3 } }, ...[-8, -4, 0, 4, 8].map((dx) => ({ id: "shelter" as const, ...at(dx, 5, Math.PI) }))],
    };
  }
  // &najazd dokłada do obozu palisadę i wieżę, a za 12 sekund lądują kanibale. &najazd=0 pokazuje ich od razu na brzegu.
  if (testing && params.has("najazd") && baseHeart(state)) {
    const heart = baseHeart(state)!, late = number("najazd", 12), ring = Array.from({ length: 34 }, (_, i) => { const angle = (i / 34) * Math.PI * 2; return { id: i % 11 === 5 ? ("gate" as const) : ("palisade" as const), zone: state.zone, x: heart.x + Math.sin(angle) * 13, z: heart.z + 5 + Math.cos(angle) * 13, turn: angle }; });
    const extra = [{ id: "watchtower" as const, zone: state.zone, x: heart.x - 7, z: heart.z - 1, turn: 0 }, { id: "bell" as const, zone: state.zone, x: heart.x + 3, z: heart.z + 5, turn: 0 }, { id: "slinger" as const, zone: state.zone, x: heart.x + 6, z: heart.z + 2, turn: 0, load: SLINGER.room }, { id: "rattle" as const, zone: state.zone, x: heart.x - 3, z: heart.z + 6, turn: 0 }, ...[-1, 1].map((side) => ({ id: "scarecrow" as const, zone: state.zone, x: heart.x + side * 9, z: heart.z + 14, turn: 0 }))];
    state = { ...state, buildings: [...state.buildings, ...(params.has("mur") ? ring : []), ...extra], raid: { day: state.day, zone: heart.zone, phase: late > 0 ? "coming" : "ashore", left: late > 0 ? late * CLOCK.perSecond : RAID.stays, size: number("ilu", 5), loot: [] } };
  }
  // ?pomost=6 stawia na plaży heksu pomost z tylu odcinków, z tratwą przy końcu, a postać na jego końcu.
  if (testing && params.has("pomost")) {
    const built: Building[] = [];
    let end: Point = isles.landing(zoneCenter(state.zone));
    for (let n = number("pomost", 6); n > 0; n--) {
      const spot = pierSpot(isles, built, end, [], !built.length);
      if (!spot) break;
      built.push({ id: "pier", zone: state.zone, ...spot });
      end = pierEnds(built)[0]!.at;
    }
    const raft = finished(boatPlans.raft), berth = mooring(isles, built, [], raft, end);
    state = { ...state, position: built.at(-1)!, buildings: [...state.buildings, ...built], boats: berth ? [{ ...raft, zone: state.zone, ...berth.place }] : [] };
  }
  // &most stawia most przez rzekę, na którą patrzy postać.
  if (testing && params.has("most")) {
    const yaw = (number("kat", 200) * Math.PI) / 180, middle = zoneCenter(state.zone), spot = bridgeSpot(isles, { x: middle.x + number("x", 0), z: middle.z + number("z", 0) }, { x: -Math.sin(yaw), z: -Math.cos(yaw) }, []);
    if (spot) state = { ...state, buildings: [...state.buildings, { id: "bridge", zone: state.zone, ...spot }] };
  }
  // &mlyn stawia młyn wodny, zaporę niżej na rzece i wiatrak z tartakiem przy brzegu, na który patrzy postać (`=sam` bez zapory i tartaku, `=zapora` samą zaporę).
  if (testing && params.has("mlyn")) {
    const yaw = (number("kat", 200) * Math.PI) / 180, middle = zoneCenter(state.zone), me = { x: middle.x + number("x", 0), z: middle.z + number("z", 0) }, way = { x: -Math.sin(yaw), z: -Math.cos(yaw) }, mill = waterMillSpot(isles, me, way, []), stream = mill && isles.streamAt(wheelOf(mill).x, wheelOf(mill).z);
    if (params.get("mlyn") === "zapora") { const dam = [9, 12, 6, 15].flatMap((d) => [1, -1].map((side) => bridgeSpot(isles, { x: me.x + way.x * d, z: me.z + way.z * d }, { x: way.z * side, z: -way.x * side }, []))).find((one) => one !== null); if (dam) state = { ...state, buildings: [...state.buildings, { id: "dam", zone: state.zone, ...dam }] }; }
    else if (mill && stream) {
      const alone = params.get("mlyn") === "sam", low = { x: me.x + stream.way.x * 9, z: me.z + stream.way.z * 9 }, dam = alone ? null : bridgeSpot(isles, low, way, []);
      state = { ...state, inventory: [...state.inventory, { id: "corn", quantity: 6 }, { id: "wood", quantity: 5 }], buildings: [...state.buildings, { id: "waterMill", zone: state.zone, ...mill, load: 5, goods: 4 }, ...(dam ? [{ id: "dam" as const, zone: state.zone, ...dam }] : []), ...(alone ? [] : [{ id: "windSaw" as const, zone: state.zone, x: mill.x + Math.sin(mill.turn) * 8 - stream.way.x * 7, z: mill.z + Math.cos(mill.turn) * 8 - stream.way.z * 7, turn: mill.turn, load: 4 }])] };
    }
  }
  // Z &klatka obok stoi klatka na homary ze zdobyczą, a &klatka=pusta czeka na przynętę.
  if (testing && params.has("tusze")) {
    // Tusze i skóry przed graczem oraz stojaki: pusty, z mokrymi i z suchymi skórami.
    const center = zoneCenter(state.zone), x = center.x + number("x", 0), z = center.z + number("z", 0), y = createLand(state.seed).heightAt(x, z), lie = [...carcassIds, "bone", "rawHide", "hide", "agave"] as const;
    state = {
      ...state, inventory: [...state.inventory, { id: "knife", quantity: 1 }], carrying: carcassIds.find((id) => id === params.get("tusze")) ?? null,
      dropped: lie.map((itemId, i) => ({ itemId, site: null, x: x + (i % 4) * 2 - 3, y, z: z - 2 - Math.floor(i / 4) * 1.8, quantity: itemId === "bone" ? 3 : 1, turn: 1.2 })),
      buildings: [...state.buildings, ...[undefined, { count: 4, dried: 0 }, { count: 4, dried: 2 }].map((hides, i) => ({ id: "rack" as const, zone: state.zone, x: x + i * 2.6 - 2.6, z: z - 7, turn: 0.3, ...(hides && { hides }) }))],
    };
  }
  // &wieza stawia wieżę strażniczą tuż przed graczem, drabiną do niego.
  if (testing && params.has("ogniska")) {
    const center = zoneCenter(state.zone), x = center.x + number("x", 0), z = center.z + number("z", 0), all = ["campfire", "fireRing", "spit", "tripod", "kitchen"] as const, only = all.find((id) => id === params.get("ogniska"));
    // &ogniska=tripod stawia jedno palenisko, tuż przed graczem.
    const hearths = only ? [{ id: only, zone: state.zone, x, z: z - 1.7, turn: 0, fuel: 120 }] : all.map((id, i) => ({ id, zone: state.zone, x: x + (i - 1) * 2.6, z: z - 3.5, turn: 0, ...(i > 2 && { pot: { inside: [] } }) }));
    state = { ...state, buildings: [...state.buildings, ...hearths], inventory: [...state.inventory, { id: "stick", quantity: 8 }, { id: "charcoal", quantity: 3 }, { id: "fish", quantity: 2 }, { id: "corn", quantity: 2 }, { id: "bottle", quantity: 1 }, { id: "water", quantity: 2 }, { id: "pot", quantity: 1 }, { id: "knife", quantity: 1 }] };
  }
  // &mielerz stawia trzy mielerze: ułożony, tlący się i gotowy.
  if (testing && params.has("mielerz")) {
    const center = zoneCenter(state.zone), x = center.x + number("x", 0), z = center.z + number("z", 0);
    state = { ...state, buildings: [...state.buildings, ...[undefined, 300, 0].map((smoulders, i) => ({ id: "charcoalPile" as const, zone: state.zone, x: x + (i - 1) * 3, z: z - 3.6, turn: i, ...(smoulders !== undefined && { smoulders }) }))] };
  }
  if (testing && params.has("lozka")) {
    // &lozka=cot, bunk albo shelter stawia jedno legowisko tuż przed graczem.
    const center = zoneCenter(state.zone), at = (dx: number, dz: number, turn = 0) => ({ zone: state.zone, x: center.x + number("x", 0) + dx, z: center.z + number("z", 0) + dz, turn });
    const kind = params.get("lozka");
    if (kind === "cot" || kind === "bunk") state = { ...state, stores: [...state.stores, { kind, items: [], ...at(0, -1.5) }], buildings: [...state.buildings, { id: "shelter", ...at(-3.4, -2) }] };
    else state = { ...state, buildings: [...state.buildings, { id: "shelter", ...at(0, -2.2) }] };
  }
  if (testing && params.has("dom")) {
    // Gotowa chatka z drzwiami do gracza, a obok brama. &dom=1 wybiera drugi materiał.
    const center = zoneCenter(state.zone), x = center.x + number("x", 0), z = center.z + number("z", 0), material = hutMaterials[number("dom", 0)] ?? "palm", plan = hutPlan(material), door = wallsOf(plan, 0).find(({ kind }) => kind === "door")!, [a, b] = edgeEnds(door.edge), turn = 0;
    const off = fromPlan({ x: 0, z: 0, turn }, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
    state = { ...state, houses: [...state.houses, finishedHut(material, { zone: state.zone, x: x - off.x, z: z - 3.6 - off.z, turn })], buildings: [...state.buildings, { id: "gate", zone: state.zone, x: x + 5, z: z - 3, turn: 0 }] };
  }
  if (testing && params.has("wieza")) {
    const center = zoneCenter(state.zone), foot = ladderFoot({ x: 0, z: 0, turn: 0 }).z;
    state = { ...state, buildings: [...state.buildings, { id: "watchtower", zone: state.zone, x: center.x + number("x", 0), z: center.z + number("z", 0) - foot, turn: 0 }] };
  }
  // &skrobak stawia przed graczem skrobak na korbę i daje mu liście agawy.
  if (testing && params.has("skrobak")) {
    const center = zoneCenter(state.zone);
    state = { ...state, inventory: [...state.inventory, { id: "knife", quantity: 1 }, { id: "agave", quantity: 12 }], milestones: ["knife", "workshop"], buildings: [...state.buildings, { id: "decorticator", zone: state.zone, x: center.x + number("x", 0), z: center.z + number("z", 0) - 1.25, turn: 0 }] };
  }
  // &ogrod=0.5 stawia przed graczem ogród: studnie i beczki pełne do połowy, grządki ze wszystkimi uprawami i rynienki. &lisc zatyka jedną z nich.
  if (testing && params.has("ogrod")) {
    const center = zoneCenter(state.zone), at = (dx: number, dz: number) => ({ zone: state.zone, x: center.x + dx, z: center.z + dz, turn: 0 }), full = number("ogrod", 1);
    const bed = (dx: number, dz: number, i: number) => ({ id: "bed" as const, ...at(dx, dz), ...(i !== 4 && { gutter: true as const }), ...(i === 1 && params.has("lisc") && { clogged: true as const }), crop: { kind: sown[i % sown.length]!, grown: crops[sown[i % sown.length]!].days, watered: true, compost: false } });
    const wells = (["waterHole", "dugWell", "well", "collector"] as const).map((id, i) => ({ id, ...at([-7, -4.4, 0, 4][i]!, -5.5), water: Math.floor(full * (id === "collector" ? COLLECTOR.holds : WELLS[id].holds)) }));
    state = { ...state, buildings: [...state.buildings, ...wells, ...sown.map((_, i) => bed(i === 10 ? 5 : (i % 5) * 3.9 - 7.8, i === 10 ? -1.5 : i < 5 ? -9.5 : -13, i))],
      stores: [...state.stores, ...(["woodBarrel", "metalBarrel", "woodBarrel"] as const).map((kind, i) => ({ kind, ...at(6 + i * 1.1, -4.5), items: full ? [{ id: i === 2 ? "dirtyWater" as const : "water" as const, quantity: Math.floor(full * stores[kind].holds!.water!) }] : [] }))],
      inventory: [...state.inventory, { id: "bamboo", quantity: 6 }, { id: "strawberryRunner", quantity: 3 }, { id: "pumpkinSeed", quantity: 2 }, { id: "bambooShoot", quantity: 2 }] };
  }
  // Dwie sceny do intra: &kurnik stawia tuż przed graczem kurnik z kurami i daje kukurydzę, a &budowa daje rzeczy na chatę.
  if (testing && params.has("film") && (params.has("kurnik") || params.has("budowa"))) {
    const center = zoneCenter(state.zone), x = center.x + number("x", 0), z = center.z + number("z", 0), bill = Object.entries(hutBills.bamboo.needs).map(([id, quantity]) => ({ id: id as ItemId, quantity: quantity! }));
    state = params.has("budowa")
      ? { ...state, inventory: [...state.inventory, ...bill, { id: "hammer", quantity: 1 }], buildings: [...state.buildings, { id: "workshop", zone: state.zone, x: x + 40, z: z + 40, turn: 0 }] }
      : { ...state, inventory: [...state.inventory, { id: "corn", quantity: 3 }], buildings: [...state.buildings, { id: "coop", zone: state.zone, x: x - 1.1, z: z - 2, turn: 0, herd: 3 }] };
  }
  // &hodowla stawia przed graczem kurnik, zagrodę i ul z tyloma rzeczami do zebrania (`=0` bez nich), a do tego dwie grządki i jedzenie.
  if (testing && params.has("hodowla")) {
    const center = zoneCenter(state.zone), at = (dx: number, dz: number) => ({ zone: state.zone, x: center.x + number("x", 0) + dx, z: center.z + number("z", 0) + dz, turn: 0 }), goods = number("hodowla", 5), ready = goods ? { goods } : {};
    state = { ...state, inventory: [...state.inventory, { id: "corn", quantity: 6 }, { id: "leaf", quantity: 6 }, { id: "hammer", quantity: 1 }],
      buildings: [...state.buildings, { id: "coop", ...at(-3.6, -5), herd: 3, ...ready }, { id: "goatPen", ...at(3.2, -6.5), herd: 2, ...ready }, { id: "hive", ...at(-0.4, -4.2), ...ready }, ...[-2, 2].map((dx) => ({ id: "bed" as const, ...at(dx, -11.5), crop: { kind: "sunflower" as const, grown: 9, watered: true, compost: false } }))] };
  }
  // &wiatraki stawia przed graczem trzy wiatraki, zbiornik, akwedukt i grządkę (`=akwedukt` samą pompę z akweduktem, `=polamane`, `=zwiniete`, `=zaciete`), a &wiatr=0..3 wybiera najbliższą godzinę dnia z takim wiatrem.
  if (testing && params.has("wiatraki")) {
    const center = zoneCenter(state.zone), at = (dx: number, dz: number, turn = 0) => ({ zone: state.zone, x: center.x + number("x", 0) + dx, z: center.z + number("z", 0) + dz, turn }), how = params.get("wiatraki"), trouble = how === "polamane" ? { sails: "broken" as const } : how === "zwiniete" ? { sails: "furled" as const } : how === "zaciete" ? { jammed: true as const } : {};
    state = { ...state, inventory: [...state.inventory, { id: "corn", quantity: 6 }, { id: "wood", quantity: 5 }, { id: "stick", quantity: 6 }, { id: "leaf", quantity: 8 }, { id: "hammer", quantity: 1 }],
      buildings: how === "film" ? [...state.buildings, { id: "windPump", ...at(0, 0), water: 14 }, ...[11, 22, 33].map((far) => ({ id: "aqueduct" as const, ...at(Math.sin(number("ku", 0) * Math.PI / 180) * far, Math.cos(number("ku", 0) * Math.PI / 180) * far) })),
        { id: "basin", ...at(Math.sin(number("ku", 0) * Math.PI / 180) * 42, Math.cos(number("ku", 0) * Math.PI / 180) * 42), water: 12 }, ...[-6, -2, 2, 6].map((aside) => { const way = number("ku", 0) * Math.PI / 180; return { id: "bed" as const, ...at(Math.sin(way) * 49 + Math.cos(way) * aside, Math.cos(way) * 49 - Math.sin(way) * aside, way), gutter: true as const, crop: { kind: "corn" as const, grown: 4, watered: true, compost: false } }; })] : how === "akwedukt" ? [...state.buildings, { id: "windPump", ...at(8, -7), water: 14 }, { id: "aqueduct", ...at(3.5, -12) }, { id: "aqueduct", ...at(-4.5, -10) }, { id: "basin", ...at(-1.6, -4.5), water: 12 }] : [...state.buildings, { id: "windQuern", ...at(0, -2.8), goods: 6, ...trouble }, { id: "windSaw", ...at(-5.5, -7), load: 4, goods: 8, ...trouble }, { id: "windPump", ...at(5.5, -8), water: 14, ...trouble }, { id: "aqueduct", ...at(3, -18) }, { id: "aqueduct", ...at(-8, -22) }, { id: "basin", ...at(-9, -13), water: 12 }, { id: "bed", ...at(-3, -12), gutter: true, crop: { kind: "corn", grown: 4, watered: true, compost: false } }] };
  }
  if (testing && params.has("wiatr")) {
    const wanted = number("wiatr", 2);
    for (let i = 0; i < 24 * 60; i++) { const day = state.day + Math.floor(i / 24), minute = (i % 24) * 60 + state.minute % 60, then = { ...state, day, minute, stormDay: day + 5 }; if (minute >= 8 * 60 && minute <= 17 * 60 && windAhead(then) === wanted) { state = then; break; } }
  }
  // &rany daje krwawienie, jad i po jednym z każdego leku.
  // &ranne rani stworzenie z ?stwor, żeby było widać ślady krwi.
  const maimed = testing && params.has("ranne");
  if (testing && params.has("rany")) state = { ...state, health: 45, ailments: { bleeding: 170, venom: 290 }, inventory: [...state.inventory, ...(["bandage", "antidote", "poultice", "balm"] as const).map((id) => ({ id, quantity: 1 }))] };
  // &skrzynia=chest: jeden pojemnik tuż przed graczem, do pchania i noszenia.
  if (testing && params.has("skrzynia")) {
    const kind = params.get("skrzynia") as Store["kind"], way = (number("kat", 0) * Math.PI) / 180 + Math.PI, center = zoneCenter(state.zone), x = center.x + number("x", 0), z = center.z + number("z", 0);
    if (kind in stores) state = { ...state, stores: [{ kind, zone: state.zone, x: x + Math.sin(way) * 1.6, z: z + Math.cos(way) * 1.6, turn: 0, items: [{ id: "wood", quantity: 2 }] }] };
  }
  // &regal=2 stawia przed graczem regał z tyloma skrzyniami, a skrzynię do podniesienia obok.
  if (testing && params.has("regal")) {
    const turn = (number("kat", 0) * Math.PI) / 180, center = zoneCenter(state.zone), x = center.x + number("x", 0), z = center.z + number("z", 0), ahead = (far: number, aside = 0) => ({ zone: state.zone, x: x - Math.sin(turn) * far + Math.cos(turn) * aside, z: z - Math.cos(turn) * far - Math.sin(turn) * aside, turn });
    const rack = { kind: "shelves" as const, items: [], ...ahead(1.7) }, kinds = ["strongChest", "chest", "oldChest"] as const;
    state = { ...state, stores: [rack] };
    for (const kind of kinds.slice(0, number("regal", 0))) state = { ...state, stores: [...state.stores, { kind, items: [], ...freeShelf(state.stores, rack)!, zone: state.zone }] };
    state = { ...state, stores: [...state.stores, { kind: "chest", items: [{ id: "wood", quantity: 2 }], ...ahead(-1.4) }] };
  }
  if (testing && params.has("skrzynie")) {
    // Składowisko przed graczem, do sprawdzania, czy setki pojemników nie spowalniają gry.
    const center = zoneCenter(state.zone), x = center.x + number("x", 0), z = center.z + number("z", 0), ids = (Object.keys(items) as ItemId[]).filter((id) => !items[id].heavy);
    state = { ...state, stores: Array.from({ length: number("skrzynie", 100) }, (_, i) => ({ kind: "chest" as const, zone: state.zone, x: params.get("skrzynie") === "1" ? x : x + (i % 20) * 1.1 - 10, z: params.get("skrzynie") === "1" ? z - 1.4 : z - 3 - Math.floor(i / 20) * 1.1, turn: 0, items: Array.from({ length: 12 }, (_, j) => ({ id: ids[(i * 7 + j) % ids.length]!, quantity: 1 })) })) };
  }
  if (testing && params.has("klatka") && state.position) {
    const from = state.position, out = seaward(sea, from), spot = wetSpot(isles, from, { x: Math.sin(out), z: Math.cos(out) }, TRAPPING.depth, SIZE.cage, []);
    if (spot) state = { ...state, position: { x: spot.x + Math.sin(out + Math.PI) * 1.9, z: spot.z + Math.cos(out + Math.PI) * 1.9 }, buildings: [...state.buildings, { id: "cage", zone: state.zone, ...spot, turn: 0, trap: params.get("klatka") === "pusta" ? { left: 5 } : { left: 5, prey: "lobster", since: state.day } }] };
  }
  // ?nurkuj=0 zaczyna pod wodą przy wraku o tym numerze, a od 10000 nad kwadratem dna.
  const testSpot = number("nurkuj", -1);
  if (isDiveSpot(testSpot)) {
    const { origin: from, sea: { start } } = seabed.pieceAt(testSpot);
    state = dive({ ...state, sailing: 0, boats: [{ ...finished(boatPlans.raft), zone: state.zone, x: 0, z: 0, turn: 0 }], position: from, weather: "sunny" }, testSpot, 0, { x: from.x + number("x", start.x), z: from.z + number("z", start.z) }).state;
  }

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = element<HTMLCanvasElement>("scene");
  const view = createFieldView(canvas, isles, () => motion.matches, seabed);
  // ?postac=.. pokazuje wybraną postać. Zanim gracz kogoś wybierze, plaża jest pusta.
  const guise = params.get("postac");
  if (isLook(guise)) state = { ...state, look: guise };
  const choosing = !state.look && (fresh || (!testing && !params.has("debug")));
  if (choosing) fetchBodies(); else void view.setLook(state.look ?? "bearded");
  const controls = createControls(canvas, element("stick"), element("knob"), () => busy || document.body.classList.contains("asleep"));
  const action = element<HTMLButtonElement>("action"), fade = element("fade");

  /** Cały archipelag. Rzeczy dochodzą po kolei, heks za heksem. */
  const mainland: World = { field: isles, items: [], walker: createWalker(isles, sea.items) };
  /** Czy nad miejscem jest dach stacji, chaty albo statku na brzegu. */
  const roofed = (p: Point) => isles.stations.some((o) => o.covers(p)) || mainland.walker.roofed(p);
  view.populate(sea.items, []);
  const maps = new Map<number, Pick<World, "field" | "items">>();
  /** Archipelag albo wnętrze czy wrak, w którym jest teraz gracz. */
  /** Podpis przeszukanego wraku albo podziemi. Układ miejsca liczymy tylko dla tych, w których gracz coś już zabrał. */
  const checkedOut = new Map<number, { count: number; empty: boolean }>();
  const emptied = (key: number, items: () => readonly FieldItem[]): string => {
    const gathered = state.gathered[key] ?? [];
    if (gathered.length === 0) return "";
    let known = checkedOut.get(key);
    if (known?.count !== gathered.length) checkedOut.set(key, (known = { count: gathered.length, empty: isEmptied(maps.get(key)?.items ?? items(), gathered) }));
    return known.empty ? " · puste" : "";
  };
  const emptySite = (site: number) => emptied(insideKey(site), () => furnish(createInterior(state.seed, site)));
  const doorways = doorwaysOf(isles);
  /** Podziemia, których schody widać, gdy gracz jest na powierzchni. Powstają raz, a potem są te same. */
  const cellars = new Map<number, Interior>();
  const cellarOf = (site: number) => { let found = cellars.get(site); if (!found) cellars.set(site, (found = interiorBelow(isles, site))); return found; };
  const emptyWreck = (wreck: number) => emptied(wreckKey(wreck), () => seabed.pieceAt(wreck).sea.items);
  /** Generator i zamknięte kraty: przez nie nie da się przejść. */
  const fences = ({ basement: works, gates }: Interior): Block[] => [...(works ? [{ ...works.generator, radius: 0.75 }] : []), ...gates.filter(({ lock }) => lock === null || !isUnlocked(state, lock)).flatMap(barsOf)];
  const keep = (key: number, make: () => { field: World["field"]; items: World["items"] }) => {
    const known = maps.get(key);
    if (known) return known;
    if (maps.size >= KEPT_MAPS) maps.delete(maps.keys().next().value!);
    const made = make();
    maps.set(key, made);
    return made;
  };
  const load = (): World => {
    if (state.site === null) return mainland;
    const key = placeKey(state), map = keep(key, () => { const field = cellarOf(state.site!); return { field, items: furnish(field) }; });
    const walker = createWalker(map.field, map.items);
    for (const id of state.gathered[key] ?? []) walker.remove(id);
    if (map.field.place === "site") walker.setBlocks(fences(map.field));
    return { ...map, walker };
  };
  /** Rzecz, którą gracz pcha albo ciągnie. Wtedy mu nie zagradza. */
  let hauled: Load | null = null;
  /** Pchana rzecz to `hauled`, a niesiona w rękach ma też `inArms`: gdzie gracz stał, gdy ostatnio znalazł na nią miejsce. */
  let inArms: { at: Point; walked: number } | null = null;
  const isHauled = (kind: Load["kind"], index: number) => hauled?.kind === kind && hauled.index === index;
  /** Budowle z całej mapy razem z tratwami, na które nie da się wejść. */
  const rectOf = ({ kind, x, z, turn }: { kind: StoreKind; x: number; z: number; turn: number }): Rect | undefined => { const box = stores[kind].box; return box && { x, z, turn, w: box[0], d: box[1] }; };
  /** Obrys stanowiska, które może stać w domku. */
  const stationRect = ({ id, x, z, turn }: { id: BuildingId; x: number; z: number; turn: number }): Rect | undefined => { const box = INDOOR[id]; return box && { x, z, turn, w: box[0], d: box[1] }; };
  /** Długie stanowisko zagradza dwoma kołami, żeby w domku nie zajmowało połowy izby. */
  const stationBlocks = (one: GameState["buildings"][number]): Block[] => {
    const rect = stationRect(one);
    if (!rect) return [{ x: one.x, z: one.z, radius: SIZE[one.id] }];
    const side = rect.w > 1.5 ? [-(rect.w - rect.d) / 2, (rect.w - rect.d) / 2] : [0];
    return side.map((by) => ({ x: one.x + Math.cos(one.turn) * by, z: one.z - Math.sin(one.turn) * by, radius: Math.min(rect.w, rect.d) / 2 + 0.05, rect }));
  };
  /** Szeroki regał zagradza dwoma kołami, żeby nie dało się przejść przez jego końce. */
  const storeBlocks = (one: { kind: StoreKind; x: number; z: number; turn: number; level?: Position["level"] }): Block[] => {
    const rect = rectOf(one), side = one.kind === "wideShelves" ? [-BAY / 2, BAY / 2] : [0];
    return side.map((by) => ({ x: one.x + Math.cos(one.turn) * by, z: one.z - Math.sin(one.turn) * by, radius: one.kind === "wideShelves" ? stores.shelves.size : stores[one.kind].size, store: true, ...(rect && { rect }), ...(one.level && { level: one.level }) }));
  };
  /** Gdzie dokładnie stanie prostokątna rzecz: w domu i przy innych meblach pod kątem prostym, dosunięta do ściany i sąsiada. Bez domu i sąsiadów zwraca pusto. */
  function squared(box: readonly [number, number] | undefined, radius: number, wanted: Point, facing: number, quarter = 0): (Point & { turn: number }) | null {
    if (!box) return null;
    const level = player.level ?? 0, home = mainland.walker.homes().find((one) => one.floorAt(player) !== null);
    const others = state.stores.flatMap((one, index) => (isHauled("store", index) || one.shelf !== undefined || (one.level ?? 0) !== level || distanceTo(one) > 7 ? [] : (rectOf(one) ?? []))).concat(level ? [] : state.buildings.flatMap((one) => (distanceTo(one) > 7 || (folded && one.id === folded.id && one.x === folded.x && one.z === folded.z) ? [] : (stationRect(one) ?? []))));
    const close = home ? null : others.filter((one) => Math.hypot(one.x - wanted.x, one.z - wanted.z) < 2.6).sort((a, b) => Math.hypot(a.x - wanted.x, a.z - wanted.z) - Math.hypot(b.x - wanted.x, b.z - wanted.z))[0];
    const base = home ? home.house.place.turn : close?.turn;
    if (base === undefined) return null;
    const turn = squareTurn(facing, base, quarter), rect = { ...wanted, turn, w: box[0], d: box[1] };
    const built = new Set(home?.house.built), walls = home ? wallsOf(home.house.plan, level).filter(({ edge, kind: wall }) => built.has(`${wall}${level}:${edge}`)).map(({ edge }) => { const [a, b] = edgeEnds(edge); return [fromPlan(home.house.place, a), fromPlan(home.house.place, b)] as const; }) : [];
    const spot = snap(rect, others, walls), shape = { w: box[0], d: box[1], turn };
    // Dosunięcie nie może wepchnąć rzeczy w coś innego: wtedy zostaje tam, gdzie pokazuje gracz, już prosto.
    return { ...(mainland.walker.storeProblem(player, spot, radius, shape) ? wanted : spot), turn };
  }
  const structures = (): Block[] => [...state.stores.flatMap(({ kind, x, z, level, shelf }, index) => (isHauled("store", index) || shelf !== undefined ? [] : storeBlocks({ kind, x, z, turn: state.stores[index]!.turn, level }))), ...state.buildings.flatMap((one) => (isPier(one) || isCrossing(one.id) || isFolded(one) ? [] : isFence(one.id) ? fenceBlocks(one) : one.id === "waterMill" ? millBlocks(one) : stationBlocks(one))), ...state.boats.flatMap((raft, index) => (index === state.sailing || isHauled("raft", index) ? [] : raftBlocks(raft, index)))];
  const standUp = () => {
    mainland.walker.setBlocks(structures());
    mainland.walker.setPiers(decksOf(state.buildings));
    mainland.walker.setTowers(towersOf(state.buildings));
    mainland.walker.setHouses(state.houses);
  };
  /** Wraki na lądzie, których gracz jeszcze nie zauważył. */
  const unseen: FieldItem[] = [], landHulks: FieldItem[] = [];
  /** Rzeczy z każdego wczytanego heksu: stałe oraz te po burzy i kokosy, które co jakiś czas leżą gdzie indziej. */
  const settled = new Map<number, { fixed: readonly FieldItem[]; loose: readonly FieldItem[]; nuts: readonly HangingNut[] }>(), overdue = new Set<number>();
  /** Nowy bambus nie wyrasta w domu ani tuż przy budowlach. */
  const isBuiltUp = (p: Point) => structures().some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.radius + 2) || mainland.walker.homes().some((home) => home.distance(p) < 2);
  const refind = (zone: number) => {
    const here = settled.get(zone)!, taken = new Set((state.gathered[zone] ?? []).map((id) => worldId(zone, id)));
    const fresh = findsOn(isles, zone, here.fixed, state, taken), crate = fresh.find(({ kind }) => kind === "seaCrate");
    if (crate) state = noteCrate(state, zone, crate);
    const next = fresh.filter((one) => !taken.has(one.id) && !(keepsOff(one.kind) && isBuiltUp(one)));
    mainland.walker.swap(here.loose, next);
    here.loose = next;
    here.nuts = hangingOn(isles, zone, here.fixed, state.day, taken);
    view.setNuts([...settled.values()].flatMap(({ nuts }) => nuts));
    view.setLoose([...settled.values()].flatMap(({ loose }) => loose));
  };
  const populate = (zone: number, all: readonly FieldItem[]) => {
    // W wersji deweloperskiej zostają tylko budowle i wraki, bo ich ściany są częścią mapy.
    const found = lab ? all.filter(({ kind, site }) => site !== undefined || isHulk(kind) || ["hull", "station", "village", "wreck", "lava", "water"].includes(kind)) : all;
    unseen.push(...found.filter(({ kind }) => isHulk(kind) || kind === "station" || kind === "village"));
    landHulks.push(...found.filter(({ kind }) => isHulk(kind)));
    const gathered = (state.gathered[zone] ?? []).map((id) => worldId(zone, id));
    // Liana albo grzyb, których drzewo ścięto jeszcze przed tym, jak zaczęły rosnąć na drzewach, spadły razem z nim.
    if (gathered.length) { const cut = new Set(gathered); for (const vine of found) if (clings(vine) && cut.has(hostOf(vine, found)?.id ?? -1)) gathered.push(vine.id); }
    mainland.walker.add(found);
    for (const id of gathered) mainland.walker.remove(id);
    view.populate(found, gathered);
    settled.set(zone, { fixed: found, loose: [], nuts: [] });
    refind(zone);
    // Drzewa pod ścianami domu znikają, więc domy trzeba przymierzyć jeszcze raz.
    if (state.houses.length) standUp();
  };
  /** Rzecz na heksie ma w grze numer liczony w tym heksie, a we wnętrzu i pod wodą po prostu swój. */
  const inGame = <Kind,>({ id }: FieldItem, kind: Kind): { id: number; kind: Kind; zone?: number } => (world.field.place !== "land" ? { id, kind } : isSeabedId(id) ? seabedThing(id, kind) : { id: idInZone(id), kind, zone: zoneOf(id) });
  /** Klatka, którą gracz właśnie wyciąga z wody. */
  let lifted: GameState["buildings"][number] | null = null;
  /** Rzecz złożona do przeniesienia: nie widać jej i nie zajmuje miejsca, póki gracz wybiera nowe. */
  let folded: { id: BuildingId; x: number; z: number } | null = null;
  const isFolded = (one: { id: BuildingId; x: number; z: number }) => folded !== null && one.id === folded.id && one.x === folded.x && one.z === folded.z;
  /** Otwarte skrzynie. Zamykają się same, gdy gracz odejdzie na dłużej. */
  const lids = createLids(testing && params.has("wieko") ? number("wieko", 180) * 1000 : LID.shut);
  /** Jak wyglądała woda w obozie, gdy był rysowany ostatni raz, i kiedy to sprawdzić. */
  let waterSeen = "", waterAt = 0;
  const showCamp = () => {
    waterSeen = waterLook(state);
    const blocks = structures();
    standUp();
    // Rzecz w rękach rysuje się osobno, bo co chwilę zmienia miejsce.
    view.setCamp(hauled ? { ...state, stores: state.stores.filter((_, i) => !isHauled("store", i)), boats: state.boats.filter((_, i) => !isHauled("raft", i)) } : lifted || folded ? { ...state, buildings: state.buildings.filter((one) => one !== lifted && !isFolded(one)) } : state, blocks, mainland.walker, lids.isOpen);
  };
  const gear = () => ({ fins: wears(state, "fins") });
  const show = (yaw: number | null) => {
    settleHerd();
    if (state.sailing !== null || state.dive) view.setDiving(gear());
    view.enter(world, new Set(state.gathered[placeKey(state)] ?? []), player, yaw);
    showCamp();
  };

  if (saved && state.site !== null) {
    const below = cellarOf(state.site);
    state = { ...state, position: state.position && moveBelow(below, state.position) };
  }
  if (saved && state.dropped.some((one) => one.site !== null)) state = { ...state, dropped: state.dropped.map((one) => (one.site === null ? one : moveBelow(cellarOf(one.site), one))) };
  let world = load();
  const isDry = (p: Point) => mainland.field.heightAt(p.x, p.z) > 0.2;
  /** Stworzenia na wyspach. Każdy heks dostaje swoje, gdy gracz się zbliży. */
  const wildlife = createHerd(mainland.walker, isDry, state.seed), peopled = new Map<number, Spawn[]>();
  const village = isles.stations.find((o) => o.kind === "village")!;
  const seaLife = createSeaLife(state.seed, sharkLairs(state.seed, islandCenters, isles.shoreAt));
  /** Mieszkańcy osady. */
  const folk = createFolk(village, isles), giftStone = village.toWorld(GIFT_STONE.x, GIFT_STONE.z);
  /** Z kim gracz może teraz porozmawiać. */
  const neighbour = (reach = 2.6): Animal | null => (herd !== wildlife || state.sailing !== null || state.swimming || state.raid?.seen ? null
    : wildlife.near().filter((one) => isPerson(one.spawn) && one.peace && !one.hidden && !one.asleep && one.mood !== "dead" && distanceTo(one) < reach).sort((a, b) => distanceTo(a) - distanceTo(b))[0] ?? null);
  /** Dzika kura albo koza, którą gracz może teraz oswoić. */
  const stray = (): Animal | null => (herd !== wildlife || state.sailing !== null || state.swimming || state.carrying ? null
    : wildlife.near().filter((one) => one.spawn.kind === "goat" && !one.spawn.yard && !one.hidden && distanceTo(one) < FARM.reach).sort((a, b) => distanceTo(a) - distanceTo(b))[0] ?? null);
  /** Dzika kura albo kogut w pobliżu: przy niej są dwa przyciski, „Złap” i „Zabij”. */
  const HEN_CLOSE = 3;
  const wildBird = (): Animal | null => (herd !== wildlife || state.sailing !== null || state.swimming || state.carrying ? null
    : wildlife.near().filter((one) => isBird(one.spawn.kind) && !one.spawn.yard && !one.hidden && one.mood !== "dead" && distanceTo(one) < FARM.offer).sort((a, b) => distanceTo(a) - distanceTo(b))[0] ?? null);
  /** Łapanie: ręce same się opróżniają, a kurę chwyta się, gdy jest dość blisko. */
  function catchBird(one: Animal): void {
    if (busy) return;
    sheathed = null;
    const armed = state.hand !== null || state.offhand !== null;
    for (const side of ["right", "left"] as const) if (state[side === "right" ? "hand" : "offhand"] && !apply(hold(state, null, side))) return;
    if (distanceTo(one) < FARM.grab) { if (apply(tame(state, beastOf(one)))) countSlain(); }
    else hud.say(armed ? "Broń schowana. Dogoń kurę i jeszcze raz dotknij „Złap”." : "Za daleko. Dogoń kurę i jeszcze raz dotknij „Złap”.");
  }
  /** Zabijanie: wyjmuje się broń przygotowana do walki, a z bliska od razu pada cios. */
  function slay(one: Animal): void {
    if (busy) return;
    if (distanceTo(one) < lungeOf(weaponOf(state)) + FIGHT.reach + FARM.strike) return fight(one);
    sheathed = null;
    const weapon = weaponOf(state);
    if (weapon && weapon !== state.hand) apply(hold(state, weapon));
    hud.say("Dogoń kurę i uderz.");
  }
  async function befriend(one: Animal): Promise<void> {
    if (busy) return;
    const beast = beastOf(one), result = await toil("Karmisz kozę…", FARM.tame, () => tame(state, beast), one);
    if (result && apply(result)) { countSlain(); penIn(); }
  }
  /** Zwierzęta przy domkach, takie jak w stanie gry. */
  let penned = "";
  const penIn = () => {
    const yard = yardOf(state), sign = JSON.stringify(yard);
    if (sign === penned) return;
    penned = sign;
    wildlife.dismiss(({ yard: at }) => at !== undefined);
    wildlife.add(yard);
  };
  const said = new Map<number, number>();
  /** Rozmowa: najpierw przywitanie, potem każdy ma swoje słowa. Zakładka z osadą otwiera się razem z nimi. */
  function talk({ person }: Spawn): void {
    if (person === undefined) return;
    const { name, role } = people[person]!;
    if (!state.tribe.met) {
      if (!apply(greet(state))) return;
      panel.speak({ name, role: roles[role], line: welcome });
    } else {
      const turn = said.get(person) ?? 0;
      said.set(person, turn + 1);
      panel.speak({ name, role: roles[role], line: lineOf(state, person, turn) });
    }
    panel.open("tribe");
  }
  /** Najazd kanibali: łodzie, napastnicy i oszczepy w locie. */
  const raiders = createRaiders(mainland.walker, isDry, createRoute(mainland.walker, isDry), state.seed), darts: Flight[] = [], pebbles: Flight[] = [], nextSling = new Map<string, number>();
  let landing: { of: string; spot: Landing } | null = null, joinAt = 0;
  const landingNow = (heart: Position): Landing => { const of = `${heart.x},${heart.z}`; if (landing?.of !== of) landing = { of, spot: landingFor(isles, heart) }; return landing.spot; };
  /** Manty i żółwie przy najbliższym kawałku dna. */
  let visitors: { spot: number; at: (time: number) => readonly Animal[] } | null = null;
  const callVisitors = () => {
    const spot = state.site === null && isles.shoreAt(player.x, player.z) < -20 ? seabed.spotAt(player) : -1;
    if (spot === (visitors?.spot ?? -1)) return;
    const { center, sea: { depth, seed, wreck } } = spot < 0 ? { center: player, sea: { depth: 0, seed: 0, wreck: 0 } } : seabed.pieceAt(spot);
    visitors = spot < 0 || depth < 7 ? spot < 0 ? null : { spot, at: () => [] } : { spot, at: visitorsOf({ center, depth, seed, wreck, heightAt: seabed.heightAt }) };
  };
  let herd: Herd | null = null, struck = -Infinity, hissed = -Infinity;
  const beastOf = ({ x, z, spawn: { id, kind, zone } }: Animal): Beast => ({ id, kind, at: { x, y: world.walker.footing({ x, z }), z }, ...(zone !== undefined && { zone }) });
  /** Uzgadnia ze stanem gry, kto jest pokonany. */
  const countSlain = () => {
    if (!herd) return;
    const beaten = new Set(fallen(state).map((nth) => raiderId(state.raid!, nth)));
    herd.setSlain((spawn) => (spawn.raider !== undefined && state.raid ? beaten.has(spawn.id) : isSlain(state, spawn) || (isFarmAnimal(spawn.kind) && !spawn.yard && isTamed(state, spawn))));
  };
  let inmates: Spawn[] = [];
  // ?stwor=wildBoar stawia kilka kroków przed graczem jedno stworzenie, do testów i zrzutów ekranu, a kilka po przecinku stają obok siebie.
  let guests = (params.get("stwor") ?? "").split(",").filter((one): one is CreatureId => Object.hasOwn(creatures, one));
  const invite = (spawns: Spawn[], zone?: number) => {
    // Z &spokoj nie ma nikogo poza nim.
    if (testing && params.has("spokoj")) spawns.length = 0;
    const angle = number("kat", state.site === null ? 200 : 0) * (Math.PI / 180) + facing() + Math.PI + number("obok", 0) * (Math.PI / 180), away = number("dalej", 7);
    guests.forEach((kind, i) => {
      const aside = (i - (guests.length - 1) / 2) * 2.2;
      spawns.push({ id: spawns.length, kind, x: player.x + Math.sin(angle) * away + Math.cos(angle) * aside, z: player.z + Math.cos(angle) * away - Math.sin(angle) * aside, ...(zone !== undefined && { zone }) });
    });
    guests = [];
  };
  /** We wnętrzu kąt z adresu testowego liczy się od kierunku, w który ustawione są schody. */
  const facing = () => (world.field.place === "site" ? world.field.spot.turn : 0);
  /** Stworzenia z miejsca, w którym jest teraz gracz. */
  const settleHerd = () => {
    if (world.field.place === "land") herd = wildlife;
    else if (world.field.place === "site") {
      const { field, walker } = world;
      inmates = spawnInside(field).filter(({ kind }) => !isAtRest(state, kind));
      invite(inmates);
      herd = createHerd(walker, (p) => field.heightAt(p.x, p.z) > (field.waterAt?.(p.x, p.z) ?? 0) + 0.2, field.seed, inmates);
    } else herd = null;
    countSlain();
  };
  /** Punkt na wodzie przy heksie, na którym gracz był ostatnio. */
  const offshore = () => launchPoint(sea, isles.landing(zoneCenter(state.zone)));
  const origin = world.field.place === "land" ? zoneCenter(state.zone) : { x: 0, z: 0 };
  const begins: Point = world.field.place !== "land" ? world.field.start : state.sailing !== null ? offshore() : isles.fields[state.zone]!.start;
  let player: Position = testing && params.has("pomost") && state.position ? state.position : testing && world.field.place === "site" ? world.field.toWorld(number("x", world.field.local.start.x), number("z", world.field.local.start.z)) : testing ? settling !== null ? village.toWorld(number("x", 0), number("z", 26)) : { x: origin.x + number("x", begins.x - origin.x), z: origin.z + number("z", begins.z - origin.z) } : state.position ?? begins;
  {
    // Najbliższe heksy od razu, reszta w tle, od najbliższej.
    const near = world.field.place === "land" ? player : zoneCenter(state.zone), away = (zone: number) => -depthInZone(zone, near);
    const order = zones.map((_, id) => id).sort((a, b) => away(a) - away(b)), first = order.filter((id) => away(id) < AT_ONCE);
    for (const id of first) populate(id, scatterField(isles, id));
    scatterAll(isles, order.filter((id) => !first.includes(id)), populate);
  }
  /** Ruch łodzi, gdy gracz jest na morzu. */
  let voyage: Voyage | null = null;
  const setSail = (at: Point, heading: number) => {
    voyage = { ...at, heading, speed: 0 };
    player = at;
  };
  /** Pływanie pod wodą. Null, gdy gracz jest na lądzie, na łodzi albo ma głowę nad wodą. */
  let under: { diver: Diver; at: Point3; key: string; near: Point } | null = null;
  const goneFrom = (spot: number) => state.gathered[wreckKey(spot)] ?? [];
  /** Nurek w tym miejscu morza: zna dno, wraki i zwierzęta wokół siebie, bez tego, co już zabrane. */
  const diverAt = (p: Point) => { const { key, pieces } = seabed.around(p); return { key, near: { x: p.x, z: p.z }, diver: createDiver(seabed.waters(p), pieces.flatMap(({ spot }) => goneFrom(spot).map((id) => seabedId(spot, id)))) }; };
  const goUnder = (at: Point3) => {
    under = { ...diverAt(at), at };
    voyage = null;
    player = { x: at.x, z: at.z };
    view.setDive({ solid: (x, y, z) => under?.diver.solid({ x, y, z }) ?? false });
  };
  /** Zwierzęta z dna w pobliżu, gdy gracz patrzy na nie z góry. */
  let shallows: { diver: Diver; key: string; near: Point } | null = null;
  const seaBeasts = () => {
    if (under) return under.diver;
    if (state.site !== null || isles.shoreAt(player.x, player.z) > 25) return (shallows = null);
    if (!shallows || distanceTo(shallows.near) > 15) shallows = diverAt(player);
    return shallows.diver;
  };
  // Z ?morze=small&wrak=3 rejs zaczyna się przy tym wraku (`obok` i `dalej` w metrach od niego), a z &wplaw gracz płynie tam bez tratwy.
  const nearWreck = testing && params.has("morze") ? sea.wrecks[number("wrak", -1)] : undefined;
  if (nearWreck) player = { x: nearWreck.x + number("obok", 0), z: nearWreck.z + number("dalej", 0) };
  if (nearWreck && params.has("wplaw")) state = { ...state, sailing: null, boats: [], swimming: true };
  view.sea.setGone(goneFrom);
  if (state.dive) goUnder({ x: state.position!.x, z: state.position!.z, y: testing ? number("y", state.dive.y) : state.dive.y });
  else if (state.sailing !== null) {
    setSail(player, nearWreck ? Math.PI : seaward(sea, player));
  } else if (saved && (state.position || world.field.place === "land")) {
    standUp();
    player = saved.swimming && state.position ? state.position : world.walker.arrival(state.position ?? begins, state.position ? -0.1 : undefined);
  }
  state = { ...state, position: player };
  const outlines = islands.map((_, island) => outlineIsland(isles, island));
  const compass = createCompass(element("compass")), nameStars = createStarName(element("stars"));
  let surveyed: Point | null = null;
  /** Zapisuje na mapie okolicę gracza, najwyżej raz na kilkanaście metrów. */
  let mapped = "";
  const noteLand = () => {
    const inside = world.field.place === "site" && state.site !== null ? world.field : null;
    if (inside) {
      // Plan podziemi dorysowuje się, gdy gracz wejdzie na następną kratkę albo zapali światło.
      const { i, j } = cellUnder(inside, player), lit = hasLight(state) || (inside.isLow(player) && isRunning(state)), key = `${inside.site}/${i}/${j}/${lit}`;
      if (key !== mapped) { mapped = key; state = surveyCave(state, inside.site, corridorsSeen(inside, player, lit, (lock) => isUnlocked(state, lock))); }
      return;
    }
    if (state.site !== null || state.dive || (surveyed && Math.hypot(player.x - surveyed.x, player.z - surveyed.z) <= 15)) return;
    surveyed = { x: player.x, z: player.z };
    state = survey(state, surveyed);
  };
  const minimap = createChart(false, outlines);
  minimap.mark(sea.wrecks);
  element("minimap").append(minimap.element);
  show(settling !== null ? (number("kat", 0) * Math.PI) / 180 + village.turn : voyage && !params.has("kat") ? (voyage as Voyage).heading + Math.PI : number("kat", state.site === null && !state.dive ? 200 : 0) * (Math.PI / 180) + facing());
  // ?wgore=40 unosi wzrok o tyle stopni, do oglądania nieba.
  if (testing && params.has("wgore")) view.look(0, -view.pitch() - (number("wgore", 0) * Math.PI) / 180);
  let target: Target | null = null;
  /** Wejścia, o których gracz już wie. */
  const spotted = new Set<number>(), spottedWrecks = new Set<number>();
  /** Praca przy ognisku lub łodzi, którą proponuje duży przycisk. */
  let casting = false, errand: (() => void) | null = null, /** Druga czynność na osobnym kółku, gdy duży przycisk ma już co innego. */ spare: (() => void) | null = null;
  /** Kółka nad dużym przyciskiem zajmują miejsca po kolei, w tej kolejności. */
  const RING = ["box-carry", "box-stow", "fish", "also", "aim", "jab", "upgrade", "split", "kindle", "boat-open", "stroll", "lift", "fold", "raze", "haul"] as const;
  const arrangeRing = () => {
    let slot = 0;
    for (const id of RING) {
      const one = element(id);
      if (one.hidden) continue;
      one.dataset.slot = String(Math.min(slot++, 5));
      one.classList.toggle("wordy", id !== "also" && one.textContent!.length > 16);
    }
  };
  const showSpare = (other: { verb: string; detail: string; run: () => void } | null) => {
    spare = other?.run ?? null;
    element("also").hidden = !other;
    if (!other) return;
    const put = (id: string, text: string) => { if (element(id).textContent !== text) element(id).textContent = text; };
    put("also-verb", other.verb);
    put("also-name", other.detail);
  };
  element("also").addEventListener("click", () => { element("also").blur(); if (!busy) spare?.(); });
  let busy = false, saveWarned = false;
  /** Na tej mapie odrosło jedzenie, więc trzeba ją pokazać na nowo. */
  let outdated = false;
  /** Otwarte okno zatrzymuje zegar i postać. */
  const resting = () => menu.isOpen() || workshop?.isOpen() || panel.isOpen() || !element("bed").hidden;
  /** Łódź zsuwa się na wodę albo wjeżdża na brzeg. */
  let glide: { from: Point; to: Point; time: number; done: () => void } | null = null;
  const slide = (from: Point, to: Point, heading: number) => new Promise<void>((done) => {
    setSail(from, heading);
    glide = { from, to, time: 0, done };
  });
  /** Przylot helikoptera na końcu gry. */
  /** Odpłynięcie do domu na końcu gry. */
  let farewell: { from: Point; to: Point; turn: number; raft: Raft; time: number } | null = null;

  const fallout = createFallout();
  /** Kamienie z wulkanu lecą także przy pracy i na morzu, ale nie wtedy, gdy gra stoi. */
  const stepVolcano = (dt: number) => {
    const phase = volcanoPhase(state), outside = state.site === null && !state.dive && state.status === "playing";
    // Kto stoi pod dachem stacji albo domu, tego kamienie nie szukają, ale obok dalej spadają.
    const sheltered = roofed(player);
    const landed = resting() ? [] : fallout.step(dt, {
      at: player, pause: phase === "erupting" && outside ? rockPause(player) : null, random: Math.random, idle: busy,
      ground: (p) => (mainland.walker.homes().some((home) => home.distance(p) < 1) || roofed(p) ? null : Math.max(0, mainland.walker.footing(p))),
    });
    for (const rock of landed) {
      const away = distanceTo(rock);
      view.quake(rock.house ? 1 : Math.max(0, 0.75 - away / 24), rock);
      if (rock.house) { showCamp(); continue; }
      if (outside && state.status === "playing") apply(rockLands(state, sheltered ? Infinity : away, rock.y > 0.3 ? { site: null, x: rock.x, y: rock.y, z: rock.z } : null));
    }
    const near = fromCrater(player) < 2600 ? 1 : 0.55;
    view.setVolcano(phase, fallout.rocks(), phase === "erupting" ? near : phase === "warning" ? near * 0.3 : 0);
    document.body.dataset.volcano = phase;
    document.body.dataset.rocks = String(fallout.rocks().length);
  };

  /** Kto budzi się po śmierci obecnego rozbitka. */
  let heir: GameState | null = null;
  /** Gwizdanie przy dłuższej pracy: ile sekund zostało do melodii i czy któraś właśnie może lecieć. */
  let tuneIn = 0, tuneLeft = 0;
  const spanned = ([least, most]: readonly [number, number]) => least + Math.random() * (most - least);
  function whistle(dt: number): void {
    // Pod wodą nie ma czym gwizdać. Jedzenie i picie trwa za krótko, żeby zdążyć.
    const busyLong = !state.swimming && !state.dive && ((job !== null && job.seconds >= WHISTLE.long) || angling !== null || stove !== null);
    tuneLeft = Math.max(0, tuneLeft - dt);
    if (!busyLong) {
      // Przerwana praca urywa melodię.
      if (tuneLeft > 0) { sound.tune(null); tuneLeft = 0; }
      if (tuneIn <= 0) tuneIn = spanned(WHISTLE.after);
      return;
    }
    tuneIn -= dt;
    if (tuneIn > 0) return;
    const kinds = tunes[buildOf(state.look ?? "curly") === "woman" ? "woman" : "man"];
    sound.tune(kinds[Math.floor(Math.random() * kinds.length)]!);
    tuneLeft = 6;
    tuneIn = spanned(WHISTLE.rest);
  }
  const sound = createSound(), music = createMusic(), scape = createScape(sound);
  createPresses(sound);
  view.onCry((at, gain) => scape.at(at, { id: "gull", gain }, GULLS.hears));
  view.onDoor(({ kind, middle }, opens) => scape.at(middle, doorCue(kind, opens)));
  /** Czy postać była w wodzie przy ostatnim rysowaniu. */
  let wasWet = false;
  /** Do wody wskakuje się z harpunem w ręce, a na brzegu wraca to, co było wcześniej. */
  let dryHand: { hand: ItemId | null } | null = null;
  function armSwimmer(): void {
    if (state.carrying) return;
    const wet = state.swimming || state.dive !== null;
    if (wet && !dryHand) {
      const spear = (["speargun", "harpoon"] as const).find((id) => countItem(state, id) > 0);
      dryHand = { hand: state.hand };
      if (spear && state.hand !== "speargun" && state.hand !== "harpoon") apply(hold(state, spear));
    } else if (!wet && dryHand) {
      const { hand } = dryHand;
      dryHand = null;
      if (hand !== state.hand && (hand === null || countItem(state, hand) > 0) && (state.hand === "harpoon" || state.hand === "speargun")) apply(hold(state, hand));
    }
  }
  const apply = (result: TurnResult): boolean => {
    if (state.minute < EVENING && result.state.minute >= EVENING && !isNight(result.state)) hud.say("Robi się późno. O 20:00 zapadnie noc i zaczną krążyć zwierzęta.");
    const before = state.gathered, { hunted } = state;
    state = result.state;
    // Nieśmiertelny rozbitek z wersji deweloperskiej jest zawsze syty i wypoczęty.
    if (lab?.undying && state.status !== "won") state = { ...state, status: "playing", health: 100, hunger: 100, thirst: 100, stamina: 100 };
    if (state.hunted !== hunted && result.events.some((e) => e.type === "creatureSlain" || e.type === "dayStarted")) countSlain();
    // Po zabiciu przycisk prawie od razu przechodzi na oprawianie.
    if (result.events.some((e) => e.type === "creatureSlain")) struck = Math.min(struck, performance.now() / 1000 - FIGHT.calm + 0.5);
    for (const event of result.events) {
      const text = describe(event, tells(state));
      if (text) hud.say(text);
      if (event.type === "damaged") hud.flash();
      if (event.type === "stalked") stalk(event.animal, event.woke === true);
      // Kura, która wyrwała się z rąk, wraca na łąkę i ucieka od gracza.
      if (event.type === "henFled" && event.id !== undefined) { countSlain(); wildlife.release(event.zone!, event.id, { x: player.x + inFront().x, z: player.z + inFront().z }); }
      const cue = cueOf(event, { armed: state.hand !== null, shielded: state.offhand !== null && items[state.offhand].block !== undefined });
      if (cue) scape.play(cue);
      if (event.type === "torchLit" && !event.source) view.swapTorch();
      if (event.type === "milestoneReached") { const goal = tells(state) && nextGoal(state); if (goal) hud.say(`🏁 Następny cel w dzienniku: ${goal.text}`); }
      if (event.type === "tremor" || event.type === "eruptionStarted") view.quake(event.type === "tremor" ? 0.8 : 1);
      if (event.type === "houseStruck") {
        // Gdy gracz to widzi, dach znika dopiero wtedy, gdy kamień doleci.
        const home = mainland.walker.homes().find((one) => one.distance(event.at) < 1);
        if (home && state.site === null && !state.dive && distanceTo(event.at) < 150) fallout.strike({ ...event.at, y: home.base + (event.level + 1) * STOREY });
        else showCamp();
      }
      if (event.type === "dayStarted" || event.type === "eruptionOver") for (const zone of settled.keys()) overdue.add(zone);
      if (event.type === "nightFell") hud.say(describeRisk(nightRisk(state)));
      if (event.type === "fireOut" || event.type === "fireLow" || event.type === "fireTended" || event.type === "raidReport") showCamp();
      if (event.type === "dayStarted") { const busyOnes = new Set(wildlife.near().filter(({ mood }) => mood !== "calm" && mood !== "dead").map(({ spawn }) => spawn)); wildlife.dismiss((spawn) => spawn.stalker === true && !busyOnes.has(spawn)); }
      if (event.type === "dayStarted" || event.type === "nightFell") { if (state.buildings.some(({ crop, trap }) => crop || trap)) showCamp(); }
      if (event.type === "foodRegrown") for (const key of event.zones) {
        if (!zones[key]) { outdated ||= key === placeKey(state) || key >= wreckKey(0); continue; }
        const left = new Set(state.gathered[key]), back = (before[key] ?? []).filter((id) => !left.has(id)).map((id) => worldId(key, id));
        mainland.walker.restore(back);
        view.restore(back);
      }
    }
    hud.update(state);
    panel.update(state);
    if (!saveGame(store, state) && !saveWarned) {
      saveWarned = true;
      hud.say("Nie udało się zapisać gry. Po zamknięciu strony zacznie się od nowa.");
    }
    view.setBackpack(wornPack(state));
    view.setClothes(wornIds(state));
    view.setTime(state.minute, state.day);
    view.setWeather(state.weather, houseCover(state) !== null);
    view.setBreeze(windAhead(state));
    showHands();
    quickbar.draw(state);
    const diving = state.dive !== null;
    // Plecak otwiera się też w wodzie, żeby dało się zmienić butlę albo ją założyć.
    element("bag-open").hidden = false;
    element("recipes-open").hidden = false;
    element("map-open").hidden = diving || state.swimming;
    element("minimap").hidden = state.sailing === null || diving;
    document.body.classList.toggle("at-sea", state.sailing !== null && !diving);
    document.body.classList.toggle("diving", diving);
    // Butla w plecaku nie daje powietrza, a łatwo o tym zapomnieć.
    const wet = diving || state.swimming;
    if (wet && !wasWet && tells(state) && !tanksOn(state).length && tanksIn(state.inventory).some((one) => airIn(one) > 0)) hud.say("🧯 Butla działa dopiero na plecach. Załóż ją w zakładce „Ubranie”.");
    wasWet = wet;
    document.body.classList.toggle("in-tunnel", state.tunnel !== null);
    if (diving || state.swimming) view.setDiving(gear());
    if (state.status !== "playing") {
      endJob(false);
      busy = true;
      panel.close();
      stopPlacing();
      element("bed").hidden = true;
      const loss = result.events.find((e) => e.type === "gameLost");
      const won = state.status === "won", { itemsCrafted } = state.stats;
      // Następny rozbitek jest zapisany od razu, więc zamknięcie strony na tym ekranie niczego nie psuje.
      if (!won && heirsAllowed(state)) heir = nextCastaway(state, { turn: 0.4, ...remains() });
      if (!won) buryWorld(store, state);
      saveGame(store, heir ?? state);
      element("again").textContent = heir ? "Obudź się jako kolejny rozbitek" : state.mode === "real" && !won ? "Zacznij w nowym świecie" : "Zacznij od nowa";
      element("end-title").textContent = won ? "Udało się! Wracasz do domu" : "Nie udało się przetrwać";
      element("end-text").textContent = won
        ? `Odpływasz z archipelagu w ${state.day}. dniu.\nOdkryte wyspy: ${islands.filter((_, island) => zones.some((zone, id) => zone.island === island && state.discovered[id])).length} z ${islands.length}.\nWykonane rzeczy: ${itemsCrafted}. Odkryte okolice: ${state.discovered.filter(Boolean).length} z ${zones.length}.${countItem(state, "gold") > 0 ? `\nWyłowiony skarb: 🪙 ${countItem(state, "gold")} monet.` : ""}${truth(state) ? `\n${truth(state)}` : ""}`
        : `Twoja przygoda skończyła się w ${state.day}. dniu.${loss ? `\nPrzyczyna: ${causes[loss.cause]}.` : ""}${heir ? `\nMorze wyrzuca na plażę kolejną osobę.${heir.stores.length > state.stores.length ? ` ${stores.bundle.icon} Twoje rzeczy czekają ${state.site !== null ? "przed wejściem do podziemi" : state.sailing !== null || state.swimming ? "na brzegu" : "tam, gdzie leżysz"}.` : ""}` : ""}`;
      element("end").hidden = false;
      element("again").focus();
    }
    return !result.events.some((e) => e.type === "actionRejected");
  };
  const hud = createHud(element);

  const problemOf = (result: TurnResult): Rejection | null => result.events.find((e) => e.type === "actionRejected")?.reason ?? null;
  const distanceTo = (o: Point) => Math.hypot(o.x - player.x, o.z - player.z);
  const inFront = () => view.toWorld(0, -1);
  /** Kierunek w stronę morza. */
  const toSea = (from: Point): Point => { const angle = seaward(sea, from); return { x: Math.sin(angle), z: Math.cos(angle) }; };

  /** Skraj plaży startowej, do którego dochodzą fale. */
  const washedUp = (): Position => {
    const way = toSea(player);
    let p: Point = player;
    for (let i = 0; i < 400 && isles.shoreAt(p.x, p.z) > 2; i++) p = { x: p.x + way.x * 0.5, z: p.z + way.z * 0.5 };
    return mainland.walker.arrival(p);
  };

  /** Trwająca praca. Mierzy ją pętla gry, więc zegar idzie w tym czasie zwykłym tempem i zwierzę może ją przerwać. */
  let job: { text: string; time: number; seconds: number; done: (finished: boolean) => void } | null = null;
  /** Śpiąca postać: z czym się położyła i ile czasu minęło od ostatniego kawałka snu. */
  /** Postać leży: zegar płynie jak zwykle, a zdrowie wraca szybciej. */
  let dozing = false;
  const endJob = (finished: boolean) => {
    stopFishing();
    stopCooking();
    if (!job) return;
    const { done } = job;
    job = null;
    element("work-stop").hidden = true;
    hud.setWork(null);
    view.setWork(null);
    // Przerwana praca od razu oddaje sterowanie, bo ugryzienie nie ma po sobie żadnej scenki, która by je oddała.
    if (!finished) busy = action.disabled = false;
    done(finished);
  };
  /** Którym narzędziem postać macha przy zbieraniu, a którym przy wytwarzaniu. Null to praca rękami. */
  const isGatherable = (kind: string): kind is NodeKind => Object.hasOwn(gatherNodes, kind);
  /** Czy na tę rzecz nie ma teraz czym pracować. Nóż zastępuje raz ostrze z muszli. */
  const lacksTool = (kind: NodeKind): boolean => {
    const { needs, orNeeds } = gatherNodes[kind], has = (id: ItemId) => countItem(state, id) > 0;
    return needs !== undefined && !has(needs) && !(orNeeds && has(orNeeds)) && !(needs === "knife" && has("shellBlade"));
  };
  const jobAt = (kind: NodeKind): Job | null => {
    const { needs: tool, orNeeds: other } = gatherNodes[kind], used = tool && countItem(state, tool) === 0 && other ? other : tool;
    return isTree(kind) ? "axe" : used && isJob(used) && used !== "axe" ? used : null;
  };
  /** Co słychać przy pracy: narzędzie, woda albo null, gdy to same ręce. */
  let chore: string | null = null, /** Metal w kuźni kuje się na kowadle. */ forging = false;
  /** Postać pracuje przez kilka sekund, a wynik przychodzi na końcu. Null oznacza, że nic z tego nie wyszło. */
  async function toil(text: string, effort: number, run: () => TurnResult, at: Point, tool: Job | null = null, cage?: { look: TrapLook; turn: number }, seconds = jobSeconds(effort), food?: Meal): Promise<TurnResult | null> {
    if (rival()) { hud.say(BRAWL); return null; }
    const first = run();
    if (problemOf(first)) { apply(first); return null; }
    // Otwarte okno zatrzymuje czas, a pracę ma być widać.
    panel.close();
    busy = action.disabled = true;
    chore = tool ?? ("kind" in at && at.kind === "water" ? "water" : null);
    view.setWork({ at, job: tool, ...(food && { food }), cage: cage && { ...cage, seconds } }, player);
    hud.setWork(text);
    element("work-stop").hidden = false;
    if (!(await new Promise<boolean>((done) => { job = { text, time: 0, seconds, done }; }))) {
      hud.say("Praca przerwana.");
      return null;
    }
    busy = action.disabled = false;
    // Stan mógł się zmienić w trakcie, więc liczymy wynik od nowa.
    const result = run();
    if (!problemOf(result)) return result;
    apply(result);
    return null;
  }

  /** Zamyka plecak i pokazuje, jak postać je. Z ładunkiem w rękach i przy sterze je się od razu, bez scenki. */
  async function eat(id: ItemId, apart?: number): Promise<void> {
    if (busy) return;
    const now = () => consume(state, id, apart);
    // Łyk kawy to chwila, więc da się ją wypić także w środku walki.
    if (items[id].boost || hauled || state.carrying || state.sailing !== null || state.swimming || state.dive) { const done = apply(now()); if (done) panel.close(); return; }
    const move = mealMove(id), opener = openerOf(state);
    const result = await toil(`${move === "dress" ? "Opatrujesz się" : isDrink(id) ? "Pijesz" : "Jesz"}: ${mealName(id)}`, 0, now, { ...player }, move, undefined, mealSeconds[move], { id, ...(opener && { opener }) });
    if (result) apply(result);
  }

  /** Czy most da się w ogóle zrobić, sprawdza się na próbnej długości: prawdziwą zna dopiero brzeg rzeki. */
  const someSpan = (id: RecipeId) => (onRiver(id) ? { deck: 1, ...(isCrossing(id) && { span: 9 }) } : {});

  /** Robota w rękach: postać obraca się bokiem do kamery, żeby było widać, co robi. Z oczu patrzy tam, gdzie gracz. */
  const facingUs = (): Point => { const way = inFront(), turn = ownEyes ? 0 : 2.3; return { x: player.x + way.x * Math.cos(turn) + way.z * Math.sin(turn), z: player.z + way.z * Math.cos(turn) - way.x * Math.sin(turn) }; };
  /** Jeden krok wytwarzania: ruch, a na końcu gotowa rzecz w dłoni. `null`, gdy nic z tego nie wyszło. */
  async function craftStep({ id, times, set, seconds }: CraftStep, text: string, at?: Point, spot?: Omit<Place, "zone">): Promise<TurnResult | null> {
    const { job, food } = handworkOf(state, id, set, seconds), crank = job === "crank" ? state.buildings.filter((one) => one.id === "decorticator").sort((a, b) => distanceTo(a) - distanceTo(b))[0] : undefined, way = inFront();
    return toil(text, planCraft(state, id, times, set).work, () => craft(state, id, spot, times, set, dropSpot()), at ?? crank ?? (food && isHandMove(job) ? facingUs() : { x: player.x + way.x, z: player.z + way.z }), job, undefined, seconds, food);
  }
  /** Po kolei robi półprodukty, których brakuje, każdy osobno. Fałsz, gdy coś przerwało. */
  async function craftParts(steps: readonly CraftStep[], all = steps.length): Promise<boolean> {
    for (const [i, step] of steps.entries()) {
      const result = await craftStep(step, all > 1 ? `Krok ${i + 1} z ${all}: ${recipeName(step.id)}` : recipeName(step.id));
      if (!result || !apply(result)) return false;
    }
    return true;
  }

  /** Robi rzecz z receptury. Budowlę najpierw ustawia się cieniem, chyba że jej miejsce jest już znane (`known`). */
  async function make(id: RecipeId, times = 1, set?: number, known?: Omit<Place, "zone">): Promise<void> {
    if (busy || (placing && !known)) return;
    // Pieczeni trzeba dopilnować, nie robi się sama.
    const raw = rawOf(id);
    if (raw) return bake(raw);
    const { result: made, category } = recipes[id], { work: effort } = planCraft(state, id, times, set), wasOpen = panel.isOpen();
    let spot = known;
    const base = recipes[id].upgrades ? state.buildings.find((one) => one.id === recipes[id].upgrades && distanceTo(one) <= CAMP_RANGE) : undefined;
    if (base) { panel.close(); spot = { x: base.x, z: base.z, turn: base.turn }; }
    else if (made.kind !== "item" && !spot) {
      const refused = craft(state, id, { x: player.x, z: player.z, turn: 0, ...someSpan(id) }, times, set, dropSpot());
      if (problemOf(refused)) return void apply(refused);
      panel.close();
      if (made.id !== "pier" && !onRiver(made.id)) return startPlacing(thingProject(made, {
        effort, settle: (place) => make(id, times, set, place),
        ready: (place) => problemOf(craft({ ...state, position: player }, id, place, times, set, dropSpot())) === null,
      }));
      const others = onRiver(made.id) ? [...world.walker.obstacles(player), ...world.walker.obstacles({ x: player.x + inFront().x * 12, z: player.z + inFront().z * 12 }), ...state.buildings.filter(({ id }) => isCrossing(id)).flatMap(bridgeBlocks)] : world.walker.obstacles(player);
      const found = made.id === "waterMill" ? waterMillSpot(isles, player, inFront(), others) : onRiver(made.id) ? bridgeSpot(isles, player, inFront(), others) : pierSpot(isles, state.buildings, player, others, true, inFront());
      if (!found) return hud.say(onRiver(made.id) ? "Stań na brzegu rzeki, przodem do wody. Gdy drzewo albo skała stoi na drodze, przejdź kawałek dalej." : "Stań na plaży, blisko wody, albo na końcu pomostu.");
      spot = found;
    }
    const steps = craftSteps(state, id, times, set, spot, dropSpot()), last = steps.at(-1)!, all = steps.length;
    if (!(await craftParts(steps.slice(0, -1), all))) return;
    const doing = recipes[id].dig ? "Kopiesz…" : made.kind !== "item" ? "Budujesz…" : category === "food" ? "Gotujesz…" : "Pracujesz…", result = await craftStep(last, all > 1 ? `Krok ${all} z ${all}: ${recipeName(id)}` : doing, spot, spot);
    if (!result) return;
    apply(result);
    // Nowe narzędzie albo broń od razu ląduje w pustej ręce.
    const side = made.kind !== "item" ? undefined : isStuck(made.id) && state.hand !== null ? "left" : sideOf(made.id);
    if (made.kind === "item" && side && inHand(state, side) === null && !state.carrying && typeof items[made.id].hold === "number" && (items[made.id].category === "tool" || isStuck(made.id)) && countItem(state, made.id) > 0) {
      // Z kilku noży do ręki idzie ten nowy, a nie najbardziej zużyty.
      const better = makeOf(made.id, recipes[id].wear), fresh = better && state.inventory.filter((one) => one.id === made.id && one.make === better).at(-1);
      apply(hold(state, made.id, side, fresh ? fresh.apart : undefined));
    }
    // Kto robi coś z panelu, zwykle chce zrobić więcej.
    if (!spot && wasOpen && state.status === "playing") panel.open();
    if (!spot) return;
    showCamp();
    // Skrzynia jest niska i zasłoniłaby ją sama postać, więc kamera patrzy trochę obok niej.
    const aside = made.kind === "store" ? 0.75 : 0, x = spot.x - player.x, z = spot.z - player.z;
    view.lookAt(player, { x: player.x + x * Math.cos(aside) + z * Math.sin(aside), z: player.z + z * Math.cos(aside) - x * Math.sin(aside) });
  }

  /** Praca przy zbieraczu, studni albo grządce. */
  async function tend(text: string, effort: number, index: number, run: () => TurnResult): Promise<void> {
    if (busy) return;
    const result = await toil(`${text}…`, effort, run, state.buildings[index]!);
    if (result && apply(result)) showCamp();
  }
  /** Najbliższe stanowisko z własnym oknem, przy którym stoi gracz. */
  const stationNear = () => state.buildings.map((one, index) => ({ index, away: distanceTo(one) - SIZE[one.id], ok: isStation(one.id) })).filter(({ ok, away }) => ok && away <= OPENING).sort((a, b) => a.away - b.away)[0]?.index ?? -1;
  /** Garnek i okienka pieca, kuźni i suszarni. W kuźni słychać przy tym młot. */
  async function tendFire(index: number, job: PotJob): Promise<void> {
    if (busy) return;
    const run = () => tendPot(state, index, job, dropSpot());
    // Czego brakuje do wsadu, to też powstaje najpierw na oczach gracza.
    if (job.do === "cook" && inSlots(job.dish) && problemOf(run()) === null) {
      const parts = craftSteps(state, job.dish, job.times, undefined, undefined, dropSpot()).slice(0, -1);
      if (parts.length && !(await craftParts(parts))) return;
    }
    if (job.do === "cook" && state.buildings[index]?.id === "forge" && problemOf(run()) === null) {
      panel.close();
      forging = true;
      const result = await toil("Kujesz…", 0, run, state.buildings[index]!, "hammer", undefined, 2.5);
      forging = false;
      if (result && apply(result)) showCamp();
      if (state.status === "playing" && stationNear() === index) panel.open("station");
    } else if (apply(run())) showCamp();
  }
  async function kindleHearth(index: number): Promise<void> {
    if (busy) return;
    const source = hearthSource(state), result = await toil(source === "sticks" ? "Pocierasz patyki…" : "Rozpalasz ogień…", source ? KINDLE.work[source] : 0, () => lightHearth(state, index), state.buildings[index]!, source === "sticks" ? "drill" : null);
    if (result && apply(result)) showCamp();
  }
  /** Czym teraz najlepiej dołożyć do tego ognia: najpierw patyki. */
  function feed(index: number, log: Log, count = 1): void {
    if (!busy && state.buildings[index] && apply(feedHearth(state, index, log, count))) showCamp();
  }
  /** Pułapki morskie wyciąga się z wody: klatkę na linie, a sieć rękami. */
  async function haulTrap(text: string, index: number, run: () => TurnResult): Promise<void> {
    if (busy) return;
    const trap = state.buildings[index]!, isCage = trap.id === "cage", sea = isTrap(trap.id) && traps[trap.id].sea;
    // Dopóki klatka jest na linie, w wodzie jej nie ma.
    if (isCage) { lifted = trap; showCamp(); }
    const result = await toil(`${text}…`, TRAPPING.work, run, trap, sea ? "haul" : null, isCage && isSet(trap) ? { look: lookOf(trap.trap), turn: trap.turn } : undefined), done = result !== null && apply(result);
    lifted = null;
    if (isCage || done) showCamp();
  }
  /** Ostrzenie i naprawa. Rzecz jest w rękach, więc postać nigdzie się nie obraca. */
  async function fix(text: string, work: number, act: () => TurnResult): Promise<void> {
    if (busy) return;
    panel.close();
    const result = await toil(text, work, act, player);
    if (result) apply(result);
  }
  const sow = (index: number, kind: ItemId) => tendTo({ what: "sow", index, kind });
  /** Gdzie spada to, co nie zmieści się w plecaku. */
  const feetHere = () => ({ x: player.x, y: world.walker.footing(player), z: player.z });
  /** Praca przy budowli z listy `chores.ts`: grządka, studnia, stojak, pułapka albo zbieracz. */
  function tendTo(chore: Chore): void {
    const { text, work } = choreWork(state, chore), run = () => doChore(state, chore, feetHere());
    void (["haul", "mendTrap", "bait"].includes(chore.what) ? haulTrap(text, chore.index, run) : tend(text, work, chore.index, run));
  }
  const offered = (one: Offer | null): { verb: string; detail: string; run: () => void } | null => one && { verb: one.verb, detail: one.detail, run: () => { const { chore, dig } = one; if (dig) void make(dig); else if (chore) tendTo(chore); else panel.open("bag"); } };
  const here = (): GameState => ({ ...state, position: player });
  let felt: "heat" | "cold" | null = null;

  /** Tusza pod nogami, którą da się oprawić, jako numer w `dropped`. */
  const quarry = () => { const index = state.carrying ? -1 : laidNear(state, world.walker.footing(player)); return index >= 0 && isCarcass(state.dropped[index]!.itemId) && hasTool(state, "knife") ? index : -1; };
  /** Ciała do narysowania. Przeszukane leży jeszcze chwilę, a potem zapada się w ziemię. */
  const lain = new Map<string, Animal>(), fading = new Map<string, { animal: Animal; since: number }>();
  const bodyKey = (kind: CreatureId, id: number, site: number | null) => `${kind}:${id}:${site}`;
  const withBodies = (all: readonly Animal[]): readonly Animal[] => {
    // Po dużym zwierzęciu zostaje tusza, więc ono samo znika, żeby nie było dwóch ciał.
    const near = all.filter((one) => !(one.mood === "dead" && !state.dive && carcassOf(one.spawn.kind)));
    const now = performance.now() / 1000, shown = new Map<string, Animal>();
    for (const one of state.slain ?? []) {
      const key = bodyKey(one.kind, one.id, one.site);
      if (one.site !== state.site) continue;
      let animal = lain.get(key);
      if (!animal || animal.x !== one.x || animal.z !== one.z) lain.set(key, (animal = { ...wake({ id: one.id, kind: one.kind, x: one.x, z: one.z }), mood: "dead", time: 1 }));
      shown.set(key, animal);
    }
    for (const [key, animal] of lain) if (!shown.has(key)) { lain.delete(key); if (!(state.slain ?? []).some((one) => bodyKey(one.kind, one.id, one.site) === key)) fading.set(key, { animal, since: now }); }
    for (const [key, { animal, since }] of fading) {
      const gone = now - since;
      if (gone > 12 || shown.has(key)) fading.delete(key);
      else { animal.time = 1 + Math.max(0, gone - 7); shown.set(key, animal); }
    }
    if (!shown.size) return near;
    return [...near.filter((one) => one.mood !== "dead" || !shown.has(bodyKey(one.spawn.kind, one.spawn.id, state.site))), ...shown.values()];
  };
  /** Przeszukanie ciała albo oprawienie małej zdobyczy. */
  async function rummage(index: number): Promise<void> {
    const one = state.slain?.[index];
    if (busy || !one) return;
    const same = () => (state.slain ?? []).findIndex(({ kind, id, site }) => kind === one.kind && id === one.id && site === one.site);
    const search = isSearched(one.kind);
    const result = await toil(search ? "Przeszukujesz ciało…" : "Oprawiasz zwierzę…", search ? REMAINS.search : HIDES.dress, () => loot(state, same()), one);
    if (result) apply(result);
  }
  /** Oprawianie zwierzęcia, które leży na ziemi. */
  async function butcher(index: number): Promise<void> {
    const one = state.dropped[index];
    if (busy || !one) return;
    // W trakcie pracy zegar kopiuje stan, a numery rzeczy na ziemi się zmieniają, więc tuszę poznajemy po miejscu.
    const same = () => state.dropped.findIndex(({ itemId, x, z }) => itemId === one.itemId && x === one.x && z === one.z);
    const result = await toil("Oprawiasz zwierzę…", HIDES.dress, () => dress(state, same()), one);
    if (result) apply(result);
  }

  const fits = (one: Omit<Place, "zone">) => !isTribal(state.zone) && fenceFits(isles, one, state.buildings, mainland.walker.obstacles(one));
  const fencing = createFencing({
    element, canvas, view, player: () => player, state: () => state, fits,
    done(spots, note) {
      busy = false;
      state = markFence(state, spots);
      showCamp();
      refresh();
      if (note) hud.say(note);
    },
  });
  function drawFence(): void {
    if (busy || fencing.isOpen()) return;
    panel.close();
    busy = true;
    fencing.open();
    refresh();
  }
  const fenceJob = (): { verb: string; detail: string; run: () => void } | null => {
    const offer = fenceOffer(state, player, inFront(), isles, (p) => mainland.walker.obstacles(p));
    if (!offer) return null;
    const { verb, detail } = offer;
    if (offer.do === "mend") return { verb, detail, run: () => void tend("Naprawiasz", offer.effort, offer.index, () => mendFence(state, offer.index)) };
    if (offer.do === "lack") return { verb, detail, run: () => void apply(craft(state, "palisade", { x: player.x, z: player.z, turn: 0 })) };
    nextShade = { kind: offer.id, place: offer.spot };
    return { verb, detail, run: () => void make(offer.id, 1, undefined, offer.spot) };
  };

  /** Na końcu pomostu dostawia się następny odcinek. */
  let nextShade: { kind: BuildingId; place: Point & { turn: number } } | null = null;
  const longerPier = () => {
    const spot = pierSpot(isles, state.buildings, player, world.walker.obstacles(player), false, inFront());
    if (!spot || problemOf(craft(state, "pier", { x: player.x, z: player.z, turn: 0 }))) return null;
    nextShade = { kind: "pier", place: spot };
    return { verb: "Dostaw", detail: `Pomost · ${duration(planCraft(state, "pier").work)}`, run: () => void make("pier") };
  };
  /** Z pomostu do wody: przyciskiem przy krawędzi albo dłuższym parciem na nią. */
  const divePier = (way: Point) => {
    const spot = state.sailing === null && state.site === null && !state.carrying && !hauled ? offEdge(isles, piersOf(state.buildings), player, way) : null;
    return spot && { verb: "Do wody", detail: "Zejdź z pomostu", run: () => { player = spot; state = { ...state, position: player }; edgeFor = 0; refresh(); } };
  };
  let edgeFor = 0;
  /** Z wody na pomost wchodzi się przyciskiem. */
  const climbPier = () => {
    const piers = piersOf(state.buildings), spot = pierUnder(piers, player) || PIER.deck - world.walker.footing(player) < 0.5 ? null : ontoPier(piers, player, 2.4);
    return spot && { verb: "Na pomost", detail: "Wejdź z wody", run: () => { player = spot; state = { ...state, position: player }; if (state.swimming) apply(enterWater(state, false)); refresh(); } };
  };

  async function build(text: string, effort: number, run: () => TurnResult, at?: Point, job: Job = "hammer"): Promise<void> {
    if (busy) return;
    const way = inFront(), result = await toil(`${text}…`, effort, run, at ?? { x: player.x + way.x, z: player.z + way.z }, job);
    if (!result) return;
    apply(result);
    showCamp();
  }

  /** Zmienia widok za zasłoną: nurkowanie albo wyrzucenie na brzeg. */
  async function crossShore(text: string, change: () => number): Promise<void> {
    busy = action.disabled = true;
    panel.close();
    element("fade-text").textContent = text;
    fade.classList.add("on");
    await pause(motion.matches ? 30 : 600);
    const yaw = change();
    state = { ...state, position: player };
    show(yaw);
    apply({ state, events: [] });
    await pause(motion.matches ? 30 : 250);
    fade.classList.remove("on");
    busy = action.disabled = false;
  }
  let dragged = 0, shoreward = false;
  const loadPlace = (load: Load) => (load.kind === "store" ? state.stores[load.index] : state.boats[load.index]);
  /** Najbliższa rzecz, którą da się teraz złapać. */
  const loadNear = (): Load | null => {
    if (state.site !== null || state.sailing !== null || state.swimming || state.dive || player.level) return null;
    const reach = [
      // Skrzyń się nie pcha, tylko nosi. Pchanie zostaje dla tego, czego nie da się podnieść.
      ...state.stores.map((one, index) => ({ load: { kind: "store" as const, index }, away: one.level || stores[one.kind].slots > 0 || isShelves(one) ? Infinity : distanceTo(one) - stores[one.kind].size })),
      ...state.boats.map((one, index) => ({ load: { kind: "raft" as const, index }, away: one.built.length ? Math.min(...deckSpots(one.plan, one).map(distanceTo)) - DECK / 2 : Infinity })),
    ].filter(({ away }) => away < 1.5).sort((a, b) => a.away - b.away)[0];
    return reach?.load ?? null;
  };
  function showHands(): void {
    view.setHand(state.hand, state.offhand, !dozing && (state.site !== null || isNight(state) || state.dive !== null || state.offhand === "torch") && hasLight(state), state.light);
  }
  function grab(load: Load | null): void {
    if (load && (busy || resting() || placing || !loadPlace(load))) return;
    const before = hauled;
    hauled = load;
    inArms = null;
    dragged = 0;
    shoreward = false;
    if (load) { takeAim(false); sneak(false); state = { ...state }; emptyHands(state); showHands(); }
    if (!load) view.setLoad(null);
    if (load || before) showCamp();
  }
  /** Pojemnik, na który patrzy gracz, i jak dobrze pasuje do spojrzenia. */
  const facedStore = (): { index: number; look: number } | null => {
    if (state.site !== null || state.sailing !== null || state.swimming || state.dive) return null;
    const way = inFront();
    let best: { index: number; look: number } | null = null;
    state.stores.forEach((one, index) => {
      const { slots, size } = stores[one.kind];
      if (!slots || isHauled("store", index) || (one.level ?? 0) !== (player.level ?? 0) || distanceTo(one) >= size + OPENING) return;
      const look = gaze(player, way, { x: one.x, z: one.z, radius: size });
      if (!best || look < best.look) best = { index, look };
    });
    // Na regale skrzynie stoją jedna nad drugą, więc wybiera spojrzenie w dół albo w górę.
    const seen = best as { index: number; look: number } | null;
    return seen && { ...seen, index: pickShelf(state, seen.index, view.pitch(), (index) => !isHauled("store", index)) };
  };
  function openBox(index: number): void {
    const store = state.stores[index];
    if (!store || busy) return;
    if (lids.open(store, performance.now())) showCamp();
    scape.play({ id: "chest" });
    panel.open("bag", undefined, true, { kind: "store", index });
  }

  // Przy skrzyni duży przycisk ją otwiera, a „Podnieś” stoi od razu nad nim. Tak samo przy skrzyni, której nikt jeszcze nie otwierał.
  type Faced = { kind: StoreKind; name: string; detail: string; key: string; place: Place & { y: number }; index: number; found: Target | null };
  let faced: Faced | null = null;
  const facedBox = (index: number): Faced => {
    const store = state.stores[index]!, { name } = stores[store.kind], box = containersNearby(state).find(({ ref }) => ref.kind === "store" && ref.index === index);
    return { kind: store.kind, name, detail: box ? fullness(box).join("/") : "", key: `store${index}`, place: { ...store, y: Math.max(0, mainland.walker.footing(store)) }, index, found: null };
  };
  const foundBox = (item: Target): Faced => { const node = gatherNodes[item.kind as NodeKind]; return { kind: node.box!, name: node.name, detail: CLOSED, key: `item${item.id}`, place: { x: item.x, z: item.z, y: item.y, turn: item.turn, zone: state.zone }, index: -1, found: item }; };
  const isBoxNode = (kind: Target["kind"]) => state.site === null && !state.dive && kind in gatherNodes && gatherNodes[kind as NodeKind].box !== undefined;
  /** Kółka przy skrzyni widać, gdy duży przycisk jest jej. */
  function showBox(shown: boolean): void {
    const box = shown ? faced : null;
    element("box-carry").hidden = !box || !canLift(box.kind);
    // Pusty plecak mieści się w noszonym.
    element("box-stow").hidden = !box || box.found !== null || !isPack(box.kind) || !wornPack(state) || state.stores[box.index]!.items.length > 0;
  }
  async function useBox(what: "open" | "carry" | "stow"): Promise<void> {
    const box = faced;
    showBox(false);
    if (!box || busy || resting() || hauled) return;
    // Znalezioną skrzynię trzeba najpierw podważyć. Potem jest zwykłym pojemnikiem.
    const index = box.found ? await work(box.found) : box.index;
    if (index === undefined || index < 0 || state.status !== "playing") return;
    // Podważona skrzynia ma już nowy numer.
    faced = facedBox(index);
    if (what === "open") openBox(index);
    else if (what === "stow") { if (apply(tuckPack(state, index))) showCamp(); }
    else lift(index);
  }
  for (const what of ["carry", "stow"] as const) element(`box-${what}`).addEventListener("click", (e) => { (e.currentTarget as HTMLElement).blur(); void useBox(what); });
  /** Najbliższy pojemnik, który da się wziąć w ręce, także na piętrze domu. */
  const boxNear = (): number => {
    if (state.site !== null || state.sailing !== null || state.swimming || state.dive || state.carrying) return -1;
    const faced = facedStore()?.index ?? -1;
    if (faced >= 0 && canLift(state.stores[faced]!.kind)) return faced;
    let best = -1, near = 1.5;
    state.stores.forEach((one, index) => { const away = distanceTo(one) - stores[one.kind].size; if (canLift(one.kind) && (one.level ?? 0) === (player.level ?? 0) && away < near) { best = index; near = away; } });
    return best;
  };
  function lift(index: number): void {
    if (index < 0 || hauled || busy || placing) return;
    const { kind } = state.stores[index]!;
    if (panel.isOpen()) panel.close();
    grab({ kind: "store", index });
    if (!hauled) return;
    inArms = { at: { x: player.x, z: player.z }, walked: 0 };
    hud.say(`✋ Niesiesz: ${stores[kind].name}. Do środka możesz sięgać jak zwykle.`);
  }
  /** Miejsce przed graczem na niesiony pojemnik. Zwraca fałsz, gdy jest za ciasno. */
  function settleBox(): boolean {
    const store = hauled && state.stores[hauled.index], way = inFront(), spot = store && mainland.walker.storeSpot(player, way, stores[store.kind].size);
    if (!hauled || !spot) return false;
    state = setStore(state, hauled.index, { ...spot, turn: Math.atan2(player.x - spot.x, player.z - spot.z), zone: zoneUnder(spot) });
    return true;
  }
  /** Dokładnie to miejsce, które pokazuje cień: na wprost kamery, a gdy tam ciasno, tuż obok. Przodem do gracza. */
  function shadePlace(): { place: Position & { turn: number; shelf?: number }; ok: boolean } | null {
    const store = hauled && inArms ? state.stores[hauled.index] : null;
    if (!store) return null;
    // Przed regałem skrzynia sama trafia na wolną półkę.
    const ahead = shelfAhead(state.stores.filter((_, i) => !isHauled("store", i)), store.kind, player, inFront())?.spot;
    if (ahead) return { place: ahead, ok: true };
    const { size } = stores[store.kind], { spot, ok } = layBox(isles, mainland.walker, player, inFront(), size), facing = Math.atan2(player.x - spot.x, player.z - spot.z);
    const tidy = squared(stores[store.kind].box, size, spot, facing), shape = tidy && rectOf({ kind: store.kind, ...tidy });
    if (tidy && shape && !mainland.walker.storeProblem(player, tidy, size, shape)) return { place: { ...spot, ...tidy }, ok: true };
    return { place: { ...spot, turn: facing }, ok };
  }
  /** W walce to, co gracz niósł w obu rękach, od razu spada na ziemię, razem z zawartością. */
  function letFall(): void {
    if (inArms && hauled) {
      const { name } = stores[state.stores[hauled.index]!.kind];
      settleBox();
      grab(null);
      hud.say(`${name}: leży na ziemi. Broń się!`);
    } else if (state.carrying) apply(putDown(state, { ...dropSpot(), turn: Math.atan2(inFront().x, inFront().z) + Math.PI / 2 }));
  }
  /** Stawia pojemnik tam, gdzie leży jego cień. */
  function setDown(): void {
    const shade = shadePlace();
    if (!shade?.ok) return hud.say("Tu się nie zmieści. Znajdź miejsce, w którym cień jest zielony.");
    state = setStore(state, hauled!.index, { ...shade.place, zone: zoneUnder(shade.place) });
    grab(null);
  }
  element("lift").addEventListener("click", () => { lift(boxNear()); element("lift").blur(); });
  element("haul").addEventListener("click", () => { grab(loadNear()); element("haul").blur(); });
  /** Krok z ciężarem: gracz i rzecz przesuwają się o tyle samo albo wcale. */
  function haul(way: Point, dt: number): void {
    const load = hauled!, thing = loadPlace(load), weight = weightOf(state, load);
    if (!thing || weight === null) return grab(null);
    const fits = (to: Point) => (load.kind === "raft" ? raftFits(isles, mainland.walker, thing as Raft, load.index, to) : boxFits(isles, mainland.walker, thing, to, stores[(thing as Store).kind].size));
    for (const part of [way, { x: way.x, z: 0 }, { x: 0, z: way.z }]) {
      const next = mainland.walker.step(player, part, dt * haulPace(weight)), dx = next.x - player.x, dz = next.z - player.z, moved = Math.hypot(dx, dz);
      const to = { x: thing.x + dx, z: thing.z + dz };
      if (moved < 1e-4 || mainland.field.heightAt(next.x, next.z) < WADE_DEPTH + 0.1 || !fits(to)) continue;
      player = next;
      state = { ...shiftLoad(state, load, to, zoneUnder(to)), position: player };
      dragged += moved;
      break;
    }
    if (dragged >= 1) {
      const result = strain(state, load, player);
      if (!apply(result)) return grab(null);
      dragged -= 1;
    }
    const raft = load.kind === "raft" ? state.boats[load.index]! : null;
    if (raft && isAfloat(isles, raft)) {
      grab(null);
      hud.say(seaworthy(raft) ? "🌊 Tratwa pływa! Możesz wypłynąć." : "🌊 Tratwa pływa.");
    }
  }
  /** Gracz staje od strony lądu, patrzy na morze i zaczyna pchać tratwę. */
  function pushToSea(index: number): void {
    const raft = state.boats[index];
    if (busy || !raft) return;
    const goal = launchPoint(sea, raft), angle = Math.atan2(goal.x - raft.x, goal.z - raft.z), sin = Math.sin(angle), cos = Math.cos(angle), back = Math.max(...deckSpots(raft.plan, raft).map((p) => (raft.x - p.x) * sin + (raft.z - p.z) * cos)) + DECK / 2 + 0.8;
    const behind = mainland.walker.arrival({ x: raft.x - sin * back, z: raft.z - cos * back });
    if (Math.hypot(behind.x - raft.x, behind.z - raft.z) < back + 3) state = { ...state, position: (player = behind) };
    grab({ kind: "raft", index });
    shoreward = true;
    view.lookAt(player, { x: player.x + sin, z: player.z + cos });
    hud.say("💪 Pchaj tratwę w stronę wody.");
  }
  /** Oddaje Serce Góry kraterowi, przy którym stoi gracz. */
  async function giveBack(crater: Point): Promise<void> {
    const result = await toil("Oddajesz Serce górze…", HEART_WORK, () => returnHeart(state), crater);
    if (result && apply(result)) hud.flash();
  }
  async function putToSea(): Promise<void> {
    const near = boatNearby(state);
    if (busy || !near) return;
    if (seaworthy(near.boat) && !isAfloat(isles, near.boat)) return pushToSea(near.index);
    const { x, z, turn } = near.boat, moored = isles.shoreAt(x, z) < -12.5 || piersOf(state.buildings).some((one) => Math.hypot(one.x - x, one.z - z) < 12), at = moored ? { x, z } : launchPoint(sea, { x, z }), result = embark(state, at);
    if (problemOf(result)) return void apply(result);
    if (moored) {
      apply(result);
      setSail(at, turn);
      showCamp();
      return;
    }
    busy = action.disabled = true;
    hud.setWork("Odbijasz od brzegu…");
    apply(result);
    showCamp();
    await slide({ x, z }, at, Math.atan2(at.x - x, at.z - z));
    hud.setWork(null);
    busy = action.disabled = false;
  }
  /** Wolne miejsce przy pomoście, do którego podpłynęła tratwa. */
  const berthHere = () => (state.sailing === null ? null : mooring(isles, state.buildings, state.boats.filter((_, index) => index !== state.sailing), state.boats[state.sailing]!, player));
  async function dock(): Promise<void> {
    if (busy || state.sailing === null) return;
    stroll(false);
    const berth = berthHere();
    if (berth) {
      const tied = land(state, zoneUnder(berth.place), berth.place);
      if (problemOf(tied)) return void apply(tied);
      busy = action.disabled = true;
      hud.setWork("Cumujesz przy pomoście…");
      await slide(player, berth.place, berth.place.turn);
      hud.setWork(null);
      voyage = null;
      view.leaveBoat();
      player = berth.ashore;
      state = { ...tied.state, position: player };
      standUp();
      apply({ ...tied, state });
      showCamp();
      busy = action.disabled = false;
      return;
    }
    // Tratwa osiada tuż przy wodzie, więc przed następnym rejsem trzeba ją tylko lekko zepchnąć.
    const from = player, raft = state.boats[state.sailing]!, spot = isles.landing(from), beached = beachRaft(isles, mainland.walker, raft, from, spot), angle = beached?.turn ?? seaward(sea, spot);
    const place = beached ?? mainland.walker.clearSpot(spot, { x: Math.sin(angle), z: Math.cos(angle) }, Math.min(LARGEST_SPOT, builtTraits(raft).radius)) ?? spot;
    const result = land(state, zoneUnder(place), { ...place, turn: angle });
    if (problemOf(result)) return void apply(result);
    busy = action.disabled = true;
    hud.setWork("Wciągasz tratwę na brzeg…");
    await slide(from, place, Math.atan2(place.x - from.x, place.z - from.z));
    hud.setWork(null);
    voyage = null;
    view.leaveBoat();
    state = { ...result.state, position: player };
    standUp();
    player = besideBoat(mainland.walker, place, angle);
    apply({ ...result, state: { ...result.state, position: player } });
    showCamp();
    busy = action.disabled = false;
  }
  /** Pod wodę: nad wrakiem albo w dowolnym miejscu morza. To ta sama mapa, więc postać po prostu płynie dalej w dół. */
  function plunge(): void {
    if (busy) return;
    const spot = seabed.spotAt(player), ship = voyage, raft = ship && state.boats[state.sailing!]!, away = raft ? builtTraits(raft).radius + 1.2 : 0;
    // Z tratwy skacze się przez burtę, w bok od dziobu.
    const beside = ship ? { x: player.x + Math.cos(ship.heading) * away, z: player.z - Math.sin(ship.heading) * away } : undefined;
    if (!apply(dive(state, spot, ship?.heading, beside)) || !state.dive) return;
    panel.close();
    takeAim(false);
    stroll(false);
    if (ship) view.leaveBoat();
    goUnder({ ...state.position!, y: state.dive.y });
    // Kto wpłynął w sam maszt, zanurza się tuż obok niego.
    const { diver, at } = under!;
    for (let i = 0; i < 40 && diver.solid(under!.at); i++) under!.at = { ...at, x: at.x + Math.cos(i * 2.4) * (0.6 + i * 0.12), z: at.z + Math.sin(i * 2.4) * (0.6 + i * 0.12) };
    player = { x: under!.at.x, z: under!.at.z };
    state = { ...state, position: player };
    if (ship) showCamp();
  }
  /** Głowa nad wodą, dokładnie tam, dokąd dopłynął nurek. Tylko spod tratwy wypływa się obok jej burty. */
  function surface(): void {
    if (busy || !state.dive) return;
    const hull = state.boats.find((one) => seaworthy(one) && distanceTo(one) < builtTraits(one).radius + 0.5), gap = hull ? distanceTo(hull) || 0.01 : 0, out = hull ? (builtTraits(hull).radius + 0.8) / gap : 0;
    const beside = hull && (gap > 0.02 ? { x: hull.x + (player.x - hull.x) * out, z: hull.z + (player.z - hull.z) * out } : { x: hull.x + gap + builtTraits(hull).radius + 0.8, z: hull.z });
    if (!apply(emerge(state, beside))) return;
    under = null;
    view.setDive(null);
    takeAim(false);
    player = { ...state.position! };
  }
  /** Z wody prosto na tratwę, która stoi obok na kotwicy. */
  function boardAgain(): void {
    if (busy || !apply(climbAboard(state))) return;
    under = null;
    view.setDive(null);
    view.level();
    setSail(state.position!, state.boats[state.sailing!]!.turn);
    showCamp();
  }
  /** Łódź zatonęła, a stan gry jest już na brzegu. */
  async function washAshore(): Promise<void> {
    const from = player;
    await crossShore("Fale wyrzucają cię na brzeg…", () => {
      const spot = isles.landing(from);
      voyage = null;
      view.leaveBoat();
      standUp();
      player = mainland.walker.arrival(spot);
      return seaward(sea, spot);
    });
  }

  async function leaveForHome(): Promise<void> {
    const result = sailHome(state), near = boatNearby(state, true);
    if (busy || !near || problemOf(result)) return;
    const { boat } = near;
    busy = true;
    panel.close();
    element("fade-text").textContent = "Stawiasz żagle i ruszasz do domu…";
    fade.classList.add("on");
    await pause(motion.matches ? 30 : 700);
    const way = toSea(boat);
    mainland.walker.setBlocks([]);
    view.setCamp({ ...state, boats: state.boats.filter((one) => one !== boat) }, [], mainland.walker);
    farewell = { from: { x: boat.x + way.x * 12, z: boat.z + way.z * 12 }, to: { x: boat.x + way.x * 70, z: boat.z + way.z * 70 }, turn: Math.atan2(way.x, way.z), raft: boat, time: 0 };
    view.lookAt(farewell.from, farewell.to);
    document.body.classList.add("cinematic");
    fade.classList.remove("on");
    await pause(motion.matches ? 30 : SAIL_SECONDS * 1000);
    apply(result);
  }

  /** Gdzie zostają rzeczy po śmierci: tam, gdzie padł rozbitek, przed wejściem do podziemi albo na najbliższym brzegu. */
  const remains = (): Position & { zone: number } => {
    const door = state.site === null ? undefined : doorways.find(({ site }) => site === state.site), ashore = state.sailing !== null || state.dive || state.swimming;
    const at: Position = door ? beforeDoor(door) : ashore ? isles.landing(player) : player;
    return { x: at.x, z: at.z, ...(at.level && { level: at.level }), zone: zoneUnder(at) };
  };
  const again = () => {
    if (!heir) return restart();
    busy = true;
    enter();
  };
  /** Wczytuje stronę od nowa i wchodzi prosto do gry, bez menu. */
  const enter = () => { try { sessionStorage.setItem(ENTER_KEY, "1"); } catch { /* Wtedy najpierw pokaże się menu. */ } location.reload(); };
  const restart = () => {
    heir = null;
    busy = true;
    // Najpierw podmieniamy stan, żeby zapis przy zamykaniu strony nie przywrócił starej gry.
    state = startNewGame(store, Math.floor(Math.random() * 1_000_000));
    enter();
  };
  /** Menu na początku i w czasie gry. Świat pod nim stoi. */
  let onStart: (() => void) | null = null;
  const menu = createMenu({
    store,
    extra: createVolumeRows(sound, music),
    current: () => (onStart && fresh ? null : state.status === "playing" ? state : null),
    onContinue: () => { menu.close(); const begin = onStart; onStart = null; begin?.(); },
    onNew: () => { if (onStart && fresh) { menu.close(); const begin = onStart; onStart = null; begin(); } else restart(); },
    onQuit: () => { busy = true; saveGame(store, state); location.reload(); },
    onLoad: (loaded) => {
      heir = null;
      busy = true;
      state = loaded;
      saveGame(store, state);
      enter();
    },
  });
  /** Pokazuje menu przed grą, a `begin` woła dopiero, gdy gracz do niej wejdzie. Po „Nowej grze” i wczytaniu menu już nie wraca. */
  const atGate = (begin: () => void) => {
    let entered = testing || (params.has("debug") && !params.has("menu"));
    try { entered ||= sessionStorage.getItem(ENTER_KEY) !== null; sessionStorage.removeItem(ENTER_KEY); } catch { /* Bez pamięci przeglądarki menu pokazuje się zawsze. */ }
    if (entered) return begin();
    onStart = begin;
    menu.open(true);
  };

  /** Wybieranie miejsca na dom albo tratwę. Podgląd stoi przed graczem i idzie razem z nim. */
  interface Project {
    name: string;
    /** Plan domu albo tratwy, a dla budowli i pojemnika jej rodzaj. */
    plan: HousePlan | RaftPlan | null;
    kind?: BuildingId | StoreKind;
    /** Wysiłek pracy, która zacznie się po wybraniu miejsca. */
    effort?: number;
    verb?: string;
    /** Miejsce przed graczem, który patrzy w stronę `way`. */
    at(way: Point, quarter: number): Omit<Place, "zone">;
    problem(place: Omit<Place, "zone">): SpotProblem | null;
    settle(place: Omit<Place, "zone">): Promise<void>;
  }
  let placing: { project: Project; quarter: number; place: Omit<Place, "zone">; problem: SpotProblem | null; checked: number } | null = null;
  function stopPlacing(): void {
    placing = null;
    if (folded) { folded = null; showCamp(); }
    view.preview(null);
    element("placing").hidden = true;
    document.body.classList.remove("placing");
  }
  /** Napis na dużym przycisku i podpowiedź do cienia, który teraz stoi przed graczem. */
  const showPlacing = () => {
    if (!placing) return;
    hud.setAction({ verb: placing.project.verb ?? "Postaw tu", detail: placing.problem ? "Tu się nie da" : `${placing.project.name} · ${duration(placing.project.effort ?? WORK.stakeOut)}` });
    hud.setNotice(placing.problem ? siteProblems[placing.problem] : placing.project.kind ? "Zielony cień pokazuje, gdzie to stanie. Chodź i rozglądaj się, żeby go przesunąć." : "Chodź i rozglądaj się, żeby wybrać miejsce.");
  };
  function startPlacing(project: Project): void {
    placing = { project, quarter: 0, place: { x: 0, z: 0, turn: 0 }, problem: null, checked: -Infinity };
    // Od razu wiadomo, czy to miejsce jest wolne: przycisk nie trzyma napisu z poprzedniej budowli.
    aim(performance.now());
    showPlacing();
    element("placing").hidden = false;
    document.body.classList.add("placing");
  }
  const aim = (now: number) => {
    if (!placing || now - placing.checked < 80) return;
    placing.checked = now;
    const { project, quarter } = placing, place = project.at(inFront(), quarter);
    placing.place = { ...place, turn: Math.atan2(Math.sin(place.turn), Math.cos(place.turn)) };
    placing.problem = project.problem(placing.place);
    if (project.plan) view.preview(project.plan, placing.place, placing.problem === null);
  };
  /** Przejazd windą albo wspinaczka po drabinie między poziomami bunkra: wejście do szybu, pion i wyjście po drugiej stronie. */
  let ride: { from: Point; middle: Point; to: Point; high: number; low: number; down: boolean; lift: boolean; time: number; seconds: number } | null = null;
  const basement = () => (world.field.place === "site" ? world.field.basement : null);
  const isBelow = () => world.field.place === "site" && world.field.isLow(player);
  function takeRide(shaft: Shaft, lift: boolean): void {
    const down = !isBelow(), high = world.walker.footing(shaft.upper), to = down ? shaft.lower : shaft.upper;
    // Wysiada się krok dalej, a nie na samym progu.
    const out = { x: to.x + (to.x - shaft.middle.x) * 0.4, z: to.z + (to.z - shaft.middle.z) * 0.4 };
    const middle = lift ? shaft.middle : { x: shaft.middle.x, z: shaft.middle.z - TILE / 2 + 0.59 };
    ride = { from: player, middle, to: out, high, low: high - basement()!.drop, down, lift, time: 0, seconds: motion.matches ? 0.5 : lift ? 5 : 4 };
    busy = action.disabled = true;
    panel.close();
  }
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  /** Wejście po drabinie domu, wieży albo wraku: krok do szczebli, pion i zejście z drabiny. Stan gry zmienia się dopiero na końcu. */
  let ascent: { from: Position; to: Position; stand(high: number): Point; face: number; low: number; high: number; up: boolean; upper: Position["level"]; time: number; seconds: number; rung: number; done(): void } | null = null;
  const STEP_ON = 0.3, STEP_OFF = 0.4;
  function takeLadder(to: Position, stand: Point | ((high: number) => Point), face: number, done: () => void): void {
    const here = world.walker.footing(player), there = world.walker.footing(to);
    if (motion.matches || Math.abs(there - here) < 0.5) return done();
    const up = there > here, low = Math.min(here, there), high = Math.max(here, there);
    ascent = { from: player, to, stand: typeof stand === "function" ? stand : () => stand, face, low, high, up, upper: up ? to.level : player.level, time: 0, seconds: STEP_ON + Math.max(0.8, (high - low) / 1.4) + STEP_OFF, rung: 0, done };
    busy = action.disabled = true;
    panel.close();
  }
  /** Gdzie widać wspinającego się. Gracz w zasadach stoi jeszcze tam, skąd ruszył. */
  function stepAscent(dt: number): (Position & { y: number }) | null {
    if (!ascent) return null;
    const { from, to, stand, face, low, high, up, upper, seconds } = ascent, time = (ascent.time += dt);
    if (time >= seconds) {
      const { done } = ascent;
      ascent = null;
      view.setClimb(null);
      busy = action.disabled = false;
      done();
      return null;
    }
    const climb = seconds - STEP_ON - STEP_OFF, part = Math.min(1, Math.max(0, (time - STEP_ON) / climb)), start = up ? low : high, end = up ? high : low, y = mix(start, end, part);
    const rung = Math.floor((y - low) / (CLIMB.cycle / 2));
    if (rung !== ascent.rung) { ascent.rung = rung; if (part > 0 && part < 1) sound.play({ id: "stepWood", gain: 0.35 }); }
    view.setClimb({ turn: face, walked: y - low });
    const level = y > (low + high) / 2 ? upper : up ? from.level : to.level, on = stand(y - low), off = (time - STEP_ON - climb) / STEP_OFF;
    const at = time < STEP_ON ? { x: mix(from.x, on.x, time / STEP_ON), z: mix(from.z, on.z, time / STEP_ON) } : off > 0 ? { x: mix(on.x, to.x, off), z: mix(on.z, to.z, off) } : on;
    // Na górze przenosi się nogę ponad krawędzią, więc krok idzie lekkim łukiem.
    const lift = off > 0 && up ? Math.sin(off * Math.PI) * 0.25 : 0;
    return { ...at, y: y + lift, ...(level && { level }) };
  }
  function stepRide(dt: number): void {
    if (!ride) return;
    const { from, middle, to, seconds } = ride, t = Math.min(1, (ride.time += dt) / seconds), [a, b, part] = t < 0.2 ? [from, middle, t / 0.2] : t < 0.8 ? [middle, middle, 0] : [middle, to, (t - 0.8) / 0.2];
    player = { x: mix(a.x, b.x, part), z: mix(a.z, b.z, part) };
    if (t < 1) return;
    ride = null;
    view.setClimb(null);
    busy = action.disabled = false;
    state = { ...state, position: player };
    refresh();
  }
  /** Ile z drogi w dół ma już za sobą jadący gracz: 1 na górze, 0 na dole. */
  const rideAt = () => { const t = Math.min(1, Math.max(0, (ride!.time / ride!.seconds - 0.2) / 0.6)), eased = t * t * (3 - 2 * t); return ride!.down ? 1 - eased : eased; };
  /** Generator, winda i właz obok gracza. */
  const findMachine = (): { verb: string; detail: string; run: () => void } | null => {
    const here = world.field.place === "site" ? world.field : null, gate = here?.gates.find((one) => one.lock !== null && !isUnlocked(state, one.lock) && distanceTo(one) < 2);
    if (here && gate) {
      const lock = gate.lock!, inside = here.vaultAt(player) === lock, { gate: name, with: tool, key, icon } = locks[lock]!, open = async () => {
        await build("Otwierasz bramę", UNLOCK_WORK, () => unlock(state, lock, inside), gate);
        world.walker.setBlocks(fences(here));
      };
      return { verb: "Otwórz", detail: inside ? `${name} · rygiel od środka` : hasKey(state, lock) ? `${name} · ${tool.toLowerCase()}` : `${name} · potrzebny ${icon} ${key.toLowerCase()}`, run: () => void open() };
    }
    const works = basement();
    if (!works) return null;
    const below = isBelow(), near = (shaft: Shaft) => distanceTo(below ? shaft.lower : shaft.upper) < 1.9;
    if (!below && !isRunning(state) && distanceTo(works.generator) < 2.4) return { verb: "Nakręć", detail: "Korba windy", run: () => void build("Kręcisz korbą", BUNKER_WORK.generator, () => startGenerator(state), works.generator) };
    if (near(works.lift)) return { verb: "Winda", detail: !isRunning(state) ? "Trzeba nakręcić" : below ? "Jedź na górę" : "Jedź w dół", run: () => { if (isRunning(state)) takeRide(works.lift, true); else hud.say(describe({ type: "actionRejected", reason: "liftDead" })!); } };
    if (!near(works.hatch)) return null;
    if (isUnbolted(state)) return { verb: below ? "Wejdź" : "Zejdź", detail: "Drabina", run: () => takeRide(works.hatch, false) };
    return { verb: below ? "Odrygluj" : "Właz", detail: below ? "Właz nad drabiną" : "Zaryglowany od dołu", run: () => { if (below) void build("Odsuwasz rygiel", BUNKER_WORK.hatch, () => openHatch(state), works.hatch.middle); else hud.say(describe({ type: "actionRejected", reason: "hatchBolted" })!); } };
  };
  const climb = ({ level, stand, face }: { level: Position["level"]; stand: Point; face: number }) => {
    const to: Position = { x: player.x, z: player.z, ...(level && { level }) };
    takeLadder(to, stand, face, () => {
      player = to;
      state = { ...state, position: player };
      refresh();
    });
  };
  /** Drabina we wraku, także ze skrzynią w rękach: wtedy tylko, gdy gracz patrzy na nią, bo inaczej odkłada skrzynię. */
  const shipLadder = (): { verb: string; detail: string; run: () => void } | null => {
    const rungs = world.walker.rungsBy(player), box = rungs && !inArms && facedStore();
    if (!rungs || (inArms && !facesLadder(rungs.at)) || (box && box.look < gaze(player, inFront(), rungs.at))) return null;
    // Skrzynia, na którą patrzy gracz, wygrywa z drabiną obok.
    const arrive = () => {
      player = rungs.to;
      state = { ...state, position: player };
      if (inArms) { inArms.at = { x: player.x, z: player.z }; settleBox(); }
      sound.play({ id: "stepWood", gain: 0.6 });
      refresh();
    };
    // Ze skrzynią w rękach nie ma się czym złapać szczebli, więc przechodzi się od razu.
    return { verb: rungs.up ? "Wejdź" : "Zejdź", detail: "Drabina", run: () => (inArms ? arrive() : takeLadder(rungs.to, rungs.stand, rungs.face, arrive)) };
  };
  const facesLadder = (at: Point) => { const way = inFront(), dx = at.x - player.x, dz = at.z - player.z; return dx * way.x + dz * way.z > Math.hypot(dx, dz) * 0.35; };
  /** Drabina wieży: na podest i z powrotem. */
  const towerJob = (): { verb: string; detail: string; run: () => void } | null => {
    const rungs = shipLadder();
    if (rungs) return rungs;
    const towers = towersOf(state.buildings), up = towerBeside(towers, player), on = towerUnder(towers, player);
    const move = (to: Position) => { player = to; state = { ...state, position: player }; refresh(); };
    const ladder = (tower: NonNullable<typeof on>, to: Position, done: () => void) => takeLadder(to, (high) => onLadder(tower, high).at, onLadder(tower, 0).face, done);
    if (on) return { verb: "Zejdź", detail: "Na ziemię", run: () => { const to = mainland.walker.arrival(ladderFoot(on)); ladder(on, to, () => move(to)); } };
    return up ? { verb: "Wejdź", detail: "Na wieżę", run: () => { const to = onDeckOf(up, up); ladder(up, to, () => { move(to); if (!readyShooter(state)) hud.say("🗼 Tu cię nie dosięgną. Z łukiem albo kuszą postrzelasz z góry."); }); } } : null;
  };
  /** Budowla albo pojemnik z receptury: cień stoi tuż przed graczem, a palisada i pułapki morskie same szukają miejsca. */
  const thingProject = (made: { kind: "building"; id: BuildingId } | { kind: "store"; id: StoreKind }, { effort, ready, settle, verb = "Postaw tu" }: { effort: number; ready(place: Omit<Place, "zone">): boolean; settle(place: Omit<Place, "zone">): Promise<void>; verb?: string }): Project => {
    const radius = made.kind === "store" ? stores[made.id].size : SIZE[made.id], sea = made.kind === "building" && isTrap(made.id) && Boolean(traps[made.id].sea), fence = made.kind === "building" && isFence(made.id);
    let stands = true;
    // Stanowisko, które mieści się w domku, ustawia się i sprawdza jak mebel: na podłodze, przy ścianie, prosto.
    const box = made.kind === "store" ? stores[made.id].box : INDOOR[made.id], furnishing = made.kind === "store" || box !== undefined;
    const inside = () => made.kind === "building" && box !== undefined && mainland.walker.homes().some((one) => one.floorAt(player) !== null);
    const reach = () => (inside() ? box![1] / 2 + 0.25 : radius);
    return {
      name: made.kind === "store" ? stores[made.id].name : buildings[made.id].name, plan: null, kind: made.id, effort, verb,
      at(way, quarter) {
        const facing = Math.atan2(-way.x, -way.z), away = reach() + (made.kind === "store" || inside() ? 0.9 : PLACING.gap), ahead = { x: player.x + way.x * away, z: player.z + way.z * away, turn: facing + (quarter * Math.PI) / 4 };
        if (sea) { const wet = wetSpot(isles, player, way, TRAPPING.depth, radius * 0.6, [...structures(), ...piersOf(state.buildings).flatMap(pierBlocks)]); stands = wet !== null; return wet ? { ...wet, turn: ahead.turn } : ahead; }
        if (furnishing) { const tidy = squared(box, reach(), ahead, facing, quarter); if (tidy) return tidy; }
        if (!fence) return ahead;
        const others = folded ? state.buildings.filter((one) => one.id !== folded!.id || one.x !== folded!.x || one.z !== folded!.z) : state.buildings, next = fenceAhead({ ...state, buildings: others }, isles, player, way, quarter, (p) => world.walker.obstacles(p));
        stands = next.stands;
        return next.spot;
      },
      problem(place) {
        if (!stands) return sea ? "farFromSea" : "building";
        // Stanowiska stoją tylko na parterze.
        if (made.kind === "building" && inside() && player.level) return "indoors";
        const blocked = sea || fence ? null : furnishing ? world.walker.storeProblem(player, place, reach(), box && { w: box[0], d: box[1], turn: place.turn }) : world.walker.spotProblem(place, radius);
        if (blocked) return blocked;
        if ((made.id === "waterHole" || made.id === "windPump") && isles.shoreAt(place.x, place.z) < WELL.inland) return "salty";
        // Przenoszona studnia sama sobie nie przeszkadza.
        if (made.id === "waterHole" && crowdsWell(state.buildings.filter((one) => !folded || one.id !== folded.id || one.x !== folded.x || one.z !== folded.z), place)) return "nearWell";
        return ready(place) ? null : "apart";
      },
      settle: (place) => settle(made.kind === "store" && player.level ? { ...place, level: player.level } : place),
    };
  };
  /** Postawiona rzecz przy graczu, którą da się przenieść albo rozebrać, jako numer w `buildings`. */
  const foldable = (): number => {
    if (state.site !== null || state.sailing !== null || state.swimming || state.dive || state.carrying || player.level) return -1;
    // Z kilku rzeczy obok siebie składa się ta, na którą gracz patrzy. Bez młotka i łomu nie ma przycisków.
    const way = inFront();
    let best = -1, least = Infinity;
    state.buildings.forEach((one, index) => {
      if (!(canFoldNow(state, one.id) || canBreak(state)) || isHot(one) || distanceTo(one) - SIZE[one.id] >= OPENING) return;
      const look = gaze(player, way, { x: one.x, z: one.z, radius: SIZE[one.id] });
      if (look < least) { best = index; least = look; }
    });
    return best;
  };
  /** Skrzynia obok nie zabiera przycisków „Złóż” i „Rozbierz”, chyba że gracz patrzy bardziej na nią niż na tę rzecz. */
  const apartFrom = (box: number, thing: GameState["buildings"][number] | undefined) => {
    if (box < 0 || !thing) return thing;
    const way = inFront(), store = state.stores[box]!;
    return gaze(player, way, { x: thing.x, z: thing.z, radius: SIZE[thing.id] }) < gaze(player, way, { x: store.x, z: store.z, radius: stores[store.kind].size }) ? thing : undefined;
  };
  /** Składa rzecz, a potem jej cień idzie z graczem, aż rozstawi ją w nowym miejscu. */
  async function relocate(index: number): Promise<void> {
    const thing = state.buildings[index];
    if (!thing || busy || placing || hauled) return;
    const { id, x, z } = thing, where = () => state.buildings.findIndex((one) => one.id === id && one.x === x && one.z === z);
    const done = await toil(`Składasz: ${buildings[id].name}`, foldWork(id), () => foldUp(state, where()), thing, "hammer");
    if (!done || !apply(done) || where() < 0) return;
    startPlacing(thingProject({ kind: "building", id }, {
      effort: foldWork(id), verb: "Rozstaw tu", ready: () => where() >= 0,
      settle: async (place) => {
        // Podczas pracy rzecz jest dalej złożona, a przerwana praca zostawia ją na dawnym miejscu.
        folded = { id, x, z };
        showCamp();
        const result = await toil(`Rozstawiasz: ${buildings[id].name}`, foldWork(id), () => setUp({ ...state, zone: zoneUnder(place) }, where(), place), place, "hammer");
        folded = null;
        if (result) apply(result);
        showCamp();
      },
    }));
    folded = { id, x, z };
    showCamp();
  }
  /** Rozbiera rzecz na części. Gdy coś w niej żyje, przycisk najpierw pyta. */
  let sureOf: Building | null = null;
  async function raze(index: number): Promise<void> {
    const thing = state.buildings[index];
    if (!thing || busy || placing || hauled) return;
    if (losesLife(thing) && sureOf !== thing) { sureOf = thing; return; }
    sureOf = null;
    const { id, x, z } = thing, where = () => state.buildings.findIndex((one) => one.id === id && one.x === x && one.z === z);
    const broken = await toil(`Rozbierasz: ${buildings[id].name}`, razing(state, foldWork(id)), () => breakDown(state, where(), dropSpot()), thing, razer(state));
    if (broken) { apply(broken); showCamp(); }
  }
  const houseProject = (material: HouseMaterial): Project => {
    const { name, work } = hutBills[material], plan = hutPlan(material), place = plotOf(plan);
    return {
      name, plan, effort: work,
      at: (way, quarter) => place(player, way, quarter),
      problem: (place) => world.walker.siteProblem(plan, place),
      settle: (place) => build("Stawiasz dużą chatę", work, () => raiseHut(state, material, place)),
    };
  };
  const raftProject = (kind: BoatKind): Project => {
    const plan = boatPlans[kind], { name, work } = boatBills[kind], reach = builtTraits(finished(plan)).radius + 4;
    return {
      name, plan, effort: work,
      at(way, quarter) {
        const spot = { x: player.x + way.x * reach, z: player.z + way.z * reach };
        // Dziób patrzy w morze.
        return { ...spot, turn: seaward(sea, spot) + (quarter * Math.PI) / 2 };
      },
      problem: (place) => shoreProblem(isles, plan, place, mainland.walker.obstacles(place)),
      settle: (place) => build(kind === "canoe" ? "Dłubiesz łódkę" : "Budujesz tratwę", work, () => raiseBoat(state, kind, place), undefined, kind === "canoe" ? "axe" : "hammer"),
    };
  };
  async function settleProject(): Promise<void> {
    if (!placing || busy) return;
    placing.checked = 0;
    aim(performance.now());
    const { project, place, problem } = placing;
    if (problem) return showPlacing(), hud.say(siteProblems[problem]);
    stopPlacing();
    await project.settle(place);
  }
  element("place-turn").addEventListener("click", () => { if (placing) { placing.quarter++; placing.checked = 0; } });
  element("place-cancel").addEventListener("click", stopPlacing);
  /** Płot świeci zawsze, bo odcinki stoją jeden przy drugim, a inne rzeczy dopiero z narzędziem w ręce. */
  const lit = (one: Building | undefined) => (one && (isFence(one.id) || state.hand === "hammer" || state.hand === "crowbar") ? one : null);
  /** Pusty mebel albo pojemnik, na który gracz patrzy z młotkiem albo łomem w ręce. Plecaki i tobołki zostają przy swoim oknie. */
  const razableStore = (): number => {
    if (!razer(state) || state.site !== null || state.sailing !== null || state.swimming || state.dive || state.carrying) return -1;
    const way = inFront();
    let best = -1, least = Infinity;
    state.stores.forEach((one, index) => {
      const { size } = stores[one.kind];
      if (one.items.length || isPack(one.kind) || one.kind === "bundle" || (one.level ?? 0) !== (player.level ?? 0) || distanceTo(one) >= size + OPENING) return;
      if (isShelves(one) && onShelves(state.stores, one).length) return;
      const look = gaze(player, way, { x: one.x, z: one.z, radius: size });
      if (look < least) { best = index; least = look; }
    });
    return best;
  };
  /** Który z nich rozbierze przycisk: mebel wygrywa z budowlą tylko wtedy, gdy gracz patrzy bardziej na niego. */
  const razingStore = (thing: Building | undefined): number => {
    const index = razableStore();
    if (index < 0 || !thing) return index;
    const way = inFront(), store = state.stores[index]!;
    return gaze(player, way, { x: store.x, z: store.z, radius: stores[store.kind].size }) < gaze(player, way, { x: thing.x, z: thing.z, radius: SIZE[thing.id] }) ? index : -1;
  };
  let sureStore: GameState["stores"][number] | null = null;
  async function razeStore(index: number): Promise<void> {
    const store = state.stores[index];
    if (!store || busy || placing || hauled) return;
    if (sureStore !== store) { sureStore = store; return; }
    sureStore = null;
    const { kind, x, z } = store, where = () => state.stores.findIndex((one) => one.kind === kind && one.x === x && one.z === z);
    const broken = await toil(`Rozbierasz: ${stores[kind].name}`, razing(state, WORK.takeApart), () => dismantleStore(state, where(), dropSpot()), store, razer(state));
    if (broken) { apply(broken); showCamp(); }
  }
  /** Przyciski przy postawionej rzeczy: „Przenieś” dla budowli, a „Rozbierz” także dla pustego mebla i skrzyni. */
  const showApart = (thing: Building | undefined, idle: boolean) => {
    const box = idle ? razingStore(thing) : -1;
    element("fold").hidden = !thing || box >= 0 || !canFoldNow(state, thing.id);
    element("raze").hidden = !thing && box < 0;
    element("raze").dataset.store = box < 0 ? "" : String(box);
    if (box < 0) return void (thing && nameFold());
    const store = state.stores[box]!, text = sureStore === store ? "🔗 Na pewno?" : `🔗 Rozbierz: ${stores[store.kind].name.toLowerCase()}`;
    if (sureStore && sureStore !== store) sureStore = null;
    if (element("raze").textContent !== text) element("raze").textContent = text;
  };
  /** Na przycisku jest nazwa rzeczy, której dotyczy. Gdy można ją i przenieść, i rozebrać, nazwa jest na pierwszym. */
  const nameFold = () => {
    const thing = state.buildings[foldable()];
    if (sureOf && sureOf !== thing) sureOf = null;
    if (!thing) return;
    const name = buildings[thing.id].name.toLowerCase(), put = (id: string, text: string) => { if (element(id).textContent !== text) element(id).textContent = text; };
    put("fold", `📦 Przenieś: ${name}`);
    put("raze", sureOf ? "🔗 Na pewno?" : element("fold").hidden ? `🔗 Rozbierz: ${name}` : "🔗 Rozbierz");
  };
  /** Rozbudowa tego, przy czym stoi gracz: z niesionym pniem dokłada się pień, a bez niego kopie albo buduje dalej. */
  const grow = () => {
    const near = upgradeNear(here());
    if (busy || !near) return;
    if (trunkGoesTo(here())) return void apply(addTrunk(here(), dropSpot()));
    const plan = planCraft(here(), near.recipe), wants = needsList(plan.missing).map(([one, count]) => `${items[one].icon} ${items[one].name.toLowerCase()} ${count}`).join(", "), { id } = recipes[near.recipe].result;
    if (wants) return hud.say(`${buildings[id as BuildingId].name}, brakuje: ${wants}`);
    if (plan.tools.length) return hud.say(`${buildings[id as BuildingId].name}, potrzebne: ${plan.tools.map((one) => items[one].name.toLowerCase()).join(", ")}`);
    void make(near.recipe);
  };
  element("upgrade").addEventListener("click", () => { element("upgrade").blur(); grow(); });
  element("recipes-open").addEventListener("click", () => { element("recipes-open").blur(); if (!busy) panel.open("craft"); });
  element("boat-open").addEventListener("click", () => { element("boat-open").blur(); if (!busy) panel.open("boats"); });
  element("fold").addEventListener("click", () => { element("fold").blur(); void relocate(foldable()); });
  element("raze").addEventListener("click", () => { element("raze").blur(); const box = element("raze").dataset.store; void (box ? razeStore(Number(box)) : raze(foldable())); });
  const panel = createPanel(element, {
    drawFence: () => { if (state.site !== null || state.sailing !== null || state.swimming || isTribal(state.zone)) return hud.say(isTribal(state.zone) ? "Na ziemi osady nie wolno budować." : "Stań na lądzie, pod gołym niebem."); drawFence(); },
    raiseHut: (material) => { if (busy) return; panel.close(); startPlacing(houseProject(material)); },
    raiseBoat: (kind) => { if (busy) return; panel.close(); startPlacing(raftProject(kind)); },
    demolishHouse: () => { panel.close(); void build("Rozbierasz dużą chatę", razing(state, WORK.demolish), () => demolishHouse(state, houseNearby(state), dropSpot()), undefined, razer(state) ?? "hammer"); },
    hutProblem: (material) => hutProblem(state, material),
    boatProblem: (kind) => boatProblem(state, kind),
    giveProblem: (id) => (neighbour(6) ? problemOf(give(state, id)) : "notHere"),
    give: (id) => { if (!busy && neighbour(6)) apply(give(state, id)); },
    buyProblem: (ware) => (neighbour(6) ? problemOf(buy(state, ware)) : "notHere"),
    buy: (ware) => { if (!busy && neighbour(6)) apply(buy(state, ware)); },
    sellProblem: (id) => (neighbour(6) ? problemOf(sell(state, id)) : "notHere"),
    sell: (id) => { if (!busy && neighbour(6)) apply(sell(state, id)); },
    feastProblem: () => (neighbour(6) ? problemOf(feast(state)) : "notHere"),
    feast: () => { if (!busy && neighbour(6)) apply(feast(state)); },
    wrecks: sea.wrecks,
    addPin: (at, text) => { state = addPin(state, at, text); panel.update(state); saveGame(store, state); },
    renamePin: (index, text) => { state = renamePin(state, index, text); panel.update(state); saveGame(store, state); },
    removePin: (index) => { state = removePin(state, index); panel.update(state); saveGame(store, state); },
    outlines,
    whereabouts: () => { const { x, z } = player; return { x, z, heading: view.yaw() + Math.PI }; },
    interiorOf: cellarOf,
    entrances: () => isles.entrances.map(({ x, z, site }) => ({ x, z, site })),
    landmarks: () => [...isles.entrances.map(({ x, z, site }) => ({ x, z, zone: siteAt(site).zone, known: Boolean(state.caves?.[site]), icon: siteAt(site).kind === "cave" ? "🕳️" : "🏛️" })), ...(state.discovered[VILLAGE_ZONE] ? [{ x: village.x, z: village.z, zone: VILLAGE_ZONE, icon: "🛖" }] : []), ...landHulks.map(({ id, x, z }) => ({ x, z, zone: zoneOf(id), icon: "🔩" })), ...isles.stations.map(({ x, z }) => ({ x, z, zone: CRATER_ZONE, icon: "🔬" }))],
    craftProblem: (id, set) => problemOf(craft(state, id, onRiver(id) ? { x: player.x, z: player.z, turn: 0, ...someSpan(id) } : undefined, 1, set)),
    craft: (id, times, set) => void make(id, times, set),
    dismantleRaft: () => { panel.close(); void build("Rozbierasz łódź", razing(state, WORK.demolish), () => dismantleRaft(state, dropSpot()), undefined, razer(state) ?? "hammer"); },
    addModule: (kind) => { if (busy) return; panel.close(); void build("Rozbudowujesz tratwę", moduleBills[kind].work, () => addModule(state, kind)); },
    raftProblem: () => (state.sailing !== null ? "atSea" : state.site !== null ? "insideSite" : null),
    embark: () => { panel.close(); void putToSea(); },
    bake: (raw) => void bake(raw),
    pot: (index, job) => { if (!busy) void tendFire(index, job); },
    stationHere: stationNear,
    feedAt: (index, log, count) => { feed(index, log, count); panel.update(state); },
    lightAt: (index) => { panel.close(); void kindleHearth(index).then(() => { if (state.status === "playing" && stationNear() >= 0) panel.open("station"); }); },
    repairProblem: () => problemOf(repairBoat(state)),
    repair: () => void build("Naprawiasz kadłub", WORK.repair, () => repairBoat(state)),
    packProblem: (id) => problemOf(packFood(state, id)),
    packFood: (id) => { if (!busy) apply(packFood(state, id)); },
    homeProblem: () => problemOf(sailHome(state)),
    sailHome: () => void leaveForHome(),
    eat: (id, apart) => void eat(id, apart),
    split: (id, quantity, how) => { if (!busy) apply(splitPile(state, id, quantity, how)); },
    join: (id, apart) => { if (!busy) apply(joinPile(state, id, apart)); },
    putAway: (ref, id, quantity, wet, apart) => { if (!busy) apply(putAway(state, ref, id, quantity, wet, apart)); },
    takeOut: (ref, id, quantity, wet, apart) => { if (!busy) apply(takeOut(state, ref, id, quantity, wet, apart)); },
    moveBetween: (from, to, id, quantity, wet, apart) => { if (!busy) apply(moveBetween(state, from, to, id, quantity, wet, apart)); },
    sip: (ref) => { if (!busy) apply(sip(state, ref)); },
    pourHeld: (ref) => { if (!busy) apply(pourHeld(state, ref)); },
    fillHeld: (ref) => { if (!busy) apply(fillHeld(state, ref)); },
    putMaterials: (ref) => { if (!busy) apply(putMaterials(state, ref)); },
    dismantleStore: (index) => { panel.close(); void build("Rozbierasz pojemnik", razing(state, WORK.takeApart), () => dismantleStore(state, index, dropSpot()), undefined, razer(state) ?? "hammer"); },
    arm: (id) => { if (apply(chooseWeapon(state, id)) && rival(true)) arm(); },
    pin: (index, id) => { if (!busy) apply({ state: pinQuick(state, index, id), events: [] }); },
    hold: (id, side, apart, index) => { if (busy) return; sheathed = null; if (id) letFall(); apply(hold(state, id, side, apart, index)); },
    inArms: () => (inArms && hauled ? state.stores[hauled.index] ?? null : null),
    packOff: (id, carry) => {
      if (busy) return;
      if (hauled) return hud.say("Masz pełne ręce. Najpierw postaw to, co niesiesz.");
      const spot = mainland.walker.storeSpot(player, inFront(), stores[id as StoreKind].size) ?? { x: player.x, z: player.z };
      if (!apply(takeOffPack(state, { ...spot, turn: Math.atan2(player.x - spot.x, player.z - spot.z), ...(player.level && { level: player.level }) }, id))) return;
      showCamp();
      if (carry && state.sailing === null) lift(state.stores.length - 1);
    },
    packOn: (index) => {
      if (busy) return;
      // Plecak z rąk idzie na plecy, a ten z pleców do rąk.
      const carried = inArms !== null && hauled?.index === index;
      const done = putOnPack(state, index);
      if (problemOf(done)) return void apply(done);
      if (hauled) grab(null);
      apply(done);
      showCamp();
      if (carried && isPack(state.stores.at(-1)?.kind ?? "chest") && done.events.some((event) => event.type === "packOn" && event.swapped)) lift(state.stores.length - 1);
    },
    packTuck: (index) => {
      if (busy) return;
      const done = tuckPack(state, index);
      if (!problemOf(done) && hauled) grab(null);
      if (apply(done)) showCamp();
    },
    armsIndex: () => (inArms && hauled ? hauled.index : -1),
    boxNear: () => (hauled ? null : state.stores[boxNear()] ?? null),
    lift: () => lift(boxNear()),
    peek: (index) => { const store = state.stores[index]; if (store && lids.open(store, performance.now())) showCamp(); },
    setDown: () => { if (busy) return; panel.close(); if (inArms) setDown(); else if (state.carrying) apply(putDown(state, { ...dropSpot(), turn: Math.atan2(inFront().x, inFront().z) + Math.PI / 2 })); },
    hone: (index) => void fix("Ostrzysz kamieniem…", UPKEEP.honeWork, () => hone(state, index)),
    mend: (index) => void fix("Naprawiasz…", UPKEEP.mendWork, () => mend(state, index)),
    plant: (id) => { const bed = emptyBed(state); if (busy || bed < 0) return; panel.close(); sow(bed, id); },
    drop: (id, amount, wet, which) => {
      if (busy) return;
      const spot = dropSpot();
      if (apply(drop(state, id, spot, amount, wet, which)) && isDeep(spot.x, spot.z) && spot.y < -0.5) send(sinking(id, { x: spot.x, y: under ? under.at.y : 0.8, z: spot.z }));
    },
    putOn: (index) => {
      if (busy) return;
      const pack = wornPack(state), spot = pack && isPack(pack) && state.sailing === null ? mainland.walker.storeSpot(player, inFront(), stores[pack].size) : null, boxes = state.stores.length;
      apply(putOn(state, index, { ...(spot ?? { x: player.x, z: player.z }), turn: 0, ...(player.level && { level: player.level }) }));
      if (state.stores.length !== boxes) showCamp();
    },
    deckOn: (boat, index) => { if (!busy) apply(putOnPack(state, index, boat)); },
    stash: (id, bin, { apart, index }) => { if (!busy) apply(stash(state, id, bin, { ...(apart !== undefined && { apart }), ...(index !== undefined && { index }) })); },
    takeOff: (slot) => { if (!busy) apply(takeArmour(state, slot)); },
    menu: () => { panel.close(); if (!busy) menu.open(); },
  });
  element("to-menu").addEventListener("click", () => { element("to-menu").blur(); if (busy) return; panel.close(); menu.open(); });
  element("map-open").addEventListener("click", () => { if (busy) return; noteLand(); panel.update(state); panel.open("map"); });
  element("bag-open").addEventListener("click", () => { const near = facedStore(); if (!busy) panel.open("bag", undefined, false, near ? { kind: "store", index: near.index } : undefined); });

  /** Przejście przez drzwi podziemi. To ta sama mapa, więc postać po prostu idzie dalej, a zmienia się tylko to, co jest wokół niej. */
  function crossDoor(): void {
    const { field, walker } = world;
    if (under) return;
    const next = field.place === "site" ? null : doorways.find((door) => distanceTo(door) < 3 && goesIn(door, player, walker.footing(player)));
    if (field.place === "site" ? !goesOut(field, player) : !next) return;
    if (hauled) grab(null);
    if (!apply(next ? enterSite(state, next.site) : leaveSite(state))) return;
    if (next) spotted.add(next.site);
    stopPlacing();
    world = load();
    state = { ...state, position: player };
    settleHerd();
    view.enter(world, new Set(state.gathered[placeKey(state)] ?? []), player, null);
    apply({ state, events: [] });
    // Pod ziemią światło wyjmuje się samo.
    const lamp = next && canLight(state) && canHold(state, "torch") ? "torch" as const : undefined;
    if (lamp && state.offhand !== lamp) apply(hold(state, lamp));
  }

  /** Łowienie trwa, dopóki ryba nie wpadnie albo nie ucieknie. Czas płynie jak przy pracy. */
  let angling: { now: Angling; at: Point } | null = null, pulling = false;
  const anglingBar = createAnglingBar(element, (one) => hud.setAction(one));
  const stopFishing = () => {
    if (!angling) return;
    angling = null;
    perch = null;
    pulling = busy = action.disabled = false;
    anglingBar.hide();
    document.body.classList.remove("fishing");
    view.setFishing(null);
  };
  function goFishing(tool: FishingTool, at: Point): void {
    if (busy) return;
    const water = waterOf(at);
    // Pełny plecak albo zniszczone narzędzie wychodzą na jaw od razu, a nie po złowieniu.
    const trial = endFishing(state, water, tool, "caught");
    if (problemOf(trial)) return void apply(trial);
    if (isPole(tool) && state.hand !== tool) apply(hold(state, tool));
    busy = true;
    angling = { now: startAngling(tool, Math.random, { tired: tiredness(state, water), told: tells(state) }), at };
    document.body.classList.add("fishing");
    hud.setNotice("");
    // Kamera patrzy trochę z boku, żeby postać nie zasłaniała spławika.
    const me = standing(), dx = at.x - me.x, dz = at.z - me.z;
    view.lookAt(me, { x: me.x + dx * 0.94 + dz * 0.34, z: me.z + dz * 0.94 - dx * 0.34 });
    showFishing();
  }
  /** Pokazuje, co robi ryba, i kończy łowienie, gdy wszystko już wiadomo. */
  function showFishing(): void {
    if (!angling) return;
    const { now, at } = angling, { phase, tool } = now;
    if (phase === "caught" || phase === "lost" || phase === "none") {
      const result = endFishing(state, waterOf(at), tool, phase === "none" ? "nothing" : phase);
      stopFishing();
      return void apply(result);
    }
    anglingBar.show(now, tells(state));
    view.setFishing({ now, at, pulling });
  }
  function tapFishing(): void {
    if (!angling) return;
    const before = angling.now;
    angling.now = strikeFish(before, Math.random);
    if (before.phase === "aim" && isPole(before.tool)) view.strike(standing(), angling.at);
    if ((before.phase === "wait" || before.phase === "nibble") && before !== angling.now) hud.say("Za wcześnie. Ryba się spłoszyła, czekaj dalej.");
    showFishing();
  }
  /** Danie na ogniu: czeka, aż gracz je zdejmie. Czas płynie jak przy pracy. */
  let stove: { now: Stove; raw: Stuck; fire: Building } | null = null;
  const stoveBar = createStoveBar(element);
  const stopCooking = () => {
    if (!stove) return;
    stove = null;
    busy = action.disabled = false;
    stoveBar.hide();
    view.setRoast(null);
    document.body.classList.remove("fishing");
  };
  /** Pieczenie jednym przyciskiem: gdy patyk z jedzeniem nie jest gotowy, nabija go samo. */
  async function bake(raw: Stuck): Promise<void> {
    if (busy) return;
    if (rival()) return hud.say(BRAWL);
    const problem = bakeProblem({ ...state, position: player }, raw);
    if (problem) return hud.say(rejections[problem] ?? "");
    // Najpierw widać struganie patyka, potem nabijanie jednego kawałka, a dopiero na końcu pieczenie.
    if (countItem(state, raw) < 1 && !(await craftParts(craftSteps(state, raw as RecipeId, 1, undefined, undefined, dropSpot())))) return;
    startRoast(raw);
  }
  function startRoast(raw: Stuck): void {
    if (busy) return;
    if (rival()) return hud.say(BRAWL);
    const trial = roast(state, raw, "good"), over = roastFire({ ...state, position: player });
    if (problemOf(trial)) return void apply(trial);
    if (!over) return hud.say("Podejdź do ogniska, żeby kucnąć przy ogniu.");
    panel.close();
    busy = true;
    stove = { now: lightStove(Math.random, roastSeconds(over.id)), raw, fire: over };
    document.body.classList.add("fishing");
    hud.setNotice("");
    view.lookAt(player, over);
    showCooking();
  }
  function showCooking(): void {
    if (!stove) return;
    const { now, raw, fire } = stove;
    stoveBar.show(now);
    view.setRoast({ at: fire, high: fire.id === "kitchen", item: roastLook(now, raw) });
    hud.setAction({ verb: "Zdejmij", detail: "Z ognia" });
    if (now.done >= COOKING.end) takeOff();
  }
  function takeOff(): void {
    if (!stove) return;
    const quality = verdict(stove.now), { raw } = stove;
    if (!quality) return hud.say("Jeszcze surowe. Poczekaj chwilę.");
    stopCooking();
    apply(roast(state, raw, quality, dropSpot()));
  }
  element("angling-stop").addEventListener("click", stopFishing);
  // Pracę zaczętą przez pomyłkę można przerwać: nic się nie zużywa, bo wynik liczy się dopiero na końcu.
  element("work-stop").addEventListener("click", () => endJob(false));
  window.addEventListener("keydown", (e) => { if (e.code === "Escape" && job) endJob(false); });
  // Kto wstaje za wcześnie, ten zabiera surowe jedzenie z powrotem.
  element("stove-stop").addEventListener("click", () => { if (!stove) return; if (verdict(stove.now)) return takeOff(); stopCooking(); hud.say("Zdejmujesz z ognia jeszcze surowe."); });
  element("fish").addEventListener("click", () => fishAtSea());
  /** Miejsce na pokładzie, gdy gracz odszedł od steru dużej tratwy. Null, gdy steruje. */
  let onDeck: Position | null = null;
  /** Miejsce przy burcie, z którego gracz łowi na morzu. */
  let perch: Position | null = null;
  /** Gdzie naprawdę stoi postać: na morzu `player` to środek tratwy. */
  const standing = (): Position => { const deck = perch ?? onDeck; return deck && voyage ? fromPlan({ ...player, turn: voyage.heading }, deck) : player; };
  const stroll = (on: boolean) => {
    if (!on) takeAim(false);
    const raft = state.sailing === null ? undefined : state.boats[state.sailing];
    onDeck = on && raft && walkable(raft) ? deckCenter(raft.plan, helmCell(builtPlan(raft))) : null;
    element("stroll").setAttribute("aria-pressed", String(onDeck !== null));
    element("stroll").textContent = onDeck ? "☸️ Do steru" : "🚶 Po pokładzie";
    document.body.dataset.deck = onDeck ? `${onDeck.x.toFixed(1)},${onDeck.z.toFixed(1)}` : "";
  };
  element("kindle").addEventListener("click", async () => {
    element("kindle").blur();
    if (busy || !canKindle(state)) return;
    const source = fireSource(state), way = inFront(), result = await toil(source === "sticks" ? "Pocierasz patyki…" : "Zapalasz pochodnię…", source ? KINDLE.work[source] : 0, () => lightTorch(state), { x: player.x + way.x, z: player.z + way.z }, source === "sticks" ? "drill" : null);
    if (result) apply(result);
  });
  element("split").addEventListener("click", () => {
    const beast = quarry();
    if (busy) return;
    if (beast >= 0) apply(pickUp(state, beast));
    else panel.open("craft", "materials");
    element("split").blur();
  });
  element("stroll").addEventListener("click", () => { if (!busy) stroll(!onDeck); element("stroll").blur(); });
  /** Czym i gdzie gracz może teraz zarzucić. Wędka i sieć działają z plecaka. Włócznią łowi ten, kto ma ją w ręce, żeby przycisk nie wisiał na każdej plaży. */
  const fishery = (): { tool: FishingTool; at: Point | null } | null => {
    const tool = fishingTool(state);
    if (!tool || state.dive || state.swimming || state.site !== null || state.carrying || state.position?.level) return null;
    // Od steru włócznią nie sięgnie się do wody.
    if (state.sailing !== null) return state.hand !== tool || (isPole(tool) && !onDeck) ? null : { tool, at: null };
    const piers = piersOf(state.buildings);
    if (state.hand !== tool) return null;
    // Tratwa przy pomoście zasłaniałaby wodę.
    const clear = (at: Point) => !pierUnder(piers, at, 0.8) && !state.boats.some((boat) => Math.hypot(boat.x - (player.x + at.x) / 2, boat.z - (player.z + at.z) / 2) < 3.4);
    const at = castSpot(isles, tool, player, inFront(), clear);
    return at && { tool, at };
  };
  /** Pole przy burcie najbliżej steru, do którego gracz podchodzi, żeby łowić. */
  const railing = (raft: Raft, side: number): Position => {
    const plan = builtPlan(raft), helm = deckCenter(raft.plan, helmCell(plan)), spots = plan.deck.filter((cell) => !plan.tops[cell]).map((cell) => deckCenter(raft.plan, cell));
    const rows = spots.filter(({ x }) => Math.abs(x - Math.max(...spots.map((one) => one.x * side)) * side) < 0.1).sort((a, b) => Math.abs(a.z - helm.z) - Math.abs(b.z - helm.z)), best = rows[0] ?? helm;
    return { x: best.x + side * (DECK / 2 - 0.3), z: best.z };
  };
  function fishAtSea(): void {
    const spot = fishery();
    if (!spot || busy || resting()) return;
    if (rival()) return hud.say(BRAWL);
    if (!voyage) return void (spot.at && goFishing(spot.tool, spot.at));
    const raft = state.boats[state.sailing!]!;
    voyage = { ...voyage, speed: 0 };
    // Z pokładu łowi się przy tej burcie, bliżej której stoi gracz.
    const side = onDeck && onDeck.x < 0 ? -1 : 1, aside = voyage.heading + (side * Math.PI) / 2;
    if (!onDeck) perch = railing(raft, side);
    view.sail(raft, voyage, perch ?? onDeck);
    const from = standing();
    goFishing(spot.tool, { x: from.x + Math.sin(aside) * 6, z: from.z + Math.cos(aside) * 6 });
    if (!angling) perch = null;
  }

  /** Nabiera brudnej wody z bagna. */
  const scoop = async (at: Point) => { const result = await toil("Nabierasz wodę…", WORK.drink, () => scoopBog(state), Object.assign({ kind: "water" as const }, at)); if (result) apply(result); };
  /** Rzeka albo rozlewisko bagna tuż przed graczem. Bez naczynia i z łopatą w ręce przycisk się nie pojawia. */
  const bogJob = () => {
    // Woda z rzeki jest czysta: pije się ją i nabiera jak ze stawu.
    const up = state.site === null && !state.swimming && state.hand !== "shovel" ? riverNear(isles, player, inFront()) : null;
    if (up) return { ...atSpring(state, true), run: () => void toil(vesselToFill(state) ? "Nabierasz wodę…" : "Pijesz…", WORK.drink, () => drink(state, true), Object.assign({ kind: "water" as const }, up)).then((result) => result && apply(result)) };
    if (waterRoom(state, "dirtyWater") <= 0 || state.hand === "shovel" || state.site !== null || state.swimming) return null;
    const spare = vesselToFill(state, "dirtyWater") ? null : emptyVessel(state, "dirtyWater");
    const pool = isMurky(state.zone) ? bogNear(isles, player, inFront()) : null;
    return pool && { ...atBog(state), run: () => void (spare ? apply(hold(state, spare)) : scoop(pool)) };
  };
  /** Stojąc w deszczu, łapie się wodę do jednej skorupy po kokosie. */
  const catchDrop = async () => {
    const at = inFront(), result = await toil("Łapiesz deszczówkę…", WORK.drink, () => catchRain(state), { x: at.x, z: at.z }, "catch", undefined, RAIN_CUP.seconds, { id: "coconutCup" });
    if (result) apply(result);
  };
  /** Praca przy rzeczy. Z otwartej skrzyni zostaje pojemnik i wraca jego numer. */
  async function work(item: Target): Promise<number | undefined> {
    if (item.kind === "water") {
      if (isMurky(state.zone)) return void (await scoop(item));
      const result = await toil(vesselToFill(state) ? "Nabierasz wodę…" : "Pijesz…", WORK.drink, () => drink(state), item);
      return void (result && apply(result));
    }
    const kind = item.kind as NodeKind, spills = gatherNodes[kind].spills, here = spills ? settled.get(zoneOf(item.id)) : undefined;
    // Z palmą spadają jej dojrzałe kokosy, a te, które już pod nią leżą, zostają na swoich miejscach.
    const ripe = kind === "palm" ? here?.nuts.filter((nut) => nut.palm.id === item.id && nut.ripe) ?? [] : [], lyingNuts = kind === "palm" ? here?.loose.filter((o) => o.kind === "coconut" && Math.hypot(o.x - item.x, o.z - item.z) < item.radius + 2.8) ?? [] : [];
    const fungi = here ? fungiOn(item, here.fixed) : [];
    const landing = spills ? landingsOf(item, player, grounds, isDryLand) : null, used = new Map<string, Fallen>();
    const lands = landing && ((id: ItemId, index: number) => { const resting = id === "coconut" ? lyingNuts[index - ripe.length] : undefined, spot: Fallen = resting ? { x: resting.x, y: resting.y, z: resting.z } : landing(id, index); used.set(`${id}${index}`, spot); return spot; });
    const node = { ...inGame(item, kind), at: { x: item.x, z: item.z, turn: item.turn }, ...(lands && { lands, nuts: [...ripe, ...lyingNuts].map(({ id }) => idInZone(id)), fungi: fungi.map(({ id }) => idInZone(id)) }) }, { action: verb, work: effort } = gatherNodes[kind];
    const result = await toil(`${verb}: ${gatherNodes[kind].name}`, effort, () => gather(state, node, feetHere()), item, jobAt(kind));
    if (!result) return;
    busy = action.disabled = true;
    if (result.state.gathered[node.zone ?? placeKey(state)]?.includes(node.id)) {
      // Dźwięk zaczyna się w połowie trzasku, żeby pień uderzył w ziemię razem z obrazem.
      if (isTree(item.kind)) { scape.at(item, { id: "treefall" }, 60, 1.45); await view.fell(item, player); }
      else { if (["pickaxe", "sledge"].includes(jobAt(kind) ?? "")) scape.at(item, { id: "rock" }); view.remove(item.id); }
      world.walker.remove(item.id);
      for (const { id } of fungi) { view.remove(id); world.walker.remove(id); }
      under?.diver.remove(item.id);
      shallows?.diver.remove(item.id);
    }
    apply(result);
    for (const { path } of used.values()) if (path) send(path);
    if (kind === "palm" || kind === "cratePlate" || kind === "crateDoor") refind(zoneOf(item.id));
    const opened = result.events.some(({ type }) => type === "boxOpened");
    if (gatherNodes[kind].leaves || opened) showCamp();
    busy = action.disabled = false;
    return opened ? state.stores.length - 1 : undefined;
  }

  /** Groźne stworzenie w zasięgu ciosu. */
  let foe: Animal | null = null;
  /** Narzędzie, które gracz miał w ręce przed walką. Wraca do niej, gdy zrobi się spokojnie. */
  let sheathed: { hand: ItemId | null; since: number } | null = null;
  /** Wyjmuje broń do walki. Wybrany łuk ma pierwszeństwo, dopóki są strzały. */
  const arm = () => {
    if (state.carrying) return;
    const armed = structuredClone(state), bow = chosenBow(armed);
    if (bow) { if (armed.hand !== bow) setHand(armed, "right", bow); } else drawWeapon(armed);
    if (armed.hand === state.hand && armed.offhand === state.offhand) return;
    sheathed ??= { hand: state.hand, since: 0 };
    state = armed;
    showHands();
  };
  const PEACE = 4;
  /** Po walce do ręki wraca to, co w niej było. */
  const sheathe = () => {
    if (!sheathed) return;
    const now = performance.now() / 1000;
    if (rival() || aiming || busy || now - struck < PEACE) { sheathed.since = now; return; }
    if (now - sheathed.since < PEACE) return;
    const { hand } = sheathed;
    sheathed = null;
    if (hand === state.hand || (hand && countItem(state, hand) === 0)) return;
    const back = structuredClone(state);
    setHand(back, "right", hand);
    state = back;
    showHands();
  };
  /** Ostatnio uderzone stworzenie: dopóki jest blisko, walka trwa, nawet gdy ono tylko ucieka. */
  let quarrel: { one: Animal; until: number } | null = null;
  /** Z tylu metrów przeciwnik daje się namierzyć. */
  const LOCKED = 16;
  /** Namierzony przeciwnik: na niego patrzy kamera i jego biją ciosy. Przycisk „Cel” przechodzi na następnego. */
  let lock: Animal | null = null, others: readonly Animal[] = [];
  const nextFoe = element("next-foe");
  nextFoe.addEventListener("click", () => { if (others.length > 1) lock = others[(others.indexOf(lock!) + 1) % others.length]!; nextFoe.blur(); });
  function lockOn(): void {
    const free = herd && state.status === "playing" && state.sailing === null && !state.dive && !state.swimming && !resting();
    others = free ? herd!.near().filter((one) => {
      const { threat, folk } = creatures[one.spawn.kind];
      if (one.hidden || one.peace || one.mood === "dead" || one.spawn.tame || isBird(one.spawn.kind) || distanceTo(one) > LOCKED) return false;
      // Kanibal walczy także wtedy, gdy idzie do obozu i jeszcze nie goni.
      return (one.spawn.raider !== undefined && state.raid?.seen === true) || quarrel?.one === one || (threat !== undefined && !folk && isHunting(one));
    }).sort((a, b) => distanceTo(a) - distanceTo(b)) : [];
    // Uciekający i dawno uderzony nie trzyma kamery w nieskończoność.
    if (quarrel && performance.now() / 1000 >= quarrel.until) others = others.filter((one) => one !== quarrel!.one || isHunting(one) || one.spawn.raider !== undefined);
    if (!lock || !others.includes(lock)) lock = others[0] ?? null;
    nextFoe.hidden = others.length < 2 || aiming;
    document.body.dataset.lock = lock ? `${others.indexOf(lock) + 1}/${others.length}` : "";
    document.body.dataset.foe = lock ? String(lock.spawn.id) : "";
    view.setFoe(lock);
  }
  /** Chwila po ostatnim ciosie. Kto jeszcze stuka w przycisk, gdy przeciwnik już padł, nie zacznie przez to ścinać drzewa. */
  const flankNote = (one: Animal) => { const side = flankOf(one, player); return side === "back" ? " · od tyłu" : side === "side" ? " · z boku" : ""; };
  const catching = () => performance.now() / 1000 - struck < FIGHT.calm;
  /** Czy obok ucieka zwierzyna. W pogoni drzewa i rośliny do cięcia nie zabierają przycisku. */
  const stalking = () => moving && (herd?.near() ?? []).some((one) => one.mood === "flee" && creatures[one.spawn.kind].game && distanceTo(one) < 8);
  const BRAWL = "⚔️ Najpierw walka. Resztę zrobisz, gdy przeciwnik zginie albo odejdzie.";
  /** Z kim gracz teraz walczy. W walce przycisk służy tylko do bicia, a żadnej pracy nie da się zacząć. */
  const rival = (hostile = false): Animal | null => {
    if (!herd || state.status !== "playing" || state.sailing !== null || state.dive || state.swimming) return null;
    return attackerOf(herd.near(), world.walker, player, !hostile && quarrel && performance.now() / 1000 < quarrel.until ? quarrel.one : null);
  };
  /** Czy ktoś atakował już w poprzedniej klatce. */
  let assailed = false;
  /** Gdy ktoś rusza na gracza, praca się przerywa, a plecak zamyka: ręce i sterowanie są od razu wolne. */
  const brace = () => {
    const enemy = rival(true);
    // Zdyszany przeciwnik obok to dalej walka, więc przycisk przez chwilę nie wraca do zbierania.
    if (enemy) quarrel = { one: enemy, until: performance.now() / 1000 + FIGHT.quarrel };
    if (enemy && !assailed) {
      if (job) { endJob(false); hud.say(`${creatures[enemy.spawn.kind].icon} ${creatures[enemy.spawn.kind].name} rusza na ciebie! Praca przerwana.`); }
      panel.close();
      arm();
    }
    assailed = enemy !== null;
  };
  /** Nocą z ciemności wychodzi prawdziwe zwierzę. Pojawia się daleko przed oczami i najpierw się skrada, żeby było je widać. */
  let stalkers = 0;
  function stalk(animal: AnimalId, woke: boolean): void {
    if (herd !== wildlife || state.sailing !== null || state.site !== null || lab || (testing && params.has("spokoj")) || wildlife.near().some(({ spawn, mood }) => spawn.stalker && mood !== "dead")) return;
    const packs = nightPacks[zoneAt(state.zone).biome], { kind, count } = packs[(state.day + stalkers) % packs.length]!;
    const way = inFront(), ahead = Math.atan2(way.x, way.z), { walker } = mainland, taken: Point[] = [];
    // Podchodzą z różnych stron i z daleka, z ciemności. Pierwsze od przodu, żeby było je widać.
    for (let i = 0; i < count; i++) {
      const spot = [28, 24, 20, 16, 12].flatMap((away) => [0, 0.35, -0.35, 0.7, -0.7, 1.2, -1.2, 2, -2, 3.14].map((side) => ({ x: player.x + Math.sin(ahead + (i * 2 * Math.PI) / count + side) * away, z: player.z + Math.cos(ahead + (i * 2 * Math.PI) / count + side) * away })))
        .find((p) => walker.footing(p) > 0.2 && Math.abs(walker.footing(p) - walker.footing(player)) < 4 && walker.clearLine(player, p) && !walker.homes().some((home) => home.distance(p) < 1.5) && taken.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 3));
      if (spot) taken.push(spot);
    }
    const first = taken[0];
    if (!first) return;
    wildlife.add(taken.map((spot, order) => ({ id: 20_000 + state.day * 10 + (stalkers++ % 10), kind, ...spot, zone: zoneUnder(spot), stalker: true as const, order })));
    // Zbudzony od razu patrzy w tę stronę.
    if (woke) view.lookAt(player, first);
    scape.play({ id: animal === "panther" ? "jaguar" : "boar", gain: 0.6 });
    hud.say(woke ? `👀 Budzi cię szelest. Na ${directionTo(first)} coś cię tropi!` : `👀 Słyszysz szelest. Na ${directionTo(first)} coś cię tropi!`);
  }
  /** Stały napis i znaczniki na kompasie, dopóki nocni łowcy idą za graczem. */
  let prowlMarks: readonly Point[] = [], growlAt = 0, ringed = false;
  function watchProwlers(now: number): void {
    const after = herd !== wildlife || state.status !== "playing" || state.site !== null || state.sailing !== null ? [] : wildlife.near().filter(({ spawn, mood }) => spawn.stalker && mood !== "dead" && mood !== "calm" && mood !== "tired");
    prowlMarks = after;
    const chip = element("prowl");
    chip.hidden = !after.length;
    if (!after.length) { ringed = false; return; }
    const { icon, name } = creatures[after[0]!.spawn.kind], many = after.length > 1, who = many ? `${name} × ${after.length}` : name;
    const attacking = after.some((one) => !isCircling(one)), near = after.every((one) => distanceTo(one) < 16);
    const text = attacking ? `⚔️ ${icon} ${many ? `Atakują: ${who}` : `Atakuje: ${who}`}` : near ? `${icon} ${many ? `Otaczają cię: ${who}` : `Krąży wokół ciebie: ${who}`}` : `${icon} ${many ? `Tropią cię: ${who}` : `Tropi cię: ${who}`}`;
    if (chip.textContent !== text) chip.textContent = text;
    if (near && !ringed && !attacking) { ringed = true; hud.say(`${icon} ${many ? `Otaczają cię: ${who}` : `Krąży wokół ciebie: ${who}`}. Rozpal ogień, schowaj się albo szykuj broń.`); }
    // Słychać je, zanim uderzą.
    if (now > growlAt) { growlAt = now + 5; scape.play({ id: after[0]!.spawn.kind === "wildBoar" ? "boar" : "jaguar", gain: Math.max(0.2, 0.7 - distanceTo(after[0]!) / 60) }); }
  }
  // Z &tropia nocni łowcy przychodzą zaraz po starcie.
  if (testing && params.has("tropia")) window.setTimeout(() => stalk("boar", false), 4000);
  /** Zamach, gdy przeciwnik jest jeszcze za daleko na cios. */
  const swipe = (at: Point) => { letFall(); if (!state.carrying) { sheathed ??= { hand: state.hand, since: 0 }; const armed = structuredClone(state); drawWeapon(armed); state = armed; } const now = performance.now() / 1000; if (now - struck < swingOf(weaponOf(state))) return; struck = now; scape.play({ id: "swing" }); view.strike(player, at); };
  /** Skradanie: wolniejszy, cichy chód. Nie da się skradać w wodzie ani na tratwie. */
  let moving = false, sneaking = false, pressed = Infinity;
  const canSneak = () => state.sailing === null && !state.swimming && !state.dive;
  const sneak = (on: boolean) => {
    if (on && !canSneak()) return;
    if (on) run(false);
    sneaking = on;
    element("sneak").setAttribute("aria-pressed", String(on));
    view.setSneaking(on);
  };
  element("sneak").addEventListener("click", () => sneak(!sneaking));
  /** Bieg: włącza go przycisk albo przytrzymany Shift. Zdyszany gracz musi najpierw odetchnąć. */
  let runs = false, shift = false, sprinting = false, winded = false, leap: { y: number; speed: number } | null = null;
  const run = (on: boolean) => {
    runs = on;
    element("run").setAttribute("aria-pressed", String(on));
    if (on) sneak(false);
  };
  element("run").addEventListener("click", () => run(!runs));
  element("gulp").addEventListener("click", () => void eat("coffee"));
  const canRun = () => canSneak() && !state.carrying && !hauled && !aiming && !sneaking && !winded;
  const leapNow = () => {
    if (leap || busy || hauled || placing || ride || resting() || !canSneak() || !apply(jump(state))) return;
    leap = { y: world.walker.footing(player), speed: JUMP.speed };
  };
  /** Lot przy skoku. Koniec, gdy postać wróci na ziemię, podłogę albo mur. */
  const stepLeap = (dt: number) => {
    if (leap) {
      leap.speed -= JUMP.gravity * dt;
      leap.y += leap.speed * dt;
      if (leap.y <= world.walker.footing(player) || !canSneak() || ride) {
        leap = null;
        // Kto wylądował na przeszkodzie, zsuwa się z niej.
        const ahead = inFront();
        player = world.walker.step(player, ahead, 0.02);
      }
    }
    view.setLeap(leap && { lift: leap.y - world.walker.footing(player), rise: Math.max(-1, leap.speed / JUMP.speed) });
  };
  // Wybór widoku zostaje w przeglądarce, a nie w zapisie gry, bo to ustawienie, a nie część rozgrywki.
  let ownEyes = false;
  try { ownEyes = localStorage.getItem(VIEW_KEY) === "oczy"; } catch { /* Bez pamięci przeglądarki gra zaczyna zza pleców. */ }
  // &jem=coconut: postać patrzy w kamerę i je w kółko, do oglądania ruchów.
  const tasted = params.get("jem") ?? "";
  if (testing && Object.hasOwn(items, tasted)) window.setTimeout(() => { const yaw = view.yaw(); view.setWork({ at: { x: player.x + Math.sin(yaw) * 2, z: player.z + Math.cos(yaw) * 2 }, job: mealMove(tasted as ItemId), food: { id: tasted as ItemId } }, player); }, 1500);
  if (params.has("oczy")) ownEyes = true;
  const chooseView = (on: boolean) => {
    ownEyes = on;
    element("own-eyes").setAttribute("aria-pressed", String(on));
  };
  chooseView(ownEyes);
  const switchView = () => {
    chooseView(!ownEyes);
    try { localStorage.setItem(VIEW_KEY, ownEyes ? "oczy" : "plecy"); } catch { /* Wybór przepadnie po zamknięciu gry. */ }
  };
  element("own-eyes").addEventListener("click", switchView);

  /** Celowanie: `pullSince` to chwila, od której gracz naciąga cięciwę albo bierze zamach. */
  /** Strzał jednym dotknięciem: postać sama mierzy do tego, kto atakuje, i puszcza cięciwę, gdy ją naciągnie. */
  let volley: Animal | null = null, snapping = false, calmSince = 0;
  let aiming = false, pullSince: number | null = null, loadedAt = 0, aims = 0, hintUntil = 0;
  const flights: Flight[] = [];
  /** Rzeczy, które się jeszcze odbijają i toczą. Gdzie się zatrzymają, wiadomo z góry, więc to już tylko obraz. */
  const airborne: { path: Tumbler[]; time: number }[] = [];
  const send = (path: Tumbler[]) => { if (!motion.matches && path.length > 1) airborne.push({ path, time: 0 }); };
  const atFrame = ({ path, time }: { path: Tumbler[]; time: number }): Tumbler => {
    const at = Math.min(path.length - 1, time * 30), i = Math.floor(at), a = path[i]!, b = path[Math.min(i + 1, path.length - 1)]!, t = at - i, mix = (k: "x" | "y" | "z" | "roll") => a[k] + (b[k] - a[k]) * t;
    return { ...a, x: mix("x"), y: mix("y"), z: mix("z"), roll: mix("roll") };
  };
  /** Podłoże dla rzuconych rzeczy: ziemia, ruiny i podłogi domów. */
  const grounds = {
    ground: (x: number, z: number, y: number) => { const low = world.walker.footing({ x, z }); return y > low + 0.35 && solidAt(x, y - 0.12, z) && !solidAt(x, y + 0.15, z) ? y - 0.04 : low; },
    solid: (x: number, y: number, z: number) => solidAt(x, y, z),
  };
  /** Woda jest tu tak płytka, że rzecz da się z niej podnieść. */
  const isDryLand = ({ x, z }: Point) => world.field.heightAt(x, z) > (world.field.waterAt?.(x, z) ?? 0) + WADE_DEPTH;
  type Prey = Mark & { animal?: Animal; hazard?: { id: number; kind: HazardKind }; nut?: HangingNut };
  const takeAim = (on: boolean, at?: Animal) => {
    // W wodzie nie da się otworzyć plecaka, więc przycisk sam wyjmuje harpun albo podwodną kuszę.
    const drawn = on ? waterWeapon(state) : null;
    if (drawn) apply(hold(state, drawn));
    if (on === aiming || (on && (!readyShooter(state) || hauled || (voyage !== null && !onRaft(state))))) return;
    aiming = on;
    pullSince = null;
    // Podpowiedź jest tylko przy pierwszych celowaniach i na chwilę.
    if (on) hintUntil = aims++ < 2 ? performance.now() + 5000 : 0;
    document.body.classList.toggle("aiming", on);
    element("aim").setAttribute("aria-pressed", String(on));
    element("sight").hidden = !on;
    if (!on) { volley = null; snapping = false; view.setArc(null); return view.setAiming(null); }
    // Kamera od razu patrzy na najbliższe groźne stworzenie przed graczem.
    const way = inFront(), near = (at && prey().find((one) => one.animal === at)) ?? prey().filter((one) => { if (one.nut || (one.hazard && (one.hazard.kind === "jellyfish" || one.hazard.kind === "moray" || !inTheOpen(one)))) return false; const away = Math.hypot(one.x - player.x, one.z - player.z); return away < 25 && (one.x - player.x) * way.x + (one.z - player.z) * way.z > away * 0.35; }).sort((a, b) => distanceTo(a) - distanceTo(b))[0]
      // Gdy nic nie grozi, a w ręce jest coś do rzucania, kamera patrzy w górę na najbliższy dojrzały kokos.
      ?? (tumbles(throwerOf(state)!) ? prey().filter((one) => one.nut?.ripe && distanceTo(one) < 14).sort((a, b) => distanceTo(a) - distanceTo(b))[0] : undefined);
    view.setAiming({ item: throwerOf(state)!, draw: 0 });
    if (!near) return;
    // Kamera stoi z boku postaci, więc patrzy trochę obok, żeby cel wypadł pod celownikiem.
    const away = distanceTo(near) || 1;
    view.lookAt(player, { x: near.x - ((near.z - player.z) / away) * 0.85, z: near.z + ((near.x - player.x) / away) * 0.85 });
    if (near.nut) view.look(0, -Math.atan2(near.y - world.walker.footing(player) - 1.65, away) - view.pitch());
    // Zwierzę pod wodą jest niżej niż pokład, więc kamera patrzy w dół.
    else if (near.hazard && !under) view.look(0, Math.atan2(1.9 - near.y, away) - view.pitch());
  };
  element("aim").addEventListener("click", () => { takeAim(!aiming); element("aim").blur(); });
  /** Włócznią można dźgać zawsze, nie tylko wtedy, gdy ktoś stoi tuż obok. */
  element("jab").addEventListener("click", () => {
    element("jab").blur();
    if (busy || resting() || state.carrying || state.status !== "playing") return;
    takeAim(false);
    const near = herd?.foe(player, lungeOf(weaponOf(state)), Infinity);
    if (near && !isBird(near.spawn.kind)) return fight(near);
    const way = inFront();
    swipe({ x: player.x + way.x * 2, z: player.z + way.z * 2 });
  });
  const drawn = () => { const pull = readyShooter(state)?.pull ?? 0; return pullSince === null ? 0 : pull === 0 ? 1 : Math.min(1, (performance.now() / 1000 - pullSince) / pull); };
  /** W co można teraz trafić. */
  const prey = (): Prey[] => {
    // Zwierzęta z dna są w tym samym morzu, więc da się w nie trafić także z tratwy, z pomostu i wpław.
    const depths = (seaBeasts()?.prey(performance.now() / 1000) ?? []).filter((o) => distanceTo(o) < 40).map((o): Prey => ({ x: o.x, y: o.y, z: o.z, r: o.kind === "shark" ? 1.2 : 0.75, hazard: { id: o.id, kind: o.kind } }));
    const land = state.swimming ? [] : herd?.near() ?? [], sea = world.field.place === "land" ? seaLife.near() : [];
    const nuts = world.field.place === "land" && !state.swimming ? settled.get(state.zone)?.nuts ?? [] : [];
    return [...depths, ...nuts.flatMap((nut): Prey[] => (distanceTo(nut) < 40 ? [{ x: nut.x, y: nut.y, z: nut.z, r: 0.5, nut }] : [])), ...[...land, ...sea].filter(({ spawn, mood, hidden }) => (lifeOf(spawn.kind) || creatures[spawn.kind].folk && !creatures[spawn.kind].child && !hidden) && mood !== "dead").map((animal) => {
      const [up, r] = bodyOf(animal.spawn.kind);
      return { x: animal.x, y: animal.y ?? world.walker.footing(animal) + animal.lift + up, z: animal.z, r, animal };
    })];
  };
  /** Czy zwierzę w wodzie widać z miejsca, w którym stoi gracz: nie zasłania go wrak, skała ani własna tratwa. */
  const inTheOpen = (one: Prey) => {
    if (!one.hazard) return true;
    const from = under ? under.at : { ...standing(), y: voyage ? 1.7 : state.swimming ? 0.3 : world.walker.footing(player) + 1.5 }, raft = voyage && state.boats[state.sailing!], away = Math.hypot(one.x - from.x, one.y - from.y, one.z - from.z);
    for (let d = 0.6; d < away - one.r - 0.3; d += 0.5) {
      const k = d / away, x = from.x + (one.x - from.x) * k, y = from.y + (one.y - from.y) * k, z = from.z + (one.z - from.z) * k;
      if (raft && Math.abs(y) < 0.4 && raft.plan.deck.includes(cellUnderDeck(raft.plan, toPlan({ ...player, turn: voyage!.heading }, { x, z })))) return false;
      if (y < 0 && solidAt(x, y, z)) return false;
    }
    return true;
  };
  /** Cel pod celownikiem, a gdy ktoś jest na wyciągnięcie ręki przed graczem, to on. */
  const targetOf = (eye: Point3, way: Point3, range: number): Prey | null => {
    const all = prey().filter((one) => !one.hazard || (distanceTo(one) < range && inTheOpen(one)));
    return aimedAt(eye, way, all, range) ?? all.filter((one) => { if (one.nut || one.hazard) return false; const away = Math.hypot(one.x - player.x, one.z - player.z); return !under && away < 3.6 && (one.x - player.x) * way.x + (one.z - player.z) * way.z > away * 0.3; })[0] ?? null;
  };
  /** Czy to otwarte morze, a nie płycizna, po której się brodzi. */
  const isDeep = (x: number, z: number) => world.field.place === "land" && isles.heightAt(x, z) < WADE_DEPTH;
  const solidAt = (x: number, y: number, z: number) => (y < -0.05 && isDeep(x, z) ? seaBeasts()?.solid({ x, y, z }) ?? y < seabed.heightAt(x, z) : under ? false : world.walker.stopsShot(x, y, z));
  /** Na czym spocznie rzecz, która opada tu prosto w dół: na dnie albo na wraku. */
  const restAt = (x: number, y: number, z: number) => { const floor = seabed.heightAt(x, z); while (y > floor && !solidAt(x, y - 0.1, z)) y -= 0.1; return Math.max(floor, y); };
  /** Rzecz w wodzie zwalnia i opada, aż osiądzie na dnie albo na wraku. Leży tam dalej i widać ją z góry. */
  const sinking = (itemId: ItemId, from: Point3, way: Point = { x: 0, z: 0 }): Tumbler[] => {
    const one: Tumbler = { itemId, x: from.x, y: from.y, z: from.z, vx: way.x, vy: 0, vz: way.z, roll: 0, time: 0 }, path = [{ ...one }], dt = 1 / 30;
    for (let i = 0; i < 1500; i++) {
      const wet = one.y < 0;
      one.vy = wet ? one.vy + (-1.7 - one.vy) * 4 * dt : one.vy - 9.8 * dt;
      if (wet) { one.vx *= 1 - 1.4 * dt; one.vz *= 1 - 1.4 * dt; }
      const x = one.x + one.vx * dt, z = one.z + one.vz * dt, y = one.y + one.vy * dt;
      if (solidAt(x, one.y, z)) { one.vx = one.vz = 0; } else { one.x = x; one.z = z; }
      const floor = seabed.heightAt(one.x, one.z);
      if (y <= floor + 0.03 || (y < -0.1 && solidAt(one.x, y - 0.1, one.z))) { one.y = Math.max(floor, y); path.push({ ...one }); break; }
      one.y = y;
      one.roll += wet ? 0.03 : 0.12;
      path.push({ ...one });
    }
    return path;
  };
  /** Tak daleko sięga celownik, gdy nie ma pod nim żadnego celu. */
  const SIGHT = 90;
  /** Harpun i włócznia rzucona z tratwy są na lince. */
  const TETHER = 18, reachOf = ({ rope, aim }: Shooter) => rope ?? (voyage && state.hand && spears.has(state.hand) ? TETHER : aim);
  /** Droga pocisku. Do celu mierzy się z poprawką na opadanie, a w puste miejsce prosto tam, gdzie patrzy celownik. */
  const flightOf = (shooter: Shooter, itemId: ItemId, to: Point3, locked: boolean, draw: number, wet: boolean): Flight => {
    const from = view.muzzle(), pull = pullOf(draw), gravity = wet ? 0 : shooter.gravity, straight = shooter.straight * pull;
    return { ...from, ...launch(from, to, shooter.speed * pull, locked ? gravity : 0, straight), itemId, gravity, straight, draw, gone: 0, drag: shooter.water ? 0 : WATER_DRAG, range: shooter.rope ?? (voyage && spears.has(itemId) ? TETHER : 200) };
  };
  /** Dotknięcie w walce z wybranym łukiem: cel jest już wybrany, więc wystarczy naciągnąć i puścić. */
  const snapShot = (at: Animal) => {
    arm();
    if (!aiming) takeAim(true, at);
    if (!aiming) return;
    snapping = true;
    volley = at;
    pullSince = performance.now() / 1000;
  };
  /** Pilnuje strzału jednym dotknięciem i odkłada celownik, gdy nikt już nie atakuje. */
  const stepVolley = () => {
    const now = performance.now() / 1000;
    if (volley?.mood === "dead") volley = null;
    if (volley) { if (now >= loadedAt && drawn() >= 1) { const at = volley; volley = null; release(at); } calmSince = now; }
    else if (snapping && aiming) { if (rival(true) || flights.length) calmSince = now; else if (now - calmSince > 0.8) takeAim(false); }
  };
  /** Wypuszcza pocisk tam, gdzie patrzy celownik, albo w stworzenie tuż obok niego. */
  function release(at?: Animal): void {
    const draw = drawn(), shooter = readyShooter(state), now = performance.now() / 1000;
    if (pullSince === null) return;
    pullSince = null;
    if (!shooter || !aiming || busy || resting() || now < loadedAt) return;
    const { eye, way, reach } = view.sight(), range = reachOf(shooter), wet = under !== null || state.swimming;
    const mark = (at && prey().find((one) => one.animal === at)) ?? targetOf(eye, way, range + reach), to = mark ?? lineOfSight(eye, way, reach + 0.5, SIGHT, solidAt);
    const result = shoot(state), shot = result.events.find((e) => e.type === "shot");
    if (!apply(result) || !shot) return;
    loadedAt = now + shooter.load;
    flights.push({ ...flightOf(shooter, shot.itemId, to, mark !== null, draw, wet), wear: shot.wear, make: shot.make, burns: shot.burns });
    view.strike(player, to);
    if (!readyShooter(state)) takeAim(false);
  }
  /** Rusza pociskami i rozlicza trafienia. Kto zmienia miejsce, ten zostawia pociski za sobą. */
  let shotsAt = NaN;
  function flyShots(dt: number): void {
    const here = state.site ?? -1;
    if (here !== shotsAt) { shotsAt = here; flights.length = airborne.length = 0; }
    for (const one of [...airborne]) { one.time += dt; if (one.time * 30 >= one.path.length - 1) airborne.splice(airborne.indexOf(one), 1); }
    for (const one of [...flights]) {
      const struck = fly(one, dt, solidAt, prey());
      if (!struck) continue;
      flights.splice(flights.indexOf(one), 1);
      const hit = struck === "stop" ? null : struck, { by, shooter } = shooterFor(one.itemId)!;
      if (hit?.nut) {
        const { nut } = hit;
        if (!nut.ripe) hud.say("🥥 Zielony kokos trzyma się mocno. Poczekaj, aż zbrązowieje.");
        else {
          const path = track({ itemId: "coconut", x: nut.x, y: nut.y - 0.2, z: nut.z, vx: one.vx * 0.12, vy: -0.5, vz: one.vz * 0.12, roll: 0, time: 0 }, grounds), end = path.at(-1)!, spot = isDryLand(end) ? end : { ...nut.palm, x: player.x, z: player.z, y: world.walker.footing(player) };
          if (apply(knockNut(state, { id: idInZone(nut.id), zone: zoneOf(nut.id) }, { x: spot.x, y: spot.y, z: spot.z }))) { send(path); refind(zoneOf(nut.id)); }
        }
      } else if (hit?.hazard) {
        if (apply(harpoonHazard(state, seabedThing(hit.hazard.id, hit.hazard.kind)))) { seaBeasts()?.remove(hit.hazard.id); view.sea.remove(hit.hazard.id); }
      } else if (hit?.animal) {
        const { animal } = hit;
        if (animal.spawn.kind === "reefShark") {
          if (!shooter.water) { seaLife.repel(); hud.say("🪝 Trafiony rekin odpływa."); }
          else {
            const result = spearShark(state, seaLife.wounds(), by, pullOf(shooter.ammo === "bolt" ? 1 : one.draw)), hit = result.events.find((e) => e.type === "creatureHit");
            apply(result);
            if (hit) seaLife.strike(creatures.reefShark.threat!.health * (1 - hit.left / 100));
            else seaLife.slay();
          }
        }
        else if (apply(hitCreature(state, beastOf(animal), { ambush: unaware(animal), shot: { by, with: one.itemId, pull: pullOf(shooter.ammo === "bolt" ? 1 : one.draw) } }))) {
          herd?.stagger(animal, player);
          if (shooter.fire) herd?.frighten(animal);
        }
      }
      // Kamień, patyk i pochodnia odbijają się i toczą, a od trafionego celu odskakują.
      const inSea = isDeep(one.x, one.z) && one.y < 0.2;
      if (tumbles(one.itemId) && !inSea) {
        const back = hit ? -0.22 : 1, path = track({ itemId: one.itemId, x: one.x, y: one.y, z: one.z, vx: one.vx * back, vy: one.vy * (hit ? 0.1 : 1), vz: one.vz * back, roll: one.gone * 1.3, time: 0 }, grounds);
        // Z głębokiej wody rzecz się już nie odbija, tylko w nią wpada.
        const sunk = path.findIndex((p) => !isDryLand(p) && p.y < (world.field.waterAt?.(p.x, p.z) ?? 0) + 0.1), shown = sunk < 0 ? path : path.slice(0, sunk + 1), end = shown.at(-1)!;
        Object.assign(one, { x: end.x, y: end.y, z: end.z });
        if (sunk < 0 || !isDeep(one.x, one.z)) send(shown); else { const down = sinking(one.itemId, one, { x: one.vx * back * 0.15, z: one.vz * back * 0.15 }), last = down.at(-1)!; Object.assign(one, { x: last.x, y: last.y, z: last.z }); send([...shown, ...down]); }
      } else if (inSea && !shooter.rope && !(voyage && spears.has(one.itemId))) {
        const down = sinking(one.itemId, one, { x: one.vx * 0.1, z: one.vz * 0.1 }), last = down.at(-1)!;
        Object.assign(one, { x: last.x, y: last.y, z: last.z });
        send(down);
      }
      const wet = isDeep(one.x, one.z), water = world.field.waterAt?.(one.x, one.z) ?? 0, ground = world.field.heightAt(one.x, one.z), lost = !wet && ground < water + WADE_DEPTH;
      if (wet) delete one.burns;
      const y = wet || lost ? one.y : world.walker.stopsShot(one.x, one.y - 0.4, one.z) ? one.y : ground;
      apply(landShot(state, { itemId: one.itemId, site: state.site, x: one.x, y, z: one.z, ...(one.wear !== undefined && { wear: one.wear }), ...(one.make && { make: one.make }), ...(one.burns !== undefined && { burns: one.burns }) }, { lost, struck: hit !== null }));
      if (!wet) herd?.noise(one);
    }
  }
  /** Przycisk i celownik podczas celowania. */
  function showAim(): void {
    const shooter = readyShooter(state);
    if (!shooter) return takeAim(false);
    const { eye, way, reach } = view.sight(), mark = targetOf(eye, way, reachOf(shooter) + reach), wait = loadedAt - performance.now() / 1000, left = countItem(state, shooter.ammo);
    view.setTarget(null);
    view.setAiming({ item: throwerOf(state)!, draw: drawn() });
    // Kropki i znacznik pokazują, gdzie pocisk trafi. Zanim gracz zacznie naciągać, widać pełną siłę.
    if (!shooter.rope || !(under || state.swimming)) {
      const to = mark ?? lineOfSight(eye, way, reach + 0.5, SIGHT, solidAt), ghost = flightOf(shooter, shooter.ammo, to, mark !== null, pullSince === null ? 1 : drawn(), under !== null || state.swimming), dots = [{ x: ghost.x, y: ghost.y, z: ghost.z }];
      let landed = false;
      while (dots.length < 60 && !landed) { landed = fly(ghost, 0.05, solidAt, mark ? [mark] : []) !== null; dots.push({ x: ghost.x, y: ghost.y, z: ghost.z }); }
      view.setArc(shooter.ammo === throwerOf(state) ? dots.slice(1) : dots.slice(-2), landed);
    } else view.setArc(null);
    element("sight").classList.toggle("locked", mark !== null);
    element("sight").style.setProperty("--draw", drawn().toFixed(2));
    hud.setAction(wait > 0 ? { verb: shooter.pull === 0 ? "Ładujesz" : "Chwila", detail: `${items[shooter.ammo].name} × ${left}` } : { verb: shooter.ammo === throwerOf(state) ? "Rzuć" : "Strzel", detail: pullSince !== null && shooter.pull > 0 ? (drawn() < 1 ? "Naciągasz…" : "Puść!") : shooter.rope ? "Na linie" : `${items[shooter.ammo].name} × ${left}` });
    const animal = mark?.animal;
    hud.setNotice(mark?.nut ? (mark.nut.ripe ? "🥥 Dojrzały kokos. Traf go, a spadnie." : "🥥 Zielony kokos. Jeszcze nie spadnie.") : animal ? `${creatures[animal.spawn.kind].icon} ${creatures[animal.spawn.kind].name} ❤️ ${animal.spawn.kind === "reefShark" ? Math.max(1, Math.round(100 - (100 * seaLife.wounds()) / creatures.reefShark.threat!.health)) : vigor(state, beastOf(animal))}% · ${Math.round(distanceTo(animal))} m` : performance.now() > hintUntil ? "" : shooter.pull === 0 ? "Przesuń palcem, żeby mierzyć. Dotknij, żeby strzelić." : "Przytrzymaj przycisk, mierz tym samym palcem i puść.");
  }
  const unaware = (rival: Animal) => rival.mood === "calm" || rival.mood === "tired";
  function fight(rival: Animal, heavy = false): void {
    letFall();
    const now = performance.now() / 1000;
    if (now - struck < swingOf(weaponOf(state))) return;
    struck = now;
    scape.play({ id: "swing", gain: 0.7 });
    view.strike(player, rival);
    quarrel = { one: rival, until: now + FIGHT.quarrel };
    sheathed ??= { hand: state.hand, since: 0 };
    const flank = flankOf(rival, player), ambush = unaware(rival);
    if (apply(hitCreature(state, beastOf(rival), { heavy, ambush, flank }))) herd?.stagger(rival, player, heavy || ambush || flank !== null);
  }
  /** Kogo widać w tej klatce. */
  const inSight = (time: number): readonly Animal[] => (world.field.place === "land" ? [...herd!.near(), ...seaLife.near(), ...(visitors?.at(time) ?? [])] : herd?.near() ?? []);
  const blood = createBlood(), wounds = new WeakMap<Animal, number>();
  let hurting = false;
  /** Krwawiący rozbitek i ranne zwierzęta zostawiają ślady, po których da się je wytropić. */
  function bleed(dt: number, moved: number): void {
    const list: Bleeder[] = [], ill = Boolean(state.ailments?.bleeding) && state.status === "playing", dry = state.sailing === null && !state.dive && !state.swimming;
    if (ill && dry) {
      const me: Bleeder = { id: "me", x: player.x, z: player.z, y: world.walker.footing(player), wound: 1, size: 1, speed: moved / Math.max(dt, 0.001) };
      list.push(me);
      if (!hurting) blood.burst(me);
    }
    hurting = ill;
    if (dry && herd) for (const one of herd.near()) {
      if (maimed && lifeOf(one.spawn.kind) && hurtOf(state, beastOf(one)) === 0) state = { ...state, hunted: { ...state.hunted, [one.spawn.zone ?? state.zone]: [...(state.hunted[one.spawn.zone ?? state.zone] ?? []), { id: one.spawn.id, hurt: 5, day: state.day + 1 }] } };
      const size = BLOODY[one.spawn.kind], was = wounds.get(one) ?? 0;
      wounds.set(one, one.hurt);
      if (!size || one.hidden || hurtOf(state, beastOf(one)) <= 0) continue;
      const it: Bleeder = { id: `${one.spawn.zone ?? "s"}:${one.spawn.id}`, x: one.x, z: one.z, y: world.walker.footing(one) + one.lift, wound: 0.45 + Math.min(size, 1) * 0.35, size, speed: one.mood === "dead" ? 0 : one.speed };
      list.push(it);
      if (one.hurt > was + 0.3) blood.burst(it);
    }
    const land = world.field.place === "land";
    blood.update(dt, list, (at) => { const y = world.walker.footing(at); return land && y < 0.03 ? null : y; }, land && isWet(state.weather));
    view.setBlood(blood, ill);
    document.body.dataset.blood = String(blood.stains.length);
  }
  /** Rana od stworzenia przerywa pracę i sen. */
  /** Ławice piranii i to, kiedy gryzą brodzącego. */
  const bitten = createBites();
  let shoals: Shoal[] | null = null, warned = -Infinity;
  function swarm(dt: number): void {
    shoals ??= shoalsOf(isles.rivers, isles.fields.find((field) => field.wrecked)?.start);
    const land = world.field.place === "land";
    view.setPiranhas(land ? shoals : [], player, performance.now() / 1000);
    if (!land || lab?.peaceful || state.status !== "playing") return;
    const near = shoals.some((o) => Math.hypot(o.x - player.x, o.z - player.z) < 14);
    if (near && performance.now() / 1000 - warned > 60) { warned = performance.now() / 1000; hud.say("🐟 W rzece kipi od piranii! Nie wchodź w wodę w tym miejscu."); }
    const wading = state.sailing === null && !state.swimming && isles.inRiver(player.x, player.z) && world.walker.footing(player) < (isles.waterAt?.(player.x, player.z) ?? 0);
    if (!bitten(dt, shoals, player, wading)) return;
    endJob(false);
    panel.close();
    apply(nibble(state));
    if (dozing) getUp();
  }
  function maul(kind: CreatureId): void {
    endJob(false);
    panel.close();
    apply(sufferBite(state, kind));
    if (dozing) getUp();
  }
  /** Rusza stworzeniami. Kto dosięgnie gracza, ten go rani i przerywa mu pracę. */
  function stir(dt: number): void {
    if (!herd) return;
    if (herd === wildlife) zones.forEach((_, zone) => {
      if (peopled.has(zone) || depthInZone(zone, player) < -SPAWN_NEAR) return;
      const spawns = lab ? [] : spawnLand(isles, zone);
      if (zone === state.zone || params.has("spokoj")) invite(spawns, zone);
      peopled.set(zone, spawns);
      wildlife.add(spawns);
      countSlain();
    });
    const lit = isNight(state) && hasLight(state), havens = havensOf(state);
    const bites = herd.update(dt, {
      player, caution: lit && herd === wildlife ? 0.6 : 1,
      folk: (one, step) => (one.spawn.raider !== undefined ? (raiders.guide(one, step, { state, player, prey: state.sailing === null && !state.swimming && state.site === null && state.status === "playing" }), true) : folk.guide(one, step, {
        minute: state.minute, day: state.day, angry: state.tribe.angry, alarm: ["warning", "erupting"].includes(volcanoPhase(state)), player, prey: state.sailing === null && !state.swimming,
        beasts: wildlife.near().filter(({ spawn, mood }) => !isPerson(spawn) && creatures[spawn.kind].threat && mood !== "dead" && mood !== "tired"), scare: (beast) => wildlife.frighten(beast),
      })),
      sneaking, moving: moving && !busy, running: sprinting && !busy, lit: hasLight(state) || !(isNight(state) || state.site !== null),
      prey: !lab?.peaceful && state.sailing === null && !state.swimming && !(busy && !job && !angling && !stove && !dozing),
      isSafe: (p) => herd === wildlife && (havens.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.reach) || mainland.walker.homes().some((home) => home.distance(p) < 1.2)),
    });
    // Wąż syczy, zanim ukąsi: jest czas się cofnąć, odskoczyć albo uderzyć.
    const hissing = herd.near().find((one) => one.mood === "alert" && isSnake(one.spawn.kind) && distanceTo(one) < 5);
    if (hissing && performance.now() / 1000 - hissed > 25) { hissed = performance.now() / 1000; hud.say(hissing.lift > 1 ? "🐍 Wąż syczy z drzewa! Cofnij się albo rzuć w niego czymś." : "🐍 Wąż syczy! Cofnij się albo go uderz."); }
    for (const one of bites) {
      if (state.status !== "playing") return;
      if (leap && isSnake(one.spawn.kind) && one.lift < 1 && leap.y - world.walker.footing(player) > 0.35) continue;
      maul(one.spawn.kind);
    }
    if (herd !== wildlife) return;
    swarm(dt);
    const circling = seaLife.threatened(), lurking = seaLife.lurks();
    if (seaLife.update(dt, { player, swimming: state.swimming && !under, ship: voyage, shoreAt: isles.shoreAt, waveAt: (x, z) => waveAt(x, z, waterTime.value) })) maul("reefShark");
    if (!circling && seaLife.threatened()) hud.say("🦈 Rekin cię wyczuł i podpływa. Wracaj na brzeg albo na tratwę.");
    if (!lurking && seaLife.lurks()) { const [fin] = seaLife.near(); if (fin) hud.say(`🦈 Na ${directionTo(fin)} pod wodą krąży rekin.`); }
  }

  /** Najazd na oczach gracza. Zasady mówią, kiedy kanibale przypływają, a tu widać, co robią. */
  let scaredAt = -Infinity;
  let raidMarks: readonly Point[] = [];
  /** Miotacze same rzucają kamieniami w najbliższego napastnika albo drapieżnika, który goni gracza. */
  function stirSlingers(dt: number): void {
    if (herd !== wildlife || state.status !== "playing") { pebbles.length = 0; return; }
    const loaded = state.buildings.filter((one) => one.id === "slinger" && one.load && distanceTo(one) < 90);
    if (!loaded.length && !pebbles.length) return;
    const now = performance.now() / 1000;
    const foes = wildlife.near().filter(({ spawn, hidden, mood }) => !hidden && mood !== "dead" && !spawn.tame && (spawn.raider !== undefined || (Boolean(creatures[spawn.kind].threat) && !creatures[spawn.kind].folk && (mood === "chase" || mood === "lunge"))));
    const marks = foes.map((animal) => { const [up, r] = bodyOf(animal.spawn.kind); return { x: animal.x, y: mainland.walker.footing(animal) + up, z: animal.z, r, animal }; });
    for (const one of loaded) {
      const key = `${one.x},${one.z}`, away = (p: Point) => Math.hypot(p.x - one.x, p.z - one.z);
      if (now < (nextSling.get(key) ?? 0)) continue;
      const mark = marks.filter((p) => away(p) > SLINGER.near && away(p) < SLINGER.reach).sort((a, b) => away(a) - away(b))[0], index = state.buildings.indexOf(one);
      if (!mark || !apply(hurl(state, index))) continue;
      nextSling.set(key, now + SLINGER.every);
      // Kamień leci chwilę, więc miotacz celuje tam, dokąd cel zdąży dobiec.
      const { animal } = mark, from = { x: one.x, y: mainland.walker.footing(one) + 1.7, z: one.z }, late = away(mark) / 17;
      pebbles.push({ ...from, ...launch(from, { x: mark.x + Math.sin(animal.heading) * animal.speed * late, y: mark.y, z: mark.z + Math.cos(animal.heading) * animal.speed * late }, 17, 9), itemId: "stone", gravity: 9, straight: 0, draw: 1, gone: 0, range: 50 });
    }
    for (const one of [...pebbles]) {
      const struck = fly(one, dt, (x, y, z) => y < mainland.field.heightAt(x, z), marks);
      if (!struck) continue;
      pebbles.splice(pebbles.indexOf(one), 1);
      if (struck !== "stop" && apply(pelt(state, beastOf(struck.animal)))) wildlife.stagger(struck.animal, one);
    }
  }
  const directionTo = (o: Point) => directions[(Math.round(Math.atan2(o.z - player.z, o.x - player.x) / (Math.PI / 4)) + 8) % 8]!;
  /** Metry do najbliższego kanibala, o ile gracz wie, że idą: od tego zależy, jak słychać bębny. */
  let drumsAway: number | undefined;
  function stirRaiders(dt: number): void {
    const heart = state.raid ? baseHeart(state) : null, { raid } = state;
    const boats = heart && herd === wildlife ? canoes(state, landingNow(heart)) : [];
    view.setCanoes(boats);
    document.body.dataset.canoes = boats.map(({ x, z }) => `${(x - zoneCenter(state.zone).x).toFixed(0)}:${(z - zoneCenter(state.zone).z).toFixed(0)}`).join(" ");
    document.body.dataset.raid = raid ? `${raid.phase}|${wildlife.near().filter(({ spawn, hidden, mood }) => spawn.raider !== undefined && !hidden && mood !== "dead").length}|${raid.loot.length}` : "";
    const chip = element("raid"), warned = raid && heart && (raid.hunt || isWarned(state, heart));
    chip.hidden = !warned || state.status !== "playing";
    if (warned) {
      const text = raid.hunt && !raid.seen ? `🥁 Tropią cię: ${Math.ceil(raid.left / CLOCK.perSecond)} s` : raid.phase === "coming" ? `🛶 Kanibale za ${Math.ceil(raid.left / CLOCK.perSecond)} s` : `⚔️ Kanibale: ${raid.size - fallen(state).length} z ${raid.size}`;
      // Kto jest daleko od napadanego obozu, ten widzi, w którą stronę ma iść.
      const where = !raid.hunt && distanceTo(heart) > RAID.near ? `${text} · obóz na ${directionTo(heart)}` : text;
      if (chip.textContent !== where) chip.textContent = where;
    }
    const near = [...boats, ...wildlife.near().filter(({ spawn, hidden, mood }) => spawn.raider !== undefined && !hidden && mood !== "dead")].map(distanceTo);
    // Kto idzie tropem, ten dopiero się zbliża. Gdy nikogo nie widać, bębny niosą się od obozu.
    drumsAway = !warned || state.status !== "playing" ? undefined : raid.hunt && !raid.seen ? 30 + 190 * raid.left / RAID.trail : near.length ? Math.min(...near) : distanceTo(heart);
    // Na kompasie widać każdego, kto został, a zanim dopłyną, ich łodzie.
    const walking = wildlife.near().filter(({ spawn, hidden, mood }) => spawn.raider !== undefined && !hidden && mood !== "dead");
    raidMarks = !warned || state.status !== "playing" || herd !== wildlife ? [] : walking.length ? walking : boats;
    if (herd !== wildlife) return;
    if (raid?.phase === "ashore" && heart && !raid.seen && !raid.hunt && state.site === null && !state.dive && distanceTo(heart) < RAID.near) { apply(joinRaid(state)); scape.play({ id: "warcry" }); }
    const coming = raiders.spawns(state, !heart ? { x: 0, z: 0, out: { x: 0, z: 1 }, away: 60 } : raid?.hunt ? trailFor(isles, player, heart) : landingNow(heart));
    if (coming.length) { wildlife.dismiss(); wildlife.add(coming); countSlain(); joinAt = performance.now() / 1000; }
    for (const event of raiders.events()) {
      if (state.status !== "playing") return;
      if (event.type === "throw") {
        const { one } = event, from = { x: one.x + Math.sin(one.heading) * 0.5, y: mainland.walker.footing(one) + 1.65, z: one.z + Math.cos(one.heading) * 0.5 }, away = distanceTo(one);
        // Z daleka trudno trafić w kogoś, kto się rusza. Kto stoi, ten jest łatwym celem.
        const miss = 0.25 + away * 0.028, to = { x: player.x + (Math.random() * 2 - 1) * miss, y: mainland.walker.footing(player) + 1.05, z: player.z + (Math.random() * 2 - 1) * miss };
        darts.push({ ...from, ...launch(from, to, 17, 9, 12), itemId: "spear", gravity: 9, straight: 12, draw: 1, gone: 0, range: 60 });
      } else if (event.type === "strike") {
        maul(event.one.spawn.kind);
      } else if (event.type === "spiked") { if (apply(wing(state, beastOf(event.one)))) view.quake(0.05); }
      else if (event.type === "scared") { if (performance.now() / 1000 > scaredAt + 20) hud.say("🎭 Kanibal zobaczył stracha i stanął jak wryty!"); scaredAt = performance.now() / 1000; }
      else if (event.type === "batter") {
        const index = state.buildings.findIndex(({ x, z }) => x === event.at.x && z === event.at.z), before = state.buildings[index]?.hurt;
        if (index >= 0 && apply(batter(state, index)) && (before === undefined || !state.buildings.some(({ x, z }) => x === event.at.x && z === event.at.z))) showCamp();
      } else {
        const index = state.stores.findIndex(({ x, z }) => x === event.at.x && z === event.at.z);
        if (index >= 0) apply(pillage(state, index));
      }
    }
    const alive = wildlife.near().filter(({ spawn, hidden, mood }) => spawn.raider !== undefined && !hidden && mood !== "dead");
    if (state.raid?.seen && wreckLeft(state)) {
      const bed = state.buildings.findIndex((one) => one.crop !== undefined && alive.some((raider) => Math.hypot(raider.x - one.x, raider.z - one.z) < 1.4));
      if (bed >= 0 && apply(trample(state, bed))) showCamp();
    }
    const now = performance.now() / 1000;
    for (const one of [...darts]) {
      const body = { x: player.x, y: mainland.walker.footing(player) + 0.95, z: player.z, r: 0.6 };
      const struck = fly(one, dt, (x, y, z) => mainland.walker.stopsShot(x, y, z), [body]);
      if (!struck) continue;
      darts.splice(darts.indexOf(one), 1);
      if (struck === "stop") continue;
      maul("cannibal");
    }
    if (raid?.seen && alive.length === 0 && now > joinAt + 3) { darts.length = 0; apply(endRaid(state)); showCamp(); }
  }

  /** Do kogo strzela przycisk, gdy bronią do walki jest łuk. Z bardzo bliska postać bije tym, co ma. */
  const bowMark = (): Animal | null => { const enemy = chosenBow(state) && !state.carrying && !hauled && state.sailing === null ? rival(true) : null; return enemy && distanceTo(enemy) > 1.2 ? enemy : null; };
  /** Do czego służy teraz przycisk, i do czego służył, gdy palec go dotknął. */
  const purpose = () => (foe || rival() ? "fight" : casting ? "fish" : target ? `${target.kind}:${target.id}` : "job");
  let meant: string | null = null;
  async function act(): Promise<void> {
    if (dozing) return getUp();
    if (stove) return takeOff();
    if (angling) return tapFishing();
    if (aiming) return;
    if (busy || resting() || state.status !== "playing") return;
    // Przycisk zmienił znaczenie między dotknięciem a puszczeniem.
    if (meant !== null && meant !== purpose() && !foe && (meant === "fight" || (target && isTree(target.kind)))) return;
    if (inArms && !rival()) return (shipLadder()?.run ?? setDown)();
    if (hauled && !inArms) return grab(null);
    if (placing) return void settleProject();
    const enemy = bowMark();
    if (enemy) return snapShot(enemy);
    if (foe) return fight(foe);
    if (!target && errand) return errand();
    if (!target) return;
    if (faced?.found === target) return void useBox("open");
    const take = isGatherable(target.kind) && toTake(state, target.kind);
    if (take) return void apply(hold(state, take));
    await work(target);
  }
  // Telefon po długim przytrzymaniu nie zawsze wysyła kliknięcie, więc mocny cios pada już przy puszczeniu przycisku.
  let spent = 0;
  const charged = () => performance.now() - pressed > FIGHT.charge * 1000;
  action.addEventListener("contextmenu", (e) => e.preventDefault());
  let finger: Point | null = null;
  action.addEventListener("pointermove", (e) => {
    if (!aiming || !finger) return;
    controls.nudge(e.clientX - finger.x, e.clientY - finger.z);
    finger = { x: e.clientX, z: e.clientY };
  });
  action.addEventListener("pointerup", () => {
    if (aiming) { finger = null; spent = performance.now() + 350; const enemy = snapping ? rival(true) : null; if (enemy && drawn() < 1) { volley = enemy; return; } return release(); }
    // Mieszkańca osady nie da się uderzyć przypadkiem: trzeba mieć broń w ręce i przytrzymać przycisk.
    const local = neighbour(), victim = foe ?? (isArmed(state) && local && !creatures[local.spawn.kind].child ? local : null);
    if (!charged() || !victim || busy) return;
    spent = performance.now() + 350;
    fight(victim, true);
  });
  action.addEventListener("click", () => { if (performance.now() > spent) void act(); meant = null; });
  // Holowanie ryby: przycisk trzeba trzymać.
  action.addEventListener("pointerdown", (e) => {
    pulling = true;
    pressed = performance.now();
    meant = purpose();
    if (!aiming) return;
    action.setPointerCapture(e.pointerId);
    finger = { x: e.clientX, z: e.clientY };
    pullSince = pressed / 1000;
  });
  window.addEventListener("keydown", (e) => {
    if (e.repeat || e.target instanceof HTMLButtonElement || resting()) return;
    if (e.code === "KeyC" && !under) sneak(!sneaking);
    if (e.code === "KeyV" && !e.repeat) switchView();
    if (e.code === "KeyQ") takeAim(!aiming);
    if (e.code === "Escape") takeAim(false);
    if (aiming && (e.code === "KeyE" || e.code === "Space")) pullSince = performance.now() / 1000;
    if (e.code === "Space" && !aiming && !under && canSneak()) leapNow();
    if (e.code === "KeyF" && foe && !busy) fight(foe, true);
  });
  // Shift działa też wtedy, gdy ostatnio kliknięty był przycisk.
  window.addEventListener("keydown", (e) => {
    if (e.repeat || (e.code !== "ShiftLeft" && e.code !== "ShiftRight") || resting()) return;
    shift = true;
  });
  window.addEventListener("keyup", (e) => { if (e.code === "ShiftLeft" || e.code === "ShiftRight") shift = false; });
  window.addEventListener("blur", () => { shift = false; });
  for (const name of ["pointerup", "pointercancel", "blur"]) window.addEventListener(name, () => { pulling = false; pressed = Infinity; if (name !== "pointerup") pullSince = finger = null; });
  window.addEventListener("keydown", (e) => { if (angling && (e.code === "KeyE" || e.code === "Space")) pulling = true; });
  window.addEventListener("keyup", (e) => {
    if (e.code !== "KeyE" && e.code !== "Space") return;
    pulling = false;
    if (aiming) release();
  });
  window.addEventListener("keydown", (e) => { if ((e.code === "KeyE" || (e.code === "Space" && !under && !canSneak())) && !e.repeat && !(e.target instanceof HTMLButtonElement)) void act(); });

  /** Pokazuje we wnętrzu albo pod wodą to, co właśnie odrosło. */
  function refresh(): void {
    if (!outdated || state.status !== "playing") return;
    outdated = false;
    const way = inFront();
    world = load();
    view.sea.setGone(goneFrom);
    shallows = null;
    if (under) Object.assign(under, diverAt(under.at));
    if (state.site !== null) show(Math.atan2(-way.x, -way.z));
  }

  /** Postać kładzie się i leży, póki gracz nie wstanie. Zegar płynie jak zwykle. */
  function lieDown(): void {
    if (rival()) return hud.say(BRAWL);
    if (busy || state.status !== "playing") return;
    stopPlacing();
    busy = true;
    dozing = true;
    document.body.classList.add("asleep");
    // Na swoim łóżku albo w schronieniu, jeśli stoją obok. Wstaje tam, skąd podszedł.
    const berth = berthOf(state), first = berth?.bed !== undefined && !berth.mine;
    if (berth?.bed !== undefined) state = claimBed(state, berth.bed);
    view.setAsleep(true, berth && { ...berth, ...BERTHS[berth.kind] });
    document.body.dataset.berth = berth?.kind ?? "ground";
    apply({ state, events: [] });
    if (first) hud.say("🛏️ To teraz twoje miejsce do spania.");
  }
  function getUp(): void {
    if (!dozing) return;
    dozing = false;
    busy = action.disabled = false;
    document.body.classList.remove("asleep");
    view.setAsleep(false);
    hud.setAction(null);
    apply({ state, events: [] });
    refresh();
  }
  const quickbar = createQuickbar(element("quickbar"), (id) => {
    if (busy || resting() || state.status !== "playing") return;
    const held = isHeld(state, id);
    sheathed = null;
    if (!held) letFall();
    apply(held ? hold(state, null, state.hand === id ? "right" : "left") : hold(state, id));
  });
  addEventListener("keydown", (event) => { const at = Number(event.key) - 1; if (at >= 0 && at < QUICK && !(event.target instanceof HTMLInputElement) && !panel.isOpen()) quickbar.press(at); });
  element("again").addEventListener("click", again);

  /** Menu wersji deweloperskiej. */
  const workshop = lab && (() => {
    const DAY = 1440, DAWN = CLOCK.dawn;
    /** Zajęte miejsca: to, co już stoi albo leży. */
    const taken = (): { x: number; z: number; radius: number }[] => [
      ...[...lab.placed].flatMap(([zone, list]) => { const gone = new Set(state.gathered[zone]); return list.filter(({ id }) => !gone.has(idInZone(id))).map(({ kind, x, z }) => ({ x, z, radius: roomOfThing(kind) })); }),
      ...state.dropped.map(({ x, z }) => ({ x, z, radius: 0.5 })), ...structures(), ...state.houses.map(({ place: { x, z } }) => ({ x, z, radius: 7 })),
      ...wildlife.near().filter(({ mood }) => mood !== "dead").map(({ x, z }) => ({ x, z, radius: 0.8 })),
    ];
    const put = (wares: readonly Listed[], name: string) => {
      if (busy || state.site !== null || state.dive || state.sailing !== null || state.swimming) return hud.say("Stawiać można tylko na lądzie, gdy nic nie robisz.");
      const way = inFront(), turn = Math.atan2(-way.x, -way.z), full = taken(), grown = new Map<number, FieldItem[]>(), born: Spawn[] = [];
      let missed = 0;
      // Drobne rzeczy z przodu, a drzewa i domy za nimi, żeby niczego nie zasłaniały.
      const lined = wares.map(({ ware }) => ({ ware, radius: ware.type === "thing" ? roomOfThing(ware.kind) : roomFor(ware) })).sort((a, b) => a.radius - b.radius);
      for (const { ware, radius } of lined) {
        // Pomost ma stałe miejsce: na plaży albo na końcu poprzedniego odcinka.
        if (ware.type === "building" && ware.id === "pier") {
          const spot = pierSpot(isles, state.buildings, player, mainland.walker.obstacles(player));
          if (spot) state = putReady(state, ware, { ...spot, zone: state.zone, y: 0 });
          else missed++;
          continue;
        }
        const p = freeSpot(player, way, radius, (o, r) => isles.heightAt(o.x, o.z) > 0.4 && isles.shoreAt(o.x, o.z) > r + 1 && !roofed(o) && full.every((one) => Math.hypot(one.x - o.x, one.z - o.z) > one.radius + r));
        if (!p) { missed++; continue; }
        const zone = zoneUnder(p), at = { ...p, zone, turn, y: isles.heightAt(p.x, p.z) };
        full.push({ ...p, radius });
        if (ware.type === "thing") grown.set(zone, [...(grown.get(zone) ?? []), ...thingsAt(ware.kind, p, turn, () => worldId(zone, 1_000 + lab.next++), isles.heightAt)]);
        else if (ware.type === "creature") {
          const list = peopled.get(zone) ?? [], one: Spawn = { id: list.length, kind: ware.id, x: p.x, z: p.z, zone, ...(creatures[ware.id].folk && { tame: true as const }) };
          peopled.set(zone, [...list, one]);
          born.push(one);
        } else state = putReady(state, ware, at);
      }
      for (const [zone, list] of grown) {
        const here = settled.get(zone);
        if (!here) continue;
        lab.placed.set(zone, [...(lab.placed.get(zone) ?? []), ...list]);
        mainland.walker.add(list);
        view.populate(list, []);
        here.fixed = [...here.fixed, ...list];
        refind(zone);
      }
      if (born.length) { wildlife.add(born); countSlain(); }
      showCamp();
      hud.update(state);
      hud.say(missed < wares.length ? `Przed tobą: ${name.toLowerCase()}.${missed ? ` Nie zmieściło się: ${missed}.` : ""}` : wares.some(({ ware }) => ware.type === "building" && ware.id === "pier") ? "Pomost zaczyna się na plaży, blisko wody." : "Przed tobą nie ma wolnego miejsca. Obróć się albo podejdź dalej.");
    };
    /** Usuwa rzeczy z mapy tak, jakby nigdy ich nie było. */
    const wipe = (goes: (p: Point) => boolean) => {
      for (const [zone, list] of lab.placed) {
        const gone = list.filter(goes), here = settled.get(zone);
        if (!gone.length || !here) continue;
        lab.placed.set(zone, list.filter((one) => !gone.includes(one)));
        mainland.walker.swap(gone, []);
        view.erase(gone.map(({ id }) => id));
        here.fixed = here.fixed.filter((one) => !gone.includes(one));
        refind(zone);
      }
      const stays = (p: Point) => !goes(p);
      state = { ...state, buildings: state.buildings.filter(stays), stores: state.stores.filter(stays), dropped: state.dropped.filter(stays), boats: state.boats.filter(stays), houses: state.houses.filter(({ place }) => stays(place)) };
      showCamp();
      hud.update(state);
    };
    const nearest = () => {
      const all: Point[] = [...[...lab.placed].flatMap(([zone, list]) => list.filter(({ id }) => !state.gathered[zone]?.includes(idInZone(id)))), ...state.buildings, ...state.stores, ...state.dropped, ...state.boats, ...state.houses.map(({ place }) => place)];
      const way = inFront(), ahead = { x: player.x + way.x * 2, z: player.z + way.z * 2 }, away = (p: Point) => Math.hypot(p.x - ahead.x, p.z - ahead.z);
      const best = all.sort((a, b) => away(a) - away(b))[0];
      if (best && away(best) < 14) wipe((p) => p === best || (p.x === best.x && p.z === best.z)); else hud.say("Nic tu nie stoi.");
    };
    const at = (minute: number) => () => { state = { ...state, minute }; view.setTime(state.minute, state.day); hud.update(state); };
    const flip = (name: "undying" | "frozen" | "peaceful", label: string) => ({ label, on: () => lab[name], run: () => { lab[name] = !lab[name]; } });
    return createWorkshop({
      put,
      origin: originOf,
      knobs: [
        { title: "Mapa", list: [
          { label: "Usuń to, co przede mną", run: nearest },
          { label: "Usuń stworzenia i ludzi", run: () => wildlife.dismiss(() => true) },
          { label: "Wyczyść całą mapę", run: () => { wildlife.dismiss(() => true); wipe(() => true); } },
          { label: "Opróżnij plecak", run: () => { state = { ...state, inventory: [], hand: null, offhand: null, carrying: null, worn: {} }; void apply({ state, events: [] }); } },
        ] },
        { title: "Postać", list: lookIds.map((id) => ({ label: looks[id].name, on: () => (state.look ?? "bearded") === id, run: () => { state = { ...state, look: id }; void view.setLook(id); } })) },
        { title: "Zasady", list: [
          flip("undying", "Bez śmierci i głodu"),
          flip("peaceful", "Nikt nie atakuje"),
          flip("frozen", "Zegar stoi"),
        ] },
        { title: "Pora dnia", list: [{ label: "Świt", run: at(DAWN) }, { label: "Południe", run: at(12 * 60) }, { label: "Zachód", run: at(19 * 60 + 20) }, { label: "Noc", run: at(23 * 60) }, { label: "Następny dzień", run: () => void apply(wait(state, (DAWN - state.minute + DAY) % DAY || DAY)) }] },
        { title: "Pogoda", list: (Object.keys(weathers) as WeatherId[]).map((weather) => ({ label: weathers[weather].name, run: () => void apply({ state: { ...state, weather }, events: [] }) })) },
      ],
    });
  })();
  if (lab) hud.say("Wersja deweloperska. Naciśnij „Postaw”. Nic się tu nie zapisuje.");
  // Pozycja zmienia się co krok, więc ostatni zapis robimy przy wychodzeniu ze strony.
  window.addEventListener("pagehide", () => { saveGame(store, heir ?? state); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(store, heir ?? state); });

  const resize = () => view.resize(window.innerWidth, window.innerHeight);
  resize();
  window.addEventListener("resize", resize);
  apply({ state, events: [] });
  if (saved) hud.say(`Wracasz do gry. Dzień ${state.day}.`);
  const touch = window.matchMedia("(pointer: coarse)").matches;
  goFullscreen(hud.say);
  stayAwake();
  let hint = touch ? "Lewy kciuk: chodzenie. Przeciągnij po prawej stronie, żeby się rozejrzeć." : "WASD: chodzenie. Mysz: rozglądanie. E: akcja. V: widok.";

  // Sterowanie i pierwszy cel widać tylko chwilę, na samym początku gry. Potem cele czekają w dzienniku.
  const HINTS = { controls: 15, goal: 12 }, toGoals = element<HTMLButtonElement>("to-goals");
  let explained = saved !== null || testing, hinted = 0, told = false;
  const endHint = () => { explained = true; hint = ""; toGoals.hidden = true; };
  if (explained) hint = "";
  toGoals.addEventListener("click", () => { if (busy) return; endHint(); panel.open("journal"); });
  /** Najpierw sterowanie, dopóki gracz nie zrobi kilku kroków, a potem pierwszy cel. */
  const stepHint = (dt: number, went: boolean) => {
    if (explained || !element("thoughts").hidden) return;
    hinted += dt;
    if (!told && (went || hinted > HINTS.controls)) {
      if (!tells(state)) return endHint();
      const goal = nextGoal(state);
      told = true;
      hinted = 0;
      hint = goal ? `🏁 ${goal.text} ${goal.how}` : "";
      toGoals.hidden = false;
    } else if (told && hinted > HINTS.goal) {
      endHint();
      hud.say("📜 Cele są zapisane: Plecak, a w nim Dziennik.");
    }
  };

  /** Nastrój osady, gdy gracz w niej jest. */
  const atVillage = (): string | null => {
    if (world.field.place !== "land" || state.zone !== VILLAGE_ZONE || folk.away(player) > 42) return null;
    if (state.tribe.angry) return "⚔️ Osada jest na ciebie zła. Uciekaj albo połóż dary na kamieniu przed bramą.";
    return state.tribe.met ? `🛖 Osada · zaufanie ${Math.round(state.tribe.trust)}/${TRIBE.most}${isFriend(state) ? " · przyjaciel" : ""}` : "🛖 Osada tubylców. Podejdź do kogoś i się przywitaj.";
  };
  /** Praca przy budowli, obok której stoi gracz. */
  /** Miejsce na rzecz wyrzuconą z plecaka: krok przed graczem albo pod nogami, gdy przed nim jest ściana lub woda. */
  const dropSpot = () => {
    const way = inFront();
    // Z tratwy, z pomostu nad głębią i w wodzie rzecz wpada do morza i opada na dno.
    if (voyage || under || state.swimming) {
      const raft = voyage && state.boats[state.sailing!], out = raft ? builtTraits(raft).radius + 0.6 : 1.1, x = player.x + way.x * out, z = player.z + way.z * out;
      if (isDeep(x, z)) return { x, y: restAt(x, under ? under.at.y : -0.1, z), z };
    }
    const level = player.level, here = world.walker.footing(player), fan = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1];
    for (const turn of fan) {
      const p = { x: player.x + (way.x * Math.cos(turn) - way.z * Math.sin(turn)) * 1.1, z: player.z + (way.x * Math.sin(turn) + way.z * Math.cos(turn)) * 1.1 }, y = world.walker.footing({ ...p, ...(level && { level }) });
      if (Math.abs(y - here) < 0.6 && y > (world.field.waterAt?.(p.x, p.z) ?? 0) - 0.1 && !world.field.solid(p.x, y + 0.5, p.z) && !state.dropped.some((o) => o.site === state.site && Math.hypot(o.x - p.x, o.z - p.z) < 0.45)) return { ...p, y };
    }
    return { x: player.x, z: player.z, y: here };
  };
  const boatCloser = (one: Point) => { const near = boatNearby(state); return near !== null && distanceTo(near.boat) < distanceTo(one); };
  const findErrand = (): { verb: string; detail: string; run: () => void } | null => {
    if (state.site !== null) return findMachine();
    if (state.tribe.angry && distanceTo(giftStone) < 2.4) return { verb: "Przeproś", detail: amendsFor(state) ? "Połóż dary na kamieniu" : "4 perły albo 20 monet", run: () => void apply(apologize(state)) };
    const fowl = wildBird();
    if (fowl) return { verb: "Złap", detail: creatures[fowl.spawn.kind].name, run: () => catchBird(fowl) };
    const lamb = stray();
    if (lamb) { const treat = foodFor(state, "goatPen"); return { verb: "Oswój", detail: `${creatures.goat.name}${treat ? ` · ${items[treat].name.toLowerCase()}` : ""}`, run: () => void befriend(lamb) }; }
    const local = neighbour();
    if (local && !state.tribe.angry) { const { person } = local.spawn; return { verb: state.tribe.met ? "Porozmawiaj" : "Przywitaj się", detail: people[person!]!.name, run: () => talk(local.spawn) }; }
    // Serce Góry wrzuca się z brzegu krateru.
    const lava = isles.fields[state.zone]!.lava;
    if (state.heart === "carried" && lava && distanceTo(lava) < VOLCANO.rim + 8) return { verb: "Oddaj Serce", detail: "Wrzuć kamień do krateru", run: () => void giveBack(lava) };
    const gauge = isles.stations.map(gaugeOf).find((o) => o && distanceTo(o) < 1.9);
    if (gauge) return { verb: "Odczytaj", detail: "Sejsmograf", run: () => hud.say(`📈 ${seismograph(state)}`) };
    const ladder = ladderOffer({ ...state, position: player }), byLadder = ladder && { ...ladder, run: () => climb(ladder) };
    if (byLadder && ladder.away < 0.75) return byLadder;
    const tower = towerJob();
    if (tower) return tower;
    // Patyk z jedzeniem w ręce od razu się piecze, a wszystko inne przy ogniu robi się w jego oknie.
    const raw = toRoast(state), over = raw && roastFire({ ...state, position: player });
    if (raw && over && !roastProblem(state, raw)) return { verb: "Upiecz", detail: items[raw].name, run: () => startRoast(raw) };
    // Ułożone ognisko czeka na ogień.
    const watched = facedStore();
    let cold = state.buildings.findIndex((o) => isCold(o) && isHearth(o.id) && distanceTo(o) <= SIZE[o.id] + AT_HAND);
    // Skrzynia, na którą patrzy gracz, jest ważniejsza niż zimne ognisko gdzieś obok.
    if (cold >= 0 && watched) { const hearth = state.buildings[cold]!; if (watched.look <= gaze(player, inFront(), { x: hearth.x, z: hearth.z, radius: SIZE[hearth.id] })) cold = -1; }
    // Bez drewna albo w burzy otwiera się okno ognia, które mówi, czego brakuje.
    if (cold >= 0 && (fuelIn(state.buildings[cold]!) <= 0 || !hearthSource(state))) cold = -1;
    if (cold >= 0) return { verb: "Rozpal", detail: buildings[state.buildings[cold]!.id].name, run: () => void kindleHearth(cold) };
    // Z naczyniem w ręce przycisk przy beczce od razu przelewa wodę: pełne wlewa, a puste napełnia.
    const barrelRef = watched && stores[state.stores[watched.index]!.kind].holds ? { kind: "store" as const, index: watched.index } : null, { pour, fill } = barrelRef ? barrelWork(state, barrelRef) : { pour: null, fill: null };
    // Pitną z brudną miesza się tylko w oknie beczki, po potwierdzeniu.
    const spoils = pour && state.stores[barrelRef!.index]!.items.some(({ id }) => id !== pour.kind);
    if (barrelRef && (pour ? !spoils : fill)) {
      const vessel = heldVessel(state)!, [now, room] = fullness({ ...stores[state.stores[barrelRef.index]!.kind], items: state.stores[barrelRef.index]!.items });
      return { verb: pour ? "Wlej" : "Napełnij", detail: `${pour ? pileName({ id: vessel, inside: heldWater(state, vessel) }) : items[vessel].name} · beczka ${now}/${room}`, run: () => void apply(pour ? pourHeld(state, barrelRef) : fillHeld(state, barrelRef)) };
    }
    if (watched) { faced = facedBox(watched.index); return { ...boxLabel(faced.name, faced.detail), run: () => void useBox("open") }; }
    const raising = houseOffer(state);
    if (raising) return { verb: "Napraw", detail: raising.detail, run: () => void build("Naprawiasz dużą chatę", raising.effort, () => buildHouse(state, raising.index), raising.house.place) };
    if (byLadder) return byLadder;
    const berth = berthOf(state);
    if (berth) return { verb: "Połóż się", detail: berth.kind === "shelter" ? "W szałasie" : berth.mine ? "Twoje łóżko" : BERTHS[berth.kind].title, run: () => lieDown() };
    const chore = offered(farmOffer(here()) ?? millOffer(here()) ?? gardenOffer(here()) ?? rackOffer(here()) ?? trapOffer(here()) ?? pileOffer(here()) ?? slingerOffer(here()));
    if (chore) return chore;
    const fencing = fenceJob();
    if (fencing) return fencing;
    const pier = climbPier() ?? longerPier();
    if (pier) return pier;
    const water = offered(filterOffer(here()) ?? rainOffer(here()) ?? wellOffer(here(), true));
    if (water) return water;
    const at = stationNear(), job = state.buildings[at];
    if (job?.pot?.dish && !job.pot.left && !boatCloser(job)) return { verb: "Zabierz", detail: items[job.pot.dish.id].name, run: () => void tendFire(at, { do: "serve" }) };
    if (job && !boatCloser(job)) return { verb: "Użyj", detail: `${buildings[job.id].name}${hasSlots(job.id) ? (job.pot?.left ? ` · jeszcze ${hoursOf(job.pot.left)}` : "") : takesWood(job.id) ? (job.cold ? " · trzeba rozpalić" : ` · pali się ${hoursOf(burnsFor(job))}`) : ""}`, run: () => panel.atWork() };
    const near = boatNearby(state);
    if (!near || distanceTo(near.boat) > CAMP_RANGE - 0.5) return divePier(inFront()) ?? bogJob() ?? (state.hand === "shovel" && !isTribal(state.zone) && !state.buildings.some((one) => one.id === "waterHole" && distanceTo(one) <= CAMP_RANGE) ? offered(digOffer(here(), "waterHole")) : null);
    if (seaworthy(near.boat)) return { verb: isAfloat(isles, near.boat) ? "Wypłyń" : "Zepchnij", detail: isAfloat(isles, near.boat) ? `${boatName(near.boat)} · kadłub ${Math.ceil(near.boat.hull)}` : `${boatName(near.boat)} na wodę`, run: () => void putToSea() };
    return null;
  };

  /** Czego brakuje do dokończenia domu albo tratwy, przy której stoi gracz. */
  const lacking = (): string | null => {
    const bed = state.buildings.find((o) => o.id === "bed" && distanceTo(o) < SIZE.bed + OPENING);
    if (bed) return bed.crop ? `🌱 ${crops[bed.crop.kind].name}: ${isRipe(bed.crop) ? "można zbierać" : `${bed.crop.watered ? "podlane" : "sucho"}${tells(state) ? `, zbiory za ${daysLeft(bed.crop)} dni` : ""}`}.` : plantable(state).length ? null : "🌱 Pusta grządka. Nasiona i sadzonki wypadają przy zbieraniu dzikich warzyw i starych ogródków.";
    const heap = state.buildings.find((one) => one.id === "charcoalPile" && one.smoulders && distanceTo(one) < SIZE.charcoalPile + OPENING);
    if (heap) return `💨 Mielerz się tli, jeszcze ${hoursOf(heap.smoulders!)}.`;
    const mill = state.buildings.find((one) => isMill(one.id) && distanceTo(one) < SIZE[one.id as MillId] + OPENING);
    if (mill) return millNews(state, mill);
    return houseLack(state);
  };
  /** Czy pod graczem jest dość wody, żeby się zanurzyć. Tuż przy plaży się tylko pływa. */
  const canDuck = () => state.site === null && seabed.heightAt(player.x, player.z) < DUCK;
  /** Jak głęboko jest dno pod graczem. */
  const bedNote = () => `Dno, ok. ${Math.max(1, Math.round(-seabed.heightAt(player.x, player.z)))} m`;
  /** Wrak, na który zanurkuje pływak: ten, nad którym jest. */
  const wreckBelow = () => sea.wrecks.findIndex((spot) => distanceTo(spot) < DIVE_RANGE || distanceTo(wreckMiddle(spot)) < 24);
  /** To samo na morzu: przybijanie, stan kadłuba i najbliższa wyspa. */
  let starsTold = false;
  const lookAtSea = () => {
    // Raz na grę, w pierwszą pogodną noc na morzu.
    if (!starsTold && (state.minute > CLOCK.dusk + 80 || state.minute < CLOCK.dawn - 90) && (state.weather === "sunny")) { starsTold = true; hud.say("🌙 Unieś wzrok. Gwiazdy pokażą ci drogę."); }
    const boat = state.boats[state.sailing!]!, zone = nearestShore(player), berth = berthHere(), close = berth !== null || isles.shoreAt(player.x, player.z) > -DOCK;
    target = null;
    view.setTarget(null);
    const wreck = wreckBelow();
    errand = close ? () => void dock() : canDuck() ? () => plunge() : null;
    const cast = !close && !berth && !busy ? fishery() : null;
    casting = cast !== null;
    if (cast) {
      // Nurkowanie schodzi wtedy na kółko.
      if (canDuck()) also = { verb: "Nurkuj", detail: wreck >= 0 ? `${wreckAt(wreck).depth} m w dół` : bedNote(), run: () => plunge() };
      errand = () => fishAtSea();
    }
    hud.setAction(cast ? { verb: "Łów ryby", detail: items[cast.tool].name } : berth ? { verb: "Przycumuj", detail: "Do pomostu" } : close ? { verb: "Przybij", detail: state.discovered[zone] ? zoneAt(zone).name : "Nieznany brzeg" } : !canDuck() ? null : wreck >= 0 ? { verb: "Nurkuj", detail: `${wreckAt(wreck).depth} m w dół${emptyWreck(wreck)}` } : { verb: "Nurkuj", detail: bedNote() });
    sea.wrecks.forEach((spot, id) => {
      if (spottedWrecks.has(id) || distanceTo(spot) > WRECK_SPOTTED) return;
      spottedWrecks.add(id);
      if (wreck !== id) hud.say(wreckMark(state.seed, id).kind === "mast" ? `👀 Na ${directionTo(spot)} coś wystaje z wody. To wrak!` : `👀 Na ${directionTo(spot)} z wody sterczy kawałek wraku na skale!`);
    });
    const here = zoneAt(zone).island, away = islandCenters.map((center, island) => ({ center, island, distance: distanceTo(center) })).filter(({ island }) => island !== here || !close);
    const next = away.sort((a, b) => a.distance - b.distance)[0]!, seen = zones.some((one, id) => one.island === next.island && state.discovered[id]);
    hud.setNotice(`Kadłub ${Math.ceil(boat.hull)}/${builtTraits(boat).hull}${state.weather === "storm" ? ` · ⛈️ ${isCanoe(boat) ? "trzymaj się, łatwo wypaść!" : "burza niszczy tratwę!"}` : ""} · ${seen ? islands[next.island]!.name : "Nieznana wyspa"} na ${directionTo(next.center)}, ${Math.round(next.distance / 10) * 10} m`);
  };

  /** Pod wodą: skarby w zasięgu ręki, zwierzęta i droga do łodzi. */
  const lookUnder = ({ diver, at }: { diver: Diver; at: Point3 }, time: number) => {
    target = diver.nearest(at);
    view.setTarget(target);
    // Pływak wynurza się sam, gdy popatrzy w górę, więc nie dostaje przycisku.
    const raft = state.boats.filter(seaworthy).filter((one) => distanceTo(one) < 160).sort((a, b) => distanceTo(a) - distanceTo(b))[0], boat = !target && raft && diver.byTheBoat(at, raft);
    errand = boat ? () => boardAgain() : null;
    // Rzecz, która opadła na dno, podnosi się tak samo jak z ziemi.
    const laid = target ? -1 : laidNear(state, at.y);
    if (laid >= 0) {
      const one = state.dropped[laid]!;
      errand = () => void apply(pickUp(state, laid));
      hud.setAction({ verb: "Podnieś", detail: `${pileName({ id: one.itemId, inside: one.filled ?? {} })}${(one.quantity ?? 1) > 1 ? ` ×${one.quantity}` : ""}` });
    } else if (target) {
      const { action: verb, name } = gatherNodes[target.kind as NodeKind];
      hud.setAction({ verb, detail: name });
    } else hud.setAction(boat ? { verb: "Na tratwę", detail: "Koniec nurkowania" } : null);
    const away = raft ? distanceTo(raft) : 0;
    hud.setNotice(`${state.dive?.air ? "💨 Powietrze · " : at.y < -DIVE.deep ? "⚠️ Ciśnienie, powietrze ucieka 2 razy szybciej · " : ""}Głębokość ${Math.max(0, -at.y).toFixed(0)} m${!raft ? "" : ` · ${away < 6 ? "tratwa jest nad tobą" : `tratwa na ${directionTo(raft)}, ${Math.round(away)} m`}`}`);
    const hazard = diver.hazardAt(at, time);
    if (!hazard) return;
    diver.remove(hazard.id);
    view.sea.remove(hazard.id);
    apply(stepOn(state, seabedThing(hazard.id, hazard.kind)));
  };

  /** Długość zalanego tunelu, czas pod wodą i zapas powietrza. */
  const describeTunnel = (length: number) => `${Math.round(length)} m pod wodą${!tells(state) ? "." : `, ok. ${Math.ceil(length / (WALK_SPEED * SWIM_PACE * (wears(state, "fins") ? DIVE.fins : 1)))} s. Powietrza na ${DIVE.lungs + Math.floor(state.air + tanksOn(state).reduce((sum, one) => sum + airIn(one), 0))} s.`}`;

  /** Zalane przejście, którego początek albo koniec jest najbliżej. */
  const nearSiphon = ({ siphons }: Interior) => { const away = (one: Interior["siphons"][number]) => Math.min(distanceTo(one.mouth), distanceTo(one.chamber)); return siphons.reduce<Interior["siphons"][number] | null>((best, one) => (best && away(best) <= away(one) ? best : one), null); };

  /** Wpław: jak daleko i w którą stronę jest brzeg. */
  const lookAfloat = () => {
    target = null;
    errand = null;
    view.setTarget(null);
    if (world.field.place === "site") {
      hud.setAction(null);
      const tunnel = nearSiphon(world.field);
      return hud.setNotice(state.tunnel?.under ? `🌊 Nad tobą jest skała. ${distanceTo(tunnel!.chamber) < distanceTo(tunnel!.mouth) ? "Bliżej jest na drugą stronę" : "Bliżej jest z powrotem"}.` : `🌊 Zalany tunel: ${describeTunnel(tunnel!.length)}`);
    }
    const deep = canDuck(), below = wreckBelow(), raft = boatNearby(state)?.boat, aboard = raft && seaworthy(raft) && distanceTo(raft) < builtTraits(raft).radius + 3.5;
    // Na tratwę na kotwicy wchodzi się prosto z wody.
    if (aboard) errand = () => void putToSea();
    const up = aboard ? null : climbPier();
    if (up) errand = up.run;
    hud.setAction(aboard ? { verb: "Na tratwę", detail: "Z wody na pokład" } : up);
    const out = toSea(player), away = Math.max(5, Math.round(-isles.shoreAt(player.x, player.z) / 5) * 5);
    hud.setNotice(`🏊 Brzeg na ${directionTo({ x: player.x - out.x, z: player.z - out.z })}, ${away} m${state.stamina <= 0 ? " · ⚠️ Toniesz z braku sił!" : state.stamina < 30 ? " · Zostało mało sił, wracaj!" : ""}${deep ? ` · 🤿 Popatrz w dół i płyń, a zanurkujesz. ${below >= 0 ? `Wrak, ${wreckAt(below).depth} m w dół${emptyWreck(below)}` : bedNote()}` : ""}`);
  };
  /** Pływak, który płynie i patrzy w dół, po chwili sam schodzi pod wodę. */
  let ducking = 0, warnedAt = -Infinity;
  const duck = (dt: number, ahead: boolean) => {
    const deep = state.swimming && canDuck();
    ducking = deep && ahead && view.pitch() > DIVE_LOOK ? ducking + dt : 0;
    if (ducking < 0.35) return;
    ducking = 0;
    const now = performance.now();
    // Odmowę, na przykład podczas burzy, wystarczy powiedzieć raz na jakiś czas.
    if (problemOf(dive(state, seabed.spotAt(player))) && now - warnedAt < 8000) return;
    warnedAt = now;
    plunge();
  };

  /** Dokąd prowadzi wskazówka z gniazda. */
  const clue = (inside: Interior) => {
    if (!hasHint(state)) return "";
    const taken = state.gathered[placeKey(state)] ?? [], prize = treasuresOf(inside, world.items).find(({ id }) => !taken.includes(id));
    if (!prize) return "";
    const down = Number(inside.isLow(player)) + inside.levelAt(player) - Number(inside.isLow(prize)) - inside.levelAt(prize);
    return ` · 📜 skarb ${down < 0 ? "poziom niżej" : down > 0 ? "poziom wyżej" : `na ${directionTo(prize)}, ${Math.round(distanceTo(prize) / 5) * 5} m`}`;
  };
  /** Nazwa miejsca, przed którego drzwiami stoi gracz. */
  const nearDoor = () => { const door = doorways.find((one) => distanceTo(one) < 9); return door ? `${siteAt(door.site).kind === "cave" ? "🕳️" : "🏛️"} ${siteAt(door.site).name}${emptySite(door.site) || " · wejdź do środka"}` : null; };
  /** Sprawdza, co jest w zasięgu, i ustawia przycisk oraz podpowiedź. */
  const hailed = new Set<number>();
  let lidsAt = 0;
  let also: { verb: string; detail: string; run: () => void } | null = null;
  const lookAround = (time: number) => {
    faced = null;
    also = null;
    look(time);
    showSpare(also);
    view.setFocus(faced && !busy ? { ...(faced as Faced).place, kind: (faced as Faced).kind, open: lids.isOpen((faced as Faced).place) } : null);
    if (!faced) { const part = !busy && !placing && target && isAttached(target.kind) && !lacksTool(target.kind as NodeKind) ? target : null; view.setGlow(part); if (part) view.setTarget(null); view.setFolding(part || element("raze").hidden || element("raze").dataset.store ? null : lit(state.buildings[foldable()])); }
    const now = performance.now();
    if (now > waterAt) { waterAt = now + 400; if (waterSeen !== waterLook(state)) showCamp(); penIn(); }
    if (now - lidsAt < 1000) return;
    lidsAt = now;
    if (lids.count() && lids.update(now, state.stores.filter((one) => distanceTo(one) < LID.near))) showCamp();
    document.body.dataset.lids = String(lids.count());
  };
  const look = (time: number) => {
    casting = false;
    if (under) return lookUnder(under, time);
    if (voyage) return lookAtSea();
    if (state.swimming) return lookAfloat();
    if (placing) {
      target = null;
      view.setTarget(null);
      showPlacing();
      return;
    }
    // Kto atakuje, tego można od razu uderzyć: ładunek spada wtedy na ziemię.
    if (hauled && !(inArms && rival())) {
      const load = hauled, thing = loadPlace(load), name = load.kind === "raft" ? "Tratwa" : thing ? stores[(thing as Store).kind].name : "";
      target = null;
      view.setTarget(null);
      foe = null;
      const rungs = inArms && shipLadder();
      if (rungs) { const { verb, detail } = rungs; hud.setAction({ verb, detail }); return hud.setNotice(""); }
      if (inArms) { hud.setAction({ verb: "Połóż", detail: name }); return hud.setNotice("Cień pokazuje, gdzie stanie. Obracaj się, żeby wybrać miejsce."); }
      hud.setAction({ verb: "Puść", detail: name });
      return hud.setNotice(shoreward ? "Idź przed siebie, aż cała tratwa będzie na wodzie." : "Idź przodem, żeby pchać, albo tyłem, żeby ciągnąć.");
    }
    nextShade = null;
    const brawl = rival(), still = brawl !== null || catching(), hunt = stalking();
    // Kura wyrywa się, zanim reszta klatki spyta, co jest w rękach.
    if (breaksFree(state) && !busy) apply(putDown(state, { ...dropSpot() }));
    let laid = state.carrying || still ? -1 : laidNear(state, world.walker.footing(player));
    // Rzecz leżąca obok skrzyni nie zasłania skrzyni, na którą patrzy gracz.
    const way = inFront(), near = state.carrying || still ? null : facedStore();
    if (laid >= 0 && near && near.look - BOX_FIRST <= gaze(player, way, { x: state.dropped[laid]!.x, z: state.dropped[laid]!.z, radius: 0.2 })) laid = -1;
    const beyond = laid >= 0 && isCarcass(state.dropped[laid]!.itemId) && distanceTo(state.dropped[laid]!) >= HANDS.reach;
    target = (laid >= 0 && !beyond) || state.carrying || still ? null : world.walker.nearest(player, (kind) => (!isGatherable(kind) ? true : ignores(state, kind) || (hunt && gatherNodes[kind].needs) ? null : !lacksTool(kind)));
    if (target) {
      // Z drzewa i skrzyni obok siebie wygrywa to, na co patrzy gracz, a przy podobnym wyniku skrzynia.
      const chest = world.walker.nearest(player, isBoxNode);
      // Blachy wiszą gęsto na kadłubie, więc skrzynia obok ma przed nimi jeszcze większe pierwszeństwo.
      const lead = BOX_FIRST + (isAttached(target.kind) ? 0.8 : 0);
      if (chest && isBoxNode(chest.kind) && gaze(player, way, chest) - lead <= gaze(player, way, target)) target = chest;
      // Spośród rzeczy do otwarcia wygrywa bliższa, żeby po otwarciu skrzyni przycisk nie przeskakiwał na beczkę obok.
      const box = near && state.stores[near.index]!, closer = box && !isBoxNode(target.kind) && gatherNodes[target.kind as NodeKind]?.action === "Otwórz" && distanceTo(box) - stores[box.kind].size <= distanceTo(target) - target.radius;
      if (near && (closer || near.look - (isBoxNode(target.kind) ? 0 : lead) <= gaze(player, way, target))) target = null;
    }
    if (beyond && (target || near)) laid = -1;
    // Drabina wraku wygrywa ze skrzynią obok, gdy gracz patrzy na nią.
    const rungs = target && !still ? world.walker.rungsBy(player) : null;
    if (rungs && gaze(player, way, rungs.at) <= gaze(player, way, target!)) target = null;
    // Kura obok jest ważniejsza niż to, co można zebrać.
    let quarry = wildBird();
    // Z daleka kura nie zabiera przycisku temu, co leży pod ręką.
    if (quarry && target && distanceTo(quarry) > HEN_CLOSE) quarry = null;
    if (target && !still && quarry) target = null;
    if (target && !still) { const lamb = stray(); if (lamb && distanceTo(lamb) < distanceTo(target)) target = null; }
    // Zwierzę w zasięgu wygrywa z drzewem i z każdą robotą narzędziem.
    foe = herd?.foe(player, lungeOf(weaponOf(state)), state.carrying && !brawl ? 0 : target && !(isGatherable(target.kind) && gatherNodes[target.kind].needs) ? distanceTo(target) : Infinity) ?? null;
    // Cios idzie w namierzonego, o ile jest w zasięgu.
    if (foe && lock && lock !== foe && creatures[lock.spawn.kind].threat && distanceTo(lock) < creatures[lock.spawn.kind].threat!.reach + FIGHT.reach + lungeOf(weaponOf(state))) foe = lock;
    const blade = isHeld(state, "knife") || isHeld(state, "shellBlade") ? null : countItem(state, "knife") > 0 ? ("knife" as const) : ("shellBlade" as const);
    const rock = countItem(state, "shell") > 0 && countItem(state, "knife") + countItem(state, "shellBlade") === 0 && laid < 0 && !target && !foe && !still ? world.walker.rockAt(player) : null;
    const heap = laid >= 0 ? handful(state, laid).reduce((sum, i) => sum + state.dropped[i]!.quantity!, 0) : 0;
    const bird = isHeldBird(state.carrying), coop = bird ? coopAtHand(state) : -1;
    const corpse = state.carrying || still ? -1 : slainNear(state), body = corpse >= 0 ? state.slain![corpse]! : null;
    const knifeDown = body !== null && !isSearched(body.kind) && hasTool(state, "knife") && blade !== null && countItem(state, blade) > 0;
    const job = bird && !brawl ? (coop >= 0 ? { verb: "Wpuść", detail: "Do kurnika", run: () => { if (apply(houseHen(state))) penIn(); } } : { verb: "Wypuść", detail: items[state.carrying!].name, run: () => void apply(putDown(state, { ...dropSpot() })) })
      : state.carrying && !brawl ? { verb: "Połóż", detail: items[state.carrying].name, run: () => void apply(putDown(state, { ...dropSpot(), turn: Math.atan2(inFront().x, inFront().z) + Math.PI / 2 })) }
      : body && !brawl && knifeDown ? { verb: "Weź do ręki", detail: items[blade!].name, run: () => void apply(hold(state, blade!)) }
      : body && !brawl ? { verb: isSearched(body.kind) ? "Przeszukaj" : "Oprawiaj", detail: creatures[body.kind].name, run: () => void rummage(corpse) }
      : laid >= 0 && isCarcass(state.dropped[laid]!.itemId) && hasTool(state, "knife") && blade && countItem(state, blade) > 0 ? { verb: "Weź do ręki", detail: items[blade].name, run: () => void apply(hold(state, blade)) }
      : laid >= 0 && isCarcass(state.dropped[laid]!.itemId) && hasTool(state, "knife") ? { verb: "Oprawiaj", detail: `${items[state.dropped[laid]!.itemId].name} · ${duration(HIDES.dress)}`, run: () => void butcher(laid) }
      : laid >= 0 ? { verb: "Podnieś", detail: `${pileName({ id: state.dropped[laid]!.itemId, inside: state.dropped[laid]!.filled ?? {}, slot: { id: state.dropped[laid]!.itemId, quantity: 1, make: state.dropped[laid]!.make } })}${heap > 1 ? ` ×${heap}` : ""}`, run: () => void apply(pickUp(state, laid)) } : rock ? (isHeld(state, "shell") ? { verb: "Rozbij", detail: "Muszla o skałę", run: () => { view.strike(player, rock); void apply(crackShell(state)); } } : { verb: "Weź do ręki", detail: "Muszla", run: () => void apply(hold(state, "shell")) })
      // Spragnionemu w deszczu kokos jest ważniejszy niż zbieranie, ale nie niż woda tuż obok.
      : !still && target?.kind !== "water" && canCatchRain(state) ? { verb: "Nałap deszczówkę", detail: "Do kokosa", run: () => void catchDrop() } : target || still ? null : findErrand();
    // Gdy duży przycisk zbiera albo podnosi, a obok jest jeszcze coś do zrobienia, to drugie dostaje własne kółko.
    let other: ReturnType<typeof findErrand> = null;
    if (!foe && !brawl && !still && !busy && !placing && !state.carrying && (target || job)) {
      const kept = faced;
      other = findErrand();
      // Skrzynia ma własne menu, a to samo dwa razy nie jest potrzebne.
      if (faced !== kept || (other && job && other.verb === job.verb && other.detail === job.detail)) other = null;
      faced = kept;
      also = other;
    }
    // Opał trzymany w garści przy ogniu dostaje własne kółko i ma pierwszeństwo przed innymi.
    const feed = !foe && !brawl && !still && !busy && !placing && !state.carrying ? handFeed(state) : null;
    if (feed) also = { verb: "Dołóż", detail: items[feed.log].name, run: () => { if (apply(feedHearth(state, feed.index, feed.log))) showCamp(); } };
    // Nikt nie zaczepia spokojnego zwierzęcia, gdy obok jest coś do zrobienia.
    if (foe && job && !still && !creatures[foe.spawn.kind].threat) foe = null;
    // Kury nie bije się z rozpędu: są do niej osobne przyciski „Złap” i „Zabij”.
    if (foe && isBird(foe.spawn.kind)) foe = null;
    if (quarry && !foe && !brawl && !still && !busy) also = { verb: "Zabij", detail: creatures[quarry.spawn.kind].name, run: () => slay(quarry) };
    errand = job?.run ?? null;
    // Krzak dopiero wtedy, gdy obok nie ma nic innego do zrobienia.
    const busyHands = target !== null || laid >= 0 || corpse >= 0;
    if (!target && !job && !foe && !still) target = world.walker.bushAt(player);
    if (!foe && target && isBoxNode(target.kind)) faced = foundBox(target);
    if (foe || brawl) faced = null;
    if (brawl) errand = () => swipe(brawl);
    view.setTarget(foe || faced ? null : target);
    const ready = foe !== null && charged();
    action.classList.toggle("charged", ready);
    const mark = bowMark();
    if (mark) hud.setAction({ verb: "Strzelaj", detail: `${creatures[mark.spawn.kind].name} · ${Math.max(1, Math.round(distanceTo(mark)))} m` });
    else if (foe) hud.setAction({ verb: ready ? "Mocny cios" : unaware(foe) ? "Zaskocz" : "Uderz", detail: `${creatures[foe.spawn.kind].name} ❤️ ${vigor(state, beastOf(foe))}%${unaware(foe) ? "" : flankNote(foe)}` });
    else if (brawl) hud.setAction({ verb: "Uderz", detail: `${creatures[brawl.spawn.kind].name} · ${Math.max(1, Math.round(distanceTo(brawl)))} m` });
    else if (faced) hud.setAction(boxLabel((faced as Faced).name, (faced as Faced).detail));
    else if (target?.kind === "water") hud.setAction(atSpring(state));
    else if (target && isGatherable(target.kind) && toTake(state, target.kind)) hud.setAction({ verb: "Weź do ręki", detail: items[toTake(state, target.kind)!].name });
    else if (target?.kind === "rubberTree") hud.setAction(tapLabel(state, zoneOf(target.id), idInZone(target.id)));
    else if (target && isYoung(state, zoneOf(target.id), idInZone(target.id))) hud.setAction(sapling);
    else if (target) {
      const { action: verb, name, work: effort, needs: tool } = gatherNodes[target.kind as NodeKind];
      hud.setAction({ verb, detail: tool && lacksTool(target.kind as NodeKind) ? `${name} · ${tool === "axe" || tool === "shovel" ? "potrzebna" : tool === "pliers" ? "potrzebne" : "potrzebny"} ${items[tool].name.toLowerCase()}` : timed(name, effort) });
    } else if (job) hud.setAction(job);
    else hud.setAction(null);
    // Z wędką albo włócznią w ręce przodem do wody łowienie bierze duży przycisk, a picie schodzi na kółko.
    const cast = !foe && !brawl && !mark && !faced && !still && !busy && !state.carrying && !busyHands ? fishery() : null;
    casting = cast !== null;
    if (cast) {
      also = also ?? job;
      target = null;
      view.setTarget(null);
      errand = () => fishAtSea();
      hud.setAction({ verb: "Łów ryby", detail: items[cast.tool].name });
    }
    const inside = world.field.place === "site" ? world.field : null;
    const siphon = inside && nearSiphon(inside);
    if (siphon && distanceTo(siphon.mouth) < 7) hud.setNotice(`🌊 ${inside.levels.length ? "Syfon, za nim niższy poziom" : "Zalany tunel"}: ${describeTunnel(siphon.length)}${state.offhand === "torch" ? " Pochodnia w wodzie zgaśnie." : ""}`);
    else if (inside) hud.setNotice(`${hasLight(state) ? (tells(state) ? `🔥 Światło: ${Math.ceil(state.light)} min` : "🔥 Pochodnia się pali") : canLight(state) ? "🌑 Ciemno. Użyj pochodni z plecaka" : "🌑 Ciemno. Prawie nic nie widać"} · ${inside.wayOut(player) < 5 ? "wyjście tuż obok" : `do wyjścia ${Math.round(inside.wayOut(player) / 5) * 5} m`}${locks.map(({ icon }, lock) => (hasKey(state, lock as LockId) && !isUnlocked(state, lock as LockId) ? ` · ${icon}` : "")).join("")}${clue(inside)}`);
    else hud.setNotice(lacking() ?? (volcanoPhase(state) === "erupting" ? (houseCover(state) !== null || roofed(player) ? "🌋 Erupcja! Pod dachem nic ci nie grozi." : "🌋 Erupcja! Uciekaj z czerwonych kręgów.") : null) ?? (canLight(state) ? state.hand === "torch" ? "🌑 Ciemno. Zapal pochodnię." : "🌑 Ciemno. Dotknij pochodni na górze." : nearDoor() ?? atVillage() ?? tideNotice(state, player) ?? hint));
    // Skradający się widzi, na co uważać przy najbliższym groźnym stworzeniu.
    const threat = sneaking ? herd?.near().filter((one) => creatures[one.spawn.kind].threat && one.mood !== "dead" && distanceTo(one) < 18).sort((a, b) => distanceTo(a) - distanceTo(b))[0] : undefined;
    if (threat) { const { icon, name, threat: danger } = creatures[threat.spawn.kind]; hud.setNotice(`${icon} ${name}: ${unaware(threat) ? danger!.habit : "zauważa cię!"}`); }
    // Pułapkę da się przeskoczyć.
    const hazard = leap && leap.y - world.walker.footing(player) > 0.35 ? null : world.walker.hazardAt(player);
    if (hazard) {
      world.walker.remove(hazard.id);
      view.remove(hazard.id);
      apply(stepOn(state, inGame(hazard, hazard.kind)));
    }
    if (world.field.place === "land") for (const o of isles.entrances) {
      if (spotted.has(o.site) || distanceTo(o) > (siteAt(o.site).kind === "cave" ? SPOTTED : TOWERING)) continue;
      spotted.add(o.site);
      hud.say(`👀 Na ${directionTo(o)} coś widać: ${siteAt(o.site).name}`);
    }
    if (world.field.place === "land") for (const crate of settled.get(state.zone)?.loose ?? []) {
      if (crate.kind !== "seaCrate" || hailed.has(state.storms * 100 + state.zone) || distanceTo(crate) > SPOTTED) continue;
      hailed.add(state.storms * 100 + state.zone);
      const left = (cratesAshore(state).find(({ zone }) => zone === state.zone)?.goes ?? state.day + 1) - state.day;
      hud.say(`👀 Na ${directionTo(crate)} stoi kontener.${!tells(state) ? "" : ` ${left <= 1 ? "O świcie zabiorą go fale" : `Za ${left} dni zabiorą go fale`} razem ze wszystkim w środku.`}`);
    }
    if (world.field.place === "land") for (const o of unseen) {
      if (distanceTo(o) > (isStranded(o.kind) ? TOWERING : SPOTTED)) continue;
      unseen.splice(unseen.indexOf(o), 1);
      hud.say(o.kind === "village" ? `👀 Na ${directionTo(o)} widać dym i strzechy: osada!` : o.kind === "station" ? `👀 Na ${directionTo(o)} coś widać: stacja badawcza` : `👀 Na ${directionTo(o)} coś leży: ${hulkName(zoneOf(o.id), o.kind).toLowerCase()}`);
      break;
    }
  };

  /** Trudniejsze tryby: rzadkie surowce znikają z głównej wyspy, tak jakby były już zebrane. */
  const scarcen = () => {
    if (!state.homely) return;
    const gathered = { ...state.gathered };
    zones.forEach(({ island }, zone) => {
      if (island !== 0) return;
      const found = scatterField(isles, zone).filter(({ kind }) => isAway(kind));
      for (const { id } of found) { mainland.walker.remove(id); view.remove(id); }
      gathered[zone] = [...new Set([...(gathered[zone] ?? []), ...found.map(({ id }) => idInZone(id))])];
    });
    state = { ...state, gathered };
  };
  /** Pyta, kim jest gracz, a w nowej grze (`fresh` bez trybu) także o tryb: jeden ekran, a „Na luzie” jest już zaznaczony. Pokazuje się raz: na początku gry, po śmierci poprzednika i w starszych zapisach. */
  const chooseLook = () => new Promise<void>((done) => {
    const sheet = element("looks"), asks = fresh && !state.mode && !heirsAllowed(state);
    let picked: Mode = "easy";
    const drawModes = () => {
      element("looks-about").textContent = modeNames[picked].about;
      element("looks-modes").replaceChildren(...modes.map((mode) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.key = `mode-${mode}`;
        button.setAttribute("aria-pressed", String(mode === picked));
        button.textContent = modeNames[mode].name;
        button.addEventListener("click", () => { picked = mode; drawModes(); });
        return button;
      }));
    };
    element("looks-rules").hidden = !asks;
    if (asks) drawModes();
    element("looks-list").replaceChildren(...choices.map((id) => {
      const button = document.createElement("button"), face = document.createElement("img"), name = document.createElement("b"), about = document.createElement("span");
      button.type = "button";
      face.src = portraits[id];
      face.alt = "";
      name.textContent = looks[id].name;
      about.textContent = looks[id].about;
      button.append(face, name, about);
      button.addEventListener("click", () => {
        state = { ...(asks ? withMode(state, picked) : state), look: id };
        if (asks && picked !== "easy") scarcen();
        sheet.hidden = true;
        fade.classList.add("on");
        void view.setLook(id).then(() => { fade.classList.remove("on"); done(); });
      }, { once: true });
      return button;
    }));
    sheet.hidden = false;
  });
  /** Nowy rozbitek leży na plaży, tam gdzie wyrzuciło go morze. Otwiera oczy i wstaje. */
  /** Pierwsze myśli rozbitka. Kolejny rozbitek po śmierci poprzednika już ich nie ma. */
  async function think(): Promise<void> {
    const line = element("thoughts");
    line.hidden = false;
    await pause(500);
    for (const text of ["Och… gdzie ja jestem?", "Zbuduję łódź i wrócę do domu!"]) {
      line.textContent = text;
      line.classList.add("on");
      await pause(2300);
      line.classList.remove("on");
      await pause(500);
    }
    line.hidden = true;
  }
  async function wakeUp(): Promise<void> {
    if (!state.heirs) void think();
    const eyes = element("eyes");
    eyes.hidden = false;
    // Powieki są jeszcze zamknięte, więc widok może przejść z zewnątrz do oczu rozbitka.
    view.setWaking(true);
    view.setAsleep(false);
    await pause(motion.matches ? 1200 : 2300);
    // Wstaje, gdy powieki znów są zamknięte. Potem widok wraca za plecy, chyba że gracz wybrał inaczej.
    view.setWaking(false);
    busy = false;
    document.body.classList.remove("waking");
    if (state.heirs) hud.say("Budzisz się na plaży. Ktoś już tu był i zostawił obóz.");
    apply({ state: { ...state, position: player }, events: [] });
    refresh();
    await pause(1300);
    eyes.hidden = true;
  }
  if (fresh) {
    busy = true;
    document.body.classList.add("waking");
    const spot = washedUp();
    player = spot;
    // Kamera patrzy wzdłuż brzegu, żeby było widać i rozbitka, i fale.
    const wave = toSea(player);
    view.lookAt(player, { x: player.x - wave.z + wave.x * 0.35, z: player.z + wave.x + wave.z * 0.35 });
    view.setAsleep(true);
    atGate(() => { if (state.look && (state.mode || heirsAllowed(state))) void wakeUp(); else void chooseLook().then(wakeUp); });
  } else if (!testing) atGate(() => {
    if (params.has("debug") || state.look) return;
    // Zapis sprzed wyboru postaci: świat stoi, dopóki gracz nie powie, kim jest.
    const was = busy;
    busy = true;
    void chooseLook().then(() => { busy = was; apply({ state, events: [] }); refresh(); });
  });

  const debug = element("debug");
  debug.hidden = !params.has("debug");
  let frames = 0, since = performance.now(), last = since, walked = 0, active = 0, idle = 0, swum = 0, gasped = 0;

  /** Najbliższy płonący ogień w metrach. */
  const nearestFire = () => state.buildings.reduce((best, one) => (burns(one) ? Math.min(best, distanceTo(one)) : best), Infinity);
  /** Podaje dźwiękom, co się dzieje: kroki, pracę, pogodę i zwierzęta w pobliżu. */
  const hearAround = (time: number, dt: number, moved: number) => {
    const place = under ? "dive" as const : state.site !== null ? "site" as const : "land" as const, { field, walker } = world, shore = () => (place === "land" ? isles.shoreAt(player.x, player.z) : 99);
    scape.frame({
      dt, player, right: view.toWorld(1, 0), moved, running: sprinting, sneaking, leaping: leap !== null, swimming: state.swimming, diving: under !== null,
      flash: place === "land" && state.weather === "storm" ? lightning(time) : 0, weather: state.weather,
      work: job && !resting() ? { job: forging && chore === "hammer" ? "anvil" : chore, time: job.time, beat: chore && isJob(chore) ? jobTime(chore) : 1 } : null,
      surface: () => {
        const foot = walker.footing(player), ground = field.heightAt(player.x, player.z);
        return surfaceOf({ place, deck: place === "land" && (houseCover(state) !== null || !!pierUnder(piersOf(state.buildings), player)), above: foot - ground, deep: (field.waterAt?.(player.x, player.z) ?? 0) - foot, shore: shore(), biome: zoneAt(state.zone).biome });
      },
      scene: () => ({ place, shore: shore(), height: place === "land" ? walker.footing(player) : 0, weather: state.weather, day: state.day, dark: isNight(state), lush: biomes[zoneAt(state.zone).biome].lush, indoors: houseCover(state) !== null, fire: nearestFire(), falls: Math.min(Infinity, ...isles.rivers.flatMap(({ fall }) => (fall ? [Math.hypot(fall.x - player.x, fall.z - player.z)] : []))), ...(drumsAway !== undefined && !resting() && { drums: drumsAway }) }),
    });
    if (herd && !resting()) scape.beasts(herd.near());
    if (herd && !resting()) scape.fowl(herd.near(), sinceDawn(state.minute), isNight(state));
    if (!resting() && world.field.place === "land") scape.dolphins(seaLife.near());
    playMusic();
  };
  /** Podaje muzyce nastrój: menu, walka, żywioły, morze, podziemia i pora dnia. */
  const playMusic = () => {
    // Intro ma własną muzykę.
    if (document.body.dataset.film) return music.wish(null);
    const place = state.dive ? "dive" as const : state.site !== null ? "site" as const : "land" as const, phase = volcanoPhase(state), foe = rival();
    music.wish(songOf({
      place, menu: document.body.classList.contains("menu"), over: farewell || state.status === "won" ? "won" : state.status === "lost" ? "lost" : null,
      // Kraby i nietoperze to za mało na bitwę.
      fight: !resting() && ((foe !== null && (voiceOf(foe.spawn.kind) !== null || isPerson(foe.spawn) || foe.spawn.kind === "skeleton")) || seaLife.threatened()),
      raid: !resting() && state.raid?.seen === true && (drumsAway ?? 0) < 30,
      weather: state.weather, volcano: phase === "erupting" || phase === "warning", sailing: state.sailing !== null, dark: isNight(state),
    }));
  };
  const loop = (now: number) => {
    const dt = Math.min(0.4, Math.max(0.001, (now - last) / 1000));
    last = now;
    const looked = controls.takeLook();
    view.look(-looked.x * 0.006, looked.y * 0.004);
    brace();
    const wish = controls.direction(), from = player;
    if (state.stamina <= 0) winded = true;
    else if (state.stamina >= RUN.from) winded = false;
    sprinting = false;
    const free = !busy && state.status === "playing" && !resting();
    if (under && state.dive) {
      if (free) {
        const swim = swimWay(wish, view.pitch()), way = view.toWorld(swim.x, swim.y), lift = Math.max(-1, Math.min(1, swim.lift + controls.lift())), fins = wears(state, "fins");
        if (Math.hypot(under.near.x - under.at.x, under.near.z - under.at.z) > 6) { const now = seabed.around(under.at); if (now.key === under.key) under.near = { x: under.at.x, z: under.at.z }; else Object.assign(under, diverAt(under.at)); }
        for (let left = dt; left > 0; left -= 0.05) under.at = under.diver.step(under.at, way, lift, Math.min(left, 0.05), fins);
        player = { x: under.at.x, z: under.at.z };
        const { air: _, ...dive } = state.dive, air = under.diver.airAt(under.at);
        // Powietrze we wraku: gra mówi o nim, gdy ktoś wynurzy się w nim z pustymi płucami.
        if (air && !state.dive.air && now > gasped) { gasped = now + 20_000; hud.say(air.floor === null ? "💨 Pod sufitem zostało trochę powietrza. Możesz złapać oddech." : "💨 Tu nie ma wody! Możesz oddychać i chodzić."); }
        view.setDry(air !== null && air.floor !== null);
        state = { ...state, position: player, dive: { ...dive, wreck: seabed.spotAt(player), y: under.at.y, ...(air && { air: true as const }) } };
        // Pływak wynurza się sam, gdy dopłynie do powierzchni i dalej płynie w górę.
        if ((lift > 0.2 && atSurface(under.at.y)) || seabed.heightAt(player.x, player.z) > SHOAL) surface();
      }
      // Oddech ucieka także przy pracy.
      if (free || job) swum += dt;
    } else if (voyage && state.sailing !== null) {
      const way = free ? view.toWorld(wish.x, wish.y) : { x: 0, z: 0 }, raft = state.boats[state.sailing]!;
      if (free && onDeck) {
        // Bez sternika tratwa powoli staje, a postać chodzi po pokładzie.
        voyage = { ...voyage, speed: voyage.speed * Math.max(0, 1 - dt * 0.7) };
        const pace = WALK_SPEED * (aiming ? 0.5 : 0.75), local = toPlan({ x: 0, z: 0, turn: voyage.heading }, way);
        for (let left = dt; left > 0; left -= 0.05) onDeck = walkDeck(raft, onDeck, local.x * pace * Math.min(left, 0.05), local.z * pace * Math.min(left, 0.05));
        document.body.dataset.deck = `${onDeck.x.toFixed(1)},${onDeck.z.toFixed(1)}`;
      } else if (free) {
        const traits = builtTraits(raft), gale = state.weather === "storm" ? galeAt(now / 1000) : null, bumpers = piersOf(state.buildings).filter((one) => distanceTo(one) < 30).flatMap(pierBlocks);
        let hit = 0;
        for (let left = dt; left > 0; left -= 0.05) {
          const step = steer(voyage, way, Math.min(left, 0.05), traits, sea, gale, bumpers);
          voyage = step.boat;
          hit = Math.max(hit, step.hit);
        }
        player = { x: voyage.x, z: voyage.z };
        state = { ...state, position: player };
        if (hit > 0) { apply(hitRock(state, hit, nearestShore(player))); hud.flash(); }
      } else if (glide) {
        const { from: a, to: b, done } = glide, t = (glide.time = Math.min(1, glide.time + (motion.matches ? 1 : dt / GLIDE_SECONDS))), eased = t * t * (3 - 2 * t);
        voyage = { ...voyage, x: a.x + (b.x - a.x) * eased, z: a.z + (b.z - a.z) * eased, speed: 2 };
        player = { x: voyage.x, z: voyage.z };
        if (t >= 1) { glide = null; done(); }
      } else voyage = { ...voyage, speed: voyage.speed * Math.max(0, 1 - dt * 2) };
      view.sail(raft, voyage, perch ?? onDeck);
      minimap.update(state, voyage);
    } else if (free && hauled && !inArms) {
      const way = view.toWorld(wish.x, wish.y);
      // Najpierw postać podchodzi do pojemnika tak blisko, żeby oprzeć na nim dłonie.
      const gap = hauled.kind === "store" ? view.loadGap(player) : 0, at = loadPlace(hauled);
      if (at && Math.abs(gap) > 0.02) {
        const far = Math.hypot(at.x - player.x, at.z - player.z) || 1, sign = Math.sign(gap) / far;
        player = mainland.walker.step(player, { x: (at.x - player.x) * sign, z: (at.z - player.z) * sign }, Math.min(Math.abs(gap) / WALK_SPEED, dt * 0.6));
      }
      // Krótkie kroki, tak jak przy zwykłym chodzeniu.
      if (wish.x !== 0 || wish.y !== 0) for (let left = dt; left > 0 && hauled; left -= 0.05) haul(way, Math.min(left, 0.05));
    } else if (free && (wish.x !== 0 || wish.y !== 0)) {
      sprinting = (runs || shift) && canRun();
      const direction = view.toWorld(wish.x, wish.y), pace = (state.stamina > 0 ? 1 : TIRED_SPEED) * (state.swimming && wears(state, "fins") ? DIVE.fins : 1) * (sneaking ? SNEAK.pace : 1) * (aiming ? 0.55 : 1) * (state.carrying ? HANDS.pace : 1) * (inArms ? armsPace(weightOf(state, hauled!) ?? 0, state.stores[hauled!.index]!.kind) : 1) * (sprinting ? RUN.pace : 1);
      // Krótkie kroki, żeby przy słabej płynności nie przeskakiwać przez przeszkody.
      const from = player;
      for (let left = dt; left > 0; left -= 0.05) {
        const next = world.walker.step(player, direction, Math.min(left, 0.05) * pace, false, leap ? leap.y - world.walker.footing(player) : 0);
        // Ze skrzynią w rękach nie wchodzi się na głęboką wodę.
        if (inArms && world.walker.footing(next) < WADE_DEPTH + 0.1) break;
        player = next;
      }
      // Kto dalej idzie na krawędź pomostu, po chwili schodzi do wody.
      const stuck = Math.hypot(player.x - from.x, player.z - from.z) < dt * 0.8 && !leap ? divePier(direction) : null;
      edgeFor = stuck ? edgeFor + dt : 0;
      if (stuck && edgeFor > 0.7) stuck.run();
      if (inArms) {
        inArms.walked += Math.hypot(player.x - from.x, player.z - from.z);
        // Miejsce na pojemnik jest zawsze pod ręką, żeby nic nie przepadło, gdy gracz zamknie stronę.
        if (Math.hypot(player.x - inArms.at.x, player.z - inArms.at.z) > 0.6) { inArms.at = { x: player.x, z: player.z }; settleBox(); }
        if (inArms.walked >= ARMS.every) { inArms.walked -= ARMS.every; apply(lug(state, hauled!.index)); }
      }
    }
    stepLeap(dt);
    if (free && !under && !voyage) duck(dt, wish.y < -0.4);
    if (free && !voyage && !under) crossDoor();
    stepRide(dt);
    const scaling = stepAscent(dt);
    // W szybie bunkra postać trzyma się szczebli, dopóki jedzie pionowo.
    if (ride && !ride.lift) { const t = ride.time / ride.seconds; view.setClimb(t > 0.2 && t < 0.8 ? { turn: Math.PI, walked: mix(ride.low, ride.high, rideAt()) - ride.low } : null); }
    if (world.field.place === "site") view.setGates((lock) => isUnlocked(state, lock));
    if (basement()) view.setMachines(ride ? (ride.lift ? rideAt() : ride.down ? 1 : 0) : isBelow() ? 0 : 1, isRunning(state), isUnbolted(state));
    if (world.field.place === "land") {
      const door = doorways.reduce((best, one) => (distanceTo(one) < distanceTo(best) ? one : best)), away = distanceTo(door);
      if (away < DOOR_SEEN) view.approach(cellarOf(door.site));
      else if (away > DOOR_SEEN + 20) view.approach(null);
    }
    if (onDeck && (!voyage || under || state.sailing === null)) stroll(false);
    moving = free && !under && !voyage && (wish.x !== 0 || wish.y !== 0);
    if (sneaking && !canSneak()) sneak(false);
    if (state.tunnel && world.field.place === "site" && free) swum += dt;
    if (swum >= BREATH_STEP && (!busy || job)) {
      if (state.dive) apply(swim(state, swum));
      else if (state.tunnel && world.field.place === "site") apply(holdBreath(state, swum, world.field.isFlooded(player)));
      swum = 0;
    }
    const moved = voyage || under ? 0 : Math.min(WALK_SPEED * (sprinting ? RUN.pace : 1) * dt, Math.hypot(player.x - from.x, player.z - from.z));
    walked += moved;
    if (free && !busy) stepHint(dt, walked > 12);
    if (moved > 0 && !ride) state = { ...state, position: player };
    if (free && !under && !voyage) {
      // Mały zapas, żeby na samej granicy głębokiej wody nic nie migało.
      const bed = world.walker.footing(player);
      const wading = (world.field.waterAt?.(player.x, player.z) ?? 0) + WADE_DEPTH;
      if (state.swimming ? bed > wading + 0.08 : bed < wading) {
        apply(enterWater(state, !state.swimming));
        if (state.swimming) stopPlacing();
      }
    }
    if (free && world.field.place === "land" && !voyage && !under) {
      const zone = zoneUnder(player);
      if (zone !== state.zone && depthInZone(zone, player) > CROSSED) apply(enterZone(state, zone));
    }
    // Zegar płynie sam, także na postoju i podczas pracy. Zatrzymuje się tylko w panelu.
    if (job && !resting()) {
      job.time += dt;
      hud.setWork(job.text, Math.min(1, job.time / job.seconds));
    }
    if (stove && !resting()) {
      stove.now = stoveOn(stove.now, dt, Math.random);
      showCooking();
    }
    if (angling && !resting()) {
      angling.now = fishOn(angling.now, dt, pulling, Math.random);
      showFishing();
    }
    if ((free || job || angling || stove || dozing || panel.watches()) && !under && !lab?.frozen) {
      if (moved > 0 || (voyage && voyage.speed > 0.4)) active += dt * CLOCK.perSecond;
      else idle += dt * CLOCK.perSecond;
      if (active + idle >= 1 && (!busy || job || angling || stove || dozing)) {
        const minutes = active + idle, result = state.swimming ? paddle(state, minutes, active >= idle) : job || angling || stove || panel.watches() ? wait(state, minutes, true) : dozing ? wait(state, minutes, false, true) : active < idle ? wait(state, minutes) : voyage ? sail(state, minutes, nearestShore(player)) : walk(state, minutes, sprinting);
        active = idle = 0;
        apply(result);
      }
    }
    whistle(dt);
    if (job && job.time >= job.seconds) endJob(true);
    if (dozing && !resting()) {
      // Kto usłyszy, że coś na niego idzie, zrywa się na nogi.
      if (herd?.hunters()) getUp();
      else {
        hud.setAction({ verb: "Wstań", detail: `Zdrowie ${Math.floor(state.health)}` });
        hud.setNotice("💤 Leżysz i odpoczywasz. Zdrowie wraca szybciej.");
      }
    }
    stepVolcano(dt);
    aim(now);
    if (outdated && !busy) refresh();
    // Łódź mogła zatonąć w tej klatce.
    // Kto wypadł z dłubanki, płynie dalej wpław tuż obok niej.
    if (voyage && state.sailing === null && state.swimming && !under) {
      const boat = state.boats.find(({ x, z }) => x === voyage!.x && z === voyage!.z);
      if (boat) boat.turn = voyage.heading;
      voyage = null;
      stroll(false);
      view.leaveBoat();
      player = { ...state.position! };
      hud.flash();
      showCamp();
    }
    if (voyage && state.sailing === null && !busy && state.status === "playing") void washAshore();
    if (farewell) {
      farewell.time = Math.min(1, farewell.time + dt / SAIL_SECONDS);
      const t = farewell.time * farewell.time, { from: a, to: b, turn, raft } = farewell;
      player = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      view.sail(raft, { ...player, heading: turn, speed: 4 });
    }
    foe = null;
    if (!resting() && state.status === "playing") stir(dt);
    lockOn();
    armSwimmer();
    view.setCreatures(withBodies(inSight(now / 1000)), (herd?.hunters() ?? 0) > 0);
    if (hauled && (inArms ? busy || state.status !== "playing" || !element("bed").hidden || state.site !== null || state.sailing !== null || state.swimming : !free || busy || resting() || state.swimming)) { if (inArms) settleBox(); grab(null); }
    if (hauled && !inArms) view.setLoad(hauled.kind === "raft" ? { raft: state.boats[hauled.index]! } : { store: state.stores[hauled.index]! });
    if (aiming && (!free || busy || resting())) takeAim(false);
    if (!resting()) { stepVolley(); flyShots(dt); sheathe(); }
    if (!resting()) { stirRaiders(dt); stirSlingers(dt); }
    // Po burzy każda klatka układa rzeczy na jednym heksie, najpierw na tym, na którym jest gracz.
    if (overdue.size && !busy) { const zone = overdue.has(state.zone) ? state.zone : [...overdue][0]!; overdue.delete(zone); refind(zone); }
    const lying = free && !busy && !voyage ? lyingNear(state, under ? under.at.y : world.walker.footing(player)) : -1;
    if (lying >= 0) apply(pickUp(state, lying));
    view.setShots(darts.length || pebbles.length ? [...flights, ...darts, ...pebbles] : flights, state.dropped, state.site, airborne.map(atFrame), new Set(airborne.map(({ path }) => `${path.at(-1)!.x},${path.at(-1)!.z}`)));
    bleed(dt, moved);
    callVisitors();
    view.setTaps(state.taps);
    const shade = shadePlace();
    const next = !shade && !busy && !placing ? nextShade : null, planned = !busy && placing?.checked && placing.project.kind ? { kind: placing.project.kind, place: placing.place, ok: placing.problem === null } : null;
    view.setShade(planned ? planned : next ? { ...next, ok: true } : shade && { ...shade, kind: state.stores[hauled!.index]!.kind });
    view.setLugging(state.carrying, inArms && hauled ? state.stores[hauled.index]!.kind : null);
    if (free && !busy) lookAround(now / 1000);
    if (free && !busy) { if (aiming) showAim(); }
    else {
      view.setTarget(null);
      if (!busy) { hud.setAction(null); hud.setNotice(""); }
    }

    // Przy sterze żagiel i ściany tratwy zasłaniałyby morze, więc żegluje się zawsze zza pleców.
    const steering = state.sailing !== null && !state.dive && !onDeck;
    fencing.update(dt);
    view.setOwnEyes(ownEyes && !steering && !fencing.isOpen() && !placing && !farewell && !document.body.classList.contains("cinematic"));
    watchProwlers(now / 1000);
    compass.update(state, view.yaw(), under ? under.at : player, under ? [] : [...raidMarks, ...prowlMarks]);
    nameStars(resting() ? null : view.gazing());
    // Mapa rysuje się po drodze, na lądzie i na morzu. Pod ziemią i pod wodą nie widać okolicy.
    noteLand();
    view.render(now / 1000, dt, under ? under.at : ride ? { ...player, y: mix(ride.low, ride.high, rideAt()) } : scaling ? scaling : leap ? { ...player, y: leap.y } : player, farewell ? 0 : moved);
    hearAround(now / 1000, dt, moved);
    hud.setClock(view.shownMinute());
    // Gdy słońce zaczyna prażyć albo łapie zimna ulewa, gracz dowiaduje się, co go to kosztuje.
    const sky = climate(here()), feels = sky.thirst > 1 ? "heat" : sky.hunger > 1 ? "cold" : null;
    if (feels !== felt && !busy) {
      felt = feels;
      if (feels) hud.say(feels === "heat" ? "☀️ Słońce praży: szybciej chce się pić." : "🌧️ Zimna ulewa: szybciej chce się jeść. Pomaga dach albo kurtka.");
    }
    if (!document.body.dataset.ready && (choosing || document.body.dataset.body)) {
      document.body.dataset.ready = "true";
      fade.classList.remove("on");
    }
    element("own-eyes").hidden = !free || steering;
    document.body.dataset.view = ownEyes ? "oczy" : "plecy";
    element("sneak").hidden = !free || busy || !canSneak();
    const movable = free && !busy && !placing && !aiming && loadNear();
    // Ten sam przycisk: rozłupanie pnia albo podniesienie tuszy, którą można też od razu oprawić.
    const beast = quarry() >= 0;
    element("split").textContent = beast ? "✋ Podnieś" : "🪓 Porąb pień";
    element("split").hidden = !free || busy || aiming || hauled !== null || (!beast && (state.site !== null || !knows(state, "chopSticks") || countOwned(state, "trunk") === 0));
    element("kindle").hidden = !free || busy || placing !== null || hauled !== null || !canKindle(state);
    element("haul").hidden = state.carrying !== null || !movable || hauled !== null || Boolean(herd?.hunters());
    const calm = free && !busy && placing === null && !aiming && hauled === null && element("haul").hidden && element("split").hidden && !herd?.hunters();
    showApart(calm ? apartFrom(boxNear(), state.buildings[foldable()]) : undefined, calm);
    const growth = !free || busy || placing !== null || aiming || hauled !== null || Boolean(herd?.hunters()) ? null : upgradeNear(here());
    element("upgrade").hidden = !growth;
    if (growth) {
      const label = trunkGoesTo(here()) ? "🪾 Dołóż pień" : recipes[growth.recipe].dig ? "⛏️ Pogłęb" : "🧱 Rozbuduj";
      if (element("upgrade").textContent !== label) element("upgrade").textContent = label;
    }
    element("boat-open").hidden = !free || busy || placing !== null || aiming || hauled !== null || Boolean(herd?.hunters()) || !boatNearby(state);
    element("lift").hidden = !free || busy || placing !== null || aiming || hauled !== null || boxNear() < 0 || stores[state.stores[boxNear()]!.kind].slots > 0 || Boolean(herd?.hunters());
    document.body.dataset.arms = inArms ? String(hauled!.index) : "";
    document.body.dataset.haul = hauled ? `${hauled.kind}:${hauled.index}` : "";
    element("aim").hidden = !aiming && (!free || busy || placing !== null || (!readyShooter(state) && !waterWeapon(state)) || hauled !== null || (voyage !== null && !onRaft(state)));
    document.body.dataset.shots = `${flights.length}|${state.dropped.map(({ itemId }) => itemId).join(" ")}`;
    document.body.dataset.sneaking = String(sneaking);
    element("gulp").hidden = !free || busy || state.sailing !== null || countItem(state, "coffee") === 0 || (!herd?.hunters() && state.stamina > 50);
    element("run").hidden = !free || busy || !canSneak() || state.carrying !== null || hauled !== null;
    document.body.dataset.pace = leap ? "skok" : sprinting ? "bieg" : "";
    const aboard = state.sailing === null ? undefined : state.boats[state.sailing];
    element("stroll").hidden = !free || busy || state.dive !== null || !aboard || !walkable(aboard);
    // Gdy duży przycisk sam bije, osobne kółko nie jest potrzebne.
    element("jab").hidden = !free || busy || placing !== null || hauled !== null || state.carrying !== null || voyage !== null || state.sailing !== null || !state.hand || !spears.has(state.hand) || (!aiming && (foe !== null || rival() !== null));
    element("fish").hidden = !free || busy || casting || fishery() === null;
    showBox(faced !== null && !busy && !placing && !foe && !hauled && !state.carrying && !panel.isOpen() && !bowMark());
    arrangeRing();
    document.body.dataset.pos = `${player.x.toFixed(1)},${player.z.toFixed(1)}`;
    document.body.dataset.yaw = view.yaw().toFixed(2);
    document.body.dataset.indoors = String(houseCover(state) !== null);
    document.body.dataset.beasts = inSight(now / 1000).map(({ spawn, mood, x, y, z }) => `${spawn.kind}:${mood}:${x.toFixed(1)}:${z.toFixed(1)}:${y?.toFixed(1) ?? ""}`).join(" ");
    document.body.dataset.bag = state.inventory.map(({ id, quantity }) => `${id}:${quantity}`).join(" ");
    document.body.dataset.hand = state.hand ?? "";
    document.body.dataset.offhand = state.offhand ?? "";
    document.body.dataset.carrying = state.carrying ?? "";
    document.body.dataset.laid = state.dropped.filter((one) => one.quantity !== undefined).map(({ itemId, quantity }) => `${itemId}:${quantity}`).join(" ");
    document.body.dataset.zone = String(state.zone);
    document.body.dataset.swimming = String(state.swimming);
    document.body.dataset.pier = String(state.site === null && !!pierUnder(piersOf(state.buildings), player));
    document.body.dataset.site = String(state.site ?? "");
    document.body.dataset.sailing = String(state.sailing ?? "");
    document.body.dataset.dive = state.dive ? `${state.dive.wreck},${state.dive.y.toFixed(1)}` : "";
    frames++;
    if (now - since >= 1000) {
      const { triangles, drawCalls } = view.stats();
      debug.textContent = `${Math.round((frames * 1000) / (now - since))} kl./s\n${triangles} trójkątów\n${drawCalls} draw calls\nheks ${state.zone}${state.site === null ? "" : `, miejsce ${state.site}`}: ${document.body.dataset.pos}`;
      frames = 0;
      since = now;
    }
    requestAnimationFrame(loop);
  };
  // Nagrywanie intra: skrypt `tools/film/record.cjs` sam ustawia kamerę i pyta, gdzie co jest.
  if (testing && params.has("film")) Object.assign(window, { film: { set: view.setFilm, isles, all: () => world.items, find: (kind: string) => world.items.filter((o) => o.kind === kind), height: (x: number, z: number) => Math.max(0, mainland.walker.footing({ x, z })), player: () => player, animals: () => herd?.near() ?? [], diver: () => under?.at ?? null, stand: () => standing(), sharks: () => seaLife.near(), wrecks: () => sea.wrecks, middles: () => sea.wrecks.map(wreckMiddle), hulks: () => landHulks, voyage: () => voyage } });
  requestAnimationFrame(loop);
}
