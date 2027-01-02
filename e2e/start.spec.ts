import type { ItemId } from "../src/game/data/items";
import { TRAPPING } from "../src/game/data/traps";
import { VILLAGE_ZONE } from "../src/game/data/tribe";
import { milestoneIds } from "../src/game/data/milestones";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { placeIslands, zoneCenter, zoneUnder, zones } from "../src/game/data/zones";
import { wrecks } from "../src/game/data/wrecks";
import { insideKey, OLD_SITES, sites } from "../src/game/data/sites";
import { piecesOf } from "../src/game/plan";
import { freeShelf } from "../src/game/shelving";
import { SAVE_KEY, SAVE_VERSION } from "../src/game/save";
import { wait } from "../src/game/actions";
import { newGame, type GameState } from "../src/game/state";
import { rollLayout } from "../src/game/layout";
import { createLand } from "../src/world/field";
import { cratesAshore } from "../src/game/crates";
import { fromCrate } from "../src/world/crates";
import { idInZone, scatterField } from "../src/world/fieldItems";
import { fromHulk } from "../src/world/hulks";
import { crownOf, findsOn, hangingOn } from "../src/world/finds";
import { APOTHEM } from "../src/world/hex";
import { createWalker } from "../src/world/walker";
import { castSpot } from "../src/world/angling";
import { createOcean, launchPoint, seaward } from "../src/world/ocean";
import { PIER, bridgeSpot, mooring, pierEnds, pierSpot, waterMillSpot } from "../src/world/pier";
import { createSeabed } from "../src/world/seabed";
import { spawnInside } from "../src/world/creatures";
import { doorwaysOf, interiorBelow } from "../src/world/doors";
import { createInterior, furnish } from "../src/world/interior";
import { CRATER_ZONE } from "../src/game/eruption";
import { gaugeOf } from "../src/world/ruins";
import { placeMurals } from "../src/world/murals";

import { baseRaft, finished, fullRaft, traitsOf } from "../src/game/raftPlan";
import { boatBills, moduleBills, finishedHut, hutBills, hutPlan } from "../src/game/raising";
import { templates } from "../tests/fixtures";
import { wetSpot, shoreProblem } from "../src/world/shore";
import { raftOf } from "../tests/helpers";
import { collectErrors } from "./helpers";

// Karta graficzna w teście jest programowa i wolna, więc rysujemy mniej pikseli.
test.use({ deviceScaleFactor: 1 });
test.setTimeout(180_000);

placeIslands(rollLayout(7));
const field = createLand(7), ocean = createOcean(field);
const items = scatterField(field, 0), jungleItems = scatterField(field, 1);
/** Pierwszego dnia pod palmami leżą też liście i kokosy. */
const lying = [...items, ...findsOn(field, 0, items, { storms: 0, day: 1 })];
/** Adres testowy liczy miejsce od środka heksu, a świat od środka mapy. */
const at = (zone: number, { x, z }: { x: number; z: number }) => { const c = zoneCenter(zone); return `&heks=${zone}&x=${x - c.x}&z=${z - c.z}`; };

async function open(page: Page, query = "") {
  await page.goto(`./?debug${query}`);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
}
const position = async (page: Page) => (await page.locator("body").getAttribute("data-pos"))!.split(",").map(Number) as [number, number];

test("chodzenie, czytelny ekran i budżet wydajności", async ({ page }, info) => {
  const errors = collectErrors(page);
  await open(page);
  await expect(page.locator("#version")).toHaveText(/^v\d+\.\d+\.\d+ · \S+$/);
  await expect(page.getByRole("heading", { name: "Plaża Rozbitków" })).toBeVisible();
  await expect(page.locator("#debug")).toContainText("trójkątów", { timeout: 60_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/start-${info.project.name}.png` });

  const from = await position(page);
  if (info.project.name === "telefon") {
    const touch = await page.context().newCDPSession(page);
    const send = (type: string, x: number, y: number) => touch.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await send("touchStart", 90, 690);
    await send("touchMove", 90, 620);
    await page.waitForTimeout(4000);
    await page.screenshot({ path: "test-results/marsz-telefon.png" });
    await send("touchEnd", 0, 0);
  } else {
    await page.keyboard.down("KeyW");
    // Wolny komputer rysuje mało klatek, więc czekamy na drogę, a nie na czas.
    await expect.poll(async () => { const now = await position(page); return Math.hypot(now[0] - from[0], now[1] - from[1]); }, { timeout: 40_000 }).toBeGreaterThan(5);
    await page.keyboard.up("KeyW");
  }
  await page.waitForTimeout(700);
  const to = await position(page);
  expect(Math.hypot(to[0] - from[0], to[1] - from[1])).toBeGreaterThan(5);
  await page.waitForTimeout(700);
  expect(await position(page)).toEqual(to);

  const [, triangles, calls] = (await page.locator("#debug").innerText()).split("\n").map((line) => parseInt(line, 10));
  expect(triangles).toBeLessThan(150_000);
  expect(calls).toBeLessThan(100);
  expect(errors).toEqual([]);
});

/** Godzina z ekranu w minutach od północy. */
const clock = async (page: Page) => { const [h, m] = (await page.locator("#clock").innerText()).split(":").map(Number); return h! * 60 + m!; };
test("rąbanie i jedzenie", async ({ page }, info) => {
  const errors = collectErrors(page);
  // Palma, przy której nic innego nie leży bliżej.
  const walker = createWalker(field, lying);
  const palm = items.find((o) => o.kind === "palm" && field.shoreAt(o.x, o.z) < 60 && walker.nearest({ x: o.x, z: o.z + 1.6 })?.id === o.id)!;
  await resume(page, { health: 97, position: { x: palm.x, z: palm.z + 1.6 }, hand: "axe", inventory: [{ id: "coconut", quantity: 2 }, { id: "wood", quantity: 3 }, { id: "axe", quantity: 1 }, { id: "stone", quantity: 1 }] });
  await carries(page, "wood", 3);
  await expect(page.locator("#action")).toContainText("Rąb");
  // Praca trwa kilka sekund i nie przesuwa zegara. Płynie on swoim tempem, trochę ponad minutę na sekundę.
  await expect(page.locator("#action")).toContainText("Palma · 8 s");
  const start = Date.now(), before = await clock(page);
  await page.locator("#action").click();
  await expect(page.locator("#work")).toBeVisible();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `test-results/rabanie-${info.project.name}.png` });
  // Palma leży na ziemi, a do plecaka nic samo nie wpada.
  await expect(page.locator("body")).toHaveAttribute("data-laid", /trunk:1/, { timeout: 60_000 });
  await expect(page.locator("body")).toHaveAttribute("data-laid", /leaf:[4-6]/);
  await carries(page, "wood", 3);
  expect((await clock(page)) - before).toBeLessThanOrEqual(((Date.now() - start) / 1000) * 1.2 + 3);
  // Rąbanie zabiera staminę, a ta sama wraca.
  await expect(page.locator("#stamina")).not.toContainText("100");
  await expect(page.locator("#stamina")).toContainText("100", { timeout: 60_000 });

  // Ikon rzeczy nie ma na ekranie. Widać je dopiero w plecaku.
  await expect(page.locator("#top")).not.toContainText("🥥");
  await page.locator("#bag-open").click();
  await page.locator('#panel [data-key="pick-coconut"]').click();
  // Nad rzeczami widać głód i pragnienie, a po dotknięciu jedzenia plecak się zamyka i postać je.
  await expect(page.locator("#panel .vitals")).toContainText("+");
  await page.locator('#panel [data-key="eat-coconut"]').click();
  await expect(page.locator("#panel")).toBeHidden();
  await carries(page, "coconut", 1);
  expect(errors).toEqual([]);
});

test("leżącą postać widać, zegar płynie jak zwykle, a wstać można w każdej chwili", async ({ page }, info) => {
  const errors = collectErrors(page);
  await open(page, "&heks=1&x=95&z=128&kat=0&godzina=11&spokoj&lozka=cot");
  await page.locator("#action").click();
  await expect(page.locator("body")).toHaveClass(/asleep/);
  await expect(page.locator("#action")).toContainText("Wstań");
  await expect(page.locator("#notice")).toContainText("Leżysz");
  const lying = await position(page);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `test-results/sen-${info.project.name}.png` });
  await page.locator("#action").click();
  await expect(page.locator("body")).not.toHaveClass(/asleep/);
  await page.keyboard.down("KeyS");
  await expect.poll(async () => (await position(page)).join(), { timeout: 60_000 }).not.toBe(lying.join());
  await page.keyboard.up("KeyS");
  expect(errors).toEqual([]);
});

test("na sąsiedni heks po prostu się wchodzi, bez przerwy i bez kosztu", async ({ page }, info) => {
  const errors = collectErrors(page);
  const walker = createWalker(field, [...items, ...jungleItems]), border = zoneCenter(0).x + APOTHEM;
  // Prosta droga przez granicę, na której nic nie stoi.
  const z = Array.from({ length: 120 }, (_, i) => i - 60).find((z) => {
    let p = { x: border - 6, z };
    for (let i = 0; i < 100; i++) p = walker.step(p, { x: 1, z: 0 }, 0.05);
    return p.x > border + 13 && Math.abs(p.z - z) < 0.3;
  })!;
  await open(page, `${at(0, { x: border - 6, z })}&kat=270`);
  await expect(page.locator("body")).toHaveAttribute("data-zone", "0");
  const from = await clock(page);
  await page.keyboard.down("KeyW");
  await expect(page.locator("body")).toHaveAttribute("data-zone", "1", { timeout: 40_000 });
  // Żadnej zasłony ani przycisku przejścia.
  await expect(page.locator("#fade")).not.toHaveClass("on");
  await expect(page.getByRole("heading", { name: zones[1]!.name })).toBeVisible();
  await expect(page.locator("#log")).toContainText(`Nowe miejsce: ${zones[1]!.name}`);
  await page.keyboard.up("KeyW");
  const [x] = await position(page);
  expect(x).toBeGreaterThan(border);
  expect(x).toBeLessThan(border + 40);
  expect((await clock(page)) - from).toBeLessThan(20);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/dzungla-${info.project.name}.png` });
  await page.keyboard.down("KeyS");
  await expect(page.locator("body")).toHaveAttribute("data-zone", "0", { timeout: 40_000 });
  await page.keyboard.up("KeyS");
  expect(errors).toEqual([]);
});

test("woda i wąż w dżungli", async ({ page }) => {
  const errors = collectErrors(page);
  const pond = field.fields[1]!.pond!;
  await resume(page, { zone: 1, position: { x: pond.x + 18, z: pond.z }, thirst: 40 });
  await expect(page.locator("#action")).toContainText("Pij");
  await page.locator("#action").click();
  await expect(page.locator("#log")).toContainText("Napojenie +", { timeout: 45_000 });
  // Kto stoi przy syczącym wężu i nic nie robi, ten w końcu zostanie ukąszony. Przy wolnym komputerze napisy znikają, zanim test spojrzy, więc czytamy zapisane.
  const said = await recordLog(page);
  await open(page, `${at(1, { x: pond.x + 22, z: pond.z })}&stwor=snake&dalej=1.3&spokoj`);
  await expect.poll(said, { timeout: 45_000 }).toMatch(/Wąż syczy[^]*Ukąsił cię wąż/);
  await expect(page.locator("#health")).not.toContainText("100");
  expect(errors).toEqual([]);
});

test("zegar płynie także na postoju", async ({ page }) => {
  await open(page, "&godzina=9");
  const from = await clock(page), before = await position(page);
  await expect.poll(() => clock(page), { timeout: 60_000 }).toBeGreaterThan(from + 5);
  expect(await position(page)).toEqual(before);
  await book(page);
  await page.waitForTimeout(700);
  const paused = await clock(page);
  await page.waitForTimeout(1500);
  expect(await clock(page)).toBe(paused);
});

test("przed nocą jest ostrzeżenie", async ({ page }) => {
  await open(page, "&godzina=18.98");
  await expect(page.locator("#log")).toContainText("Robi się późno", { timeout: 40_000 });
});

test("noc jest grywalna: zmrok, pochodnia i chodzenie", async ({ page }) => {
  const errors = collectErrors(page);
  // Pełny obóz tuż obok, żeby żadne zwierzę nie przerwało testu.
  await resume(page, { minute: 1198, inventory: [{ id: "torch", quantity: 2 }], buildings: (["shelter", "campfire"] as const).map((id, i) => ({ id, zone: 0, x: beach.x + 5 - i * 9, z: beach.z + 3, turn: 0 })) });
  await expect(page.locator("#log")).toContainText("Zapadła noc", { timeout: 40_000 });
  await expect(page.locator("#log")).toContainText("Tu jest bezpiecznie");
  await page.locator("#bag-open").click();
  await page.locator('#panel [data-key="pick-torch"]').click();
  await page.locator('#panel [data-key="grip-torch"]').click();
  await page.locator("#panel-close").click();
  await expect(page.locator("#log")).toContainText("Zapalasz pochodnię");
  await carries(page, "torch", 1);
  const from = await position(page);
  await page.keyboard.down("KeyW");
  await expect.poll(async () => { const to = await position(page); return Math.hypot(to[0] - from[0], to[1] - from[1]); }, { timeout: 60_000 }).toBeGreaterThan(2);
  await page.keyboard.up("KeyW");
  expect(errors).toEqual([]);
});

test("bez staminy trzeba odpocząć przed ciężką pracą", async ({ page }) => {
  const tree = createWalker(field, lying), palm = items.find((o) => o.kind === "palm" && tree.nearest({ x: o.x, z: o.z + 1.6 })?.id === o.id)!;
  await resume(page, { position: { x: palm.x, z: palm.z + 1.6 }, stamina: 0, hand: "axe", inventory: [{ id: "axe", quantity: 1 }] });
  await expect(page.locator("#stamina")).toHaveClass("low");
  await expect(page.locator("#action")).toContainText("Rąb");
  await page.locator("#action").click();
  await expect(page.locator("#log")).toContainText("Brak tchu");
  await carries(page, "wood", 0);
});

/** Punkt na plaży kilka metrów od wody, przy którym mieści się tratwa i obóz. */
const beach = (() => {
  const walker = createWalker(field, items);
  for (let x = zoneCenter(0).x - 280; x < zoneCenter(0).x; x += 3) for (let z = -60; z < 60; z += 3) {
    const shore = field.shoreAt(x, z), p = { x, z };
    if (shore > 8 && shore < 13 && !walker.nearest(p) && walker.clearSpot(p, { x: 0, z: -1 }, 2.1) && walker.arrival(p).x === x) return p;
  }
  throw new Error("Brak miejsca na plaży");
})();

/** Czeka, aż gracz ma tę rzecz przy sobie. Bez liczby wystarczy jedna sztuka. */
async function carries(page: Page, id: string, count?: number, timeout = 10_000) {
  const bag = expect(page.locator("body"));
  if (count === 0) return bag.not.toHaveAttribute("data-bag", new RegExp(`\\b${id}:`), { timeout });
  await bag.toHaveAttribute("data-bag", new RegExp(`\\b${id}:${count ?? "\\d+"}(?!\\d)`), { timeout });
}
/** Otwiera plecak na księdze receptur. */
/** Obraca się, aż cień budowli będzie zielony. */
async function stepUntilFree(page: Page) {
  const action = page.locator("#action");
  await expect(action).toContainText(/Postaw tu|Rozstaw tu/, { timeout: 45_000 });
  for (let i = 0; i < 24 && (await action.textContent())!.includes("nie da"); i++) {
    await page.keyboard.press(i % 6 === 5 ? "KeyS" : "KeyD", { delay: 250 });
    // Na wolnej maszynie klatka trwa długo, a kamera jeszcze chwilę się obraca.
    await page.waitForTimeout(1000);
  }
  await expect(action).not.toContainText("nie da");
}
async function book(page: Page) {
  await page.locator("#bag-open").click();
  await page.locator("#tab-craft").click();
}

/** Stół projektowy w zasięgu, ale poza polem, na którym stanie budowla. */
/** Otwiera okno stołu projektowego z księgi. */

/** Wczytuje przygotowany zapis, tak jak po powrocie na stronę. */
/** Czeka, aż podpłynie ryba. Czasem nic nie bierze i trzeba zacząć od nowa. */
async function untilThrow(page: Page) {
  await expect.poll(async () => {
    if (!(await page.evaluate(() => document.body.dataset.fishing))) await page.getByRole("button", { name: "Łów ryby" }).click({ timeout: 3000 }).catch(() => {});
    return page.evaluate(() => document.body.dataset.fishing);
  }, { timeout: 120_000, intervals: [200] }).toBe("aim");
}

/** Przeciąga palcem po lewej dolnej części ekranu i sprawdza, że kamera się obróciła. */
async function glance(page: Page) {
  const yaw = () => page.evaluate(() => Number(document.body.dataset.yaw)), before = await yaw();
  const touch = await page.context().newCDPSession(page), { width, height } = page.viewportSize()!;
  const at = (x: number) => ({ touchPoints: [{ x, y: height * 0.62 }] });
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", ...at(width * 0.1) });
  for (let i = 1; i <= 8; i++) await touch.send("Input.dispatchTouchEvent", { type: "touchMove", ...at(width * (0.1 + i * 0.04)) });
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(async () => Math.abs((await yaw()) - before)).toBeGreaterThan(0.3);
}

async function resume(page: Page, changes: Partial<GameState>) {
  const state: GameState = { ...newGame(7), weather: "sunny", position: beach, milestones: [...milestoneIds], ...changes };
  await page.goto("./?debug");
  // Ładowanie mogło już zacząć własną grę, więc podmieniamy zapis po jej starcie i blokujemy ostatni zapis starej strony.
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
  await page.evaluate(([key, value]) => {
    const set = Storage.prototype.setItem;
    set.call(localStorage, key!, value!);
    Storage.prototype.setItem = () => {};
  }, [SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state })]);
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
}

test("narzędzia, obóz i powrót do zapisanej gry", async ({ page }, info) => {
  const errors = collectErrors(page);
  const shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  await resume(page, { inventory: [{ id: "hidePack", quantity: 1 }, { id: "stick", quantity: 16 }, { id: "stone", quantity: 8 }, { id: "leaf", quantity: 10 }, { id: "twine", quantity: 9 }, { id: "knife", quantity: 1 }, { id: "hammer", quantity: 1 }, { id: "fish", quantity: 1 }, { id: "sharpStick", quantity: 1 }, { id: "shell", quantity: 4 }], health: 94 });
  await book(page);
  await expect(page.getByRole("button", { name: "Zrób: Siekiera" })).toBeEnabled();
  for (const box of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(box).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await shot("tworzenie");
  await page.getByRole("button", { name: "Jedzenie" }).click();
  await expect(page.locator('#panel [data-recipe="cookedFish"]')).toHaveClass(/thin/);
  await page.getByRole("button", { name: "Narzędzia" }).click();
  await page.getByRole("button", { name: "Zrób: Siekiera" }).click();
  await carries(page, "axe", undefined, 45_000);
  await expect(page.locator("#panel")).toContainText("Siekiera (masz)");
  await page.getByRole("button", { name: "Obóz" }).click();

  await page.getByRole("button", { name: "Zbuduj: Szałas" }).click();
  // Najpierw cień: budowla stanie dokładnie tam, gdzie leży.
  await stepUntilFree(page);
  await shot("cien");
  await page.locator("#action").click();
  await expect(page.locator("#log")).toContainText("Gotowe: Szałas", { timeout: 45_000 });
  await expect(page.locator("#panel")).toBeHidden();
  await book(page);
  await page.getByRole("button", { name: "Zbuduj: Ognisko", exact: true }).click();
  await stepUntilFree(page);
  await page.locator("#action").click();
  await expect(page.locator("#log")).toContainText("Gotowe: Ognisko", { timeout: 45_000 });
  await page.waitForTimeout(1500);
  await shot("oboz");
  // Przy ognisku duży przycisk sam proponuje gotowanie.
  // Ułożone ognisko trzeba jeszcze rozpalić.
  // Przy cieniu postać mogła stanąć obok muszli albo patyka, a wtedy przycisk najpierw podnosi znalezisko.
  await expect(async () => {
    if ((await page.locator("#action").textContent())?.includes("Podnieś")) await page.locator("#action").click();
    await expect(page.locator("#action")).toContainText("Rozpal", { timeout: 2000 });
  }).toPass({ timeout: 30_000 });
  await page.locator("#action").click();
  await expect(page.locator("#action")).toContainText("Użyj", { timeout: 20_000 });
  await page.locator("#action").click();
  // Jeden przycisk nabija rybę na patyk i zaczyna piec.
  await expect(page.locator('#panel [data-key="cookedFish"]')).toHaveText("Upiecz");
  await shot("gotowanie-wybor");
  await page.locator('#panel [data-key="cookedFish"]').click();
  await expect(page.locator("#stove")).toBeVisible();
  // Kto piecze, ten się rozgląda: palec w lewym dolnym rogu, gdzie zwykle jest joystick, obraca kamerę.
  if (info.project.name === "telefon") await glance(page);
  await takeOff(page);
  await carries(page, "cookedFish", undefined, 45_000);

  await page.locator("#bag-open").click();
  await shot("ekwipunek");
  await page.locator("[data-key=pick-shell]").click();
  await page.locator(".picked").getByRole("button", { name: "Wyrzuć" }).click();
  // Kilka muszli wyrzuca się po wybraniu liczby, a jedną po potwierdzeniu.
  await page.locator('#panel [data-key="toss-range"]').or(page.locator(".picked").getByRole("button", { name: "Na pewno?" })).first().click();
  const range = page.locator('#panel [data-key="toss-range"]');
  if (await range.isVisible()) { await range.fill((await range.getAttribute("max"))!); await page.locator('#panel [data-key="toss-go"]').click(); }
  await carries(page, "shell", 0);
  await page.getByRole("button", { name: "Zamknij" }).click();

  const saved = await clock(page), before = await position(page);
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
  const loaded = await clock(page);
  expect(loaded).toBeGreaterThanOrEqual(saved);
  expect(loaded).toBeLessThan(saved + 30);
  await carries(page, "axe");
  const after = await position(page);
  expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(3);
  // Schronienie po wczytaniu nadal stoi i działa.
  expect(await page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings.map(({ id }) => id), SAVE_KEY)).toContain("shelter");
  expect(errors).toEqual([]);
});

/** Stawia gracza na plaży, z której miejsce na małą tratwę wypada dokładnie przed nim. */
const slipway = (() => {
  const plan = baseRaft, walker = createWalker(field, items), reach = traitsOf(plan).radius + 4;
  for (let x = zoneCenter(0).x - 280; x < zoneCenter(0).x; x += 3) for (let z = -60; z < 60; z += 3) {
    // Po wczytaniu kamera patrzy pod kątem 200 stopni, więc gracz też.
    const yaw = (200 * Math.PI) / 180, p = { x, z }, spot = { x: x - Math.sin(yaw) * reach, z: z - Math.cos(yaw) * reach }, place = { ...spot, turn: seaward(ocean, spot) };
    if (!walker.nearest(p) && walker.arrival(p).x === x && shoreProblem(field, plan, place, walker.obstacles(place)) === null) return p;
  }
  throw new Error("Brak miejsca na tratwę");
})();

test("dłubanka: miejsce, budowa i pierwszy rejs", async ({ page }, info) => {
  const errors = collectErrors(page), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` }), action = page.locator("#action");
  const log = (x: number) => ({ itemId: "trunk" as const, site: null, x: slipway.x + x, y: 0, z: slipway.z, quantity: 1, turn: 0 });
  await resume(page, { position: slipway, dropped: [log(-1), log(1)], inventory: [{ id: "stick", quantity: 5 }, { id: "plank", quantity: 1 }, { id: "twine", quantity: 3 }, { id: "axe", quantity: 1 }] });
  await book(page);
  await page.getByRole("button", { name: "Obóz" }).click();
  await page.locator('[data-key="canoe"]').scrollIntoViewIfNeeded();
  await shot("dlubanka-panel");
  await page.locator('[data-key="canoe"]').click();
  await expect(action).toContainText("Dłubanka z pływakiem", { timeout: 45_000 });
  await shot("dlubanka-miejsce");
  await action.click();
  await expect(page.locator("#log")).toContainText("Dłubanka gotowa", { timeout: 60_000 });
  await shot("dlubanka");
  await setSail(page);
  await expect(page.locator("body")).toHaveAttribute("data-sailing", "0", { timeout: 40_000 });
  await expect(page.locator("#notice")).toContainText("Kadłub 40/40");
  expect(errors).toEqual([]);
});
test("tratwa z wiosłem: wybór, miejsce i gotowa łódź", async ({ page }, info) => {
  const errors = collectErrors(page), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` }), action = page.locator("#action"), panel = page.locator("#panel");
  await resume(page, { position: slipway, inventory: [...Object.entries(boatBills.raft.needs).map(([id, quantity]) => ({ id: id as ItemId, quantity: quantity! })), { id: "hammer", quantity: 1 }] });
  await book(page);
  await page.getByRole("button", { name: "Obóz" }).click();
  await expect(panel).toContainText("Tylko nią wrócisz do domu");
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('[data-key="raft"]').scrollIntoViewIfNeeded();
  await shot("tratwa-panel");
  await page.locator('[data-key="raft"]').click();
  await expect(action).toContainText("Postaw tu");
  await expect(action).toContainText("Tratwa", { timeout: 45_000 });
  await page.waitForTimeout(1200);
  await shot("tratwa-miejsce");
  await action.click();
  await expect(page.locator("#log")).toContainText("Tratwa gotowa", { timeout: 60_000 });
  await carries(page, "plank", 0);
  await expect(action).toContainText("Zepchnij", { timeout: 45_000 });
  await page.waitForTimeout(800);
  await shot("tratwa");
  expect(errors).toEqual([]);
});

test("do tratwy dokłada się części jednym dotknięciem", async ({ page }, info) => {
  const errors = collectErrors(page), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` }), panel = page.locator("#panel"), log = page.locator("#log");
  const spot = createWalker(field, items).clearSpot(beach, { x: -1, z: 0 }, 2.3)!, needs = [moduleBills.sail.needs, moduleBills.rudder.needs, moduleBills.cabin.needs, ...Array.from({ length: 4 }, () => moduleBills.bigChest.needs)];
  const goods = new Map<ItemId, number>();
  for (const one of needs) for (const [id, count] of Object.entries(one) as [ItemId, number][]) goods.set(id, (goods.get(id) ?? 0) + count);
  await resume(page, { boats: [{ ...raftOf(), ...finished(baseRaft), ...spot, turn: -1.5 }], inventory: [...[...goods].map(([id, quantity]) => ({ id, quantity })), { id: "hammer", quantity: 1 }] });
  await shot("tratwa-wioslo");
  await page.locator("#boat-open").click();
  await expect(panel).toContainText("Dołóż do tratwy");
  // Ster zajmie miejsce wiosła, więc najpierw musi być żagiel.
  await expect(page.locator('[data-key="module-rudder"]')).toBeDisabled();
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('[data-key="module-sail"]').scrollIntoViewIfNeeded();
  await shot("tratwa-czesci");
  const add = async (kind: string, name: string) => {
    if (!(await panel.isVisible())) await page.locator("#boat-open").click();
    await page.locator(`[data-key="module-${kind}"]`).click();
    await expect(log).toContainText(`${name}: dołożone`, { timeout: 60_000 });
  };
  await add("sail", "Żagiel");
  await add("rudder", "Ster");
  await add("cabin", "Kabina");
  await add("bigChest", "Duża skrzynia");
  await page.locator("#boat-open").click();
  await expect(panel).toContainText("Duża skrzynia 1/4");
  await expect(page.locator('[data-key="module-cabin"]')).toHaveCount(0);
  await expect(panel).toContainText("Zapas na powrót");
  await shot("tratwa-gotowa-panel");
  await page.keyboard.press("Escape");
  await shot("tratwa-gotowa");
  expect(errors).toEqual([]);
});

test("plecak, skrzynia i przekładanie rzeczy", async ({ page }, info) => {
  const errors = collectErrors(page), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  await resume(page, { position: slipway, inventory: [{ id: "wood", quantity: 20 }, { id: "plank", quantity: 20 }, { id: "leaf", quantity: 16 }, { id: "twine", quantity: 20 }, { id: "coconut", quantity: 2 }, { id: "axe", quantity: 1 }, { id: "knife", quantity: 1 }, { id: "hammer", quantity: 1 }] });
  const room = page.locator("#bag-room"), action = page.locator("#action"), log = page.locator("#log"), panel = page.locator("#panel");
  await expect(room).toContainText("8/8");
  await book(page);
  await page.getByRole("button", { name: "Skrzynie i meble" }).click();
  await page.locator('#panel [data-key="backpack"]').click();
  await expect(room).toContainText("7/24", { timeout: 60_000 });
  if (!(await panel.isVisible())) await book(page);
  await page.locator('#panel [data-key="chest"]').click();
  await stepUntilFree(page);
  await page.locator("#action").click();
  await expect(log).toContainText("Gotowe: Skrzynia", { timeout: 60_000 });
  await expect(action).toContainText("Skrzynia 0/16");
  await page.waitForTimeout(800);
  await shot("skrzynia");
  await action.click();
  await expect(panel).toContainText("Plecak 7/24");
  // Dotknięcie przekłada stos, a przycisk wszystkie materiały.
  await page.getByRole("button", { name: "Schowaj: Kokos, sztuk: 2" }).click();
  await page.locator("[data-key=move-go]").click();
  await expect(panel).toContainText("Skrzynia 1/16");
  await page.getByRole("button", { name: "Schowaj materiały" }).click();
  await expect(panel).toContainText("Skrzynia 4/16");
  await expect(room).toContainText("3/24");
  await page.getByRole("button", { name: "Wyjmij: Kokos, sztuk: 2" }).click();
  await page.locator("[data-key=move-go]").click();
  await expect(panel).toContainText("Plecak 4/24");
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await shot("skrzynia-otwarta");
  // Materiały ze skrzyni obok liczą się przy wytwarzaniu.
  await page.locator("#tab-craft").click();
  await expect(page.locator('#panel [data-key="chest"]')).toBeEnabled();
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
  await expect(action).toContainText("Skrzynia 3/16");
  await expect(room).toContainText("4/24");
  expect(errors).toEqual([]);
});

/** Zdejmuje danie z ognia. Patrzy na nie sama strona, klatka po klatce, bo na wolnym komputerze test nie trafiłby w chwilę. */
const takeOff = (page: Page) => page.evaluate(() => new Promise<void>((done) => {
  const look = () => {
    if (document.body.dataset.stove === "good" || document.body.dataset.stove === "best") { document.querySelector<HTMLElement>("#action")!.click(); return done(); }
    requestAnimationFrame(look);
  };
  look();
}));
/** Trzyma klawisz i puszcza go w tej samej klatce, w której gracz zanurkuje. Na wolnym komputerze test puściłby go za późno i popłynął za daleko. */
const swimUnder = async (page: Page, code: string) => {
  await page.keyboard.down(code);
  await page.evaluate((code) => new Promise<void>((done) => {
    const look = () => { if (!document.body.dataset.dive) return void requestAnimationFrame(look); window.dispatchEvent(new KeyboardEvent("keyup", { code })); done(); };
    look();
  }), code);
  await page.keyboard.up(code);
};
/** Wraca pod przycisk z podanym napisem i tam się zatrzymuje. Co chwilę wybiera klawisz, który przybliża do celu, bo nurek mógł przepłynąć obok. */
const swimBack = (page: Page, goal: { x: number; z: number }, label: string) => page.evaluate(({ goal, label }) => new Promise<void>((done, fail) => {
  const action = document.querySelector<HTMLElement>("#action")!, keys = ["KeyS", "KeyA", "KeyW", "KeyD"], started = performance.now();
  const press = (type: string) => window.dispatchEvent(new KeyboardEvent(type, { code: keys[0] })), away = () => { const [x, z] = document.body.dataset.pos!.split(",").map(Number); return Math.hypot(x! - goal.x, z! - goal.z); };
  let since = started, before = away();
  // R wynosi na powierzchnię, bo z głębi nie da się wejść na tratwę, a widok może być pochylony.
  const rise = (type: string) => window.dispatchEvent(new KeyboardEvent(type, { code: "KeyR" }));
  rise("keydown");
  press("keydown");
  const look = () => {
    const now = performance.now();
    if (!action.hidden && action.textContent!.includes(label)) { press("keyup"); rise("keyup"); return done(); }
    if (now - started > 60_000) { press("keyup"); rise("keyup"); return fail(new Error(`Nie udało się wrócić, zostało ${away()} m`)); }
    if (now - since > 700) {
      if (away() > before - 0.2) { press("keyup"); keys.push(keys.shift()!); press("keydown"); }
      since = now;
      before = away();
    }
    requestAnimationFrame(look);
  };
  look();
}), { goal, label });
/** Spycha tratwę z plaży, aż zacznie pływać, i wypływa. */
const setSail = async (page: Page, shot?: () => Promise<unknown>, start?: Locator) => {
  const action = page.locator("#action"), body = page.locator("body");
  if (start) {
    await start.click();
    await expect(page.locator("#panel")).toBeHidden();
  } else {
    await expect(action).toContainText("Zepchnij", { timeout: 45_000 });
    await action.click();
  }
  await expect(body).toHaveAttribute("data-haul", "raft:0");
  await expect(action).toContainText("Puść");
  // Bez sił postać puszcza tratwę, więc czasem trzeba odpocząć i złapać ją znowu.
  await expect(async () => {
    if (await action.filter({ hasText: "Zepchnij" }).isVisible()) await action.click({ timeout: 1000 });
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(1200);
    await shot?.();
    shot = undefined;
    await page.keyboard.up("KeyW");
    await expect(action).toContainText("Wypłyń", { timeout: 300 });
  }).toPass({ timeout: 90_000, intervals: [100] });
  await action.click();
};
test("skrzyni się nie pcha, a łóżko można złapać, przesunąć i puścić", async ({ page }, info) => {
  const errors = collectErrors(page), haul = page.locator("#haul"), { x, z } = toLand(9), at = { x: slipway.x + x, z: slipway.z + z };
  // Po wczytaniu gracz patrzy pod kątem 200 stopni.
  const way = (200 * Math.PI) / 180 + Math.PI;
  await resume(page, { position: at, stores: [{ kind: "chest", zone: 0, x: at.x + Math.sin(way) * 1.3, z: at.z + Math.cos(way) * 1.3, turn: 0, items: [{ id: "wood", quantity: 3 }] }] });
  // Jeden duży przycisk, a pod tym samym kciukiem dwie ikony.
  await expect(page.locator("#action")).toContainText("Skrzynia 1/16");
  await expect(page.locator("#haul")).toBeHidden();
  await expect(page.locator("#box-push")).toHaveCount(0);
  for (const id of ["#action", "#box-carry"]) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `test-results/menu-skrzyni-${info.project.name}.png` });
  await resume(page, { position: at, stores: [{ kind: "bunk", zone: 0, x: at.x + Math.sin(way) * 1.5, z: at.z + Math.cos(way) * 1.5, turn: 0, items: [] }] });
  await expect.poll(async () => (await haul.boundingBox())?.height ?? 0, { timeout: 20_000 }).toBeGreaterThanOrEqual(44);
  await haul.click();
  await expect(page.locator("body")).toHaveAttribute("data-haul", "store:0");
  const from = await position(page), away = async () => { const to = await position(page); return Math.hypot(to[0] - from[0], to[1] - from[1]); };
  await expect(async () => {
    for (const key of ["KeyW", "KeyS", "KeyA"]) if ((await away()) < 1) { await page.keyboard.down(key); await page.waitForTimeout(1500); await page.keyboard.up(key); }
    expect(await away()).toBeGreaterThan(1);
  }).toPass({ timeout: 40_000 });
  await page.screenshot({ path: `test-results/pchanie-lozka-${info.project.name}.png` });
  // Łóżko jest dalej tuż przy graczu.
  await page.locator("#action").click();
  await expect(page.locator("body")).toHaveAttribute("data-haul", "");
  await expect(haul).toBeVisible();
  expect(errors).toEqual([]);
});
test("pełną skrzynię bierze się w ręce, niesie i stawia gdzie indziej", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), lift = page.locator("#box-carry"), { x, z } = toLand(9), at = { x: slipway.x + x, z: slipway.z + z }, way = (200 * Math.PI) / 180 + Math.PI;
  const placed = { x: at.x + Math.sin(way) * 1.3, z: at.z + Math.cos(way) * 1.3 };
  await resume(page, { position: at, hand: "axe", inventory: [{ id: "axe", quantity: 1 }], stores: [{ kind: "chest", zone: 0, ...placed, turn: 0, items: [{ id: "wood", quantity: 3 }] }] });
  await expect(lift).toBeVisible();
  // Przyciski rozwijają się z małych, więc mierzymy je dopiero, gdy urosną.
  await expect.poll(async () => (await lift.boundingBox())?.height ?? 0, { timeout: 20_000 }).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `test-results/przy-skrzyni-${info.project.name}.png` });
  await page.locator("#bag-open").click();
  // Siekiery nie trzeba chować: sama zostaje w plecaku.
  await page.locator('[data-key="lift"]').click();
  await expect(body).toHaveAttribute("data-arms", "0");
  await expect(page.locator("#action")).toContainText("Połóż");
  const from = await position(page), away = async () => { const to = await position(page); return Math.hypot(to[0] - from[0], to[1] - from[1]); };
  await expect(async () => {
    for (const key of ["KeyW", "KeyA", "KeyS"]) if ((await away()) < 2) { await page.keyboard.down(key); await page.waitForTimeout(1800); await page.keyboard.up(key); }
    expect(await away()).toBeGreaterThan(2);
  }).toPass({ timeout: 60_000 });
  await page.screenshot({ path: `test-results/niesienie-skrzyni-${info.project.name}.png` });
  // Okienko mówi, co jest w rękach, i też pozwala to odłożyć.
  await page.locator("#bag-open").click();
  await expect(page.locator(".grip")).toContainText("Skrzynia");
  await page.screenshot({ path: `test-results/skrzynia-w-rekach-${info.project.name}.png` });
  await page.locator('[data-key="set-down"]').click();
  await expect(body).toHaveAttribute("data-arms", "");
  await expect(page.locator("#action")).toContainText("Skrzynia 1/16");
  await expect.poll(async () => page.evaluate((key) => { const { stores, hand } = JSON.parse(localStorage.getItem(key)!).state as GameState; return { x: stores[0]!.x, items: stores[0]!.items, hand }; }, SAVE_KEY)).toMatchObject({ items: [{ id: "wood", quantity: 3 }], hand: null });
  expect(errors).toEqual([]);
});
test("rejs tratwą i przybicie do innej wyspy", async ({ page }, info) => {
  const errors = collectErrors(page);
  const shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  const spot = createWalker(field, items).clearSpot(beach, { x: -1, z: 0 }, 2)!;
  await resume(page, { boats: [raftOf("small", { ...spot, turn: -1.5 })] });
  await setSail(page, () => shot("pchanie-tratwy"));
  await expect(page.locator("body")).toHaveAttribute("data-sailing", "0", { timeout: 40_000 });
  await expect(page.locator("#fade")).not.toHaveClass("on");
  await expect(page.getByRole("heading", { name: "Otwarte morze" })).toBeVisible();
  await expect(page.locator("#notice")).toContainText("Kadłub 60/60");
  // Tuż po wypłynięciu można od razu wrócić.
  await expect(page.locator("#action")).toContainText("Przybij");
  const from = await position(page);
  await page.keyboard.down("KeyW");
  await expect.poll(async () => { const to = await position(page); return Math.hypot(to[0] - from[0], to[1] - from[1]); }, { timeout: 40_000 }).toBeGreaterThan(8);
  await shot("rejs");
  await page.keyboard.up("KeyW");
  // Po odświeżeniu strony gracz nadal jest na morzu.
  await page.goto("./?debug");
  await expect(page.locator("body")).toHaveAttribute("data-sailing", "0", { timeout: 45_000 });

  // Rejs jest długi, więc dalszą część zaczynamy tuż przy Żółwiej Plaży.
  const shore = launchPoint(ocean, { x: zoneCenter(16).x - 130, z: zoneCenter(16).z + 30 });
  await resume(page, { sailing: 0, position: shore, boats: [raftOf()] });
  await expect(page.locator("#action")).toContainText("Nieznany brzeg");
  await shot("przy-brzegu");
  await page.locator("#action").click();
  await expect(page.locator("body")).toHaveAttribute("data-zone", "16", { timeout: 40_000 });
  await expect(page.locator("#log")).toContainText("Nowa wyspa: Wyspa Żółwia");
  await expect(page.locator("#fade")).not.toHaveClass("on");
  await expect(page.locator("#minimap")).toBeHidden();
  // Łódź stoi obok i czeka.
  await expect(page.locator("#action")).toContainText(/Zepchnij|Podnieś/, { timeout: 45_000 });
  await page.waitForTimeout(1200);
  await shot("nowa-wyspa");
  expect(errors).toEqual([]);
});

test("zderzenie ze skałą i zatonięcie", async ({ page }) => {
  const errors = collectErrors(page);
  // Po wczytaniu łódź patrzy od lądu, więc stajemy między wyspą a skałą.
  const run = (rock: { x: number; z: number; radius: number }) => {
    const away = rock.radius + 14;
    return Array.from({ length: 48 }, (_, i) => ({ x: rock.x + Math.sin(i * 0.131) * away, z: rock.z + Math.cos(i * 0.131) * away })).find((p) => {
      const way = seaward(field, p), d = Math.hypot(rock.x - p.x, rock.z - p.z);
      return field.shoreAt(p.x, p.z) < -20 && (Math.sin(way) * (rock.x - p.x) + Math.cos(way) * (rock.z - p.z)) / d > 0.998;
    });
  };
  const start = ocean.items.filter((o) => o.radius > 0).map(run).find((p) => p !== undefined)!;
  await resume(page, { sailing: 0, position: start, boats: [raftOf("home", { hull: 5 })], inventory: [{ id: "resin", quantity: 4 }],
    // Głodnemu zdrowie samo nie wraca, więc po zatonięciu widać dokładnie tyle, ile zostało.
    hunger: 20 });
  await page.keyboard.down("KeyW");
  await expect(page.locator("#log")).toContainText("Uderzasz w skałę", { timeout: 40_000 });
  await page.keyboard.up("KeyW");
  await expect(page.locator("body")).toHaveAttribute("data-sailing", "", { timeout: 60_000 });
  await expect(page.locator("#fade")).not.toHaveClass("on", { timeout: 40_000 });
  await expect(page.locator("#health")).toContainText("75");
  await carries(page, "resin");
  await expect(page.locator("#minimap")).toBeHidden();
  const ashore = await position(page);
  await page.keyboard.down("KeyS");
  await page.waitForTimeout(2000);
  await page.keyboard.up("KeyS");
  const walked = await position(page);
  expect(Math.hypot(walked[0] - ashore[0], walked[1] - ashore[1])).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});

test("powrót do domu rozbudowaną tratwą i nowa gra", async ({ page }, info) => {
  const errors = collectErrors(page);
  const spot = createWalker(field, items).clearSpot(beach, { x: -1, z: 0 }, 2.3)!;
  await resume(page, { day: 9, boats: [raftOf("home", { food: 180, ...spot, turn: -1.5 })], inventory: [{ id: "cookedFish", quantity: 2 }] });
  await page.locator("#boat-open").click();
  await expect(page.getByRole("button", { name: "Wróć do domu" })).toBeDisabled();
  await expect(page.locator("#panel")).toContainText("Zapas na powrót 180/240");
  await page.getByRole("button", { name: "Zapakuj: Gotowana ryba" }).click();
  await page.screenshot({ path: `test-results/dom-panel-${info.project.name}.png` });
  await page.getByRole("button", { name: "Wróć do domu" }).click();
  await expect(page.locator("body")).toHaveClass(/cinematic/, { timeout: 10_000 });
  await expect(page.locator("#action")).toBeHidden();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `test-results/odplyniecie-${info.project.name}.png` });
  await expect(page.getByRole("heading", { name: "Udało się! Wracasz do domu" })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("#end")).toContainText("9. dniu");
  await expect(page.locator("#end")).toContainText("Odkryte wyspy: 1 z 9");
  await page.locator("#again").click();
  await expect(page.locator("#date")).toContainText("Dzień 1", { timeout: 45_000 });
  await expect(page.locator("#end")).toBeHidden();
  expect(errors).toEqual([]);
});

test("nowa gra z panelu zaczyna od dnia 1 i zostaje po odświeżeniu", async ({ page }) => {
  await resume(page, { day: 9 });
  await expect(page.locator("#date")).toContainText("Dzień 9");
  await page.locator("#bag-open").click();
  await page.getByRole("button", { name: "Menu: zapisz" }).click();
  await page.locator('#menu [data-key="new"]').click();
  await expect(page.locator('#menu [data-key="new"]')).toContainText("Na pewno");
  await page.locator('#menu [data-key="new"]').click();
  await expect(page.locator("#date")).toContainText("Dzień 1", { timeout: 45_000 });
  await page.reload();
  await expect(page.locator("#date")).toContainText("Dzień 1", { timeout: 45_000 });
});

test("jedzenie psuje się w nocy, a zebrane odrasta na mapie", async ({ page }) => {
  const errors = collectErrors(page);
  const grass = items.find((o) => o.kind === "fiberPlant")!;
  await resume(page, {
    position: { x: grass.x, z: grass.z + 1 }, minute: 352, gathered: { 0: [idInZone(grass.id)] }, regrowing: [{ zone: 0, id: idInZone(grass.id), day: 2 }],
    // Ryba ma już jedną noc za sobą, więc drugiej nie przetrwa.
    inventory: [{ id: "fish", quantity: 1, old: 1 }], buildings: (["shelter", "campfire"] as const).map((id, i) => ({ id, zone: 0, x: grass.x + 5, z: grass.z + i * 5, turn: 0 })),
  });
  // Świt przychodzi sam po kilku sekundach.
  await expect(page.locator("#log")).toContainText("Zepsuło się w nocy", { timeout: 60_000 });
  await carries(page, "fish", 0);
  // Trawa odrosła i da się ją zebrać.
  await expect(page.locator("#action")).toContainText("Włóknista trawa");
  await page.locator("#action").click();
  await expect(page.locator("#log")).toContainText("odrośnie za 4 dni");
  expect(errors).toEqual([]);
});

test("woda jest w butelce: jedna rzecz w plecaku, w ręce i na ziemi", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel");
  await resume(page, { thirst: 40, inventory: [{ id: "bottle", quantity: 2 }, { id: "water", quantity: 2 }, { id: "coconut", quantity: 2 }] });
  await page.locator("#bag-open").click();
  // Pełna i pusta butelka to dwa kafelki, a samej wody nie ma.
  await expect(page.locator("[data-key=pick-water]")).toHaveCount(0);
  await expect(page.locator("[data-key=pick-bottle]")).toHaveCount(1);
  await page.locator("[data-key=pick-bottle-wet]").click();
  await expect(panel).toContainText("W środku: woda 2 z 2");
  await page.screenshot({ path: `test-results/butelka-${info.project.name}.png` });
  await page.locator("[data-key=eat-water]").click();
  await expect(panel).toBeHidden();
  await expect(page.locator("#log")).toContainText(/woda/i, { timeout: 20_000 });
  await page.locator("#bag-open").click();
  await page.locator("[data-key=pick-bottle-wet]").click();
  await expect(panel).toContainText("W środku: woda 1 z 2");
  const toss = page.locator("[data-key=drop-bottle]");
  await toss.click();
  await toss.click();
  await expect(page.locator("#log")).toContainText("Leży obok ciebie: Butelka: woda");
  await carries(page, "water", 0);
  await page.locator("#panel-close").click();
  await expect(page.locator("#action")).toContainText("Butelka: woda");
  await page.screenshot({ path: `test-results/butelka-ziemia-${info.project.name}.png` });
  await page.locator("#action").click();
  await carries(page, "water", 1);
  await carries(page, "bottle", 2);
  expect(errors).toEqual([]);
});

test("rzeczy wyrzucone z plecaka leżą obok i da się je podnieść", async ({ page }) => {
  const errors = collectErrors(page);
  await resume(page, { inventory: [{ id: "stick", quantity: 7 }] });
  await page.locator("#bag-open").click();
  await page.locator("[data-key=pick-stick]").click();
  await page.getByRole("button", { name: "Wyrzuć" }).click();
  await page.locator("[data-key=toss-range]").fill((await page.locator("[data-key=toss-range]").getAttribute("max"))!);
  await page.locator("[data-key=toss-go]").click();
  await carries(page, "stick", 0);
  await page.locator("#panel-close").click();
  await expect(page.locator("#action")).toContainText("Podnieś");
  await expect(page.locator("#action")).toContainText("×7");
  await page.locator("#action").click();
  await carries(page, "stick", 7);
  expect(errors).toEqual([]);
});
test("po burzy na plaży leżą nowe patyki", async ({ page }, info) => {
  const errors = collectErrors(page), pile = findsOn(field, 0, items, { storms: 1, day: 4 }).find((o) => o.kind === "stickPile")!;
  await resume(page, { position: { x: pile.x, z: pile.z + 0.8 }, minute: 356, day: 3, weather: "storm", stormDay: 9, inventory: [], buildings: [{ id: "shelter", zone: 0, x: pile.x + 5, z: pile.z, turn: 0 }] });
  await page.screenshot({ path: `test-results/burza-${info.project.name}.png` });
  await expect(page.locator("#log")).toContainText("Burza minęła", { timeout: 40_000 });
  await expect(page.locator("#action")).toContainText("Patyki");
  await page.locator("#action").click();
  await expect(page.locator("#log")).toContainText("Patyk", { timeout: 20_000 });
  expect(errors).toEqual([]);
});

/** Adres, który stawia gracza kilka kroków przed drzwiami podziemi, twarzą do nich. */
const doorstepOf = (site: number, away: number) => {
  const door = doorwaysOf(field).find((o) => o.site === site)!, { zone } = sites[site]!, center = zoneCenter(zone);
  return { door, zone, url: `&heks=${zone}&x=${door.x + Math.sin(door.turn) * away - center.x}&z=${door.z + Math.cos(door.turn) * away - center.z}&kat=${(door.turn * 180) / Math.PI}&godzina=12&spokoj` };
};
test("do jaskini schodzi się pieszo i tak samo się wychodzi", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), { door, url } = doorstepOf(0, 6);
  const shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  await open(page, `${url}&mam=torch`);
  await expect(page.locator("#notice")).toContainText("Grota Rozbitków");
  await expect(page.locator("#action")).toBeHidden();
  await page.waitForTimeout(1200);
  await shot("wejscie");
  // Każdy krok to ta sama mapa: w chwili wejścia postać jest przy drzwiach, a nie gdzie indziej.
  const crossed = page.evaluate(({ x, z }) => new Promise<number>((done) => {
    const look = () => { if (document.body.dataset.site !== "0") return void requestAnimationFrame(look); const [a, b] = document.body.dataset.pos!.split(",").map(Number); done(Math.hypot(a! - x, b! - z)); };
    look();
  }), { x: door.x, z: door.z });
  await page.keyboard.down("KeyW");
  expect(await crossed).toBeLessThan(3);
  await expect(page.getByRole("heading", { name: "Grota Rozbitków" })).toBeVisible();
  await expect(page.locator("#fade")).not.toHaveClass("on");
  // Klawisz puszcza się w tej samej klatce. Na wolnym komputerze postać zaszłaby za daleko, skręciła przy ścianie i cofała się już nie w stronę schodów.
  await page.evaluate(({ x, z }) => new Promise<void>((done) => {
    const look = () => { const [a, b] = document.body.dataset.pos!.split(",").map(Number); if (Math.hypot(a! - x, b! - z) < 9) return void requestAnimationFrame(look); window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW" })); done(); };
    look();
  }), { x: door.x, z: door.z });
  await page.keyboard.up("KeyW");
  await expect(page.locator("#notice")).toContainText(/Światło: 1[34]\d min/, { timeout: 45_000 });
  await shot("jaskinia");
  await page.keyboard.down("KeyS");
  await expect(body).toHaveAttribute("data-site", "", { timeout: 60_000 });
  await page.keyboard.up("KeyS");
  await expect(page.getByRole("heading", { name: zones[0]!.name })).toBeVisible();
  await shot("po-wyjsciu");
  expect(errors).toEqual([]);
});

test("łupy w jaskini, a po odświeżeniu strony gracz jest w tym samym miejscu", async ({ page }) => {
  const errors = collectErrors(page), maze = interiorBelow(field, 0), rubble = furnish(maze).find((o) => o.kind === "stone")!;
  await resume(page, { site: 0, light: 30, offhand: "torch", position: { x: rubble.x, z: rubble.z }, inventory: [] });
  await expect(page.locator("#action")).toContainText("Kamień");
  await page.locator("#action").click();
  await carries(page, "stone", undefined, 45_000);
  await page.goto("./?debug");
  await expect(page.locator("body")).toHaveAttribute("data-site", "0", { timeout: 45_000 });
  await expect.poll(async () => { const at = await position(page); return Math.hypot(at[0] - rubble.x, at[1] - rubble.z); }).toBeLessThan(0.5);
  // Zapis sprzed wspólnej mapy miał miejsce liczone we wnętrzu.
  const own = furnish(maze.local).find((o) => o.id === rubble.id)!;
  await resume(page, { site: 0, light: 30, offhand: "torch", position: { x: own.x, z: own.z }, inventory: [] });
  await expect.poll(async () => { const at = await position(page); return Math.hypot(at[0] - rubble.x, at[1] - rubble.z); }).toBeLessThan(0.5);
  expect(errors).toEqual([]);
});

for (const [name, site] of [["świątynia", 1], ["bunkier", 3], ["fort", 4]] as const) {
  test(`${name}: pułapka i skarb w głębi`, async ({ page }, info) => {
    const errors = collectErrors(page);
    const maze = createInterior(7, site), things = furnish(maze), prize = things.find((o) => ["altar", "locker", "strongbox"].includes(o.kind))!, trap = things.find((o) => ["dartTrap", "mine", "brokenFloor"].includes(o.kind))!;
    const walker = createWalker(maze, things);
    const spot = Array.from({ length: 16 }, (_, i) => ({ x: prize.x + Math.sin(i / 2.5) * 1.6, z: prize.z + Math.cos(i / 2.5) * 1.6 })).find((p) => walker.nearest(p)?.id === prize.id && maze.margin(p) > 0.5 && !walker.hazardAt(p))!;
    await open(page, `&miejsce=${site}&x=${spot.x}&z=${spot.z}&kat=${(Math.atan2(spot.x - prize.x, spot.z - prize.z) * 180) / Math.PI}&spokoj`);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `test-results/skarb-${site}-${info.project.name}.png` });
    await page.locator("#action").click();
    await carries(page, { 1: "obsidian", 3: "gold", 4: "gold" }[site]!, undefined, 45_000);
    await open(page, `&miejsce=${site}&x=${trap.x}&z=${trap.z}`);
    await expect(page.locator("#health")).not.toContainText("100");
    expect(errors).toEqual([]);
  });
}

test("bunkier: windą na dolny poziom, a drabiną z powrotem", async ({ page }, info) => {
  // Na wolnej maszynie wspinaczka po drabinie trwa długo, bo gra liczy ją klatka po klatce.
  test.setTimeout(240_000);
  const errors = collectErrors(page), maze = createInterior(7, 3), { lift, hatch, generator } = maze.basement!, action = page.locator("#action");
  const shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  /** Miejsce z mapy we własnym układzie wnętrza: czy gracz jest na dolnym poziomie. */
  const placed = interiorBelow(field, 3), below = async () => { const [x, z] = await position(page); return placed.isLow({ x, z }); };
  // Bez nakręconego mechanizmu nic nie rusza.
  await open(page, `&miejsce=3&x=${lift.upper.x + 1}&z=${lift.upper.z}&kat=90&spokoj`);
  await expect(action).toContainText("Trzeba nakręcić");
  await action.click();
  await expect(page.locator("#log")).toContainText("Nakręć mechanizm korbą");
  await open(page, `&miejsce=3&x=${generator.x + 2.1}&z=${generator.z - 0.6}&kat=90&spokoj`);
  await expect(action).toContainText("Korba windy");
  await shot("korba");
  await action.click();
  await expect(page.locator("#log")).toContainText("Winda działa", { timeout: 60_000 });
  // Zjazd na dół.
  await open(page, `&miejsce=3&x=${lift.upper.x + 1}&z=${lift.upper.z}&kat=90&spokoj&prad`);
  await expect(action).toContainText("Jedź w dół");
  await shot("winda");
  expect(await below()).toBe(false);
  await action.click();
  await expect(action).toContainText("Jedź na górę", { timeout: 60_000 });
  expect(await below()).toBe(true);
  await shot("dolny-poziom");
  // Właz otwiera się od dołu, a potem drabina działa w obie strony.
  await open(page, `&miejsce=3&x=${hatch.lower.x - 1}&z=${hatch.lower.z}&kat=270&spokoj`);
  await expect(action).toContainText("Odrygluj");
  await action.click();
  await expect(action).toContainText("Wejdź", { timeout: 60_000 });
  await action.click();
  await expect(action).toContainText("Zejdź", { timeout: 60_000 });
  expect(await below()).toBe(false);
  expect(errors).toEqual([]);
});

test("woda w studni opada na oczach, a rynienkę układa jedno dotknięcie", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), here = beach, near = (x: number, z: number) => ({ zone: 0, x: here.x + x, z: here.z + z, turn: 0 });
  const buildings: GameState["buildings"] = [{ id: "dugWell", ...near(7, -2.4), water: 5 }, { id: "bed", ...near(0, -2.4), crop: { kind: "pumpkin", grown: 1, watered: false } }];
  await resume(page, { position: here, minute: 600, buildings, inventory: [{ id: "bamboo", quantity: 3 }] });
  await expect(action).toContainText("Rynienka");
  await expect(action).toContainText("3/3");
  await action.click();
  await expect(page.locator("#log")).toContainText("Rynienka gotowa", { timeout: 45_000 });
  await carries(page, "bamboo", 0);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/rynienka-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("lochy fortu: klucz otwiera bramę, a krata nie przepuszcza", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), maze = interiorBelow(field, 4), key = furnish(maze).find((o) => o.kind === "ironKey")!, gate = maze.gates.find(({ lock }) => lock === 0)!;
  // Dziki, które pilnują gniazda, są już pokonane.
  const hunted = { [insideKey(4)]: spawnInside(maze).filter((o) => o.kind === "wildBoar").map(({ id }) => ({ id, hurt: 999, day: 1 })) };
  const fort: Partial<GameState> = { zone: 12, site: 4, light: 90, hunted, offhand: "torch", inventory: [], minute: 600 }, walker = createWalker(maze, furnish(maze));
  const beside = Array.from({ length: 12 }, (_, i) => ({ x: key.x + Math.sin(i / 2) * 1.3, z: key.z + Math.cos(i / 2) * 1.3 })).find((p) => maze.margin(p) > 0.5 && walker.nearest(p)?.id === key.id)!;
  await resume(page, { ...fort, position: beside });
  await expect(action).toContainText("Gniazdo");
  await action.click();
  await expect(page.locator("#log")).toContainText("Poszukaj w tych lochach bramy", { timeout: 45_000 });
  await expect(page.locator("#notice")).toContainText("🗝️");
  // Ta sama brama najpierw bez klucza, a potem z kluczem.
  const x = Math.sin(gate.turn), z = Math.cos(gate.turn), side = maze.vaultAt({ x: gate.x + x, z: gate.z + z }) === null ? 1 : -1, front = { x: gate.x + x * side * 1.3, z: gate.z + z * side * 1.3 };
  // Przy bramie może leżeć list z fabuły, który gracz podniósłby najpierw.
  const letters = furnish(maze).filter((o) => Math.hypot(o.x - front.x, o.z - front.z) < 4 && o.id !== key.id).map(({ id }) => id);
  await resume(page, { ...fort, position: front, gathered: { [insideKey(4)]: letters } });
  await expect(action).toContainText("potrzebny");
  await action.click();
  await expect(page.locator("#log")).toContainText("Zamknięte");
  await resume(page, { ...fort, position: front, gathered: { [insideKey(4)]: [...letters, key.id, 9100] } });
  await expect(action).toContainText("żelaznym kluczem");
  await page.screenshot({ path: `test-results/brama-${info.project.name}.png` });
  await action.click();
  await expect(page.locator("#log")).toContainText("Otwarte", { timeout: 45_000 });
  await expect(action).toBeHidden();
  expect(errors).toEqual([]);
});

test("gniazdo w świątyni: wskazówka prowadzi do skarbu", async ({ page }, info) => {
  const errors = collectErrors(page), maze = createInterior(7, 1), things = furnish(maze), nest = things.find((o) => o.kind === "nest")!, walker = createWalker(maze, things);
  const spot = Array.from({ length: 16 }, (_, i) => ({ x: nest.x + Math.sin(i / 2.5) * 1.7, z: nest.z + Math.cos(i / 2.5) * 1.7 })).find((p) => walker.nearest(p)?.id === nest.id && maze.margin(p) > 0.5 && !walker.hazardAt(p))!;
  await open(page, `&miejsce=1&x=${spot.x}&z=${spot.z}&kat=${(Math.atan2(spot.x - nest.x, spot.z - nest.z) * 180) / Math.PI}&spokoj`);
  await expect(page.locator("#action")).toContainText("Gniazdo");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/gniazdo-${info.project.name}.png` });
  await page.locator("#action").click();
  await expect(page.locator("#notice")).toContainText(/skarb na .+, \d+ m/, { timeout: 60_000 });
  await page.screenshot({ path: `test-results/wskazowka-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

/** Miejsce obok rzeczy, z którego sięga do niej gracz. */
const beside = (ground: Parameters<typeof createWalker>[0], things: Parameters<typeof createWalker>[1], thing: { id: number; x: number; z: number }) => {
  const walker = createWalker(ground, things);
  return Array.from({ length: 24 }, (_, i) => ({ x: thing.x + Math.sin(i / 3.8) * 1.6, z: thing.z + Math.cos(i / 3.8) * 1.6 })).find((p) => walker.nearest(p)?.id === thing.id && ground.margin(p) > 0.5 && !walker.hazardAt(p))!;
};
const facing = (from: { x: number; z: number }, to: { x: number; z: number }) => (Math.atan2(from.x - to.x, from.z - to.z) * 180) / Math.PI;

test("fabuła: tablica trafia do dziennika jako nieznane znaki", async ({ page }, info) => {
  const errors = collectErrors(page), maze = createInterior(7, 1), things = furnish(maze), tablet = things.find((o) => o.kind === "tablet")!, spot = beside(maze, things, tablet);
  await open(page, `&miejsce=1&x=${spot.x}&z=${spot.z}&kat=${facing(spot, tablet)}&spokoj`);
  await expect(page.locator("#action")).toContainText("Kamienna tablica");
  await page.screenshot({ path: `test-results/tablica-${info.project.name}.png` });
  await page.locator("#action").click();
  await expect(page.locator("#log")).toContainText("Tablica o Sercu", { timeout: 60_000 });
  await page.locator("#bag-open").click();
  await page.locator('[data-key="journal"]').click();
  await expect(page.locator("#panel-body blockquote")).toHaveClass("signs");
  await expect(page.locator("#panel-body")).toContainText("Nieznane pismo");
  expect(errors).toEqual([]);
});

test("fabuła: Serce wraca do krateru, a dziennik da się przeczytać", async ({ page }, info) => {
  const errors = collectErrors(page), said = await recordLog(page), lava = field.fields[17]!.lava!, walker = createWalker(field, scatterField(field, 17));
  const rim = Array.from({ length: 48 }, (_, i) => ({ x: lava.x + Math.sin(i / 7.6) * 30, z: lava.z + Math.cos(i / 7.6) * 30 })).find((p) => !walker.nearest(p) && !walker.hazardAt(p) && walker.clearLine(p, { x: p.x + 0.5, z: p.z }))!;
  await resume(page, { zone: 17, position: rim, journal: ["tablet1", "letter1", "report2", "helenaBook", "friarBook"], heart: "carried", discovered: zones.map(() => true) });
  await page.locator("#bag-open").click();
  await page.locator('[data-key="journal"]').click();
  await expect(page.locator("#panel-body")).toContainText("Góra ma serce z kamienia");
  await expect(page.locator("#panel-body .signs, #panel-body .spanish")).toHaveCount(0);
  await page.screenshot({ path: `test-results/dziennik-${info.project.name}.png` });
  await page.locator("#panel-close").click();
  await expect(page.locator("#action")).toContainText("Oddaj Serce");
  await page.screenshot({ path: `test-results/krater-${info.project.name}.png` });
  await page.locator("#action").click();
  await expect.poll(said, { timeout: 60_000 }).toContain("Serce wpada w ogień");
  await expect(page.locator("#action")).toBeHidden();
  expect(errors).toEqual([]);
});

const raft = raftOf(), spots = ocean.wrecks;
/** Wiersz z oddechem jako liczba sekund. */
const breath = async (page: Page) => parseInt((await page.locator("#breath-text").textContent())!.replace(/\D*/, ""));
const depth = async (page: Page) => Number((await page.locator("body").getAttribute("data-dive"))!.split(",")[1]);

test("skok do wody z łodzi, oddech i powrót", async ({ page }, info) => {
  const errors = collectErrors(page), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  await resume(page, { sailing: 0, position: { x: spots[0]!.x + 9, z: spots[0]!.z }, boats: [raft] });
  await expect(page.locator("#action")).toContainText("Nurkuj");
  await expect(page.locator("#minimap .wreck path")).toHaveCount(wrecks.length);
  await page.waitForTimeout(1000);
  await shot("nad-wrakiem");
  await page.locator("#action").click();
  await expect(page.locator("body")).toHaveAttribute("data-dive", /^0,/, { timeout: 40_000 });
  await expect(page.locator("#fade")).not.toHaveClass("on");
  await expect(page.getByRole("heading", { name: "Żaglowiec „Syrena”" })).toBeVisible();
  await expect(page.locator("#action")).toContainText("Na tratwę");
  for (const id of ["#map-open", "#sleep", "#minimap"]) await expect(page.locator(id)).toBeHidden();
  await expect(page.locator("#debug")).toContainText("trójkątów", { timeout: 60_000 });
  const [triangles, calls] = (await page.locator("#debug").innerText()).match(/(\d+) trójkątów\n(\d+) draw/)!.slice(1).map(Number);
  expect(triangles).toBeLessThan(150_000);
  expect(calls).toBeLessThan(100);

  // Płynie się tam, gdzie patrzy gracz, więc nie ma strzałek w górę i w dół.
  await expect(page.getByRole("button", { name: "W dół" })).toHaveCount(0);
  const { width } = page.viewportSize()!;
  /** Przesuwa palcem widok: w dół ekranu patrzy w dół. */
  const swim = async (tilt: number, until: () => Promise<boolean>) => {
    await page.mouse.move(width * 0.7, 420);
    await page.mouse.down();
    await page.mouse.move(width * 0.7, 420 + tilt, { steps: 4 });
    await page.mouse.up();
    await page.keyboard.down("KeyW");
    await expect.poll(until, { timeout: 40_000 }).toBe(true);
    await page.keyboard.up("KeyW");
  };
  await swim(260, async () => (await depth(page)) < -3.2);
  const deepest = await depth(page);
  await expect.poll(() => breath(page), { timeout: 60_000 }).toBeLessThan(37);
  expect(Math.abs((await depth(page)) - deepest)).toBeLessThan(0.6);
  await expect(page.locator("#action")).toBeHidden();
  await shot("pod-woda");
  // Zapis pod wodą też działa.
  await page.goto("./?debug");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
  expect(Math.abs((await depth(page)) - deepest)).toBeLessThan(0.6);
  // Nurek sam wynurza głowę, a tratwa czeka na kotwicy.
  const body = page.locator("body");
  await swim(-330, async () => (await body.getAttribute("data-dive")) === "");
  await expect(body).toHaveAttribute("data-swimming", "true");
  await expect(page.locator("#breath")).toBeHidden();
  await shot("glowa-nad-woda");
  await swimBack(page, { x: spots[0]!.x + 9, z: spots[0]!.z }, "Na tratwę");
  await page.locator("#action").click();
  await expect(page.locator("body")).toHaveAttribute("data-dive", "", { timeout: 40_000 });
  await expect(page.getByRole("heading", { name: "Otwarte morze" })).toBeVisible();
  await expect(page.locator("#fade")).not.toHaveClass("on");
  await expect(page.locator("#action")).toContainText("Nurkuj");
  expect(errors).toEqual([]);
});

test("skarb w kajucie wraku i butla, gdy kończy się oddech", async ({ page }, info) => {
  const errors = collectErrors(page), chest = createSeabed(7, field, spots, ocean.items).pieceAt(0).items[0]!;
  await resume(page, {
    swimming: true, boats: [{ ...raft, ...spots[0]! }], position: { x: chest.x + 2, z: chest.z }, dive: { wreck: 0, y: chest.y + 1, breath: 6 },
    worn: { back: { id: "airTank", quantity: 1 }, face: { id: "snorkel", quantity: 1 }, feet: { id: "fins", quantity: 1 } }, inventory: [],
  });
  await expect(page.locator("#action")).toContainText("Skrzynia ze skarbem");
  await page.screenshot({ path: `test-results/skarb-${info.project.name}.png` });
  await page.locator("#action").click();
  await expect(page.locator("#log")).toContainText("Złote monety", { timeout: 60_000 });
  await carries(page, "gold");
  await expect(page.locator("#log")).toContainText("Oddychasz z butli", { timeout: 40_000 });
  await expect(page.locator("#breath-text")).toContainText("🧯");
  await expect(page.locator("#health")).toHaveText("❤️ 100");
  expect(errors).toEqual([]);
});

test("zmrok nie przerywa nurkowania", async ({ page }, info) => {
  await resume(page, { swimming: true, boats: [{ ...raft, ...spots[0]! }], position: { x: spots[0]!.x + 6, z: spots[0]!.z - 4 }, minute: 1198, dive: { wreck: 0, y: -1, breath: 40 } });
  await expect(page.locator("#log")).toContainText("Zapadła noc", { timeout: 60_000 });
  await expect(page.locator("body")).toHaveAttribute("data-dive", /^0,/);
  await page.screenshot({ path: `test-results/nurkowanie-noca-${info.project.name}.png` });
});

test("nocą łowcy z daleka tropią, otaczają i dopiero potem atakują", async ({ page }, info) => {
  const errors = collectErrors(page);
  const place = createWalker(field, jungleItems).arrival({ x: zoneCenter(1).x + 20, z: zoneCenter(1).z + 60 });
  // Łowca przyjdzie w ciągu kilku minut gry, czyli zaraz po wczytaniu.
  const rng = Array.from({ length: 20_000 }, (_, i) => i + 1).find((rng) => {
    let state: GameState = { ...newGame(7), zone: 1, minute: 1260, weather: "sunny", rng }, met = false;
    for (let i = 0; i < 6; i++) { const next = wait(state, 0.9); met ||= next.events.some(({ type }) => type === "stalked"); state = next.state; }
    return met;
  })!;
  await resume(page, { zone: 1, position: place, minute: 1260, rng, stamina: 5, inventory: [{ id: "spear", quantity: 1 }], hand: "spear" });
  await expect(page.locator("#log")).toContainText("coś cię tropi", { timeout: 100_000 });
  // Napis u góry mówi, kto tropi, i zostaje, dopóki łowcy są w pobliżu.
  await expect(page.locator("#prowl")).toContainText("cię:", { timeout: 20_000 });
  // Sterowanie zostaje przy graczu: jest cios, także bez sił.
  await expect(page.locator("body")).not.toHaveClass(/cinematic/);
  await expect(page.locator("#action")).toContainText(/Uderz|Mocny cios|Zaskocz/, { timeout: 150_000 });
  await page.screenshot({ path: `test-results/lowca-${info.project.name}.png` });
  await page.locator("#action").click();
  expect(errors).toEqual([]);
});

/** Chodzi w miejscu, aż wróg to usłyszy i podejdzie na odległość ciosu. */
const rouse = async (page: Page) => {
  // Krótkie naciśnięcie zmieściłoby się na wolnym komputerze między dwiema klatkami i nikt by nic nie usłyszał.
  await expect(async () => {
    // Wróg po ciosie odskakuje, więc liczy się też to, że już goni.
    const roused = async () => /Uderz|Mocny/.test((await page.locator("#action-verb").textContent())!) || /:(alert|chase|lunge|retreat|dead):/.test((await page.locator("body").getAttribute("data-beasts"))!);
    for (const key of ["KeyW", "KeyS"]) if (!(await roused())) { await page.keyboard.down(key); await page.waitForTimeout(700); await page.keyboard.up(key); }
    expect(await roused()).toBe(true);
  }).toPass({ timeout: 60_000, intervals: [100] });
};

test("skradanie i mocny cios", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), beasts = () => page.evaluate(() => document.body.dataset.beasts ?? "");
  await page.goto("?heks=1&x=95&z=128&kat=0&godzina=11&stwor=wildBoar&dalej=5&spokoj&mam=spear");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  const sneak = page.getByRole("button", { name: "Skradaj się" });
  expect((await sneak.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await sneak.click();
  await expect(sneak).toHaveAttribute("aria-pressed", "true");
  await expect(body).toHaveAttribute("data-sneaking", "true");
  await expect(page.locator("#notice")).toContainText("Dzik");
  await page.screenshot({ path: `test-results/skradanie-${info.project.name}.png` });
  // Skradającego się dzik może nie zauważyć, więc teraz gracz idzie zwyczajnie i głośno.
  await sneak.click();
  await expect(body).toHaveAttribute("data-sneaking", "false");
  await rouse(page);
  expect(await beasts()).toMatch(/wildBoar:/);
  // Świeży dzik tuż przed graczem. Przytrzymany przycisk to mocny cios. Gdy dzik ucieknie za daleko, walka zaczyna się od nowa.
  const fight = async () => {
    await page.goto("?heks=1&x=95&z=128&kat=0&godzina=11&stwor=wildBoar&dalej=1.6&spokoj&mam=spear");
    await expect(body).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
    await expect(page.locator("#action-verb")).toHaveText(/Zaskocz|Uderz/, { timeout: 30_000 });
    await page.evaluate(() => {
      const button = document.getElementById("action")!;
      const turn = () => {
        if (document.body.dataset.laid?.includes("boarCarcass")) return;
        button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        setTimeout(() => { button.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); setTimeout(turn, 400); }, 800);
      };
      turn();
    });
    await expect(async () => {
      for (const key of ["KeyW", "KeyS"]) { await page.keyboard.down(key); await page.waitForTimeout(200); await page.keyboard.up(key); }
      expect(await body.getAttribute("data-laid")).toContain("boarCarcass");
    }).toPass({ timeout: 45_000, intervals: [100] });
  };
  await expect(fight).toPass({ timeout: 150_000 });
  expect(errors).toEqual([]);
});

test("walka: ugryzienie przerywa pracę i oddaje sterowanie, a w walce przycisk służy tylko do bicia", async ({ page }, info) => {
  test.setTimeout(240_000);
  const errors = collectErrors(page), said = await recordLog(page), home = zoneCenter(1), walker = createWalker(field, jungleItems), verb = page.locator("#action-verb");
  const { tree, spot } = jungleItems.filter((o) => o.kind === "tree").map((tree) => ({ tree, spot: { x: tree.x, z: tree.z + tree.radius + 0.8 } })).find(({ tree, spot }) => { const at = walker.arrival(spot); return Math.hypot(at.x - spot.x, at.z - spot.z) < 0.05 && walker.nearest(spot)?.id === tree.id && walker.clearLine(spot, { x: spot.x + 8, z: spot.z }); })!;
  expect(tree).toBeDefined();
  // Rąbanie trwa 10 sekund, a dzik dobiega wcześniej. Gdy zauważy gracza jeszcze przed pracą, próbujemy od nowa.
  await expect(async () => {
    await page.goto(`?heks=1&x=${spot.x - home.x}&z=${spot.z - home.z}&kat=0&godzina=11&stwor=wildBoar&dalej=8&obok=90&spokoj&mam=axe`);
    await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
    await expect(verb).toHaveText("Rąb", { timeout: 3000 });
    await page.keyboard.press("KeyE");
    await expect.poll(said, { timeout: 25_000 }).toContain("Praca przerwana");
  }).toPass({ timeout: 150_000 });
  // Dawniej postać zostawała w tym miejscu na zawsze.
  await expect(verb).toHaveText(/Uderz|Mocny cios/, { timeout: 5000 });
  await page.screenshot({ path: `test-results/walka-zamiast-pracy-${info.project.name}.png` });
  const before = await position(page);
  await page.keyboard.down("KeyS");
  await expect.poll(async () => { const now = await position(page); return Math.hypot(now[0] - before[0], now[1] - before[1]); }, { timeout: 30_000 }).toBeGreaterThan(1.5);
  await page.keyboard.up("KeyS");
  expect(errors).toEqual([]);
});

/** Zarzuca tyle razy, ile trzeba: czasem nic nie bierze. */
async function fishUntil(page: Page, fish: Locator, reelIn: () => Promise<void>): Promise<void> {
  for (let i = 0; i < 6 && !/(^| )fish:/.test((await page.locator("body").getAttribute("data-bag")) ?? ""); i++) {
    await fish.click();
    await reelIn();
    await expect(page.locator("#angling")).toBeHidden({ timeout: 150_000 });
  }
}

test("łowienie wędką z brzegu i z tratwy", async ({ page }, info) => {
  // Branie jest losowe, a na komputerze bez karty graficznej gra rysuje kilka klatek na sekundę: trzy minuty to za mało.
  test.setTimeout(420_000);
  const errors = collectErrors(page), walker = createWalker(field, items), body = page.locator("body");
  // Mokry piasek, z którego sięga się wędką do wody.
  const spot = Array.from({ length: 200 * 200 }, (_, i) => ({ x: zoneCenter(0).x - 300 + (i % 200) * 3, z: zoneCenter(0).z - 300 + Math.floor(i / 200) * 3 })).find((p) => field.shoreAt(p.x, p.z) > 0.5 && field.shoreAt(p.x, p.z) < 3 && castSpot(field, "fishingRod", p, { x: 0, z: 1 }) && !walker.nearest(p) && walker.arrival(p).x === p.x)!;
  /** Gracz, który zacina w porę i puszcza przycisk, gdy ryba szarpie. */
  const reelIn = async () => {
    await expect.poll(() => page.evaluate(() => document.body.dataset.fishing)).toBeTruthy();
    await page.evaluate(() => {
      const button = document.getElementById("action")!, turn = () => {
        const phase = document.body.dataset.fishing;
        if (!phase) return;
        if (phase === "bite") button.click();
        const strained = parseFloat(document.getElementById("angling-field")!.style.width) > 60;
        if (phase === "reel" && !strained) button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        else window.dispatchEvent(new PointerEvent("pointerup"));
        requestAnimationFrame(turn);
      };
      turn();
    });
  };
  await resume(page, { position: spot, inventory: [{ id: "fishingRod", quantity: 1 }] });
  const fish = page.getByRole("button", { name: "Łów ryby" });
  // Z wędką w plecaku nie ma czym zarzucić: trzeba ją wziąć do ręki.
  await expect(fish).toBeHidden();
  await resume(page, { position: spot, hand: "fishingRod", inventory: [{ id: "fishingRod", quantity: 1 }] });
  await expect(fish).toBeVisible();
  expect((await fish.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await fish.click();
  await expect(page.locator("#angling")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/lowienie-${info.project.name}.png` });
  await page.getByRole("button", { name: "Przestań" }).click();
  await expect(page.locator("#angling")).toBeHidden();
  await fishUntil(page, fish, reelIn);
  await carries(page, "fish", 1, 90_000);
  await expect(page.locator("#angling")).toBeHidden();

  await resume(page, { sailing: 0, boats: [raftOf()], position: launchPoint(ocean, zoneCenter(0)), hand: "fishingRod", inventory: [{ id: "fishingRod", quantity: 1 }] });
  await fishUntil(page, fish, reelIn);
  await expect(body).toHaveAttribute("data-bag", /fish:/);
  expect(errors).toEqual([]);
});

test("wpław też można zanurkować i wypłynąć kawałek dalej", async ({ page }, info) => {
  // Tuż przy plaży jest za płytko, więc test zaczyna 40 m dalej.
  const errors = collectErrors(page), beach = launchPoint(ocean, zoneCenter(0)), out = seaward(ocean, beach), from = { x: beach.x + Math.sin(out) * 40, z: beach.z + Math.cos(out) * 40 }, action = page.locator("#action"), body = page.locator("body");
  await resume(page, { swimming: true, position: from, inventory: [{ id: "harpoon", quantity: 1 }] });
  await expect(page.locator("#notice")).toContainText(/Popatrz w dół i płyń.*Dno, ok\. \d+ m/);
  await expect(action).toBeHidden();
  // Harpun z plecaka wyjmuje przycisk celowania.
  await page.locator("#aim").click();
  await expect(body).toHaveAttribute("data-hand", "harpoon");
  await page.screenshot({ path: `test-results/harpun-wplaw-${info.project.name}.png` });
  // Gra mogła już sama przerwać celowanie, a wtedy drugie kliknięcie włączyłoby je od nowa.
  await expect(async () => {
    if (await page.locator("#aim").getAttribute("aria-pressed") === "true") await page.locator("#aim").click();
    await expect(page.locator("#aim")).toHaveAttribute("aria-pressed", "false", { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  const x = page.viewportSize()!.width * 0.7, look = async (tilt: number) => {
    await page.mouse.move(x, 420);
    await page.mouse.down();
    await page.mouse.move(x, 420 + tilt, { steps: 4 });
    await page.mouse.up();
  };
  // Bez przycisku: wystarczy popatrzeć w dół i popłynąć.
  await look(200);
  await swimUnder(page, "KeyW");
  await expect(body).toHaveAttribute("data-dive", /^\d{5},/);
  await expect(page.locator("#fade")).not.toHaveClass("on");
  await expect(page.getByRole("heading", { name: "Dno morza" })).toBeVisible();
  // Tuż pod powierzchnią nie ma żadnego przycisku: pływak wynurza się sam.
  await expect(action).toBeHidden();
  await expect(page.locator("#notice")).not.toContainText("tratwa");
  await expect(page.locator("#debug")).toContainText("trójkątów", { timeout: 60_000 });
  const [triangles, calls] = (await page.locator("#debug").innerText()).match(/(\d+) trójkątów\n(\d+) draw/)!.slice(1).map(Number);
  expect(triangles).toBeLessThan(150_000);
  expect(calls).toBeLessThan(100);
  await page.screenshot({ path: `test-results/dno-${info.project.name}.png` });
  // Popatrz w górę i płyń, a pływak sam się wynurzy.
  await look(-330);
  await page.keyboard.down("KeyW");
  await expect(body).toHaveAttribute("data-dive", "", { timeout: 40_000 });
  await page.keyboard.up("KeyW");
  await expect(body).toHaveAttribute("data-swimming", "true");
  await expect(page.locator("#notice")).toContainText("Brzeg na");
  expect(errors).toEqual([]);
});

test("rzutką łowi się z pomostu, a klatkę wyciąga się na linie", async ({ page }, info) => {
  await page.goto("?pomost=11&mam=castNet&godzina=11");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  const fish = page.getByRole("button", { name: "Łów ryby" }), action = page.locator("#action");
  await fish.click();
  await untilThrow(page);
  await page.evaluate(() => {
    const timer = setInterval(() => {
      const phase = document.body.dataset.fishing, mark = document.getElementById("angling-mark")!, field = document.getElementById("angling-field")!;
      const at = parseFloat(mark.style.left), from = parseFloat(field.style.left), wide = parseFloat(field.style.width);
      if (phase === "aim" && at > from + wide * 0.25 && at < from + wide * 0.75) document.getElementById("action")!.click();
      if (phase === "haul") dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE" }));
    }, 30);
    document.getElementById("angling-stop")!.addEventListener("click", () => clearInterval(timer));
  });
  await expect(page.locator("body")).toHaveAttribute("data-fishing", /haul|look/, { timeout: 60_000 });
  await page.screenshot({ path: `test-results/siec-${info.project.name}.png` });
  await expect(page.locator("#angling")).toBeHidden({ timeout: 90_000 });

  await page.goto("?pomost=6&klatka&godzina=11");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await expect(action).toContainText("Zabierz");
  await action.click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/klatka-${info.project.name}.png` });
  // Pusta klatka: przycisk się chowa albo proponuje coś innego.
  await expect.poll(async () => (await action.isHidden()) || !(await action.innerText()).includes("Zabierz"), { timeout: 30_000 }).toBe(true);
});

test("na wieżę wchodzi się po drabinie i strzela z niej z łuku", async ({ page }, info) => {
  // Na wolnej maszynie wspinaczka po drabinie trwa długo, bo gra liczy ją klatka po klatce.
  test.setTimeout(240_000);
  const errors = collectErrors(page), action = page.locator("#action"), body = page.locator("body");
  await page.goto("?heks=0&x=0&z=20&kat=0&godzina=11&spokoj&wieza&mam=bow&stwor=wildBoar&dalej=14");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await expect(action).toContainText("Na wieżę", { timeout: 60_000 });
  await action.click();
  await expect(action).toContainText("Na ziemię", { timeout: 60_000 });
  await page.locator("#aim").click();
  await expect(body).toHaveClass(/aiming/);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/wieza-${info.project.name}.png` });
  await page.locator("#aim").click();
  // Barierka: marsz przed siebie nie zrzuca z podestu.
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(1500);
  await page.keyboard.up("KeyW");
  await expect(action).toContainText("Na ziemię", { timeout: 60_000 });
  await action.click();
  await expect(action).toContainText("Na wieżę", { timeout: 60_000 });
  expect(errors).toEqual([]);
});

test("rany: opatrunek zatrzymuje krwawienie, a odtrutka jad", async ({ page }, info) => {
  const errors = collectErrors(page), ailments = page.locator("#ailments");
  // Miejsce przy aloesie wskazuje świat, więc test nie zależy od tego, gdzie akurat urósł.
  const land = createLand(7), things = scatterField(land, 0), near = createWalker(land, things), { x: cx, z: cz } = zoneCenter(0);
  const front = things.filter(({ kind }) => kind === "aloePlant").flatMap((o) => Array.from({ length: 12 }, (_, i) => ({ o, p: { x: o.x + Math.sin(i / 1.91) * 1.3, z: o.z + Math.cos(i / 1.91) * 1.3 } }))).find(({ o, p }) => near.nearest(p)?.id === o.id && near.arrival(p).x === p.x)!.p;
  await page.goto(`?heks=0&x=${front.x - cx}&z=${front.z - cz}&kat=-50&godzina=11&spokoj&rany`);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await expect(ailments).toContainText("Krwawisz");
  await expect(ailments).toContainText("Jad");
  await page.screenshot({ path: `test-results/rany-${info.project.name}.png` });
  await page.locator("#bag-open").click();
  await page.locator("[data-key=pick-bandage]").click();
  await page.locator("[data-key=eat-bandage]").click();
  await expect(ailments).not.toContainText("Krwawisz", { timeout: 20_000 });
  await page.locator("#bag-open").click();
  await page.locator("[data-key=pick-antidote]").click();
  await page.locator("[data-key=eat-antidote]").click();
  await expect(ailments).toBeHidden({ timeout: 20_000 });
  await page.locator("#action").click();
  await carries(page, "aloe", undefined, 20_000);
  expect(errors).toEqual([]);
});

test("pochodnię zapala się patykami, a potem można nią rzucić", async ({ page }, info) => {
  const errors = collectErrors(page), kindle = page.locator("#kindle");
  await page.goto("?heks=0&x=95&z=128&kat=0&godzina=22&spokoj&mam=torch&ciemno");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await expect(page.locator("#aim")).toBeHidden();
  await expect(kindle).toBeVisible();
  await kindle.click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/patyki-${info.project.name}.png` });
  await expect(page.locator("#aim")).toBeVisible({ timeout: 20_000 });
  await expect(kindle).toBeHidden();
  await carries(page, "torch", 5);
  await page.screenshot({ path: `test-results/pochodnia-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("ogień dogasa, dokłada się do niego drewna i obkłada go kamieniami", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), spot = { x: zoneCenter(0).x + 95, z: zoneCenter(0).z + 128 };
  const hearth = () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings[0]!, SAVE_KEY);
  await resume(page, { minute: 600, position: { x: spot.x, z: spot.z }, inventory: [{ id: "stick", quantity: 6 }, { id: "stone", quantity: 6 }, { id: "fish", quantity: 1 }], buildings: [{ id: "campfire", zone: 0, x: spot.x + 1.4, z: spot.z, turn: 0, fuel: 40 }] });
  // W oknie ognia widać, co się pali i na ile starczy, i wybiera się, ile dorzucić.
  await expect(action).toContainText("Użyj");
  await action.click();
  await expect(page.locator("#panel")).toContainText("Pali się. Drewna wystarczy na");
  await page.locator("#panel .strip").getByRole("button", { name: "Dołóż: Patyk" }).click();
  await expect(page.locator("#panel .pieces")).toContainText("Ile dorzucić do ognia?");
  await page.locator('#panel [data-key="log-range"]').fill("2");
  await page.screenshot({ path: `test-results/suwak-ogien-${info.project.name}.png` });
  await page.locator('#panel [data-key="log-go"]').click();
  await expect(page.locator('#panel [data-pile="stick"]')).toContainText("3");
  await expect.poll(async () => (await hearth()).fuel ?? 0).toBeGreaterThan(110);
  await page.screenshot({ path: `test-results/ogien-panel-${info.project.name}.png` });
  await page.keyboard.press("Escape");
  await book(page);
  await page.getByRole("button", { name: "Obóz" }).click();
  await page.getByRole("button", { name: "Zbuduj: Ognisko w kamieniach" }).click();
  await expect.poll(async () => (await hearth()).id, { timeout: 45_000 }).toBe("fireRing");
  expect((await hearth()).cold).toBeUndefined();
  expect(errors).toEqual([]);
});
test("ognisko: układa się je, a potem rozpala jednym dotknięciem", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), cold = () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings[0]?.cold ?? false, SAVE_KEY), spot = { x: zoneCenter(0).x + 95, z: zoneCenter(0).z + 128 };
  await resume(page, { minute: 600, position: { x: spot.x, z: spot.z }, inventory: [{ id: "stick", quantity: 4 }, { id: "shavings", quantity: 1 }], buildings: [{ id: "campfire", zone: 0, x: spot.x, z: spot.z - 1.2, turn: 0, cold: true }] });
  await expect(action).toContainText("Rozpal");
  expect(await cold()).toBe(true);
  await page.screenshot({ path: `test-results/ognisko-zimne-${info.project.name}.png` });
  await action.click();
  await expect.poll(cold, { timeout: 20_000 }).toBe(false);
  await expect(action).toContainText("Użyj");
  await page.screenshot({ path: `test-results/ognisko-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("agawa: igła i trochę włókna nożem, a dużo włókna na skrobaku z korbą", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel");
  await page.goto("?heks=0&x=0&z=20&kat=60&godzina=11&spokoj&skrobak");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  const make = async (id: string) => {
    if (!(await panel.isVisible())) await page.locator("#bag-open").click();
    await page.locator("#tab-craft").click();
    await panel.getByRole("button", { name: id === "needle" ? "Narzędzia" : "Materiały", exact: true }).click();
    await page.locator(`[data-key=${id}]`).click();
  };
  await make("needle");
  await carries(page, "needle", 1, 20_000);
  await make("agaveFiber");
  await carries(page, "fiber", 2, 20_000);
  // Skrobak to stanowisko, więc jego receptura jest w jego oknie, a nie w księdze.
  if (await panel.isVisible()) await page.locator("#panel-close").click();
  await expect(page.locator("#action")).toContainText("Skrobak", { timeout: 20_000 });
  await page.locator("#action").click();
  await page.locator("[data-key=crankedFiber]").click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/skrobak-${info.project.name}.png` });
  await carries(page, "fiber", 11, 20_000);
  await carries(page, "agave", 6);
  expect(errors).toEqual([]);
});

test("upolowane zwierzę oprawia się nożem albo niesie w rękach", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), body = page.locator("body");
  await page.goto("?heks=0&x=0&z=20&kat=0&godzina=11&spokoj&tusze");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  // Nóż jest w plecaku: pierwszy przycisk bierze go do ręki.
  await expect(action).toContainText("Weź do ręki");
  // Tuż po wczytaniu dotknięcie bywa zgubione, więc próbuje się do skutku.
  await expect(async () => {
    if ((await action.textContent())!.includes("Weź do ręki")) await action.click();
    await expect(action).toContainText("Oprawiaj", { timeout: 2000 });
  }).toPass({ timeout: 45_000 });
  await page.screenshot({ path: `test-results/tusze-${info.project.name}.png` });
  const laid = async () => (await body.getAttribute("data-laid"))!.match(/Carcass/g)?.length ?? 0, before = await laid();
  await action.click();
  await expect.poll(laid, { timeout: 60_000 }).toBe(before - 1);
  await page.locator("#split").click();
  await expect(action).toContainText("Połóż");
  await action.click();
  // Niosąc tuszę w obu rękach, nóż się schował.
  await expect(action).toContainText("Weź do ręki");
  expect(errors).toEqual([]);
});

test("po pomoście chodzi się nad wodą, a tratwa odbija od niego i cumuje z powrotem", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), built: GameState["buildings"] = [];
  for (let end: { x: number; z: number } = field.landing(zoneCenter(0)); built.length < 7;) {
    built.push({ id: "pier", zone: 0, ...pierSpot(field, built, end, [], !built.length)! });
    end = pierEnds(built)[0]!.at;
  }
  const plan = raft, berth = mooring(field, built, [], plan, built[5]!)!;
  await resume(page, { position: berth.ashore, buildings: built, boats: [{ ...plan, zone: 0, ...berth.place }] });
  await expect(page.locator("body")).toHaveAttribute("data-swimming", "false");
  await page.screenshot({ path: `test-results/pomost-${info.project.name}.png` });
  await expect(action).toContainText("Wypłyń");
  await action.click();
  await expect(page.getByRole("heading", { name: "Otwarte morze" })).toBeVisible();
  await expect(action).toContainText("Przycumuj");
  await action.click();
  await expect(page.getByRole("heading", { name: "Otwarte morze" })).toBeHidden({ timeout: 40_000 });
  await expect(page.locator("body")).toHaveAttribute("data-swimming", "false");
  const [x, z] = (await page.locator("body").getAttribute("data-pos"))!.split(",").map(Number);
  // Tratwa w tym czasie dryfuje, więc może zacumować przy sąsiednim odcinku.
  expect(Math.hypot(x! - berth.ashore.x, z! - berth.ashore.z)).toBeLessThan(PIER.span + 1);
  expect(errors).toEqual([]);
});

test("na telefonie pierwsze dotknięcie włącza pełny ekran, a mysz go nie rusza", async ({ page }, info) => {
  await resume(page, {});
  const full = () => page.evaluate(() => document.fullscreenElement !== null);
  await page.mouse.click(190, 400);
  expect(await full()).toBe(false);
  if (info.project.name !== "telefon") return;
  await page.touchscreen.tap(190, 400);
  await expect.poll(full).toBe(true);
  // Kto sam wyjdzie z pełnego ekranu, temu gra go nie narzuca.
  await page.evaluate(() => document.exitFullscreen());
  await expect.poll(full).toBe(false);
  await page.touchscreen.tap(190, 400);
  await page.waitForTimeout(500);
  expect(await full()).toBe(false);
});

test("wieża z dawnego zapisu: po drabinie wchodzi się na piętro", async ({ page }, info) => {
  // Na wolnej maszynie wspinaczka po drabinie trwa długo, bo gra liczy ją klatka po klatce.
  test.setTimeout(240_000);
  const errors = collectErrors(page), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  const walker = createWalker(field, items), tower = templates[3]!.plan;
  let place = { zone: 0, x: 0, z: 0, turn: 0 };
  search: for (let x = zoneCenter(0).x - 120; x < zoneCenter(0).x + 120; x += 4) for (let z = -120; z < 120; z += 4) {
    place = { zone: 0, x, z, turn: 0 };
    if (!walker.siteProblem(tower, place)) break search;
  }
  const houses = [{ place, plan: tower, built: piecesOf(tower).map(({ id }) => id) }];
  await resume(page, { position: { x: place.x, z: place.z - 0.8 }, minute: 600, weather: "sunny", houses, inventory: [{ id: "plank", quantity: 8 }, { id: "hammer", quantity: 1 }] });
  const action = page.locator("#action");
  await expect(action).toContainText("Wejdź", { timeout: 60_000 });
  await expect(action).toContainText("piętro 1");
  await page.waitForTimeout(800);
  await shot("drabina");
  await action.click();
  await expect(action).toContainText("Zejdź", { timeout: 60_000 });
  await page.waitForTimeout(800);
  await shot("wieza-pietro");
  await action.click();
  await expect(action).toContainText("Wejdź", { timeout: 60_000 });
  expect(errors).toEqual([]);
});

test("chatka: wybór, miejsce, gotowa od razu i bezpieczna noc", async ({ page }, info) => {
  const errors = collectErrors(page), walker = createWalker(field, items), plan = hutPlan("bamboo");
  // Pusty, równy plac, na którym dom zmieści się przed graczem niezależnie od szczegółów ustawienia.
  // Po wczytaniu kamera patrzy pod kątem 200 stopni. Obok gracza nie może nic leżeć, bo przycisk zaproponuje najpierw to.
  const yaw = (200 * Math.PI) / 180, before = (p: { x: number; z: number }) => ({ x: p.x + Math.sin(yaw) * 5.5, z: p.z + Math.cos(yaw) * 5.5 });
  let spot = { x: 0, z: 0 };
  search: for (let x = zoneCenter(0).x - 120; x < zoneCenter(0).x + 120; x += 4) for (let z = -120; z < 120; z += 4) {
    if ([-3, 0, 3].every((dx) => [-3, 0, 3].every((dz) => walker.siteProblem(plan, { x: x + dx, z: z + dz, turn: 0 }) === null)) && !walker.nearest(before({ x, z }))) { spot = { x, z }; break search; }
  }
  const position = before(spot);
  await resume(page, { position, minute: 1080, weather: "sunny", buildings: [{ id: "workshop", zone: 0, x: position.x + 40, z: position.z + 40, turn: 0 }], inventory: [...Object.entries(hutBills.bamboo.needs).map(([id, quantity]) => ({ id: id as ItemId, quantity: quantity! })), { id: "hammer", quantity: 1 }] });
  await book(page);
  await page.getByRole("button", { name: "Obóz" }).click();
  await page.locator('[data-key="hut-bamboo"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/chatka-panel-${info.project.name}.png` });
  await page.locator('[data-key="hut-bamboo"]').click();
  const action = page.locator("#action");
  await expect(action).toContainText("Duża chata", { timeout: 60_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/miejsce-na-dom-${info.project.name}.png` });
  await action.click();
  await expect(page.locator("#log")).toContainText("Duża chata gotowa", { timeout: 60_000 });
  await carries(page, "bamboo", 0);
  await expect(action).toBeHidden();
  await page.screenshot({ path: `test-results/dom-${info.project.name}.png` });
  // Drzwi są na wprost gracza.
  await page.keyboard.down("KeyW");
  await expect.poll(() => page.evaluate(() => document.body.dataset.indoors), { timeout: 60_000 }).toBe("true");
  await page.waitForTimeout(400);
  await page.keyboard.up("KeyW");
  await page.screenshot({ path: `test-results/w-domu-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("w plecaku wybiera się broń albo pochodnię do użycia", async ({ page }, info) => {
  const errors = collectErrors(page);
  await resume(page, { inventory: [{ id: "spear", quantity: 1 }, { id: "torch", quantity: 2 }, { id: "shellBlade", quantity: 2 }, { id: "coconut", quantity: 3 }, { id: "stone", quantity: 5 }] });
  await page.locator("#bag-open").click();
  // Rzeczy są na samej górze, a ostrze z muszli też da się wziąć do ręki.
  await expect(page.locator('[data-key="pick-stone"]')).toBeInViewport({ ratio: 1 });
  const take = async (id: string) => { await page.locator(`[data-key="pick-${id}"]`).click(); await page.locator(`[data-key="grip-${id}"]`).click(); };
  await take("shellBlade");
  await expect(page.locator("body")).toHaveAttribute("data-hand", "shellBlade");
  await page.screenshot({ path: `test-results/plecak-${info.project.name}.png` });
  await take("spear");
  await expect(page.locator("body")).toHaveAttribute("data-hand", "spear");
  await page.locator('[data-key="held-spear"]').click();
  await expect(page.locator("#panel-body")).toContainText("słabiej o 50%");
  await page.screenshot({ path: `test-results/reka-${info.project.name}.png` });
  // Karta leży na kafelkach pod rzeczą, więc przed następną trzeba ją zamknąć.
  await page.locator('#panel [data-key="unpick"]').click();
  // Pochodnia świeci, a włócznia jest dalej w użyciu.
  await take("torch");
  await expect(page.locator("body")).toHaveAttribute("data-offhand", "torch");
  // Rzecz z ręki nie leży w plecaku, ma za to swój wiersz u góry.
  await expect(page.locator('[data-key="pick-spear"]')).toHaveCount(0);
  await expect(page.locator("body")).toHaveAttribute("data-hand", "spear");
  for (const box of await page.locator(".picks button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(box).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.locator('[data-key="held-spear"]').click();
  await page.locator('[data-key="stow-spear"]').click();
  await expect(page.locator("body")).toHaveAttribute("data-hand", "");
  await expect(page.locator('[data-key="pick-spear"]')).toHaveCount(1);
  await page.locator("#panel-close").click();
  await expect(page.locator("body")).toHaveAttribute("data-offhand", "torch");
  expect(errors).toEqual([]);
});

test("z plaży można wejść do morza i popłynąć", async ({ page }, info) => {
  const errors = collectErrors(page);
  await page.goto("?heks=0&x=-196&z=0&kat=90");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await expect(page.locator("body")).toHaveAttribute("data-swimming", "false");
  await page.keyboard.down("KeyW");
  await expect(page.locator("body")).toHaveAttribute("data-swimming", "true", { timeout: 40_000 });
  await expect(page.locator("#notice")).toContainText("Brzeg na", { timeout: 10_000 });
  await page.keyboard.up("KeyW");
  await page.screenshot({ path: `test-results/wplaw-${info.project.name}.png` });
  await page.keyboard.down("KeyS");
  await expect(page.locator("body")).toHaveAttribute("data-swimming", "false", { timeout: 40_000 });
  await page.keyboard.up("KeyS");
  expect(errors).toEqual([]);
});

test("wielka świątynia: wejście po schodach na szczyt i zejście do podziemi", async ({ page }, info) => {
  const errors = collectErrors(page), ruin = createLand(7).ruins.find((one) => one.kind === "temple")!, zone = sites[ruin.site]!.zone, center = zoneCenter(zone), foot = ruin.toWorld(0, 17);
  await page.goto(`?seed=7&heks=${zone}&x=${foot.x - center.x}&z=${foot.z - center.z}&kat=${(ruin.turn * 180) / Math.PI}`);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `test-results/swiatynia-${info.project.name}.png` });
  await page.keyboard.down("KeyW");
  // Z ziemi na szczyt i od razu przez drzwi w dół, bez puszczania klawisza.
  await expect(page.locator("body")).toHaveAttribute("data-site", String(ruin.site), { timeout: 60_000 });
  await expect(page.locator("#notice")).toContainText("do wyjścia 25 m", { timeout: 60_000 });
  await page.keyboard.up("KeyW");
  await page.screenshot({ path: `test-results/swiatynia-schody-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("zalany tunel: pod skałą ubywa powietrza, woda gasi pochodnię, a można zawrócić", async ({ page }, info) => {
  const errors = collectErrors(page), interior = createInterior(7, 2), { mouth } = interior.tunnel!;
  await open(page, `&miejsce=2&x=${mouth.x}&z=${mouth.z - 1}&kat=0`);
  await expect(page.locator("#notice")).toContainText("33 m pod wodą");
  await expect(page.locator("#breath")).toBeHidden();
  await page.keyboard.down("KeyW");
  // Napis znika po trzech sekundach, więc sprawdzamy go od razu.
  await expect(page.locator("#log")).toContainText("Woda zgasiła pochodnię", { timeout: 60_000 });
  await expect(page.locator("#breath")).toBeVisible();
  const breath = async () => parseInt((await page.locator("#breath-text").innerText()).replace(/\D+/, ""));
  await expect.poll(breath, { timeout: 60_000 }).toBeLessThan(39);
  await expect(page.locator("#notice")).toContainText("Nad tobą jest skała");
  await page.keyboard.up("KeyW");
  await page.screenshot({ path: `test-results/tunel-${info.project.name}.png` });
  await page.keyboard.down("KeyS");
  await expect(page.locator("body")).toHaveAttribute("data-swimming", "false", { timeout: 60_000 });
  await page.keyboard.up("KeyS");
  await expect(page.locator("#breath")).toBeHidden();
  // W komorze po drugiej stronie znowu jest sucho.
  await open(page, `&miejsce=2&x=${interior.tunnel!.chamber.x}&z=${interior.tunnel!.chamber.z}`);
  await expect(page.locator("#notice")).toContainText("do wyjścia");
  await expect(page.locator("#breath")).toBeHidden();
  expect(errors).toEqual([]);
});

/** Zapamiętuje wszystkie napisy od startu strony, bo każdy znika po trzech sekundach, a na wolnym komputerze test mógłby go przegapić. Wołaj przed otwarciem gry. */
const recordLog = async (page: Page) => {
  await page.addInitScript(() => {
    const said: string[] = [];
    Object.assign(window, { said });
    document.addEventListener("DOMContentLoaded", () => { const log = document.querySelector("#log")!; new MutationObserver(() => said.push(log.textContent ?? "")).observe(log, { childList: true, subtree: true, characterData: true }); });
  });
  return () => page.evaluate(() => (window as unknown as { said: string[] }).said.join("\n"));
};

test("wrak na lądzie widać z daleka, a łupy obok niego da się zabrać", async ({ page }, info) => {
  const errors = collectErrors(page), land = createLand(7), things = scatterField(land, 5), ship = things.find((o) => o.kind === "ship")!, near = createWalker(land, things);
  // Miejsce, z którego skrzynia jest najbliżej, a nie złom obok.
  const [box, front] = things.filter((o) => o.kind === "shipBox").flatMap((o) => Array.from({ length: 24 }, (_, i) => [o, { x: o.x + Math.sin(i / 3.82) * 1.7, z: o.z + Math.cos(i / 3.82) * 1.7 }] as const)).find(([o, p]) => near.nearest(p)?.id === o.id && near.arrival(p).x === p.x)!;
  const { x: cx, z: cz } = zoneCenter(5);
  const said = await recordLog(page);
  await open(page, `&heks=5&x=${front.x - cx}&z=${front.z - cz}&godzina=11&kat=${(Math.atan2(front.x - ship.x, front.z - ship.z) * 180) / Math.PI}`);
  await expect.poll(said, { timeout: 40_000 }).toContain("coś leży: wrak kutra");
  await expect(page.locator("#action")).toContainText("Skrzynia ładunkowa");
  await page.screenshot({ path: `test-results/wrak-${info.project.name}.png` });
  const bag = await page.locator("body").getAttribute("data-bag");
  // Także skrzynię, której nikt jeszcze nie otwierał, da się od razu przenieść.
  await expect(page.locator("#box-carry")).toBeVisible();
  await page.locator("#action").click();
  // Otwiera się okno skrzyni, a gracz sam wybiera, co z niej wziąć.
  await expect(page.locator("#panel-body")).toContainText("Skrzynia ładunkowa", { timeout: 45_000 });
  await expect(page.locator("body")).toHaveAttribute("data-bag", bag!);
  await page.screenshot({ path: `test-results/otwarta-skrzynia-${info.project.name}.png` });
  await page.locator('#panel-body [data-key^="out-"]').first().click();
  if (await page.locator('[data-key="move-go"]').isVisible()) await page.locator('[data-key="move-go"]').click();
  await expect(page.locator("body")).not.toHaveAttribute("data-bag", bag!);
  await page.locator("#panel-close").click();
  // Skrzynia zostaje: da się ją wziąć w ręce i odnieść.
  await expect(page.locator("body")).toHaveAttribute("data-lids", "1");
  await page.locator("#box-carry").click();
  await expect(page.locator("body")).toHaveAttribute("data-arms", /.+/);
  await page.screenshot({ path: `test-results/znaleziona-skrzynia-${info.project.name}.png` });
  expect(box.radius).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("pierwsze narzędzie powstaje z tego, co leży na ziemi", async ({ page }, info) => {
  test.setTimeout(420_000);
  const errors = collectErrors(page), walker = createWalker(field, items), log = page.locator("#log"), action = page.locator("#action"), panel = page.locator("#panel");
  const spot = (o: { x: number; z: number }) => ({ x: o.x, z: o.z + 1.4 });
  const plant = items.find((o) => o.kind === "fiberPlant" && walker.nearest(spot(o))?.id === o.id)!, tree = items.find((o) => o.kind === "tree" && walker.nearest({ x: o.x, z: o.z + 1.9 })?.id === o.id)!;
  await resume(page, { position: spot(plant), inventory: [{ id: "stick", quantity: 3 }, { id: "stone", quantity: 2 }] });
  await expect(action).toContainText("Włóknista trawa");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/trawa-${info.project.name}.png` });
  await book(page);
  // Zamiast nazwy półproduktu gra mówi, co nazbierać.
  await expect(panel).toContainText("Nazbieraj: 🌾 włókno 3.");
  await page.getByRole("button", { name: "Zamknij" }).click();
  await action.click();
  await expect(log).toContainText("Włókno +", { timeout: 45_000 });
  await book(page);
  await expect(page.locator('#panel [data-recipe="knife"]')).toContainText("Kamień 2");
  await page.screenshot({ path: `test-results/noz-${info.project.name}.png` });
  await page.getByRole("button", { name: "Zrób: Nóż" }).click();
  await expect(log).toContainText("Gotowe: Nóż", { timeout: 45_000 });
  // Bez siekiery w plecaku przycisk nie widzi drzewa.
  await resume(page, { position: { x: tree.x, z: tree.z + 1.9 }, inventory: [{ id: "wood", quantity: 6 }, { id: "fiber", quantity: 7 }] });
  await page.waitForTimeout(1000);
  await expect(action).not.toContainText(/Rąb|siekiera/);
  // Siekierę z plecaka trzeba najpierw wziąć do ręki.
  await resume(page, { position: { x: tree.x, z: tree.z + 1.9 }, inventory: [{ id: "axe", quantity: 1 }] });
  await expect(action).toContainText("Weź do ręki");
  await action.click();
  await expect(action).toContainText("Rąb");
  await resume(page, { position: { x: tree.x, z: tree.z + 1.9 }, hand: "axe", inventory: [{ id: "wood", quantity: 6 }, { id: "fiber", quantity: 7 }, { id: "axe", quantity: 1, wear: 55 }] });
  await book(page);
  await page.getByRole("button", { name: "Materiały" }).click();
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: `test-results/materialy-${info.project.name}.png` });
  // Sześć razy po 8 punktów zużywa siekierę do końca, ale deski i tak powstają.
  await page.getByRole("button", { name: "Zrób 6 razy: Deska" }).click();
  // Sześć desek to sporo pracy, a bez karty graficznej gra rysuje kilka klatek na sekundę.
  await expect(log).toContainText("Deska × 12", { timeout: 150_000 });
  await expect(log).toContainText("Zużyte do końca: siekiera");
  await carries(page, "plank", 12);
  expect(errors).toEqual([]);
});

test("pień nosi się w obu rękach i rąbie na patyki, a kamienie z głazu leżą osobno", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), action = page.locator("#action"), walker = createWalker(field, items);
  await resume(page, { inventory: [{ id: "axe", quantity: 1 }], dropped: [{ itemId: "trunk", site: null, x: beach.x + 0.8, y: field.heightAt(beach.x + 0.8, beach.z), z: beach.z, quantity: 1, turn: 0.4 }] });
  await expect(action).toContainText("Podnieś");
  await expect(action).toContainText("Pień");
  await action.click();
  await expect(body).toHaveAttribute("data-carrying", "trunk");
  await expect(action).toContainText("Połóż");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/pien-${info.project.name}.png` });
  await action.click();
  await expect(body).toHaveAttribute("data-carrying", "");
  await expect(body).toHaveAttribute("data-laid", /trunk:1/);
  const split = page.locator("#split");
  expect((await split.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await split.click();
  await page.getByRole("button", { name: "Zrób: Patyki z pnia" }).click();
  await carries(page, "stick", 8, 45_000);
  await expect(body).toHaveAttribute("data-laid", "");

  const rock = items.find((o) => o.kind === "boulder" && walker.nearest({ x: o.x, z: o.z + o.radius + 0.9 })?.id === o.id)!;
  await resume(page, { position: { x: rock.x, z: rock.z + rock.radius + 0.9 }, hand: "pickaxe", inventory: [{ id: "pickaxe", quantity: 1 }] });
  await action.click();
  await expect.poll(() => body.getAttribute("data-laid"), { timeout: 60_000 }).toMatch(/^(stone:1 ?){8,}$/);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `test-results/glaz-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("rzucony kamień strąca dojrzały kokos", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), walker = createWalker(field, items);
  // Dzień i palma, na której wisi brązowy kokos, a wokół jest wolne miejsce.
  const found = Array.from({ length: 12 }, (_, i) => i + 2).flatMap((day) => hangingOn(field, 0, items, day).filter(({ ripe }) => ripe).flatMap(({ palm }) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ day, palm, at: { x: crownOf(palm).x + Math.sin(k * 0.785) * 5, z: crownOf(palm).z + Math.cos(k * 0.785) * 5 } }))))
    .find(({ at }) => walker.clearSpot(at, { x: 0, z: -1 }, 1.5) && !walker.nearest(at) && field.heightAt(at.x, at.z) > 0.8)!;
  await resume(page, { day: found.day, stormDay: 60, minute: 11 * 60, position: found.at, hand: "stone", inventory: [{ id: "stone", quantity: 9 }] });
  await page.locator("#aim").click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/kokosy-${info.project.name}.png` });
  await expect(page.locator("#notice")).toContainText("kokos");
  await expect(async () => {
    await release(page);
    await expect(body).toHaveAttribute("data-laid", /coconut:1/, { timeout: 4000 });
  }).toPass({ timeout: 70_000, intervals: [100] });
  await page.screenshot({ path: `test-results/kokos-spadl-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("bambus ścina się nożem", async ({ page }, info) => {
  const walker = createWalker(field, items), spot = (o: { x: number; z: number }) => ({ x: o.x, z: o.z + 2 }), clump = items.find((o) => o.kind === "bambooClump" && walker.nearest(spot(o))?.id === o.id)!;
  const action = page.locator("#action"), log = page.locator("#log");
  await resume(page, { position: spot(clump), inventory: [] });
  await expect(action).toContainText("potrzebny nóż");
  await action.click();
  await expect(log).toContainText("Potrzebny jest nóż");
  await page.screenshot({ path: `test-results/bambus-${info.project.name}.png` });
  await resume(page, { position: spot(clump), inventory: [{ id: "knife", quantity: 1 }] });
  await expect(action).toContainText("Weź do ręki");
  await action.click();
  await expect(action).not.toContainText("Weź do ręki");
  await action.click();
  await carries(page, "bamboo", undefined, 45_000);
});

test("przy krośnie i stole krawieckim powstaje płótno żaglowe", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel"), log = page.locator("#log");
  const inventory: GameState["inventory"] = [{ id: "plank", quantity: 12 }, { id: "stick", quantity: 4 }, { id: "twine", quantity: 12 }, { id: "bamboo", quantity: 6 }, { id: "fiber", quantity: 20 }, { id: "twine", quantity: 2 }, { id: "needle", quantity: 1 }, { id: "knife", quantity: 1 }, { id: "hammer", quantity: 1 }];
  await resume(page, { position: slipway, inventory, buildings: [{ id: "tailor", zone: 0, x: slipway.x, z: slipway.z + 2, turn: 0 }] });
  const open = async (group: string) => { if (!(await panel.isVisible())) await book(page); await page.getByRole("button", { name: group }).click(); };
  // Bez krosna obok gra mówi, gdzie zrobić płótno.
  await open("Materiały");
  await expect(panel).toContainText("Najpierw zrób: ⬜ płótno 3 (🧶 krosno).");
  await open("Warsztaty");
  await page.locator('#panel [data-key="loom"]').click();
  await stepUntilFree(page);
  await page.locator("#action").click();
  await expect(log).toContainText("Gotowe: Krosno", { timeout: 45_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/krosno-${info.project.name}.png` });
  await open("Materiały");
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  // Stół i krosno stoją obok, więc żagiel szyje się prosto z księgi.
  await page.locator('#panel [data-key="sailcloth"]').click();
  await carries(page, "sailcloth", 1, 60_000);
  expect(errors).toEqual([]);
});

test("deszczówka ze zbieracza i gulasz w kuchni", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action");
  const inventory: GameState["inventory"] = [{ id: "fish", quantity: 1 }, { id: "coconut", quantity: 1 }, { id: "bucket", quantity: 1 }, { id: "knife", quantity: 1 }, { id: "pot", quantity: 1 }];
  await resume(page, { position: slipway, inventory, hand: "bucket", buildings: [{ id: "collector", zone: 0, x: slipway.x + 2, z: slipway.z, turn: 0, water: 3 }, { id: "kitchen", zone: 0, x: slipway.x - 2, z: slipway.z, turn: 0 }] });
  await expect(action).toContainText("Nabierz");
  await expect(action).toContainText("Deszczówka 3/6");
  await action.click();
  await carries(page, "water", 3, 20_000);
  // Pusty zbieracz nie zasłania innych czynności.
  await expect(action).toContainText("Użyj");
  await action.click();
  // Jeden przycisk stawia garnek, wrzuca składniki i gotuje. Czeka się przy otwartym oknie.
  await expect(page.locator('#panel [data-key="stew"]')).toHaveText("Ugotuj");
  await page.screenshot({ path: `test-results/kuchnia-${info.project.name}.png` });
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('#panel [data-key="stew"]').click();
  await expect(page.locator("#panel .simmer")).toBeVisible();
  await page.screenshot({ path: `test-results/kuchnia-gotuje-${info.project.name}.png` });
  await page.locator('#panel [data-key="pot-serve"]').click({ timeout: 90_000 });
  await carries(page, "stew", 2, 45_000);
  expect(errors).toEqual([]);
});

test("beczka: pełne wiadro w ręce się wlewa, a puste napełnia", async ({ page }, info) => {
  const errors = collectErrors(page);
  await resume(page, { position: slipway, hand: "bucket", inventory: [{ id: "bucket", quantity: 2 }, { id: "water", quantity: 10 }, { id: "fiber", quantity: 2 }, { id: "twine", quantity: 2 }, { id: "twine", quantity: 6 }, { id: "vine", quantity: 2 }, { id: "sinew", quantity: 1 }],
    stores: [{ kind: "woodBarrel", items: [{ id: "water", quantity: 5 }], zone: 0, x: slipway.x + 1.2, z: slipway.z, turn: 0 }] });
  await page.locator("#bag-open").click();
  await page.locator('#panel [data-key="mode-move"]').click();
  await page.screenshot({ path: `test-results/beczka-${info.project.name}.png` });
  const pour = page.locator('#panel [data-key="pour-held"]'), fill = page.locator('#panel [data-key="fill-held"]');
  await pour.click();
  await expect(page.locator("#panel")).toContainText("Drewniana beczka 10/20");
  await pour.click();
  await expect(page.locator("#panel")).toContainText("Drewniana beczka 15/20");
  await expect(pour).toHaveCount(0);
  await fill.click();
  await expect(page.locator("#panel")).toContainText("Drewniana beczka 10/20");
  await page.locator("#panel-close").click();
  // To samo głównym przyciskiem, bez otwierania okna.
  const action = page.locator("#action");
  await expect(action).toContainText("Wlej");
  await page.screenshot({ path: `test-results/beczka-przycisk-${info.project.name}.png` });
  await action.click();
  await expect(action).toContainText("Napełnij");
  expect(errors).toEqual([]);
});

test("celowanie: żaden napis nie zasłania celownika", async ({ page }, info) => {
  await page.goto("/?heks=1&x=95&z=128&kat=0&godzina=10&spokoj&mam=bambooSpear");
  await page.locator("#aim").click();
  const notice = page.locator("#notice");
  await expect(notice).toContainText("mierz tym samym palcem");
  await page.screenshot({ path: `test-results/celownik-${info.project.name}.png` });
  const [text, sight] = await Promise.all([page.locator("#messages").boundingBox(), page.locator("#sight").boundingBox()]);
  expect(Math.abs(text!.y + (text!.y > sight!.y ? 0 : text!.height) - sight!.y)).toBeGreaterThan(40);
  await expect(notice).toHaveText("", { timeout: 20_000 });
});

test("grządka: sadzenie, podlewanie i zbiory", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action");
  const beds: GameState["buildings"] = [{ id: "bed", zone: 0, x: slipway.x + 2.4, z: slipway.z, turn: 0 }];
  await resume(page, { position: slipway, inventory: [{ id: "cornSeed", quantity: 1 }, { id: "potatoSlip", quantity: 1 }, { id: "bucket", quantity: 1 }, { id: "water", quantity: 1 }], hand: "bucket", buildings: beds });
  // Dwie różne sadzonki, więc wybiera się w ekwipunku.
  await expect(action).toContainText("Posadź");
  await action.click();
  await page.locator('#panel [data-key="plant-cornSeed"]').click();
  await expect(action).toContainText("Podlej", { timeout: 20_000 });
  await action.click();
  await carries(page, "water", 0, 20_000);
  await expect(page.locator("body")).toContainText("Kukurydza: podlane, zbiory za 4 dni");
  await page.screenshot({ path: `test-results/grzadka-${info.project.name}.png` });
  await resume(page, { position: slipway, inventory: [{ id: "stick", quantity: 1 }], buildings: [{ ...beds[0]!, crop: { kind: "corn", grown: 4, watered: false } }, { id: "well", zone: 0, x: slipway.x - 5, z: slipway.z, turn: 0, water: 4 }] });
  await expect(action).toContainText("Zbierz");
  await action.click();
  await carries(page, "corn", 6, 20_000);
  await carries(page, "cornSeed", 2, 20_000);
  expect(errors).toEqual([]);
});

test("hodowla: kura trafia do kurnika, karmienie i zbieranie jednym przyciskiem", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action");
  const saved = () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings[0], SAVE_KEY);
  await resume(page, { position: slipway, inventory: [{ id: "corn", quantity: 1 }, { id: "stick", quantity: 1 }], buildings: [{ id: "coop", zone: 0, x: slipway.x + 2.4, z: slipway.z, turn: 0, herd: 2, goods: 3 }] });
  await expect(action).toContainText("Zbierz");
  await action.click();
  await carries(page, "egg", 3, 20_000);
  await expect(action).toContainText("Nakarm");
  await action.click();
  await carries(page, "corn", 0, 20_000);
  await expect.poll(async () => (await saved())?.fed).toBe(true);
  await page.goto("./?heks=1&x=95&z=128&kat=0&hodowla=0&stwor=hen&dalej=1.6&spokoj");
  await expect(action).toContainText("Złap", { timeout: 45_000 });
  // Przy kurze są dwa przyciski, a ona sama nie czeka: trzeba ją dogonić.
  await expect(page.locator("#also")).toContainText("Zabij");
  await page.screenshot({ path: `test-results/hodowla-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("kura doniesiona do obozu bez kurnika wyrywa się, a gra idzie dalej", async ({ page }) => {
  const errors = collectErrors(page);
  await resume(page, { position: slipway, inventory: [], carrying: "liveHen", buildings: [{ id: "campfire", zone: 0, x: slipway.x + 2.4, z: slipway.z, turn: 0 }] });
  await expect(page.locator("body")).toHaveAttribute("data-carrying", "");
  expect(errors).toEqual([]);
});

test("wiatraki: mąka, wsad i zwijanie skrzydeł jednym przyciskiem", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), look = "heks=1&x=95&z=128&kat=0&godzina=10&spokoj&wiatraki";
  await page.goto(`./?${look}&wiatr=2`);
  await expect(action).toContainText("Zbierz", { timeout: 45_000 });
  await expect(page.locator("#notice")).toContainText("Dobry wiatr");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
  await page.screenshot({ path: `test-results/wiatraki-${info.project.name}.png` });
  await action.click();
  await expect(action).toContainText("Kukurydza × 6", { timeout: 30_000 });
  await action.click();
  await expect(page.locator("#notice")).toContainText("kukurydza × ", { timeout: 30_000 });
  // W wichurę ten sam przycisk zwija skrzydła, a połamane naprawia.
  await page.goto(`./?${look}&wiatr=3`);
  await expect(action).toContainText("Zwiń", { timeout: 45_000 });
  await action.click();
  await expect(action).not.toContainText("Zwiń", { timeout: 30_000 });
  await page.goto(`./?${look}=polamane&wiatr=2`);
  await expect(action).toContainText("Napraw", { timeout: 45_000 });
  await action.click();
  await expect(action).toContainText("Zbierz", { timeout: 30_000 });
  await page.goto(`./?${look}=akwedukt&wiatr=2`);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
  await page.screenshot({ path: `test-results/akwedukt-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("piec i kuźnia: jedno dotknięcie wkłada opał i materiał, a gotowe się zabiera", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel"), action = page.locator("#action"), key = (name: string) => page.locator(`#panel [data-key="${name}"]`), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  const cold = (id: "kiln" | "forge", x: number) => ({ id, zone: 0, x: slipway.x + x, z: slipway.z + 2.1, turn: Math.PI, cold: true as const, fuel: 0 });
  await resume(page, { position: slipway, inventory: [{ id: "clay", quantity: 9 }, { id: "stick", quantity: 9 }], buildings: [cold("kiln", 0)] });
  await expect(action).toContainText("Użyj");
  await action.click();
  await expect(panel).toContainText("Brak opału");
  // Bez złomu metalu nie będzie, a cegła to jedno dotknięcie.
  await expect(key("metal")).toHaveCount(0);
  await expect(key("brick")).toHaveText("Wypal");
  await shot("piec-okno");
  await key("brick").click();
  await expect(panel.locator(".simmer")).toBeVisible();
  await expect(panel).toContainText("Możesz odejść");
  // Patyk poszedł na opał i plecak od razu to pokazuje.
  await expect(key("pack-stick")).toContainText("8");
  await shot("piec-praca");
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  await key("pot-serve").click({ timeout: 60_000 });
  await carries(page, "brick");
  await expect(key("brick")).toHaveText("Wypal");
  expect(errors).toEqual([]);
});

test("metalowa siekiera z kuźni", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel"), action = page.locator("#action");
  await resume(page, { position: slipway, inventory: [{ id: "scrap", quantity: 4 }, { id: "stick", quantity: 4 }], buildings: [{ id: "forge", zone: 0, x: slipway.x, z: slipway.z + 2.1, turn: Math.PI, cold: true, fuel: 0 }, { id: "kiln", zone: 0, x: slipway.x - 4, z: slipway.z, turn: 0 }] });
  await expect(action).toContainText("Użyj");
  await action.click();
  // Złom przetapia się po drodze, bo piec stoi obok. Młotka ani szczypiec nie trzeba.
  await page.getByRole("button", { name: "Wykuj: Metalowa siekiera" }).click();
  // Kucie słychać: młot bije w kowadło.
  await expect(page.locator("body")).toHaveAttribute("data-sounds", /anvil/, { timeout: 30_000 });
  await expect(panel).toContainText("Możesz odejść", { timeout: 30_000 });
  await page.screenshot({ path: `test-results/kuznia-praca-${info.project.name}.png` });
  await page.locator("#panel-close").click();
  // Gotową rzecz zabiera od razu główny przycisk.
  await expect(action).toContainText("Zabierz", { timeout: 120_000 });
  await action.click();
  await carries(page, "axe");
  if (!(await panel.isVisible())) await page.locator("#bag-open").click();
  await page.locator("#tab-bag").click();
  await page.locator("[data-key^=pick-axe]").first().click();
  await expect(panel).toContainText("Metalowa siekiera · stan 300, mocne ostrze");
  await page.screenshot({ path: `test-results/kuznia-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("menu: zapis, wczytanie i powrót do gry", async ({ page }, info) => {
  const errors = collectErrors(page), menu = page.locator("#menu"), key = (name: string) => page.locator(`#menu [data-key="${name}"]`), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  await resume(page, { day: 9, look: "curly" });
  await page.goto("./?debug&menu");
  await expect(menu).toBeVisible({ timeout: 45_000 });
  await expect(key("continue")).toContainText("Dzień 9");
  const stopped = await clock(page);
  await shot("menu-start");
  for (const { height, width } of await page.locator("#menu .entry").evaluateAll((all) => all.map((b) => b.getBoundingClientRect()))) expect(Math.min(height, width)).toBeGreaterThanOrEqual(44);
  // Pod menu czas stoi.
  await page.waitForTimeout(3000);
  expect(await clock(page)).toBe(stopped);
  await key("save").click();
  await key("slot-1").click();
  await expect(menu).toContainText("Zapisane w miejscu 2");
  await shot("menu-zapis");
  await key("back").click();
  await key("continue").click();
  await expect(menu).toBeHidden();
  await expect(page.locator("#bag-open")).toBeVisible();
  // Przycisk na ekranie i wyjście do ekranu startowego. Gra czeka tam dalej.
  expect((await page.locator("#to-menu").boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await shot("menu-przycisk");
  await page.locator("#to-menu").click();
  await key("quit").click();
  await expect(menu).toHaveClass(/first/, { timeout: 45_000 });
  await key("continue").click();
  await expect(page.locator("#date")).toContainText("Dzień 9", { timeout: 45_000 });
  // Nowa gra nie rusza zapisu, więc da się do niego wrócić.
  await page.locator("#bag-open").click();
  await page.getByRole("button", { name: "Menu: zapisz" }).click();
  await key("new").click();
  await key("new").click();
  await expect(page.locator("#date")).toContainText("Dzień 1", { timeout: 45_000 });
  await page.goto("./?debug&menu");
  await key("load").click({ timeout: 45_000 });
  await key("slot-1").click();
  await key("slot-1").click();
  await expect(page.locator("#date")).toContainText("Dzień 9", { timeout: 45_000 });
  await expect(menu).toBeHidden();
  expect(errors).toEqual([]);
});

test("intro: za pierwszym razem film z podpisami, potem menu", async ({ page }, info) => {
  const errors = collectErrors(page), menu = page.locator("#menu"), start = page.locator('#menu [data-key="new"]');
  await page.goto("./");
  await expect(menu).toHaveClass(/film/, { timeout: 45_000 });
  await expect(page.locator("#film-line")).toHaveText(/statki giną/, { timeout: 20_000 });
  await expect(start).toBeHidden();
  await page.screenshot({ path: `test-results/intro-${info.project.name}.png` });
  expect((await page.locator("#film-skip").boundingBox())!.height).toBeGreaterThanOrEqual(44);
  // Film z dźwiękiem: gra milknie. Gdy przeglądarka nie puściła go sama, włącza go przycisk.
  const sounded = page.locator("#film-sound");
  if (await sounded.isVisible()) await sounded.click();
  await expect(page.locator("body")).toHaveAttribute("data-film", "sound");
  expect(await page.locator("#film").evaluate((one: HTMLVideoElement) => one.muted)).toBe(false);
  await page.locator("#film-skip").click();
  await expect(start).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-film", "");
  await expect(menu.getByRole("link", { name: "Wersja zaawansowana" })).toHaveAttribute("href", "https://mrfischoeder.github.io/Wyspa_rozbitkow/");
  await page.screenshot({ path: `test-results/intro-menu-${info.project.name}.png` });
  // Drugi raz film jest już tylko tłem.
  await page.reload();
  await expect(start).toBeVisible({ timeout: 45_000 });
  await expect(menu).not.toHaveClass(/film/);
  // Przycisk wciska się pod palcem i stuka.
  const knocks = () => page.evaluate(() => Number(document.body.dataset.knocks ?? 0)), sound = page.locator('#menu [data-key="sound"]'), before = await knocks(), box = (await sound.boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 30);
  await page.mouse.down();
  await expect.poll(() => sound.evaluate((one) => getComputedStyle(one).scale)).toBe("0.94");
  await page.screenshot({ path: `test-results/przycisk-wcisniety-${info.project.name}.png` });
  await page.mouse.up();
  await page.locator('#menu [data-key="back"]').click();
  expect(await knocks()).toBe(before + 2);
  await page.locator('#menu [data-key="film"]').click();
  await expect(menu).toHaveClass(/film/);
  expect(errors).toEqual([]);
});

test("film pod własnym adresem: przycisk puszcza go z dźwiękiem i podpisami", async ({ page }, info) => {
  const errors = collectErrors(page), video = page.locator("#reel");
  await page.goto("./film/");
  await page.screenshot({ path: `test-results/film-strona-${info.project.name}.png` });
  await page.getByRole("button", { name: "Odtwórz film" }).click();
  await expect(page.locator("#line")).toHaveText(/statki giną/, { timeout: 30_000 });
  expect(await video.evaluate((one: HTMLVideoElement) => one.muted)).toBe(false);
  expect(errors).toEqual([]);
});

test("nowa gra pyta o tryb i postać, a rozbitek budzi się na plaży", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), kept = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).state as GameState, SAVE_KEY);
  await page.goto("./");
  await page.locator("#film-skip").click({ timeout: 45_000 });
  await page.locator('#menu [data-key="new"]').click();
  // Tryb i postać są na jednym ekranie, a łatwy jest już wybrany.
  await expect(page.getByRole("heading", { name: "Kim jesteś?" })).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('#looks [data-key="mode-easy"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator('#looks [data-key="mode-real"]').click();
  await expect(page.locator("#looks-about")).toContainText("Śmierć kasuje ten świat");
  await page.locator('#looks [data-key="mode-easy"]').click();
  await expect(page.locator("#looks-list button")).toHaveCount(3);
  for (const { height, width } of await page.locator("#looks button").evaluateAll((all) => all.map((b) => b.getBoundingClientRect()))) expect(Math.min(height, width)).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#looks > div").evaluate((one) => one.getBoundingClientRect().height)).toBeLessThanOrEqual(page.viewportSize()!.height);
  await page.screenshot({ path: `test-results/postacie-${info.project.name}.png` });
  await page.getByRole("button", { name: "Podróżniczka" }).click();
  await expect(body).toHaveClass(/waking/);
  await expect(page.locator("#thoughts")).toContainText("gdzie ja jestem", { timeout: 30_000 });
  await expect(page.locator("#thoughts")).toContainText("Zbuduję łódź i wrócę do domu", { timeout: 30_000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/mysli-${info.project.name}.png` });
  await expect(page.locator("#thoughts")).toBeHidden({ timeout: 30_000 });
  await expect(body).not.toHaveClass(/waking/, { timeout: 30_000 });
  await expect(page.locator("#bag-open")).toBeVisible();
  await expect(page.locator("#eyes")).toBeHidden({ timeout: 30_000 });
  expect(await kept()).toMatchObject({ heirs: 0, mode: "easy", look: "curly" });
  // Pierwszy cel widać krótko, a przycisk prowadzi do dziennika, w którym cele zostają.
  await expect(page.locator("#notice")).toContainText("Zrób nóż", { timeout: 60_000 });
  await page.screenshot({ path: `test-results/cel-${info.project.name}.png` });
  await page.locator("#to-goals").click();
  await expect(page.locator("#panel-body")).toContainText("Teraz: zrób nóż.");
  await expect(page.locator("#panel-body")).toContainText("Wróć do domu.");
  await page.screenshot({ path: `test-results/cele-${info.project.name}.png` });
  await page.locator("#panel-close").click();
  await expect(page.locator("#to-goals")).toBeHidden();
  await expect(page.locator("#notice")).not.toContainText("nóż");
  // Po odświeżeniu nikt już o nic nie pyta.
  await page.reload();
  await expect(page.locator("#log")).toContainText("Wracasz do gry", { timeout: 45_000 });
  await expect(page.locator("#looks")).toBeHidden();
  expect(errors).toEqual([]);
});

test("przy wolnym łączu widać od razu wybraną postać, bez kapitana i prostej figurki", async ({ page }) => {
  let open = () => {};
  const gate = new Promise<void>((done) => { open = done; }), body = page.locator("body"), fade = page.locator("#fade");
  await page.route(/rozbit(ek|ka)[^/]*\.glb/, async (route) => { await gate; await route.continue(); });
  await page.goto("./");
  await page.locator("#film-skip").click({ timeout: 45_000 });
  await page.locator('#menu [data-key="new"]').click();
  await expect(page.getByRole("heading", { name: "Kim jesteś?" })).toBeVisible({ timeout: 45_000 });
  // Zanim ktoś wybierze, na plaży nikt nie leży.
  await expect(body).not.toHaveAttribute("data-body");
  await page.getByRole("button", { name: "Kapitan" }).click();
  await expect(fade).toHaveClass("on");
  open();
  await expect(body).toHaveAttribute("data-body", "ready", { timeout: 45_000 });
  await expect(fade).not.toHaveClass("on");
});

test("tryb realistyczny: bez podpowiedzi, a śmierć prowadzi do nowego świata", async ({ page }, info) => {
  const errors = collectErrors(page), end = page.locator("#end");
  await resume(page, { mode: "real", look: "bearded", day: 4, inventory: [{ id: "airTank", quantity: 1 }] });
  await page.locator("#bag-open").click();
  await page.locator('#panel [data-key="pick-airTank"]').click();
  await expect(page.locator(".picked")).toContainText("Butla tlenowa");
  await expect(page.locator(".picked")).not.toContainText(/\d+ (s|sekund)/);
  await expect(page.locator(".picked").getByRole("button", { name: "Wyrzuć" })).toHaveCount(1);
  await page.screenshot({ path: `test-results/realistyczny-${info.project.name}.png` });
  // Dalej zwykłym wejściem przez menu, bo adres testowy nie pyta o postać ani o tryb.
  const dying = await page.evaluate((key) => { const kept = JSON.parse(localStorage.getItem(key)!); Object.assign(kept.state, { health: 0.3, hunger: 0, thirst: 0 }); return JSON.stringify(kept); }, SAVE_KEY);
  await page.goto("poradnik/");
  await page.evaluate(([key, kept]) => localStorage.setItem(key!, kept!), [SAVE_KEY, dying]);
  await page.goto("./");
  await page.locator("#film-skip").click({ timeout: 45_000 });
  await page.locator('#menu [data-key="continue"]').click();
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).not.toContainText("kolejną osobę");
  await page.getByRole("button", { name: "Zacznij w nowym świecie" }).click();
  await expect(page.getByRole("heading", { name: "Kim jesteś?" })).toBeVisible({ timeout: 45_000 });
  await page.locator('#looks [data-key="mode-real"]').click();
  await page.getByRole("button", { name: "Kapitan" }).click();
  await expect(page.locator("body")).toHaveClass(/waking/);
  expect(errors).toEqual([]);
});

test("po śmierci budzi się kolejny rozbitek i znajduje rzeczy poprzedniego", async ({ page }, info) => {
  const errors = collectErrors(page), end = page.locator("#end");
  await resume(page, { heirs: 0, day: 4, health: 0.3, hunger: 0, thirst: 0, inventory: [{ id: "axe", quantity: 1 }], buildings: [{ id: "campfire", zone: 0, x: beach.x + 3, z: beach.z, turn: 0 }] });
  await expect(end).toContainText("kolejną osobę", { timeout: 60_000 });
  await expect(end).toContainText("Twoje rzeczy czekają tam, gdzie leżysz");
  await page.screenshot({ path: `test-results/smierc-${info.project.name}.png` });
  await page.getByRole("button", { name: "Obudź się jako kolejny rozbitek" }).click();
  await expect(end).toBeHidden({ timeout: 45_000 });
  await expect(page.locator("#date")).toContainText("Dzień 5", { timeout: 45_000 });
  const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).state as GameState, SAVE_KEY);
  expect(state.heirs).toBe(1);
  expect(state.buildings).toHaveLength(1);
  expect(state.stores.map(({ kind, items }) => [kind, items[0]?.id])).toEqual([["bundle", "axe"]]);
  expect(errors).toEqual([]);
});

/** Miejsce na samym brzegu, z płytką wodą w zasięgu klatki. */
const waterside = (() => {
  const walker = createWalker(field, items);
  for (let x = slipway.x + 40; x > slipway.x - 20; x--) for (let z = -60; z < 60; z += 3) {
    const y = field.heightAt(x, z);
    if (y > 0.3 && y < 0.55 && !walker.nearest({ x, z }) && walker.arrival({ x, z }).x === x && wetSpot(field, { x, z }, { x: 0, z: 1 }, TRAPPING.depth, 0.4, [])) return { x, z };
  }
  throw new Error("Brak płytkiej wody");
})();

test("pułapki: klatka staje w wodzie, a ze wnyków zabiera się zdobycz", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action");
  await resume(page, { position: waterside, inventory: [{ id: "bamboo", quantity: 4 }, { id: "twine", quantity: 3 }, { id: "knife", quantity: 1 }, { id: "berries", quantity: 1 }, { id: "fish", quantity: 1 }],
    buildings: [{ id: "snare", zone: 0, x: waterside.x + 1.6, z: waterside.z, turn: 0, trap: { left: 2, prey: "monitor", since: 1 } }] });
  await expect(action).toContainText("Waran");
  await action.click();
  await carries(page, "rawHide", 1, 20_000);
  await expect(action).toContainText("Zanęć");
  await action.click();
  await carries(page, "berries", 0, 20_000);
  await book(page);
  await page.locator("[data-key=group-traps]").click();
  await page.locator("[data-key=cage]").click();
  await stepUntilFree(page);
  await page.locator("#action").click();
  await carries(page, "bamboo", 0, 45_000);
  await expect(page.locator("body")).toContainText("Klatka na homary");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `test-results/klatka-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("pomost: idąc na krawędź, schodzi się do wody", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body");
  await open(page, "&pomost=7&godzina=12&spokoj");
  await expect(body).toHaveAttribute("data-pier", "true");
  // Zrzuca dopiero dłuższe parcie na krawędź, a nie samo zahaczenie o nią.
  await page.keyboard.down("KeyD");
  await expect(body).toHaveAttribute("data-pier", "false", { timeout: 40_000 });
  await page.keyboard.up("KeyD");
  await page.screenshot({ path: `test-results/pomost-woda-${info.project.name}.png` });
  expect(errors).toEqual([]);
});



/** Punkt o tyle metrów od miejsca na tratwę w głąb lądu. */
const toLand = (away: number) => { const angle = seaward(ocean, slipway) + Math.PI; return { x: Math.sin(angle) * away, z: Math.cos(angle) * away }; };


test("dzik goni gracza, a szkielet pada od ciosów", async ({ page }, info) => {
  const errors = collectErrors(page);
  await open(page, "&heks=0&x=0&z=0&kat=0&godzina=11&stwor=wildBoar&dalej=6&obok=-20");
  await expect(page.locator("body")).toHaveAttribute("data-beasts", /wildBoar:(alert|chase|lunge|retreat)/, { timeout: 45_000 });
  await expect(page.locator("#action-verb")).toHaveText("Uderz", { timeout: 30_000 });
  await page.screenshot({ path: `test-results/dzik-${info.project.name}.png` });
  await expect.poll(async () => Number((await page.locator("#health").textContent())!.replace(/\D/g, "")), { timeout: 60_000 }).toBeLessThan(100);

  await open(page, "&miejsce=4&stwor=skeleton&dalej=4&obok=-15&mam=spear&spokoj");
  // Szkielet stoi tyłem, więc najpierw musi usłyszeć kroki.
  await rouse(page);
  await page.screenshot({ path: `test-results/szkielet-${info.project.name}.png` });
  await expect(async () => {
    // Gdy szkielet odskoczy, ten sam przycisk mógłby wyprowadzić gracza na zewnątrz.
    if (/Uderz|Mocny|Zaskocz/.test((await page.locator("#action-verb").textContent())!) && (await page.locator("#action").isVisible())) await page.locator("#action").click({ timeout: 1000 });
    expect(await page.locator("body").getAttribute("data-beasts")).toMatch(/skeleton:dead/);
  }).toPass({ timeout: 90_000, intervals: [100] });
  expect(errors).toEqual([]);
});

/** Naciąga i wypuszcza strzał dużym przyciskiem. */
const release = async (page: Page) => {
  const action = page.locator("#action");
  // Na wolnym komputerze przycisk pokazuje się dopiero po chwili.
  await expect(action).toBeVisible({ timeout: 20_000 });
  const { x, y, width, height } = (await action.boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1100);
  await page.mouse.up();
};
test("celowanie: łuk trafia dzika, a rzucona włócznia leży na ziemi", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), aim = page.locator("#aim");
  /** Naciąga i puszcza, aż coś poleci. */
  await open(page, "&heks=1&x=95&z=128&kat=0&godzina=11&stwor=wildBoar&dalej=7&spokoj&mam=bow,torch");
  await expect(aim).toBeVisible();
  expect((await aim.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await aim.click();
  await expect(aim).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#action-verb")).toHaveText("Strzel");
  await page.screenshot({ path: `test-results/celowanie-${info.project.name}.png` });
  await expect(async () => {
    if ((await aim.getAttribute("aria-pressed")) === "true") await release(page);
    expect(await page.locator("#log").textContent() + (await body.getAttribute("data-beasts"))!).toMatch(/dzik|dead/);
  }).toPass({ timeout: 60_000, intervals: [100] });

  await open(page, "&heks=1&x=95&z=128&kat=0&godzina=11&spokoj&mam=spear");
  await aim.click();
  await release(page);
  await expect(body).toHaveAttribute("data-shots", "0|spear", { timeout: 30_000 });
  await expect(body).toHaveAttribute("data-hand", "");
  await expect(aim).toBeHidden();
  expect(errors).toEqual([]);
});

test("rekin: płetwa ostrzega pływaka, a potem gryzie", async ({ page }, info) => {
  const errors = collectErrors(page);
  // Nad jednym z legowisk, bo rekin atakuje tylko na swoim terenie.
  await open(page, "&heks=0&x=479&z=721&kat=270&godzina=11");
  await expect(page.locator("body")).toHaveAttribute("data-swimming", "true", { timeout: 30_000 });
  await expect(page.locator("#log")).toContainText("Rekin cię wyczuł", { timeout: 60_000 });
  await expect(page.locator("body")).toHaveAttribute("data-beasts", /reefShark:chase/, { timeout: 60_000 });
  await page.screenshot({ path: `test-results/rekin-${info.project.name}.png` });
  await expect(page.locator("#log")).toContainText("Ugryzł cię rekin", { timeout: 60_000 });
  expect(errors).toEqual([]);
});

test("jeden przycisk: nóż powstaje z kamieni, patyka i włókien, a strona Teraz pokazuje, co da się zrobić", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel"), row = (id: string) => page.locator(`#panel [data-recipe="${id}"]`);
  await resume(page, { milestones: [], inventory: [{ id: "stone", quantity: 2 }, { id: "stick", quantity: 1 }, { id: "fiber", quantity: 3 }] });
  await book(page);
  await expect(page.locator('#panel [data-key="group-now"]')).toHaveAttribute("aria-pressed", "true");
  await expect(row("knife")).toContainText("Włókno 3");
  await expect(panel).toContainText("Niewiele brakuje");
  await page.screenshot({ path: `test-results/teraz-${info.project.name}.png` });
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  // Opis pokazuje dopiero „Rozwiń”, a przejście do innego działu go zwija.
  await expect(row("knife").locator(".purpose")).toHaveCount(0);
  await page.locator('#panel [data-key="more-knife"]').click();
  await expect(row("knife")).toContainText("Po drodze powstanie samo: 🔻 kamienne ostrze 1, 🪀 sznurek 1.");
  await page.screenshot({ path: `test-results/rozwiniety-${info.project.name}.png` });
  await page.locator('#panel [data-key="group-tools"]').click();
  await expect(panel.locator(".purpose")).toHaveCount(0);
  await expect(page.locator('#panel [data-key="more-knife"]')).toHaveText("Rozwiń ▾");
  await page.screenshot({ path: `test-results/zwiniete-${info.project.name}.png` });
  await page.locator('#panel [data-key="group-now"]').click();
  await page.locator('#panel [data-key="knife"]').click();
  // Najpierw powstaje ostrze i sznurek, każde osobno, a dopiero z nich nóż.
  const doing = page.locator("#work-text");
  await expect(doing).toHaveText("Krok 1 z 3: Kamienne ostrze", { timeout: 20_000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/krok-ostrze-${info.project.name}.png` });
  await expect(doing).toHaveText("Krok 2 z 3: Sznurek", { timeout: 20_000 });
  await carries(page, "blade", 1);
  await expect(doing).toHaveText("Krok 3 z 3: Nóż", { timeout: 20_000 });
  await expect(page.locator("#log")).toContainText("Krok milowy!", { timeout: 45_000 });
  await carries(page, "knife", 1);
  expect(errors).toEqual([]);
});

test("wszystkie receptury zna się od początku, a krok milowy to już tylko cel", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel");
  await resume(page, { milestones: [], inventory: [{ id: "stick", quantity: 1 }, { id: "blade", quantity: 1 }, { id: "twine", quantity: 1 }] });
  await book(page);
  await page.locator("[data-key=group-tools]").click();
  for (const id of ["axe", "bow", "sledge"]) await expect(page.locator(`#panel [data-recipe="${id}"]`)).toHaveCount(1);
  await expect(panel).toContainText("Młot kamieniarski");
  await expect(panel).not.toContainText("Nieodkryte");
  await expect(page.locator('#panel [data-key="group-steps"]')).toHaveCount(0);
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `test-results/kroki-${info.project.name}.png` });
  await page.locator('#panel [data-key="knife"]').click();
  await expect(page.locator("#log")).toContainText("Krok milowy! 🔪 Zrób nóż: zrobione.", { timeout: 45_000 });
  expect(errors).toEqual([]);
});

test("po pokładzie tratwy chodzi się na morzu", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), action = page.locator("#action"), stroll = page.locator("#stroll");
  const shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  // Na morzu można zejść od steru, przejść się po pokładzie i łowić przy burcie.
  const shore = launchPoint(ocean, { x: zoneCenter(16).x - 130, z: zoneCenter(16).z + 30 }), big = { ...raftOf("home", { turn: 0 }), ...finished(fullRaft) };
  await resume(page, { sailing: 0, position: shore, inventory: [{ id: "spear", quantity: 1 }], hand: "spear", boats: [big] });
  await expect(stroll).toBeVisible({ timeout: 45_000 });
  await stroll.click();
  await expect(stroll).toContainText("Do steru");
  const from = await body.getAttribute("data-deck"), at = await position(page);
  await page.keyboard.down("KeyW");
  await expect.poll(() => body.getAttribute("data-deck"), { timeout: 20_000 }).not.toBe(from);
  await page.keyboard.up("KeyW");
  // Bez sternika tratwa stoi w miejscu.
  expect(await position(page)).toEqual(at);
  await shot("na-pokladzie");
  await page.getByRole("button", { name: "Łów ryby" }).click();
  await expect(body).toHaveAttribute("data-fishing", /.+/);
  // Najpierw wypatruje się ryby, a rzuca dopiero, gdy podpłynie.
  await untilThrow(page);
  await shot("wlocznia-z-tratwy");
  await page.locator("#angling-stop").click();
  // Rzucona włócznia jest na lince i wraca do ręki.
  await page.locator("#aim").click();
  await expect(page.locator("#aim")).toHaveAttribute("aria-pressed", "true");
  await expect(action).toContainText("Rzuć");
  await shot("celowanie-z-tratwy");
  await release(page);
  await expect(body).toHaveAttribute("data-hand", "spear");
  await expect(stroll).toBeVisible();
  await stroll.click();
  await expect(page.locator("#aim")).toHaveAttribute("aria-pressed", "false");
  await expect(stroll).toContainText("Po pokładzie");
  expect(errors).toEqual([]);
});

test("poradnik ma mapę, wyszukiwarkę i mieści się na ekranie", async ({ page }, info) => {
  const errors = collectErrors(page);
  await page.goto("./poradnik/");
  await expect(page.locator("h1")).toHaveText("Poradnik rozbitka");
  await page.locator('#layers [data-layer="wraki"]').click();
  await page.locator('.spot[data-zone="8"]').click();
  await expect(page.locator("#picked")).toContainText("Zatoka Cieśli");
  await expect(page.locator("#picked")).toContainText("Wrak frachtowca");
  await page.locator("#find").fill("zagle");
  await expect(page.locator("#found")).toContainText("Nic nie pasuje");
  await page.locator("#find").fill("plotno");
  await expect(page.locator("#recipes .recipe:visible").first()).toBeVisible();
  // Odsyłacz do schowanej receptury ma ją odsłonić.
  await page.locator('#powrot a[href="#przepis-axe"]').click();
  await expect(page.locator("#przepis-axe")).toBeInViewport();
  const wide = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((one) => !one.closest(".scroll") && one.getBoundingClientRect().right > innerWidth + 1).length);
  expect(wide).toBe(0);
  await page.screenshot({ path: `test-results/poradnik-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("zdobienia: malowidła i napisy w podziemiach rysują się bez błędów", async ({ page }, info) => {
  const errors = collectErrors(page);
  for (const [site, name] of [[1, "swiatynia"], [3, "bunkier"]] as const) {
    const inside = createInterior(7, site), { cell, side } = placeMurals(inside).all.find(({ cell, motif }) => inside.local.isMaze(cell.i, cell.j) && !motif.band)!, spot = inside.local.center(cell);
    await open(page, `&miejsce=${site}&x=${spot.x}&z=${spot.z}&kat=${(Math.atan2(-side[0], -side[1]) * 180) / Math.PI}&spokoj`);
    await page.screenshot({ path: `test-results/zdobienia-${name}-${info.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test("erupcja: drżenie, czerwone kręgi, kamienie i zerwany dach", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body");
  const { plan, built } = finishedHut("wood", { ...beach, zone: 0, turn: 0 }), place = { ...beach, zone: 0, turn: 0, x: beach.x + 25 };
  await resume(page, { volcano: 2, houses: [{ place, plan, built }] });
  await expect(body).toHaveAttribute("data-volcano", /warning|erupting/);
  await expect(body).toHaveAttribute("data-volcano", "erupting", { timeout: 30_000 });
  await expect(page.locator("#notice")).toContainText("Erupcja!");
  await expect.poll(async () => Number(await body.getAttribute("data-rocks")), { timeout: 45_000, intervals: [200] }).toBeGreaterThan(0);
  await page.screenshot({ path: `test-results/erupcja-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("stacja badawcza: sejsmograf mówi, kiedy będzie erupcja", async ({ page }, info) => {
  const errors = collectErrors(page), station = createLand(7).stations[0]!, spot = station.toWorld(-6.6, -3.2), gauge = gaugeOf(station)!, middle = zoneCenter(CRATER_ZONE);
  await open(page, `&heks=${CRATER_ZONE}&x=${spot.x - middle.x}&z=${spot.z - middle.z}&kat=${(Math.atan2(spot.x - gauge.x, spot.z - gauge.z) * 180) / Math.PI}&godzina=11&spokoj&wulkan=spokoj`);
  const action = page.locator("#action");
  await expect(action).toContainText("Odczytaj");
  await action.click();
  await expect(page.locator("#messages")).toContainText("📈");
  await page.screenshot({ path: `test-results/stacja-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("widok z oczu postaci: przełącza się, zapamiętuje i nie przeszkadza w pracy", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), eyes = page.locator("#own-eyes");
  await open(page, `${at(0, beach)}&kat=0&godzina=11&spokoj&mam=spear`);
  await expect(body).toHaveAttribute("data-view", "plecy");
  const box = (await eyes.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await eyes.click();
  await expect(body).toHaveAttribute("data-view", "oczy");
  await expect(eyes).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(600);
  await page.screenshot({ path: `test-results/oczy-${info.project.name}.png` });
  await page.locator("#aim").click();
  await expect(body).toHaveAttribute("data-view", "oczy");
  await expect(page.locator("#sight")).not.toHaveAttribute("hidden");
  await page.waitForTimeout(600);
  await page.screenshot({ path: `test-results/oczy-celowanie-${info.project.name}.png` });
  await page.locator("#aim").click();
  // Wybór przetrwa ponowne otwarcie gry.
  await open(page, `${at(0, beach)}&kat=0&godzina=11&spokoj`);
  await expect(body).toHaveAttribute("data-view", "oczy");
  const from = await position(page);
  await page.keyboard.down("w");
  await expect.poll(async () => { const [x, z] = await position(page); return Math.hypot(x - from[0], z - from[1]); }, { timeout: 20_000 }).toBeGreaterThan(1.5);
  await page.keyboard.up("w");
  await eyes.click();
  await expect(body).toHaveAttribute("data-view", "plecy");
  expect(errors).toEqual([]);
});

test("licznik miejsc stoi na górze plecaka, a wybrana rzecz otwiera się na swoim kafelku", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel"), body = page.locator("#panel-body"), count = panel.locator(".vitals .room-bar");
  const ids = ["stone", "stick", "leaf", "vine", "fiber", "twine", "shell", "plank", "bamboo", "reed", "bark", "resin", "clay", "scrap", "metal", "twine", "coconut", "mango", "banana", "knife", "axe", "hammer", "saw", "bottle"] as const;
  await resume(page, { inventory: ids.map((id) => ({ id, quantity: 1 })) });
  await page.locator("#bag-open").click();
  await expect(count).toContainText("wolne");
  await body.evaluate((e) => (e.scrollTop = e.scrollHeight / 3));
  await expect(count).toBeInViewport();
  const tile = panel.locator('[data-key="pick-mango"]');
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
  const card = panel.locator(".picked");
  await expect(card).toContainText("Mango");
  const [over, under, view] = [(await card.boundingBox())!, (await tile.boundingBox())!, (await body.boundingBox())!];
  // Karta przykrywa kafelek i mieści się w oknie.
  expect(over.y).toBeLessThanOrEqual(under.y + 2);
  expect(over.y + over.height).toBeGreaterThan(under.y + under.height / 2);
  expect(over.y + over.height).toBeLessThanOrEqual(view.y + view.height + 1);
  await expect(count).toBeInViewport();
  await page.screenshot({ path: `test-results/karta-na-rzeczy-${info.project.name}.png` });
  await card.getByRole("button", { name: "✕" }).click();
  await expect(card).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("spragniony łapie deszczówkę do kokosa, stojąc w miejscu", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action");
  // Pragnienie nie ma znaczenia, liczy się kokos w ręce.
  await resume(page, { weather: "rain", thirst: 90, hand: "coconutCup", inventory: [{ id: "coconutCup", quantity: 2 }] });
  await expect(action).toContainText("Nałap deszczówkę");
  await action.click();
  await expect(page.locator("#work")).toContainText("Łapiesz deszczówkę");
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `test-results/deszczowka-${info.project.name}.png` });
  await carries(page, "water", 1, 60_000);
  expect(errors).toEqual([]);
});

test("pracę zaczętą przez pomyłkę przerywa przycisk", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), stop = page.locator("#work-stop");
  const tree = items.find((o) => o.kind === "palm" && items.every((other) => other === o || Math.hypot(other.x - o.x, other.z - o.z) > 4))!;
  await resume(page, { position: { x: tree.x + 1.5, z: tree.z }, hand: "axe", inventory: [{ id: "axe", quantity: 1 }] });
  await expect(stop).toBeHidden();
  await action.click();
  await expect(stop).toBeVisible();
  expect((await stop.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(1200);
  // Zrzut dopiero przy drugim rąbaniu: trwa długo i praca zdążyłaby się skończyć przed przerwaniem.
  await stop.click();
  await expect(page.locator("#work")).toBeHidden();
  await expect(action).toBeEnabled();
  await expect(action).toContainText("Rąb");
  // Po czasie, w którym rąbanie by się skończyło, palma dalej stoi.
  await page.waitForTimeout(9000);
  await expect(page.locator("body")).not.toHaveAttribute("data-laid", /trunk/);
  await action.click();
  await expect(stop).toBeVisible();
  await page.screenshot({ path: `test-results/przerwij-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("widok z oczu w domu i przy rąbaniu drzewa", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), plan = hutPlan("wood"), place = { ...beach, zone: 0, turn: 0 };
  await page.addInitScript(() => localStorage.setItem("wyspa-mobile-widok", "oczy"));
  await resume(page, { houses: [{ place, plan, built: piecesOf(plan).map(({ id }) => id) }] });
  await expect(body).toHaveAttribute("data-view", "oczy");
  await expect(body).toHaveAttribute("data-indoors", "true");
  await page.waitForTimeout(600);
  await page.screenshot({ path: `test-results/oczy-dom-${info.project.name}.png` });
  const tree = items.find((o) => o.kind === "palm" && items.every((other) => other === o || Math.hypot(other.x - o.x, other.z - o.z) > 4))!;
  await resume(page, { position: { x: tree.x + 1.5, z: tree.z }, hand: "axe", inventory: [{ id: "axe", quantity: 1 }] });
  await page.locator("#action").click();
  await expect(page.locator("#work")).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/oczy-praca-${info.project.name}.png` });
  await expect.poll(() => body.getAttribute("data-laid"), { timeout: 40_000 }).toMatch(/trunk/);
  expect(errors).toEqual([]);
});

test("stan broni w ręce, ostrzenie kamieniem i naprawa w warsztacie", async ({ page }, info) => {
  const errors = collectErrors(page), tool = page.locator("#tool");
  await resume(page, { hand: "spear", inventory: [{ id: "spear", quantity: 1, wear: 90 }, { id: "stone", quantity: 2 }, { id: "stick", quantity: 1 }, { id: "twine", quantity: 1 }], buildings: [{ id: "workshop", zone: 0, turn: 0, x: beach.x + 3, z: beach.z }] });
  await expect(tool).toHaveText("🔱 10");
  await expect(tool).toHaveClass(/low/);
  const stats = (await page.locator("#stats").boundingBox())!;
  expect(stats.x + stats.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.locator("#bag-open").click();
  await page.locator("[data-key=held-spear]").click();
  await page.screenshot({ path: `test-results/naprawa-${info.project.name}.png` });
  for (const name of ["Naostrz", "Napraw"]) expect((await page.getByRole("button", { name, exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.getByRole("button", { name: "Naostrz", exact: true }).click();
  await expect(tool).toHaveText("🔱 35", { timeout: 45_000 });
  await expect(tool).not.toHaveClass(/low/);
  await page.locator("#bag-open").click();
  await page.locator("[data-key=held-spear]").click();
  await page.getByRole("button", { name: "Napraw", exact: true }).click();
  await expect(tool).toHaveText("🔱 95", { timeout: 45_000 });
  await page.locator("#bag-open").click();
  await page.locator("[data-key=held-spear]").click();
  await expect(page.getByRole("button", { name: "Napraw", exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("pancerz: założenie, mniejsze rany i zdjęcie", async ({ page }, info) => {
  const errors = collectErrors(page), bag = page.locator("#bag-open"), body = page.locator("#panel");
  await resume(page, { inventory: [{ id: "hideArmor", quantity: 1 }, { id: "helmet", quantity: 1 }] });
  await bag.click();
  for (const id of ["hideArmor", "helmet"]) {
    await page.locator(`[data-key=pick-${id}]`).click();
    await page.getByRole("button", { name: "Załóż", exact: true }).click();
    await expect(page.locator(`[data-key=pick-${id}]`)).toHaveCount(0);
  }
  await page.locator("#tab-clothes").click();
  await expect(body).toContainText("Rany są mniejsze o 35%");
  const off = page.getByRole("button", { name: "Zdejmij", exact: true });
  await expect(off).toHaveCount(2);
  expect((await off.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await off.first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/pancerz-${info.project.name}.png` });
  await page.locator("[data-key=off-body]").click();
  await expect(body).toContainText("Rany są mniejsze o 13%");
  expect(errors).toEqual([]);
});

test("osada: przywitanie, dar i zakaz budowania", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), village = field.stations.find(({ kind }) => kind === "village")!;
  // Jadwiga gotuje przy ognisku od rana do wieczora.
  await resume(page, { zone: VILLAGE_ZONE, position: village.toWorld(-2.4, 1), minute: 600, hand: "spear", inventory: [{ id: "spear", quantity: 1 }, { id: "pearl", quantity: 1 }, { id: "stick", quantity: 12 }, { id: "stone", quantity: 12 }] });
  await expect(action).toContainText("Jadwiga");
  await action.click();
  await expect(page.locator("#panel")).toContainText("Szczęść Boże");
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/osada-${info.project.name}.png` });
  await page.locator("[data-key=give-pearl]").click();
  await carries(page, "pearl", 0);
  await expect(page.locator("#panel")).toContainText("Zaufanie 35/100");
  await page.locator("#panel-close").click();
  await book(page);
  await page.locator("[data-key=group-building]").click();
  await expect(page.locator("[data-key=campfire]")).toHaveCount(0);
  expect(errors).toEqual([]);
});



test("najazd: kanibale lądują, a palisadę dostawia się przyciskiem", async ({ page }, info) => {
  const errors = collectErrors(page), at = { x: zoneCenter(3).x + 66, z: zoneCenter(3).z - 30 }, spot = (dx: number, dz: number) => ({ zone: 3, x: at.x + dx, z: at.z + dz, turn: 0 }), body = page.locator("body"), action = page.locator("#action");
  await resume(page, {
    zone: 3, position: at, day: 20, minute: 10 * 60, inventory: [{ id: "axe", quantity: 1 }, { id: "wood", quantity: 4 }, { id: "twine", quantity: 2 }],
    stores: [{ kind: "chest", items: [{ id: "smokedFish", quantity: 6 }], ...spot(8, -8) }], buildings: [{ id: "palisade", ...spot(0, -1.4) }, { id: "shelter", ...spot(9, 9) }],
    raid: { day: 20, zone: 3, phase: "coming", left: 24, size: 3, loot: [] },
  });
  await expect(page.locator("#raid")).toContainText("Kanibale za");
  await expect(action).toContainText("Dostaw");
  await action.click();
  await expect.poll(() => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings.length, SAVE_KEY), { timeout: 20_000 }).toBe(3);
  await expect(body).toHaveAttribute("data-raid", /^ashore\|3/, { timeout: 45_000 });
  await expect(page.locator("#raid")).toContainText("3 z 3");
  // Każdy napastnik ma swój znacznik na kompasie.
  await expect(page.locator("#compass .foe")).toHaveCount(3);
  await page.screenshot({ path: `test-results/najazd-${info.project.name}.png` });
  expect(errors).toEqual([]);
});


test("miotacz: ładuje się jednym dotknięciem, a potem sam rzuca kamieniami w kanibali", async ({ page }, info) => {
  const errors = collectErrors(page), at = { x: zoneCenter(3).x + 66, z: zoneCenter(3).z - 30 }, spot = (dx: number, dz: number, turn = 0) => ({ zone: 3, x: at.x + dx, z: at.z + dz, turn }), action = page.locator("#action");
  await resume(page, {
    zone: 3, position: at, day: 20, minute: 10 * 60, inventory: [{ id: "stone", quantity: 9 }], stores: [{ kind: "chest", items: [{ id: "smokedFish", quantity: 6 }], ...spot(8, 8) }],
    buildings: [{ id: "slinger", ...spot(-0.8, 2.3) }, { id: "scarecrow", ...spot(1.9, 4.4) }, { id: "rattle", ...spot(-2.6, 5) }, { id: "shelter", ...spot(9, 12) }],
    raid: { day: 20, zone: 3, phase: "coming", left: 30, size: 3, loot: [] },
  });
  const stones = () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings[0]!.load ?? 0, SAVE_KEY);
  await expect(action).toContainText("Załaduj");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/obrona-${info.project.name}.png` });
  await action.click();
  await carries(page, "stone", 0);
  await expect.poll(stones, { timeout: 20_000 }).toBe(9);
  await expect(page.locator("body")).toHaveAttribute("data-raid", /^ashore\|/, { timeout: 60_000 });
  await expect.poll(stones, { timeout: 90_000 }).toBeLessThan(9);
  expect(errors).toEqual([]);
});

test("kompas zawsze pokazuje się na ekranie i obraca z kamerą", async ({ page }, info) => {
  const errors = collectErrors(page), compass = page.locator("#compass");
  await page.goto("?heks=0&x=94.5&z=65&kat=0&godzina=11&spokoj");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await expect(compass).toContainText("północ");
  const box = (await compass.boundingBox())!, stats = (await page.locator("#stats").boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(stats.y + stats.height - 1);
  await page.screenshot({ path: `test-results/kompas-${info.project.name}.png` });
  await page.goto("?heks=0&x=94.5&z=65&kat=-90&godzina=11&spokoj");
  await expect(compass).toContainText("wschód", { timeout: 60_000 });
  // Nie jest rzeczą w plecaku, więc widać go także z pustymi kieszeniami.
  await resume(page, { inventory: [] });
  await expect(compass).toBeVisible();
  expect(errors).toEqual([]);
});

test("plan podziemi rysuje się w drodze, prowadzi do wyjścia i otwiera się z mapy wyspy", async ({ page }, info) => {
  const errors = collectErrors(page), { url } = doorstepOf(0, 6), plan = page.locator(".cave-map"), key = (name: string) => page.locator(`#panel [data-key="${name}"]`);
  await open(page, `${url}&mam=torch`);
  await page.locator("#map-open").click();
  await expect(page.locator(".land-map")).toBeVisible();
  await expect(plan).toHaveCount(0);
  await page.locator("#panel-close").click();
  await page.keyboard.down("KeyW");
  await expect(page.locator("body")).toHaveAttribute("data-site", "0", { timeout: 60_000 });
  // Na wolnej maszynie postać idzie wolniej, więc liczy się droga, a nie czas.
  const spot = async () => (await page.locator("body").getAttribute("data-pos"))!.split(",").map(Number), [x0, z0] = await spot();
  await expect.poll(async () => { const [x, z] = await spot(); return Math.hypot(x! - x0!, z! - z0!); }, { timeout: 60_000 }).toBeGreaterThan(9);
  await page.keyboard.up("KeyW");
  await page.locator("#map-open").click();
  await expect(page.getByRole("img", { name: "Plan: Grota Rozbitków" })).toBeVisible();
  expect(await plan.locator(".wall").getAttribute("d")).toContain("L");
  await expect(plan.locator(".way")).toHaveCount(1);
  await expect(plan).toContainText("🚪");
  const whole = await plan.getAttribute("viewBox");
  await page.screenshot({ path: `test-results/plan-${info.project.name}.png` });
  await key("cave-zoom").click();
  expect(await plan.getAttribute("viewBox")).not.toBe(whole);
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  // Wejście na mapie wyspy leży tuż przy graczu, a dotknięcie otwiera plan z powrotem.
  await key("cave-back").click();
  await expect(plan).toHaveCount(0);
  await page.screenshot({ path: `test-results/plan-wejscie-${info.project.name}.png` });
  await page.locator('.land-map .marks image[data-icon="🕳️"]').first().click({ force: true });
  await expect(plan).toBeVisible();
  await key("cave-back").click();
  await key("cave-0").click();
  await expect(plan).toBeVisible();
  expect(errors).toEqual([]);
});

test("pas: nóż w pochwie, małe rzeczy w kieszonkach i pas na postaci", async ({ page }, info) => {
  const errors = collectErrors(page), tap = (key: string) => page.locator(`#panel [data-key="${key}"]`).click(), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  await resume(page, { position: slipway, minute: 700, inventory: ["hidePack", "bigKnifeBelt", "knife", "needle", "fiber", "bandage", "stone"].map((id) => ({ id, quantity: 1 })) as GameState["inventory"] });
  await page.locator("#bag-open").click();
  await page.locator("#tab-clothes").click();
  await tap("spot-waist");
  await page.locator("#panel").getByRole("button", { name: "Załóż" }).first().click();
  await expect(page.locator('#panel [data-key="spot-waist"]')).toContainText("Pas podróżnika");
  await shot("pas-ubranie");
  await page.locator("#tab-bag").click();
  for (const [id, verb] of [["knife", "Do pochwy"], ["needle", "Do pasa"], ["fiber", "Do pasa"], ["bandage", "Do pasa"]] as const) {
    await tap(`pick-${id}`);
    await page.locator("#panel").getByRole("button", { name: verb }).click();
  }
  await expect(page.locator("#panel")).toContainText("Pochwa na nóż 1/1");
  await expect(page.locator("#panel")).toContainText("Pas podróżnika z pochwą 3/6");
  await tap("pick-stone");
  await expect(page.locator("#panel").getByRole("button", { name: "Do pasa" })).toHaveCount(0);
  await shot("pas-plecak");
  await page.locator("#panel-close").click();
  await shot("pas-postac");
  expect(errors).toEqual([]);
});

test("ubranie: kurtka z osobnymi kieszeniami, butla zamiast plecaka", async ({ page }, info) => {
  const errors = collectErrors(page), tap = (key: string) => page.locator(`#panel [data-key="${key}"]`).click(), shot = (name: string) => page.screenshot({ path: `test-results/${name}-${info.project.name}.png` });
  await resume(page, { position: slipway, minute: 700, inventory: ["hidePack", "airTank", "sack", "pocketJacket", "hideGloves", "hidePants", "snorkel", "bandage"].map((id) => ({ id, quantity: 1 })) as GameState["inventory"] });
  await page.locator("#bag-open").click();
  await page.locator("#tab-clothes").click();
  await expect(page.locator('#panel [data-key="spot-back"]')).toContainText("Plecak ze skóry");
  await shot("ubranie");
  for (const [spot, name] of [["body", "Kurtka z kieszeniami"], ["hands", "Rękawice"], ["legs", "Spodnie"], ["face", "Rurka"]] as const) {
    await tap(`spot-${spot}`);
    await page.locator("#panel").getByRole("button", { name: "Załóż" }).first().click();
    await expect(page.locator(`#panel [data-key="spot-${spot}"]`)).toContainText(name);
    await tap(`spot-${spot}`);
  }
  // Bandaż do kieszeni kurtki, osobnej od plecaka.
  await page.locator("#tab-bag").click();
  await tap("pick-bandage");
  await page.locator("#panel").getByRole("button", { name: "Do kurtki" }).click();
  await expect(page.locator("#panel")).toContainText("Kurtka z kieszeniami 1/6");
  await shot("kieszenie");
  // Butla na plecach: plecak zostaje na ziemi, a bandaż w kurtce.
  await page.locator("#tab-clothes").click();
  await tap("spot-back");
  await page.locator("#panel").getByRole("button", { name: "Załóż" }).first().click();
  await expect(page.locator("#log")).toContainText("Butle zajmują plecy");
  await expect(page.locator('#panel [data-key="spot-back"]')).toContainText("Butla");
  await expect(page.locator('#panel [data-key="spot-left"]')).toHaveCount(0);
  await shot("ubranie-nurek");
  await page.locator("#tab-bag").click();
  await expect(page.locator("#panel")).toContainText("Kurtka z kieszeniami 1/6");
  await shot("kieszenie-nurek");
  expect(errors).toEqual([]);
});

test("plecaki: zdejmowanie z rzeczami, drugi w rękach i zamiana", async ({ page }, info) => {
  page.setDefaultTimeout(15_000);
  const errors = collectErrors(page), key = (name: string) => page.locator(`#panel [data-key="${name}"]`), stores = () => page.evaluate((k) => (JSON.parse(localStorage.getItem(k)!).state as GameState).stores.map(({ kind, items }) => `${kind}:${items.map(({ id }) => id).join("+")}`), SAVE_KEY);
  await resume(page, { inventory: [{ id: "hidePack", quantity: 1 }, { id: "bottle", quantity: 1 }, { id: "stone", quantity: 5 }, { id: "stick", quantity: 3 }], hand: null, buildings: [], stores: [] });
  await page.locator("#bag-open").click();
  await expect(page.locator("#panel")).toContainText("Plecak 3/38");
  await expect(page.locator("#panel")).toContainText("Kieszenie 8 + plecak 30");
  await page.screenshot({ path: `test-results/plecak-na-plecach-${info.project.name}.png` });
  // Zdejmuje się go w „Ubraniu”, bo w plecaku mają być widoczne od razu rzeczy.
  await page.locator("#tab-clothes").click();
  await key("spot-back").click();
  await key("pack-off").click();
  await page.locator("#tab-bag").click();
  await expect(page.locator("#panel")).toContainText("Kieszenie 1/8");
  await expect.poll(stores).toEqual(["hidePack:stone+stick"]);
  await page.locator("#panel-close").click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `test-results/plecak-lezy-${info.project.name}.png` });
  // Drugi plecak na plecach, a pierwszy, pełny, w rękach.
  await resume(page, { inventory: [{ id: "backpack", quantity: 1 }, { id: "hidePack", quantity: 1 }, { id: "stone", quantity: 5 }], hand: null, buildings: [], stores: [] });
  await page.locator("#bag-open").click();
  await page.locator("#tab-clothes").click();
  await key("spot-back").click();
  await key("pack-arms").click();
  await expect(page.locator("body")).toHaveAttribute("data-arms", "0");
  await expect.poll(stores).toEqual(["hidePack:stone"]);
  await page.keyboard.down("KeyS");
  await page.waitForTimeout(1200);
  await page.keyboard.up("KeyS");
  await page.screenshot({ path: `test-results/dwa-plecaki-${info.project.name}.png` });
  // Zamiana: plecak z rąk idzie na plecy, a ten z pleców do rąk.
  await page.locator("#bag-open").click();
  await key("pack-on").first().click();
  await expect.poll(stores).toEqual(["backpack:"]);
  await expect(page.locator("body")).toHaveAttribute("data-arms", "0");
  await carries(page, "stone", 5);
  expect(errors).toEqual([]);
});

test("syfon: przez wodę przepływa się na niższy poziom jaskini, a plan go dorysowuje", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), { siphon } = createInterior(7, OLD_SITES).levels[0]!, { mouth, chamber } = siphon;
  await open(page, `&miejsce=${OLD_SITES}&x=${mouth.x}&z=${mouth.z + 1}&kat=0&spokoj&mam=torch`);
  await expect(page.locator("#notice")).toContainText("Syfon, za nim niższy poziom");
  await page.keyboard.down("KeyW");
  await expect(body).toHaveClass(/in-tunnel/, { timeout: 40_000 });
  await expect(page.locator("#notice")).toContainText("Nad tobą jest skała", { timeout: 40_000 });
  await page.keyboard.up("KeyW");
  await page.screenshot({ path: `test-results/syfon-${info.project.name}.png` });
  // Druga połowa: ostatni prosty odcinek pod wodą i wyjście na niższym poziomie. Zakręty przepływa test zasad.
  await open(page, `&miejsce=${OLD_SITES}&x=${chamber.x}&z=${chamber.z + 20}&kat=0&spokoj&mam=torch`);
  await expect(body).toHaveClass(/in-tunnel/);
  const from = await position(page);
  await page.keyboard.down("KeyW");
  await expect(body).not.toHaveClass(/in-tunnel/, { timeout: 60_000 });
  await page.keyboard.up("KeyW");
  const to = await position(page);
  expect(Math.hypot(to[0] - from[0], to[1] - from[1])).toBeGreaterThan(8);
  await page.screenshot({ path: `test-results/nizszy-poziom-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("rozdzielanie stosów: osobne okienka, zniszczony nóż do ręki i powrót na wspólny stos", async ({ page }, info) => {
  page.setDefaultTimeout(15_000);
  const errors = collectErrors(page), key = (name: string) => page.locator(`#panel [data-key="${name}"]`), own = page.locator('#panel [data-key^="pick-stone-own"]');
  await resume(page, { inventory: [{ id: "stone", quantity: 5 }, { id: "knife", quantity: 1, wear: 10 }, { id: "knife", quantity: 1, wear: 80 }, { id: "knife", quantity: 1 }], hand: null, buildings: [] });
  await page.locator("#bag-open").click();
  await key("pick-stone").click();
  await key("part").click();
  await key("part-more").click();
  await key("part-go").click();
  await expect(own).toHaveCount(1);
  await expect(own).toContainText("2");
  // Po rozdzieleniu karta znika, żeby nie zasłaniała nowych okienek.
  await expect(page.locator("#panel .picked")).toHaveCount(0);
  await key("pick-stone").click();
  await key("part").click();
  await key("part-each").click();
  await expect(own).toHaveCount(4);
  await own.filter({ hasText: "2" }).click();
  await key("part-join").click();
  await expect(key("pick-stone")).toContainText("2");
  // Każdy nóż ma swój stan, a do ręki trafia wskazany.
  await key("pick-knife").click();
  await page.locator("#panel .picked").getByRole("button", { name: "Rozdziel: każda osobno" }).click();
  const knives = page.locator('#panel [data-key^="pick-knife-own"]');
  await expect(knives).toHaveCount(3);
  await page.screenshot({ path: `test-results/stosy-${info.project.name}.png` });
  await knives.filter({ hasText: "stan 20" }).click();
  await key("grip-knife").click();
  await expect(page.locator("body")).toHaveAttribute("data-hand", "knife");
  // Nóż z ręki nie leży już w plecaku.
  await expect(knives).toHaveCount(2);
  await expect(key("held-knife")).toBeVisible();
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  expect(errors).toEqual([]);
});

test("mapa: przycisk pokazuje odkryty teren wzdłuż drogi i miejsce gracza", async ({ page }, info) => {
  const errors = collectErrors(page), map = page.locator(".land-map");
  await page.goto("?heks=0&x=60&z=125&kat=200&godzina=11&spokoj&mam=map");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await page.locator("#map-open").click();
  await expect(map).toBeVisible();
  await expect(map).toContainText("Plaża Rozbitków");
  expect(await map.locator("clipPath path").getAttribute("d")).toContain("M");
  const near = await map.getAttribute("viewBox");
  await page.locator('#panel [data-key="map-out"]').click();
  expect(await map.getAttribute("viewBox")).not.toBe(near);
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `test-results/mapa-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("własny znak na mapie: dotknięcie wybiera miejsce, a krzyżyk ma podpis i da się go zabrać", async ({ page }, info) => {
  const errors = collectErrors(page), map = page.locator(".land-map"), panel = page.locator("#panel"), text = page.getByLabel("Podpis znaku");
  await page.goto("?heks=0&x=60&z=125&kat=200&godzina=11&spokoj");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await page.locator("#map-open").click();
  await expect(panel).toContainText("Twoje znaki: 0");
  const box = (await map.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.42);
  await expect(map.locator(".spot")).toHaveCount(1);
  // Litery trafiają do podpisu, a nie do sterowania.
  await text.click();
  await page.keyboard.type("dwa mango");
  await expect(text).toHaveValue("dwa mango");
  await page.locator('#panel [data-key="pin-save"]').click();
  await expect(panel).toContainText("Twoje znaki: 1");
  await expect(map.locator(".pins")).toContainText("dwa mango");
  for (const height of await page.locator("#panel button, #panel input").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  expect(await page.locator("#panel-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: `test-results/znaki-${info.project.name}.png` });
  // Pole podpisu przewinęło okno, więc krzyżyk jest już gdzie indziej.
  await map.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const cross = (await map.locator(".cross").last().boundingBox())!;
  await page.mouse.click(cross.x + cross.width / 2, cross.y + cross.height / 2);
  await expect(text).toHaveValue("dwa mango");
  await page.locator('#panel [data-key="pin-remove"]').click();
  await expect(panel).toContainText("Twoje znaki: 0");
  await expect(map.locator(".cross")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("o świcie i o zmroku napisy wiszą tak długo, żeby zdążyć je przeczytać", async ({ page }) => {
  await resume(page, { day: 3, minute: 20 * 60 - 1 });
  const lines = page.locator("#log p"), night = lines.filter({ hasText: "Zapadła noc" });
  await expect(night).toBeVisible({ timeout: 30_000 });
  // Jednym zapytaniem w stronie, bo między wyszukaniem a odczytem najstarszy napis potrafi zniknąć.
  const lives = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("#log p")].map((one) => ({ length: one.textContent!.length, life: parseFloat(one.style.getPropertyValue("--life")) })));
  // Zwykłe czytanie to kilkanaście znaków na sekundę.
  for (const { length, life } of lives) expect(life).toBeGreaterThanOrEqual(Math.max(3200, length * 70));
  expect(Math.max(...lives.map(({ life }) => life))).toBeGreaterThan(5000);
  await expect(lines).toHaveCount(0, { timeout: 40_000 });
});

test("pieczenie na patyku: postać kuca, a przegapiona ryba się spala", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), action = page.locator("#action");
  await page.goto("?heks=1&x=95&z=128&kat=0&godzina=11&spokoj&ogniska&mam=fishOnStick");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  // Krótkimi krokami, bo na wolnym komputerze postać przeszłaby obok ogniska, zanim test puści klawisz.
  await expect(async () => {
    if (!(await action.textContent())?.includes("Ryba")) await page.keyboard.press("KeyW", { delay: 150 });
    await page.waitForTimeout(400);
    expect(await action.textContent()).toContain("Ryba");
  }).toPass({ timeout: 40_000 });
  await action.click();
  await expect(page.locator("#stove-text")).toContainText("surowe");
  const stop = page.locator("#stove-stop");
  expect((await stop.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/pieczenie-${info.project.name}.png` });
  // Surową rybę można zabrać z powrotem.
  await stop.click();
  await expect(page.locator("#stove")).toBeHidden();
  await expect(action).toContainText("Ryba");
  await action.click();
  await expect(page.locator("#log")).toContainText("Spalone na węgiel", { timeout: 90_000 });
  expect(errors).toEqual([]);
});

test("mięso: najpierw struganie patyka, potem jeden kawałek na patyk, a na końcu ogień", async ({ page }, info) => {
  const errors = collectErrors(page), doing = page.locator("#work-text");
  await page.goto("?heks=1&x=95&z=128&kat=0&godzina=11&spokoj&ogniska=campfire&mam=meat");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await page.locator("#action").click();
  await page.locator('#panel [data-recipe="roastMeat"] button:not(.more)').first().click();
  await expect(doing).toHaveText("Krok 1 z 2: Struganie patyka", { timeout: 20_000 });
  await page.screenshot({ path: `test-results/struganie-${info.project.name}.png` });
  await expect(doing).toHaveText("Krok 2 z 2: Mięso na patyku", { timeout: 20_000 });
  await page.screenshot({ path: `test-results/nabijanie-${info.project.name}.png` });
  await expect(page.locator("#stove-text")).toContainText("surowe", { timeout: 20_000 });
  expect(errors).toEqual([]);
});

test("broń do walki: wybrany łuk sam strzela, a po walce wraca siekiera", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), action = page.locator("#action"), key = (name: string) => page.locator(`#panel [data-key="${name}"]`);
  await page.goto("?heks=1&x=95&z=128&kat=0&godzina=11&spokoj&stwor=wildBoar&dalej=14&obok=-15&mam=cutlass,bow,axe");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await page.locator("#bag-open").click();
  await key("weapon-slot").click();
  expect((await key("weapon-bow").boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `test-results/bron-${info.project.name}.png` });
  await key("weapon-bow").click();
  await expect(key("weapon-slot")).toContainText("Łuk");
  await page.locator("#panel-close").click();
  await expect(body).toHaveAttribute("data-hand", "axe");
  // Podejście do dzika: gdy ruszy, łuk jest już w ręce, a przycisk strzela.
  await page.keyboard.down("KeyW");
  await expect(action).toContainText("Strzelaj", { timeout: 60_000 });
  await page.keyboard.up("KeyW");
  await expect(body).toHaveAttribute("data-hand", "bow");
  // Na szerokim ekranie klatki idą wolno, więc kliknięcie dostaje czas, a po śmierci dzika przycisk jest już od czego innego.
  const alive = async () => /wildBoar:(?!dead)/.test((await body.getAttribute("data-beasts")) ?? "");
  await expect(async () => { if (await alive()) { await action.click({ timeout: 8000 }); await page.waitForTimeout(700); } expect(await alive()).toBe(false); }).toPass({ timeout: 100_000 });
  expect(errors).toEqual([]);
});

test("wyszukiwarka w recepturach: igła bez polskich liter, szycie i literówka", async ({ page }, info) => {
  const errors = collectErrors(page), field = page.getByRole("textbox", { name: "Szukaj w recepturach" }), titles = page.locator("#panel .found h4");
  await resume(page, { inventory: [{ id: "agave", quantity: 1 }, { id: "knife", quantity: 1 }] });
  await page.locator("#bag-open").click();
  await page.locator("#tab-craft").click();
  await field.fill("igla");
  await expect(titles.first()).toContainText("Igła");
  // Opis pokazuje dopiero „Rozwiń”.
  await page.locator('#panel [data-key="more-needle"]').click();
  await expect(page.locator("#panel .row").first()).toContainText("Sposoby:");
  await expect(page.locator("#panel .found")).toContainText("Do czego się przyda");
  // Zegar płynie, ale pole nie traci liter ani miejsca do pisania.
  await field.press("End");
  await page.waitForTimeout(1500);
  await field.pressSequentially("x");
  await expect(field).toHaveValue("iglax");
  await expect(field).toBeFocused();
  await field.fill("SZYCIE");
  await expect(titles.nth(1)).toContainText("Włókno");
  await page.screenshot({ path: `test-results/szukaj-${info.project.name}.png` });
  await field.fill("igal");
  await expect(titles.first()).toContainText("Igła");
  await page.getByRole("button", { name: "Zrób: Igła" }).click();
  await expect(page.locator("#log")).toContainText("Igła", { timeout: 30_000 });
  if (!(await page.locator("#panel").isVisible())) await page.locator("#bag-open").click();
  await page.locator("#tab-craft").click();
  await page.getByRole("button", { name: "Wyczyść" }).click();
  await expect(page.locator("[data-key=group-tools]")).toBeVisible();
  expect(errors).toEqual([]);
});

test("wyrzucanie: ze stosu wybiera się, ile sztuk zostawić na ziemi", async ({ page }, info) => {
  const errors = collectErrors(page), key = (id: string) => page.locator(`#panel [data-key="${id}"]`);
  await resume(page, { inventory: [{ id: "scrap", quantity: 12 }] });
  await page.locator("#bag-open").click();
  await key("pick-scrap").click();
  await page.locator(".picked").getByRole("button", { name: "Wyrzuć" }).click();
  await key("toss-range").fill("6");
  await key("toss-less").click();
  await expect(page.locator(".toss")).toContainText("5 z 12");
  await page.screenshot({ path: `test-results/wyrzucanie-${info.project.name}.png` });
  for (const height of await page.locator("#panel button").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  await key("toss-go").click();
  await carries(page, "scrap", 7);
  expect(errors).toEqual([]);
});

test("pełny plecak: zrobiona siekiera leży przed graczem i da się ją podnieść", async ({ page }, info) => {
  const errors = collectErrors(page), junk = Array.from({ length: 24 }, (_, i) => ({ id: i ? ("pliers" as const) : ("knife" as const), quantity: i ? 20 : 1 }));
  await resume(page, { inventory: [{ id: "stick", quantity: 9 }, { id: "stone", quantity: 9 }, { id: "twine", quantity: 9 }, ...junk] });
  await book(page);
  await page.getByRole("button", { name: "Zrób: Siekiera" }).click();
  await expect(page.locator("#log")).toContainText("leży przed tobą: Siekiera", { timeout: 60_000 });
  await expect(page.locator("body")).toHaveAttribute("data-laid", /axe:1/);
  if (await page.locator("#panel-close").isVisible()) await page.locator("#panel-close").click();
  await expect(page.locator("#action")).toContainText("Podnieś");
  await page.screenshot({ path: `test-results/pelny-plecak-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("krew: ranny zostawia ślady, a opatrunek je kończy", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), stains = async () => Number(await body.getAttribute("data-blood"));
  await page.goto("./?heks=1&spokoj&rany&godzina=12");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 45_000 });
  await expect.poll(stains, { timeout: 30_000 }).toBeGreaterThan(1);
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(4000);
  await page.keyboard.up("KeyW");
  await expect.poll(stains, { timeout: 30_000 }).toBeGreaterThan(5);
  await page.screenshot({ path: `test-results/krew-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("rzeczy przenosi się po wybranej liczbie, także ze skrzyni prosto do kosza", async ({ page }, info) => {
  const errors = collectErrors(page), near = (dx: number) => ({ zone: 0, x: slipway.x + dx, z: slipway.z + 1.4, turn: 0 });
  await resume(page, { position: slipway, inventory: [{ id: "stick", quantity: 7 }], stores: [{ kind: "chest", items: [{ id: "wood", quantity: 8 }], ...near(0) }, { kind: "basket", items: [], ...near(1.3) }] });
  await page.locator("#bag-open").click();
  await page.locator("[data-key=mode-move]").click();
  await page.locator("[data-key=box-store1]").click();
  await page.locator("[data-key=in-stick-0]").click();
  // Suwak stoi na całym stosie, a strzałki i przeciąganie dobierają liczbę.
  await expect(page.locator(".tiles .toss")).toContainText("7 z 7");
  await page.locator("[data-key=move-range]").fill("2");
  await page.locator("[data-key=move-less]").click();
  await expect(page.locator(".tiles .toss")).toContainText("1 z 7");
  for (const height of await page.locator(".tiles .toss :is(button, input)").evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetHeight))) expect(height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `test-results/przenoszenie-${info.project.name}.png` });
  await page.locator("[data-key=move-go]").click();
  await carries(page, "stick", 6);
  await page.locator("[data-key=upper-store0]").click();
  await page.locator("[data-key=in-wood-0]").click();
  await page.locator("[data-key=move-range]").fill("4");
  await page.locator("[data-key=move-go]").click();
  await expect(page.locator("[data-key=out-wood-0]")).toContainText("4");
  await expect(page.locator("[data-key=in-wood-0]")).toContainText("4");
  expect(errors).toEqual([]);
});

test("otwiera się ta skrzynia, na którą patrzy gracz, nawet tuż przy drugiej i przy drzewie", async ({ page }, info) => {
  const errors = collectErrors(page), walker = createWalker(field, items), body = page.locator("body"), action = page.locator("#action"), way = (200 * Math.PI) / 180 + Math.PI;
  // Gracz ma drzewo tuż obok, a przed sobą dwie skrzynie bok w bok.
  const spot = items.filter((o) => o.kind === "tree").flatMap((o) => Array.from({ length: 12 }, (_, i) => ({ tree: o, at: { x: o.x + Math.sin(i / 1.91) * (o.radius + 1), z: o.z + Math.cos(i / 1.91) * (o.radius + 1) } })))
    .find(({ tree, at }) => walker.nearest(at)?.id === tree.id && Math.sin(way) * (tree.x - at.x) + Math.cos(way) * (tree.z - at.z) < 0.2 && walker.clearLine(at, { x: at.x + Math.sin(way) * 2.6, z: at.z + Math.cos(way) * 2.6 }))!.at;
  const box = (aside: number, things: { id: "stone" | "wood" | "twine"; quantity: number }[]) => ({ kind: "chest" as const, zone: 0, turn: way + Math.PI, x: spot.x + Math.sin(way) * 1.4 + Math.cos(way) * aside, z: spot.z + Math.cos(way) * 1.4 - Math.sin(way) * aside, items: things });
  await resume(page, { position: spot, inventory: [{ id: "stick", quantity: 2 }], stores: [box(1.1, [{ id: "wood", quantity: 3 }, { id: "twine", quantity: 3 }]), box(0, [{ id: "stone", quantity: 5 }])] });
  await expect(action).toContainText("Skrzynia 1/16");
  // Duży przycisk od razu otwiera skrzynię, a „Podnieś” stoi nad nim bez dotykania.
  await expect(page.locator("#action-verb")).toHaveText("Otwórz");
  await expect(page.locator("#box-carry")).toBeVisible();
  await page.screenshot({ path: `test-results/skrzynia-przy-drzewie-${info.project.name}.png` });
  // Życzenie właściciela: kółka stoją w słupku nad dużym przyciskiem, a u góry oko w rzędzie z biegiem.
  type Spot = { x: number; y: number };
  const middle = async (id: string) => { const box = (await page.locator(id).boundingBox())!; return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; };
  await expect(page.locator("#box-carry")).toBeVisible();
  await page.waitForTimeout(300);
  const [main, carry, bag, book, eye, sneak, run] = await Promise.all(["#action", "#box-carry", "#bag-open", "#recipes-open", "#own-eyes", "#sneak", "#run"].map(middle)) as [Spot, Spot, Spot, Spot, Spot, Spot, Spot];
  expect(Math.abs(carry.x - main.x)).toBeLessThan(3);
  expect(carry.y).toBeLessThan(main.y - 70);
  // Plecak leży na dole, między joystickiem a dużym przyciskiem.
  expect(bag.x).toBeLessThan(main.x - 90);
  expect(bag.y - book.y).toBeGreaterThan(200);
  expect(eye.y).toBeCloseTo(run.y, 0);
  expect(sneak.y).toBeCloseTo(run.y, 0);
  await page.screenshot({ path: `test-results/przyciski-skrzyni-${info.project.name}.png` });
  await action.click();
  await expect(page.locator("[data-key=out-stone-0]")).toBeVisible();
  // Rzecz trafia właśnie do niej, a do sąsiedniej przełącza się jednym dotknięciem.
  await page.locator("[data-key=in-stick-0]").click();
  await page.locator("[data-key=move-go]").click();
  await expect(page.locator("[data-key=out-stick-0]")).toBeVisible();
  await page.locator("[data-key=box-store0]").click();
  await expect(page.locator("[data-key=out-wood-0]")).toBeVisible();
  await page.locator("#panel-close").click();
  await expect(body).toHaveAttribute("data-lids", "2");
  expect(errors).toEqual([]);
});

test("krzak można połamać na patyki", async ({ page }, info) => {
  const errors = collectErrors(page), walker = createWalker(field, items);
  const bush = items.find((o) => { const at = { x: o.x, z: o.z + 0.9 }; return o.kind === "bush" && walker.arrival(at).x === at.x && !walker.nearest(at) && walker.bushAt(at)?.id === o.id; })!;
  await resume(page, { position: { x: bush.x, z: bush.z + 0.9 }, inventory: [] });
  await expect(page.locator("#action")).toContainText("Połam");
  await page.screenshot({ path: `test-results/krzak-${info.project.name}.png` });
  await page.locator("#action").click();
  await carries(page, "stick", undefined, 45_000);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
  await page.screenshot({ path: `test-results/polamany-krzak-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("gołą pięścią da się zranić spokojnego żółwia", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body");
  await page.goto("?heks=1&x=95&z=128&kat=0&godzina=11&stwor=turtle&dalej=1.4&spokoj");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await expect(body).toHaveAttribute("data-hand", "");
  // Żółw nie jest płochliwy, ale chodzi, więc cios pada w tej samej klatce, w której pojawia się przycisk.
  await page.evaluate(() => {
    const look = () => {
      const action = document.getElementById("action")!, verb = document.getElementById("action-verb")!.textContent!;
      if (!action.hidden && /Zaskocz|Uderz/.test(verb)) action.click();
      if (document.body.dataset.blood === "0") requestAnimationFrame(look);
    };
    look();
  });
  // Rana krwawi, a żółw ucieka. Tuszę sprawdzają testy zasad.
  await expect(body).not.toHaveAttribute("data-blood", "0", { timeout: 40_000 });
  await page.screenshot({ path: `test-results/zolw-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("muszla trzymana w ręce rozbija się o skałę na ostrze", async ({ page }, info) => {
  const errors = collectErrors(page), walker = createWalker(field, items);
  const spot = items.filter(({ kind }) => kind === "rock" || kind === "boulder").map((o) => ({ x: o.x, z: o.z + o.radius + 1 })).find((at) => walker.arrival(at).x === at.x && walker.arrival(at).z === at.z && walker.rockAt(at))!;
  await resume(page, { position: spot, inventory: [{ id: "shell", quantity: 1 }], hand: "shell" });
  await expect(page.locator("#action")).toContainText("Rozbij");
  await page.screenshot({ path: `test-results/muszla-${info.project.name}.png` });
  await page.locator("#action").click();
  await carries(page, "shellBlade", 1);
  await expect(page.locator("body")).toHaveAttribute("data-hand", "shellBlade");
  expect(errors).toEqual([]);
});

test("tykwa z dżungli: zjedzona zostawia naczynie na wodę", async ({ page }, info) => {
  const errors = collectErrors(page), home = zoneCenter(1), walker = createWalker(field, jungleItems), panel = page.locator("#panel");
  const spot = jungleItems.filter(({ kind }) => kind === "gourdVine").map(({ x, z }) => ({ x, z: z + 1 })).find((p) => jungleItems.find(({ id }) => id === walker.nearest(p)?.id)?.kind === "gourdVine")!;
  await open(page, `&heks=1&x=${spot.x - home.x}&z=${spot.z - home.z}&kat=0&godzina=11&spokoj`);
  await expect(page.locator("#action-verb")).toHaveText("Zbierz");
  await page.screenshot({ path: `test-results/tykwy-${info.project.name}.png` });
  await page.keyboard.press("KeyE");
  await expect(page.locator("#log")).toContainText(/tykwa/i, { timeout: 20_000 });
  await page.locator("#bag-open").click();
  await page.locator("[data-key=pick-gourd]").click();
  await page.locator("[data-key=eat-gourd]").click();
  await carries(page, "gourdFlask", 1, 20_000);
  await page.locator("#bag-open").click();
  await expect(panel).toContainText("Naczynie z tykwy");
  expect(errors).toEqual([]);
});

test("rzeczy bierze się prosto z plecaka: jeden przycisk, bez rąk i pleców", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), panel = page.locator("#panel"), key = (name: string) => panel.locator(`[data-key="${name}"]`);
  await resume(page, { position: slipway, inventory: [{ id: "hidePack", quantity: 1 }, { id: "axe", quantity: 1 }, { id: "woodShield", quantity: 1 }, { id: "stone", quantity: 3 }], stores: [{ kind: "sack", zone: 0, x: slipway.x + 0.3, z: slipway.z + 1.2, turn: 0, items: [] }] });
  await page.locator("#bag-open").click();
  await expect(panel).toContainText("Plecak 3/");
  for (const gone of ["palm-left", "palm-right", "palm-back"]) await expect(key(gone)).toHaveCount(0);
  await key("pick-axe").click();
  await key("grip-axe").click();
  await expect(body).toHaveAttribute("data-hand", "axe");
  await expect(panel).toContainText("Plecak 2/");
  await key("pick-woodShield").click();
  await key("grip-woodShield").click();
  await expect(body).toHaveAttribute("data-offhand", "woodShield");
  await page.screenshot({ path: `test-results/uzyj-${info.project.name}.png` });
  // Pusty worek z ziemi chowa się do plecaka i zajmuje tam jedno miejsce.
  await key("ground-tuck-0").click();
  await expect(panel).toContainText("Plecak 2/");
  await expect(key("pick-sack")).toHaveCount(1);
  for (const box of await panel.locator("button").evaluateAll((all) => all.map((b) => [b.getBoundingClientRect().height, b.getBoundingClientRect().right]))) { expect(box[0]).toBeGreaterThanOrEqual(44); expect(box[1]).toBeLessThanOrEqual(page.viewportSize()!.width); }
  expect(errors).toEqual([]);
});

test("niesiona skrzynia spada na ziemię, gdy atakuje dzik i gracz chwyta broń", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), action = page.locator("#action");
  // Tak blisko dzik zauważa każdego, nawet kogoś, kto stoi za nim bez ruchu.
  await page.goto("?heks=1&x=95&z=128&kat=0&godzina=11&skrzynie=1&stwor=wildBoar&dalej=1.1&obok=60&spokoj&mam=spear");
  await page.locator("#bag-open").click();
  await page.locator('[data-key="lift"]').click();
  await expect(body).toHaveAttribute("data-arms", "0");
  await expect(action).toContainText("Uderz", { timeout: 60_000 });
  await page.screenshot({ path: `test-results/ladunek-w-walce-${info.project.name}.png` });
  await action.click();
  await expect(body).toHaveAttribute("data-arms", "");
  await expect(body).toHaveAttribute("data-hand", "spear");
  await expect(page.locator("#log")).toContainText("leży na ziemi");
  await page.screenshot({ path: `test-results/ladunek-spadl-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("palisada: rysowanie po ziemi zostawia znacznik, a pale wkopuje się przy nim", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), box = page.viewportSize()!;
  await open(page, "&heks=1&x=95&z=128&kat=0&godzina=11&spokoj&mam=axe,wood,twine,hammer");
  await page.locator("#bag-open").click();
  await page.locator("#tab-craft").click();
  await page.locator('[data-key="group-defence"]').click();
  await page.locator('[data-key="draw-fence"]').click();
  await expect(page.locator("#fencing")).toBeVisible();
  expect((await page.locator("#fence-done").boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(600);
  // Tuż przed postacią, która stoi na środku ekranu.
  await page.mouse.move(box.width * 0.2, box.height * 0.42);
  await page.mouse.down();
  for (const x of [0.35, 0.5, 0.65, 0.8]) { await page.mouse.move(box.width * x, box.height * 0.42, { steps: 4 }); await page.waitForTimeout(250); }
  await page.mouse.up();
  await expect(page.locator("#fence-text")).toContainText("odcin");
  await page.screenshot({ path: `test-results/palisada-rysunek-${info.project.name}.png` });
  await page.locator("#fence-done").click();
  await expect(page.locator("#log")).toContainText("Znacznik gotowy");
  await page.keyboard.press("KeyW", { delay: 500 });
  await expect(action).toContainText("Wkop pale", { timeout: 15_000 });
  await page.screenshot({ path: `test-results/palisada-znacznik-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("pasek szybkiego dostępu: dotknięcie bierze narzędzie do ręki, a w plecaku przestawia się jego miejsce", async ({ page }, info) => {
  const errors = collectErrors(page), bar = page.locator("#quickbar");
  await open(page, "&heks=1&x=95&z=128&kat=0&godzina=11&spokoj&mam=axe,spear");
  await expect(bar).toBeVisible();
  const spear = bar.getByRole("button", { name: "Włócznia" });
  await spear.click();
  await expect(spear).toHaveAttribute("aria-pressed", "false");
  await spear.click();
  await expect(spear).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: `test-results/pasek-${info.project.name}.png` });
  // Drugie dotknięcie tego samego chowa je, więc osobnego miejsca na puste ręce nie ma.
  await expect(bar.locator("button")).toHaveCount(6);
  await page.locator("#bag-open").click();
  await page.locator('button[data-key="pick-axe"]').click();
  await page.locator('button[data-key="quick-4"]').click();
  await expect(bar.locator("button").nth(4)).toHaveAttribute("aria-label", "Siekiera");
  await page.screenshot({ path: `test-results/pasek-plecak-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("legowisko: przycisk od razu kładzie postać, bez okna snu", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), body = page.locator("body");
  await open(page, "&heks=1&x=95&z=128&kat=0&godzina=11&spokoj&lozka=cot");
  await expect(action).toContainText("Połóż się");
  await action.click();
  await expect(page.locator("#bed")).toBeHidden();
  await expect(body).toHaveAttribute("data-berth", "cot");
  await expect(action).toContainText("Wstań");
  await page.waitForTimeout(900);
  await page.screenshot({ path: `test-results/lozko-${info.project.name}.png` });
  await action.click();
  await expect(action).toContainText("Połóż się");
  expect(errors).toEqual([]);
});

test("kontener po sztormie: wchodzi się do środka, a odkręcona ściana znika i zostaje po niej dziura", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), action = page.locator("#action"), land = createLand(7), { zone } = cratesAshore({ seed: 7, storms: 1, stormed: 9, day: 9 })[0]!, crate = findsOn(land, zone, scatterField(land, zone), { storms: 1, day: 9, stormed: 9 }).find(({ kind }) => kind === "seaCrate")!, { x: cx, z: cz } = zoneCenter(zone);
  const at = (from: { x: number; z: number }, to: { x: number; z: number }) => { const p = fromCrate(crate, from), q = fromCrate(crate, to); return `&heks=${zone}&x=${p.x - cx}&z=${p.z - cz}&kat=${(Math.atan2(p.x - q.x, p.z - q.z) * 180) / Math.PI}&godzina=11&poburzy&pogoda=sunny&spokoj&mam=wrench`; };
  const said = await recordLog(page);
  await open(page, at({ x: 1.2, z: 3.2 }, { x: 1.2, z: 0 }));
  await expect.poll(said, { timeout: 40_000 }).toContain("stoi kontener");
  await expect(action).toContainText("Ściana kontenera");
  await page.screenshot({ path: `test-results/kontener-${info.project.name}.png` });
  const bag = await body.getAttribute("data-bag");
  await action.click();
  await expect(body).not.toHaveAttribute("data-bag", bag!, { timeout: 45_000 });
  await expect.poll(said).toContain("Złom");
  await page.screenshot({ path: `test-results/kontener-dziura-${info.project.name}.png` });
  // Skrzynia w głębi otwiera się dopiero ze środka.
  await open(page, at({ x: -1.6, z: 0 }, { x: -4.5, z: 0 }));
  await expect(page.locator("#notice")).toContainText("Strefa fal");
  await page.screenshot({ path: `test-results/kontener-srodek-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("łopata w ręce: dołek na wodę, pogłębianie i picie", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), land = createLand(7), walker = createWalker(land, scatterField(land, 1)), { x: cx, z: cz } = zoneCenter(1);
  // Wolna polana z dala od morza, na której nic innego nie woła o uwagę.
  const spot = Array.from({ length: 1600 }, (_, i) => ({ x: cx + (i % 40) * 5 - 100, z: cz + Math.floor(i / 40) * 5 - 100 })).find((p) => land.shoreAt(p.x, p.z) > 45 && walker.arrival(p).x === p.x && !walker.nearest(p) && walker.storeSpot(p, { x: 0, z: -1 }, 1.4) !== null)!;
  const inventory: GameState["inventory"] = [{ id: "shovel", quantity: 1 }, { id: "stone", quantity: 13 }];
  await resume(page, { zone: 1, position: spot, hand: "shovel", inventory, thirst: 40, hunger: 90, stamina: 100 });
  await expect(action).toContainText("Dołek na wodę");
  await page.screenshot({ path: `test-results/kopanie-${info.project.name}.png` });
  await action.click();
  await stepUntilFree(page);
  await action.click();
  // Zwykły przycisk służy do wody, a rozbudowa ma własny, więc dołek da się pogłębić także wtedy, gdy czeka na wodę.
  const upgrade = page.locator("#upgrade");
  // Świeży dołek jest pusty: woda podejdzie dopiero po dwóch godzinach.
  await expect(action).toContainText("pusto, woda za 2 godz.", { timeout: 60_000 });
  await expect(upgrade).toBeVisible();
  await expect(upgrade).toContainText("Pogłęb");
  await page.screenshot({ path: `test-results/dolek-${info.project.name}.png` });
  await upgrade.click();
  await expect(action).toContainText("Studzienka 2/5", { timeout: 80_000 });
  await page.screenshot({ path: `test-results/studzienka-${info.project.name}.png` });
  await action.click();
  await expect(action).toContainText("Studzienka 1/5", { timeout: 30_000 });
  expect(errors).toEqual([]);
});

test("pień z rąk dokłada się do studni, a księgę otwiera przycisk na ekranie", async ({ page }, info) => {
  const errors = collectErrors(page), land = createLand(7), walker = createWalker(land, scatterField(land, 1)), { x: cx, z: cz } = zoneCenter(1);
  const spot = Array.from({ length: 1600 }, (_, i) => ({ x: cx + (i % 40) * 5 - 100, z: cz + Math.floor(i / 40) * 5 - 100 })).find((p) => land.shoreAt(p.x, p.z) > 45 && walker.arrival(p).x === p.x && walker.arrival(p).z === p.z && !walker.nearest(p))!;
  await resume(page, { zone: 1, position: spot, minute: 660, weather: "sunny", carrying: "trunk", inventory: [], buildings: [{ id: "dugWell", zone: 1, x: spot.x, z: spot.z - 1.8, turn: 0, water: 5 }] });
  const upgrade = page.locator("#upgrade"), recipes = page.locator("#recipes-open");
  await expect(upgrade).toBeVisible({ timeout: 60_000 });
  await expect(upgrade).toContainText("Dołóż pień");
  await page.screenshot({ path: `test-results/dolozenie-${info.project.name}.png` });
  await upgrade.click();
  await expect(page.locator("body")).toHaveAttribute("data-carrying", "", { timeout: 60_000 });
  await expect(upgrade).toContainText("Pogłęb");
  expect((await recipes.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await recipes.click();
  await expect(page.locator("#tab-craft")).toHaveAttribute("aria-selected", "true");
  expect(errors).toEqual([]);
});

test("z patykiem w ręce przy ognisku jest kółko „Dołóż”", async ({ page }, info) => {
  const errors = collectErrors(page), land = createLand(7), walker = createWalker(land, scatterField(land, 1)), { x: cx, z: cz } = zoneCenter(1);
  const spot = Array.from({ length: 1600 }, (_, i) => ({ x: cx + (i % 40) * 5 - 100, z: cz + Math.floor(i / 40) * 5 - 100 })).find((p) => land.shoreAt(p.x, p.z) > 45 && walker.arrival(p).x === p.x && walker.arrival(p).z === p.z && !walker.nearest(p))!;
  await resume(page, { zone: 1, position: spot, minute: 660, weather: "sunny", hand: "stick", inventory: [{ id: "stick", quantity: 2 }], buildings: [{ id: "campfire", zone: 1, x: spot.x, z: spot.z - 1.8, turn: 0, fuel: 100 }] });
  const also = page.locator("#also"), action = page.locator("#action");
  await expect(also).toBeVisible({ timeout: 60_000 });
  await expect(also).toContainText("Dołóż");
  await expect(action).toContainText("Ognisko");
  // Kółko stoi nad dużym przyciskiem i oba są w zasięgu kciuka.
  const small = (await also.boundingBox())!, big = (await action.boundingBox())!;
  expect(small.width).toBeGreaterThanOrEqual(44);
  expect(small.x + small.width <= big.x + 8 || small.y + small.height <= big.y + 8).toBe(true);
  await page.screenshot({ path: `test-results/dokladanie-${info.project.name}.png` });
  await also.click();
  await expect(page.locator("#log")).toContainText(/ogni|drewn|pali/i, { timeout: 20_000 });
  await also.click();
  await expect(also).toBeHidden({ timeout: 20_000 });
  expect(errors).toEqual([]);
});

test("płot rozbiera się młotkiem z ręki, a materiały wracają", async ({ page }, info) => {
  const errors = collectErrors(page), land = createLand(7), walker = createWalker(land, scatterField(land, 1)), { x: cx, z: cz } = zoneCenter(1);
  const spot = Array.from({ length: 1600 }, (_, i) => ({ x: cx + (i % 40) * 5 - 100, z: cz + Math.floor(i / 40) * 5 - 100 })).find((p) => land.shoreAt(p.x, p.z) > 45 && walker.arrival(p).x === p.x && walker.arrival(p).z === p.z && !walker.nearest(p))!;
  await resume(page, { zone: 1, position: spot, minute: 660, weather: "sunny", hand: "hammer", inventory: [{ id: "hammer", quantity: 1 }], buildings: [{ id: "palisade", zone: 1, x: spot.x, z: spot.z - 1.6, turn: 0 }] });
  await expect(page.locator("#fold")).toContainText("Przenieś: palisada");
  await expect(page.locator("#raze")).toHaveText(/Rozbierz$/);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/lom-${info.project.name}.png` });
  await page.locator("#raze").click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/lom-praca-${info.project.name}.png` });
  await expect(page.locator("#log")).toContainText("Rozebrane: Palisada", { timeout: 20_000 });
  await expect(page.locator("#raze")).toBeHidden();
  expect(await page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings.length, SAVE_KEY)).toBe(0);
  expect(errors).toEqual([]);
});

test("stojak na skóry składa się, przenosi cieniem i rozstawia w nowym miejscu", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), land = createLand(7), walker = createWalker(land, scatterField(land, 1)), { x: cx, z: cz } = zoneCenter(1);
  const spot = Array.from({ length: 1600 }, (_, i) => ({ x: cx + (i % 40) * 5 - 100, z: cz + Math.floor(i / 40) * 5 - 100 })).find((p) => land.shoreAt(p.x, p.z) > 45 && walker.arrival(p).x === p.x && !walker.nearest(p) && [0, 1, 2, 3].every((i) => walker.spotProblem({ x: p.x + Math.sin(i * 1.57) * 2.3, z: p.z + Math.cos(i * 1.57) * 2.3 }, 0.9) === null))!;
  await resume(page, { zone: 1, position: spot, hand: "hammer", inventory: [{ id: "hammer", quantity: 1 }], buildings: [{ id: "rack", zone: 1, x: spot.x, z: spot.z - 2, turn: 0, hides: { count: 2, dried: 0 } }, { id: "spikes", zone: 1, x: spot.x + 2.4, z: spot.z, turn: 0 }] });
  // Przyciski przenoszenia pokazują się z młotkiem w ręce.
  const rack = () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings[0]!, SAVE_KEY);
  // Z dwóch rzeczy obok przycisk składa tę, na którą patrzy gracz, i ona świeci.
  const { width, height } = page.viewportSize()!, facing = (name: string) => expect(async () => {
    if (!(await page.locator("#fold").textContent())?.includes(name)) {
      await page.mouse.move(width * 0.5, height * 0.4);
      await page.mouse.down();
      await page.mouse.move(width * 0.5 + 70, height * 0.4, { steps: 4 });
      await page.mouse.up();
    }
    await expect(page.locator("#fold")).toContainText(name, { timeout: 700 });
  }).toPass({ timeout: 45_000 });
  await facing("Przenieś: zaostrzone pale");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/swieca-pale-${info.project.name}.png` });
  await facing("Przenieś: stojak na skóry");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/swieci-${info.project.name}.png` });
  await page.locator("#fold").click();
  await expect(action).toContainText("Rozstaw tu", { timeout: 45_000 });
  await expect(page.locator("#fold")).toBeHidden();
  // Odchodzi kawałek, a cień idzie z nim.
  await page.keyboard.down("KeyS");
  await page.waitForTimeout(4000);
  await page.keyboard.up("KeyS");
  await stepUntilFree(page);
  await page.locator("#place-turn").click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/przenoszenie-${info.project.name}.png` });
  await action.click();
  await expect(page.locator("#log")).toContainText("Stoi w nowym miejscu", { timeout: 45_000 });
  await expect.poll(async () => Math.hypot((await rack()).x - spot.x, (await rack()).z - spot.z + 2), { timeout: 20_000 }).toBeGreaterThan(1.5);
  expect((await rack()).hides).toEqual({ count: 2, dried: 0 });
  await page.screenshot({ path: `test-results/przeniesiony-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

/** Adres, który stawia gracza w miejscu `from` wraku i każe mu patrzeć na `to`. */
const aboard = (kind: "ship" | "freighter" | "plane", zone: number) => {
  const wreck = scatterField(createLand(7), zone).find((o) => o.kind === kind)!, { x: cx, z: cz } = zoneCenter(zone);
  return (from: { x: number; z: number }, to: { x: number; z: number }) => { const p = fromHulk(wreck, from), q = fromHulk(wreck, to); return `&heks=${zone}&x=${p.x - cx}&z=${p.z - cz}&kat=${(Math.atan2(p.x - q.x, p.z - q.z) * 180) / Math.PI}&godzina=11&spokoj`; };
};
test("do kutra na plaży wchodzi się przez dziurę w burcie, a z dziobowej kabiny drabina prowadzi na pokład", async ({ page }, info) => {
  // Na wolnej maszynie wspinaczka po drabinie trwa długo, bo gra liczy ją klatka po klatce.
  test.setTimeout(240_000);
  const errors = collectErrors(page), action = page.locator("#action"), at = aboard("ship", 5);
  await open(page, at({ x: -1.5, z: 9 }, { x: -1.5, z: 0 }));
  await page.screenshot({ path: `test-results/kuter-${info.project.name}.png` });
  // Po zaspie do ładowni.
  await page.keyboard.down("KeyW");
  await expect(action).toContainText("Skrzynka z narzędziami", { timeout: 40_000 });
  await page.keyboard.up("KeyW");
  await page.screenshot({ path: `test-results/kuter-w-srodku-${info.project.name}.png` });
  // Przez drzwi w grodzi do kabiny: otwierają się same, a za nimi czeka drabina.
  await open(page, at({ x: -3.4, z: 0 }, { x: -9, z: 0 }));
  await page.keyboard.down("KeyW");
  await expect(action).toContainText("Drabina", { timeout: 40_000 });
  await page.keyboard.up("KeyW");
  await expect(action).toContainText("Wejdź", { timeout: 60_000 });
  await page.screenshot({ path: `test-results/drabina-${info.project.name}.png` });
  await action.click();
  await expect(action).toContainText("Zejdź", { timeout: 60_000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/poklad-${info.project.name}.png` });
  await action.click();
  await expect(action).toContainText("Wejdź", { timeout: 60_000 });
  expect(errors).toEqual([]);
});
test("wrak samolotu i frachtowca: do kabiny prowadzą drzwi, a z ładowni schody na pokład", async ({ page }, info) => {
  const errors = collectErrors(page), plane = aboard("plane", 3), hold = aboard("freighter", 8), way = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
  await open(page, plane({ x: 9, z: 0 }, { x: 0, z: 0 }));
  await page.screenshot({ path: `test-results/samolot-${info.project.name}.png` });
  await open(page, plane({ x: -3.2, z: 0 }, { x: -9, z: 0 }));
  const before = await position(page);
  await page.keyboard.down("KeyW");
  await expect.poll(async () => way(await position(page), before), { timeout: 40_000 }).toBeGreaterThan(2.6);
  await page.keyboard.up("KeyW");
  await page.screenshot({ path: `test-results/kabina-${info.project.name}.png` });
  await open(page, hold({ x: 3.2, z: -2 }, { x: 9, z: -2 }));
  const below = await position(page);
  await page.keyboard.down("KeyW");
  await expect.poll(async () => way(await position(page), below), { timeout: 40_000 }).toBeGreaterThan(5);
  await page.keyboard.up("KeyW");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/frachtowiec-poklad-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("gwiazdy: nad morzem Orion i Gwiazda Polarna mają podpisy, a po opuszczeniu wzroku znikają", async ({ page }, info) => {
  const errors = collectErrors(page), stars = page.locator("#stars");
  await open(page, "&morze=raft&kat=90&godzina=21.7&wgore=50&spokoj");
  await expect(stars).toContainText("Orion", { timeout: 20_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/orion-${info.project.name}.png` });
  const label = (await stars.boundingBox())!, button = (await page.locator("#action").boundingBox())!;
  expect(label.x + label.width <= button.x || label.y + label.height <= button.y).toBe(true);
  await open(page, "&morze=raft&kat=0&godzina=4&dzien=9&wgore=20&spokoj");
  await expect(stars).toContainText("wskazuje północ", { timeout: 20_000 });
  await page.screenshot({ path: `test-results/polarna-${info.project.name}.png` });
  await open(page, "&morze=raft&kat=0&godzina=4&dzien=9&spokoj");
  await page.waitForTimeout(1500);
  await expect(stars).toBeHidden();
  expect(errors).toEqual([]);
});


test("dźwięki: kroki słychać, a głośność zmienia się w menu i zostaje", async ({ page }) => {
  const errors = collectErrors(page), body = page.locator("body");
  await page.goto("./?heks=0&x=0&z=95&kat=0&godzina=10&spokoj");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await page.keyboard.press("Shift");
  await page.keyboard.down("KeyW");
  await expect(body).toHaveAttribute("data-sounds", /step/, { timeout: 20_000 });
  await page.keyboard.up("KeyW");
  await expect(body).toHaveAttribute("data-ambient", /leaves/, { timeout: 20_000 });
  await page.goto("./?menu&debug");
  const [volume, figure, nature, music] = [0, 1, 2, 3].map((n) => page.locator("#menu .volume").nth(n)) as [Locator, Locator, Locator, Locator];
  await page.locator('#menu [data-key="sound"]').click({ timeout: 60_000 });
  await expect(volume.locator("output")).toHaveText("70%", { timeout: 60_000 });
  for (let i = 0; i < 7; i++) await volume.getByRole("button", { name: "Ciszej" }).click();
  await expect(volume.locator("output")).toHaveText("wyłączone");
  await volume.getByRole("button", { name: "Głośniej" }).click();
  await page.reload();
  await page.locator('#menu [data-key="sound"]').click({ timeout: 60_000 });
  await expect(volume.locator("output")).toHaveText("10%", { timeout: 60_000 });
  // Ciszej robią się tylko kroki. Postać, przyroda i muzyka mają własne głośności.
  await expect(figure.locator("output")).toHaveText("70%");
  await expect(nature.locator("output")).toHaveText("70%");
  await page.screenshot({ path: `test-results/glosnosc-${test.info().project.name}.png` });
  await expect(music.locator("output")).toHaveText("50%");
  await expect(body).toHaveAttribute("data-music", "theme");
  for (let i = 0; i < 5; i++) await music.getByRole("button", { name: "Ciszej" }).click();
  await expect(music.locator("output")).toHaveText("wyłączone");
  await expect(body).toHaveAttribute("data-music", "");
  expect(errors).toEqual([]);
});

test("brudna woda: nabieranie na bagnie i mieszanie w beczce", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), panel = page.locator("#panel");
  await page.goto("?seed=7&heks=32&x=-56&z=-64&spokoj&mam=bucket&kat=0");
  await expect(action).toContainText("Brudna woda do naczynia w ręce", { timeout: 45_000 });
  await page.screenshot({ path: `test-results/bagno-${info.project.name}.png` });
  await action.click();
  await expect(page.locator("body")).toHaveAttribute("data-bag", /dirtyWater/, { timeout: 20_000 });
  await expect(action).toBeHidden();
  await page.locator("#bag-open").click();
  await panel.locator('[data-key="tile-bucket-dirty"], [data-key*="bucket"]').first().click();
  await page.screenshot({ path: `test-results/bagno-plecak-${info.project.name}.png` });
  await expect(panel).toContainText("brudna woda");
  await expect(panel.locator('[data-key="eat-dirtyWater"]')).toHaveCount(0);

  await resume(page, { position: slipway, hand: "bottle", inventory: [{ id: "bottle", quantity: 1, foul: 1 }, { id: "dirtyWater", quantity: 2 }],
    stores: [{ kind: "woodBarrel", items: [{ id: "water", quantity: 5 }], zone: 0, x: slipway.x + 1.2, z: slipway.z, turn: 0 }] });
  await page.locator("#bag-open").click();
  await panel.locator('[data-key="mode-move"]').click();
  await panel.locator('[data-key="pour-held"]').click();
  await expect(panel.locator('[data-key="pour-held"]')).toContainText("Zepsuje pitną");
  await page.screenshot({ path: `test-results/brudna-beczka-${info.project.name}.png` });
  await panel.locator('[data-key="pour-held"]').click();
  await expect(panel).toContainText("Drewniana beczka 7/20");
  await expect(panel.locator('[data-key="sip"]')).toBeDisabled();
  expect(errors).toEqual([]);
});

/** To samo miejsce na młyn, z którego do jego drzwi jest kilka kroków. */
const millbank = (() => {
  const yaw = (200 * Math.PI) / 180, way = { x: -Math.sin(yaw), z: -Math.cos(yaw) }, walker = createWalker(field, items);
  for (const p of field.rivers[0]!.bends) for (const back of [6, 7, 8]) {
    const from = { x: p.x - way.x * back, z: p.z - way.z * back };
    if (zoneUnder(from) !== 0 || field.inRiver(from.x, from.z) || walker.arrival(from).x !== from.x || walker.nearest(from)) continue;
    const spot = waterMillSpot(field, from, way, [...walker.obstacles(from), ...walker.obstacles({ x: from.x + way.x * 12, z: from.z + way.z * 12 })]);
    if (spot) return { from, spot, door: { x: spot.x + Math.sin(spot.turn) * 2.6, z: spot.z + Math.cos(spot.turn) * 2.6 } };
  }
  return null;
});
test("młyn wodny: jedno dotknięcie w księdze, wsypanie kukurydzy i mąka bez wiatru", async ({ page }, info) => {
  const errors = collectErrors(page), { from, spot, door } = millbank()!;
  await resume(page, { position: from, inventory: [{ id: "axe", quantity: 1 }, { id: "hammer", quantity: 1 }, { id: "plank", quantity: 8 }, { id: "wood", quantity: 3 }, { id: "stone", quantity: 4 }, { id: "twine", quantity: 6 }] });
  await book(page);
  await page.getByRole("button", { name: "Warsztaty" }).click();
  await page.getByRole("button", { name: "Zbuduj: Młyn wodny", exact: true }).click();
  const saved = () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings.find(({ id }) => id === "waterMill") ?? null, SAVE_KEY);
  await expect.poll(saved, { timeout: 60_000 }).toMatchObject({ id: "waterMill", deck: spot.deck });
  await page.screenshot({ path: `test-results/mlyn-${info.project.name}.png` });
  await resume(page, { position: door, inventory: [{ id: "corn", quantity: 5 }], buildings: [{ id: "waterMill", zone: 0, ...spot, goods: 2 }] });
  const action = page.locator("#action");
  await expect(action).toContainText("Zbierz", { timeout: 45_000 });
  await expect(page.locator("#notice")).toContainText("Rzeka obraca koło");
  await action.click();
  await expect(action).toContainText("Włóż", { timeout: 30_000 });
  await action.click();
  await expect.poll(async () => (await saved())?.load, { timeout: 30_000 }).toBe(5);
  await page.screenshot({ path: `test-results/mlyn-praca-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

/** Brzeg rzeki na pierwszej wyspie, z którego kamera po wczytaniu (200 stopni) patrzy na wodę i da się postawić most. */
const bridgehead = (() => {
  const yaw = (200 * Math.PI) / 180, way = { x: -Math.sin(yaw), z: -Math.cos(yaw) }, cache = new Map<number, ReturnType<typeof createWalker>>();
  // Wszystkie rzeki, bo prosto przed nosem postaci most wychodzi tylko na niektórych odcinkach.
  for (const p of field.rivers.flatMap(({ bends }) => bends)) for (const back of [7, 9, 11, 13]) {
    const from = { x: p.x - way.x * back, z: p.z - way.z * back };
    const zone = zoneUnder(from);
    if (zone === null || field.inRiver(from.x, from.z)) continue;
    const walker = cache.get(zone) ?? cache.set(zone, createWalker(field, scatterField(field, zone))).get(zone)!;
    if (walker.arrival(from).x !== from.x || walker.nearest(from)) continue;
    const spot = bridgeSpot(field, from, way, [...walker.obstacles(from), ...walker.obstacles({ x: from.x + way.x * 12, z: from.z + way.z * 12 })]);
    if (!spot) continue;
    // Test idzie klawiszem prosto przed siebie, więc most musi leżeć na tej samej linii.
    const along = Math.sin(spot.turn) * way.x + Math.cos(spot.turn) * way.z;
    const aside = (from.x - spot.x) * Math.cos(spot.turn) - (from.z - spot.z) * Math.sin(spot.turn);
    if (Math.abs(along) > 0.997 && Math.abs(aside) < 0.6) return { from, spot };
  }
  return null;
});
test("most: jedno dotknięcie w księdze i przejście na drugi brzeg", async ({ page }, info) => {
  const errors = collectErrors(page), found = bridgehead()!;
  await resume(page, { zone: zoneUnder(found.from)!, position: found.from, inventory: [{ id: "axe", quantity: 1 }, { id: "hammer", quantity: 1 }, { id: "wood", quantity: 3 }, { id: "plank", quantity: 4 }, { id: "twine", quantity: 6 }] });
  await book(page);
  await page.getByRole("button", { name: "Obóz" }).click();
  await page.getByRole("button", { name: "Zbuduj: Most", exact: true }).click();
  const saved = () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!).state as GameState).buildings.find(({ id }) => id === "bridge") ?? null, SAVE_KEY);
  await expect.poll(saved, { timeout: 60_000 }).toMatchObject({ id: "bridge", span: found.spot.span });
  await page.screenshot({ path: `test-results/most-${info.project.name}.png` });
  // Prosto przed siebie: przez środek mostu i dalej, bez wchodzenia do wody.
  const { x, z, turn, span } = found.spot, over = async () => { const [a, b] = await position(page); return Math.abs((a - x) * Math.sin(turn) + (b - z) * Math.cos(turn)); };
  await page.keyboard.down("KeyW");
  await expect.poll(over, { timeout: 60_000, intervals: [100] }).toBeLessThan(1.5);
  await expect.poll(over, { timeout: 60_000, intervals: [100] }).toBeGreaterThan(span / 2);
  await page.keyboard.up("KeyW");
  expect(errors).toEqual([]);
});
test("rzeka: nabieranie wody, łowienie z brzegu i filtr", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), bank = "?seed=7&heks=29&x=-86&z=126&kat=137&spokoj&godzina=11";
  await page.goto(`${bank}&mam=bucket`);
  await expect(action).toContainText("Słodka woda do naczynia w ręce", { timeout: 45_000 });
  await page.screenshot({ path: `test-results/rzeka-${info.project.name}.png` });
  await action.click();
  await expect(page.locator("body")).toHaveAttribute("data-bag", /(^| )water:/, { timeout: 20_000 });

  await page.goto(`${bank}&mam=fishingRod`);
  const fish = page.getByRole("button", { name: "Łów ryby" });
  await expect(fish).toBeVisible({ timeout: 45_000 });
  await fish.click();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `test-results/rzeka-ryby-${info.project.name}.png` });

  await resume(page, { position: slipway, inventory: [{ id: "bucket", quantity: 1, foul: 1 }, { id: "dirtyWater", quantity: 4 }], buildings: [{ id: "waterFilter", zone: 0, x: slipway.x + 1.3, z: slipway.z - 0.6, turn: 0 }] });
  await expect(action).toContainText("Przefiltruj", { timeout: 45_000 });
  await page.screenshot({ path: `test-results/filtr-${info.project.name}.png` });
  await action.click();
  await expect(page.locator("body")).toHaveAttribute("data-bag", /(^| )water:4/, { timeout: 30_000 });
  await expect(action).toBeHidden();
  expect(errors).toEqual([]);
});

test("noże z różnych materiałów leżą osobno, a warsztat ma listę do naprawy", async ({ page }, info) => {
  const errors = collectErrors(page), panel = page.locator("#panel");
  await resume(page, { position: slipway, inventory: [{ id: "knife", quantity: 1, wear: 80 }, { id: "knife", quantity: 1 }, { id: "knife", quantity: 1, wear: -100, make: "obsidian", apart: 1 }, { id: "knife", quantity: 1, wear: 60, make: "metal", apart: 2 }, { id: "axe", quantity: 1, wear: 70 }, { id: "metal", quantity: 1 }],
    buildings: [{ id: "workshop", zone: 0, x: slipway.x + 0.2, z: slipway.z + 2.3, turn: 3.4 }] });
  await page.locator("#bag-open").click();
  // Każdy z noży na wspólnym stosie ma własny przycisk do ręki.
  await panel.locator('[data-key="pick-knife"]').click();
  await expect(panel.locator('.picked [data-key^="grip-knife"]')).toHaveCount(2);
  await page.screenshot({ path: `test-results/noze-stos-${info.project.name}.png` });
  await panel.locator('[data-key="grip-knife-1"]').click();
  for (const name of ["Obsydianowy nóż", "Metalowy nóż"]) await expect(panel.locator(".tile", { hasText: name })).toHaveCount(1);
  await page.screenshot({ path: `test-results/noze-${info.project.name}.png` });
  await page.locator("#panel-close").click();
  await page.locator("#action").click();
  await expect(panel).toContainText("Do naprawy");
  await page.screenshot({ path: `test-results/do-naprawy-${info.project.name}.png` });
  await expect(panel.getByRole("button", { name: "Napraw: Siekiera" })).toBeDisabled();
  await panel.getByRole("button", { name: "Napraw: Metalowy nóż" }).click();
  await carries(page, "metal", 0, 45_000);
  expect(errors).toEqual([]);
});

test("napis przy wczytywaniu od pierwszej chwili ma pismo gry", async ({ page }, info) => {
  // Bez pobranych czcionek i bez gry zostaje sam pierwszy ekran.
  await page.route(/\.(woff2?|js)(\?|$)/, (route) => route.abort());
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#fade-text")).toBeVisible();
  const fonts = await page.evaluate(() => [...document.fonts].filter(({ status }) => status === "loaded").map(({ family }) => family.replaceAll('"', "")));
  expect(fonts).toContain("Start");
  await page.screenshot({ path: `test-results/wczytywanie-${info.project.name}.png` });
});

test("na pokładzie wraku skrzynię da się podnieść, położyć i zejść z nią po schodach", async ({ page }, info) => {
  const errors = collectErrors(page), land = createLand(7), things = scatterField(land, 8), wreck = things.find((o) => o.kind === "freighter")!, near = createWalker(land, things);
  const on = (x: number, z: number) => ({ ...fromHulk(wreck, { x, z }), level: 1 as const }), action = page.locator("#action"), body = page.locator("body"), deck = near.footing(on(9, 1.9));
  // Po wczytaniu kamera patrzy pod kątem 200 stopni, więc skrzynia stoi dokładnie tam, a nogami steruje się względem niej.
  const way = (200 * Math.PI) / 180 + Math.PI, ahead = (p: { x: number; z: number }) => ({ x: p.x + Math.sin(way) * 1.3, z: p.z + Math.cos(way) * 1.3, level: 1 as const });
  const spots = Array.from({ length: 300 }, (_, i) => on(8.2 + (i % 20) * 0.25, -2.4 + Math.floor(i / 20) * 0.32)), start = spots.find((p) => [p, ahead(p)].every((q) => Math.abs(near.footing(q) - deck) < 0.05 && near.arrival(q).x === q.x) && near.deckFits(p, ahead(p), 0.55))!;
  await resume(page, { zone: 8, position: start, minute: 11 * 60, stores: [{ kind: "strongChest", items: [], zone: 8, turn: 0, ...ahead(start) }] });
  const lift = async () => { await expect(action).toContainText("Wzmocniona skrzynia", { timeout: 20_000 }); await page.locator("#box-carry").click(); await expect(body).toHaveAttribute("data-arms", "0", { timeout: 20_000 }); };
  await lift();
  await expect(action).toContainText("Połóż");
  await page.screenshot({ path: `test-results/skrzynia-poklad-${info.project.name}.png` });
  await action.click();
  await expect(body).toHaveAttribute("data-arms", "", { timeout: 20_000 });
  // Skrzynia stoi na pokładzie, więc dalej da się ją wziąć. Teraz w dół schodami.
  await lift();
  const go = async (goal: { x: number; z: number }, reach = 0.45) => {
    for (let i = 0; i < 60; i++) {
      const [x, z] = await position(page), dx = goal.x - x, dz = goal.z - z;
      if (Math.hypot(dx, dz) < reach) return;
      const yaw = Number(await body.getAttribute("data-yaw")), front = -dx * Math.sin(yaw) - dz * Math.cos(yaw), side = dx * Math.cos(yaw) - dz * Math.sin(yaw), far = Math.hypot(dx, dz);
      const keys = [...(front > far * 0.38 ? ["KeyW"] : front < -far * 0.38 ? ["KeyS"] : []), ...(side > far * 0.38 ? ["KeyD"] : side < -far * 0.38 ? ["KeyA"] : [])];
      for (const key of keys) await page.keyboard.down(key);
      // Tuż przy celu krótsze kroki, żeby przy kilku klatkach na sekundę nie krążyć wokół niego.
      await page.waitForTimeout(far < 1 ? 90 : 250);
      for (const key of keys) await page.keyboard.up(key);
    }
    throw new Error(`nie dochodzi do celu, stoi w ${await position(page)}`);
  };
  // Pierwszy punkt leży przy burcie, a ze skrzynią w rękach nie podejdzie się do niej na styk.
  await go(on(8.7, -1.9), 0.75);
  await go(on(5.5, -1.9));
  await go(on(3.1, -1.9));
  await expect(body).toHaveAttribute("data-arms", "0");
  await page.screenshot({ path: `test-results/skrzynia-schody-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("skrzynia zdjęta z regału sama wskakuje z powrotem na wolną półkę", async ({ page }, info) => {
  const errors = collectErrors(page), action = page.locator("#action"), body = page.locator("body"), way = (200 * Math.PI) / 180 + Math.PI, spot = { x: slipway.x + toLand(9).x, z: slipway.z + toLand(9).z };
  const rack = { kind: "shelves" as const, items: [], zone: 0, x: spot.x + Math.sin(way) * 1.5, z: spot.z + Math.cos(way) * 1.5, turn: way + Math.PI };
  const full = [rack], put = (kind: "chest" | "basket") => full.push({ kind, items: [], ...freeShelf(full, rack)!, zone: 0 } as never);
  put("chest");
  put("basket");
  await resume(page, { position: spot, stores: full });
  const list = () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!) as { state: GameState }).state.stores.map(({ kind, shelf }) => `${kind} ${shelf ?? "-"}`), SAVE_KEY);
  // Na wprost jest środkowa półka.
  await expect(action).toContainText("Kosz", { timeout: 20_000 });
  await page.locator("#box-carry").click();
  await expect(action).toContainText("Połóż");
  await page.waitForTimeout(600);
  await page.screenshot({ path: `test-results/regal-cien-${info.project.name}.png` });
  await action.click();
  await expect(body).toHaveAttribute("data-arms", "");
  await expect.poll(list, { timeout: 20_000 }).toEqual(["shelves -", "chest 0", "basket 1"]);
  await expect(action).toContainText("Kosz");
  await page.screenshot({ path: `test-results/regal-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("przy dłuższej pracy postać gwiżdże albo mruczy", async ({ page }) => {
  const errors = collectErrors(page);
  await resume(page, { milestones: [], inventory: [{ id: "stone", quantity: 2 }, { id: "stick", quantity: 1 }, { id: "fiber", quantity: 3 }] });
  await book(page);
  await page.locator('#panel [data-key="knife"]').click();
  // Nóż z półproduktami to kilka dłuższych kroków, więc któraś melodia zdąży się zacząć.
  await expect(page.locator("body")).toHaveAttribute("data-sounds", /(whistle|hum)(Man|Woman)/, { timeout: 40_000 });
  expect(errors).toEqual([]);
});

test("walka: kamera namierza przeciwnika", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body");
  await open(page, "&heks=3&x=66&z=-30&kat=0&godzina=11&stwor=wildBoar&dalej=5&spokoj&mam=spear");
  await expect(body).toHaveAttribute("data-beasts", /wildBoar:(alert|chase|lunge|retreat)/, { timeout: 40_000 });
  await expect(body).toHaveAttribute("data-lock", "1/1", { timeout: 60_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/namierzanie-${info.project.name}.png` });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `test-results/namierzanie2-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test("o poranku słychać koguta z dziczy", async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, "&heks=3&x=66&z=-30&kat=0&godzina=6&stwor=rooster&dalej=12&spokoj");
  await expect(page.locator("body")).toHaveAttribute("data-sounds", /rooster/, { timeout: 60_000 });
  expect(errors).toEqual([]);
});

test("walka z kilkoma: przycisk „Cel” przechodzi na następnego", async ({ page }, info) => {
  const errors = collectErrors(page), body = page.locator("body"), next = page.locator("#next-foe");
  await open(page, "&heks=1&x=95&z=128&kat=0&godzina=12&stwor=wildBoar,wildBoar&dalej=6&spokoj&mam=spear");
  await expect(next).toBeVisible({ timeout: 90_000 });
  await page.screenshot({ path: `test-results/cel-${info.project.name}.png` });
  // Numer na liście idzie po odległości, więc o zmianie celu mówi to, kto jest namierzony.
  const before = await body.getAttribute("data-foe");
  await next.click();
  await expect(body).not.toHaveAttribute("data-foe", before!);
  expect(errors).toEqual([]);
});

test("kawę pije się jednym przyciskiem, a lista zmian jest w menu", async ({ page }, info) => {
  const errors = collectErrors(page), gulp = page.locator("#gulp");
  await resume(page, { stamina: 20, inventory: [{ id: "coffee", quantity: 2 }] });
  await expect(gulp).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: `test-results/kawa-${info.project.name}.png` });
  await gulp.click();
  await expect(page.locator("#ailments")).toContainText(/Kawa|Coffee/);
  await page.locator("#to-menu").click();
  await page.getByRole("button", { name: /Co nowego|What's new/ }).click();
  await expect(page.locator(".news", { hasText: "0.58.0" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("włócznią dźga się z kółka, a po zwierzęciu od razu można oprawiać", async ({ page }) => {
  const errors = collectErrors(page), action = page.locator("#action"), jab = page.locator("#jab");
  await page.goto("?seed=7&heks=0&x=40&z=60&godzina=10&kat=0&spokoj&stwor=turtle&dalej=2.8&mam=spear,knife");
  await expect(action).toContainText("Zaskocz", { timeout: 60_000 });
  // Gdy duży przycisk sam bije, kółka nie ma.
  await expect(jab).toBeHidden();
  await action.click();
  // Żółw leży dalej niż na wyciągnięcie ręki, a przycisk i tak przechodzi na oprawianie.
  await expect(action).toContainText(/Weź do ręki|Oprawiaj/, { timeout: 30_000 });
  // Po walce do ręki wraca nóż, więc włócznię bierze się z powrotem z paska.
  const quick = page.getByRole("navigation", { name: "Szybki dostęp" });
  await expect(quick.getByRole("button", { name: "Nóż" })).toHaveAttribute("aria-pressed", "true", { timeout: 60_000 });
  await quick.getByRole("button", { name: "Włócznia" }).click();
  await expect(jab).toBeVisible();
  expect((await jab.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await jab.click();
  expect(errors).toEqual([]);
});
