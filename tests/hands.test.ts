import { describe, expect, it } from "vitest";
import { chooseWeapon, consume, hold, wait } from "../src/game/actions";
import { items, type ItemId } from "../src/game/data/items";
import { SLOTS } from "../src/game/data/balance";
import { bagUsed, countIn, countItem, holdable, packed } from "../src/game/effects";
import { sufferBite } from "../src/game/fight";
import { chosenBow, drawWeapon, favourite, fits, isWeapon, sideOf, usable, weaponOf } from "../src/game/hands";
import { loadGame, SAVE_VERSION } from "../src/game/save";
import { pickUp, readyShooter, shoot, waterWeapon } from "../src/game/shooting";
import type { GameState } from "../src/game/state";
import { createHandheld } from "../src/models/handheld";
import { eventsOf, game, rejection } from "./helpers";

const slot = (id: ItemId, quantity = 1) => ({ id, quantity });
const load = (state: object, version = SAVE_VERSION) => loadGame({ getItem: () => JSON.stringify({ version, state }), setItem: () => {}, removeItem: () => {} });

describe("dawny zapis", () => {
  it("rzecz z pleców i worek z lewej ręki wracają do plecaka", () => {
    const old = { ...game({ inventory: [slot("mango")] }), offhand: "sack", inventory: [{ ...slot("axe"), back: true }, slot("sack"), { ...slot("stick", 3), bin: "hand", apart: 1 }] };
    expect(load(old)).toMatchObject({ offhand: null, inventory: [slot("axe"), slot("sack"), { ...slot("stick", 3), apart: 1 }] });
    expect(JSON.stringify(load(old))).not.toMatch(/"back"|"bin"/);
  });
});

describe("rzeczy w użyciu", () => {
  it("pochodnia mieści się w dłoni z łukiem, w dowolnej kolejności, a kusza i tarcza dalej zajmują obie", () => {
    const state = game({ inventory: [slot("bow"), slot("crossbow"), slot("torch"), slot("woodShield")] });
    expect(hold(hold(state, "torch").state, "bow").state).toMatchObject({ hand: "bow", offhand: "torch" });
    const lit = hold(hold(state, "bow").state, "torch").state;
    expect(lit).toMatchObject({ hand: "bow", offhand: "torch" });
    expect(load(lit)).toMatchObject({ hand: "bow", offhand: "torch" });
    expect(hold(lit, "woodShield").state).toMatchObject({ hand: null, offhand: "woodShield" });
    expect(hold(lit, "crossbow").state).toMatchObject({ hand: "crossbow", offhand: null });
  });
  it("każdą rzecz poza wodą, plecakiem i ciężarami da się trzymać, a jedzenie i materiały w dowolnej ręce", () => {
    const state = game({ inventory: [slot("coconut", 2), slot("stick", 3), slot("mango"), slot("water"), slot("hidePack")] });
    const both = hold(hold(state, "coconut", "left").state, "stick", "right").state;
    expect(both).toMatchObject({ hand: "stick", offhand: "coconut" });
    expect(countIn(packed(both), "coconut")).toBe(2);
    // Jedyna sztuka przechodzi z ręki do ręki, a z dwóch każda ręka ma swoją.
    expect(hold(hold(state, "mango").state, "mango", "left").state).toMatchObject({ hand: null, offhand: "mango" });
    const twins = hold(hold(state, "coconut").state, "coconut", "left").state;
    expect(twins).toMatchObject({ hand: "coconut", offhand: "coconut" });
    expect(countIn(packed(twins), "coconut")).toBe(2);
    expect(load(twins)).toMatchObject({ hand: "coconut", offhand: "coconut" });
    expect(consume({ ...twins, inventory: [...twins.inventory, { id: "stone", quantity: 1 }] }, "coconut").state).toMatchObject({ hand: "coconut", offhand: null });
    for (const id of ["water", "hidePack"] as const) expect(rejection(hold(state, id))).toBe("cantHold");
    for (const id of Object.keys(items) as ItemId[]) if (holdable(id)) {
      expect(fits(id, sideOf(id)), id).toBe(true);
      expect(createHandheld(id, items[id].category === "food").getAttribute("position").count, id).toBeGreaterThan(8);
    }
  });

  it("broń idzie do prawej, a światło i tarcza do lewej", () => {
    let state: GameState = game({ inventory: [slot("axe"), slot("knife"), slot("woodShield"), slot("torch", 2)] });
    for (const id of ["axe", "woodShield"] as const) state = hold(state, id).state;
    expect(state).toMatchObject({ hand: "axe", offhand: "woodShield" });
    // Druga broń zamienia się z pierwszą, a pochodnia z tarczą.
    for (const id of ["knife", "torch"] as const) state = hold(state, id).state;
    expect(state).toMatchObject({ hand: "knife", offhand: "torch" });
    expect(rejection(hold(state, "axe", "left"))).toBe("wrongHand");
    expect(rejection(hold(state, "torch", "right"))).toBe("wrongHand");
    expect(hold(state, null, "left").state).toMatchObject({ hand: "knife", offhand: null });
    expect(sideOf("shell")).toBe("right");
  });

  it("broń oburęczna opróżnia drugą rękę", () => {
    const state = hold(hold(game({ inventory: [slot("bow"), slot("woodShield")] }), "woodShield").state, "bow").state;
    expect(state).toMatchObject({ hand: "bow", offhand: null });
    expect(hold(state, "woodShield").state).toMatchObject({ hand: null, offhand: "woodShield" });
  });

  it("używana rzecz zostaje w plecaku i dalej zajmuje swoje miejsce, więc nic nie blokuje zmiany", () => {
    const full = game({ inventory: [slot("axe"), slot("woodShield"), ...Array.from({ length: SLOTS.pockets - 2 }, () => slot("knife"))] });
    const armed = hold(hold(full, "axe").state, "woodShield").state;
    expect([bagUsed(full), bagUsed(armed), countItem(armed, "axe")]).toEqual([SLOTS.pockets, SLOTS.pockets, 1]);
    expect(packed(armed)).toEqual(armed.inventory);
    expect(hold(armed, null).state).toMatchObject({ hand: null, offhand: "woodShield" });
    expect([usable("axe"), usable("torch"), usable("woodShield"), usable("stone"), usable("mango"), usable("hidePack"), usable("trunk")]).toEqual([true, true, true, true, false, false, false]);
  });
  it("w walce broń i tarcza wyjmują się same, a broń oburęczna nie wypiera tarczy", () => {
    const state = { ...game({ inventory: [slot("knife"), slot("axe"), slot("sledge"), slot("woodShield")] }) };
    drawWeapon(state);
    expect(state).toMatchObject({ hand: "axe", offhand: "woodShield" });
    // Pochodnia świeci dalej, a tarcza z plecaka i tak osłania.
    const lit = { ...game({ light: 20, offhand: "torch", inventory: [slot("axe"), slot("woodShield")] }) };
    drawWeapon(lit);
    expect(lit).toMatchObject({ hand: "axe", offhand: "torch" });
    expect(sufferBite(lit, "jaguar").state.inventory.find(({ id }) => id === "woodShield")!.wear).toBe(items.woodShield.wear!.hit);
  });

  it("tarcza osłabia cios i się niszczy", () => {
    let bare = 0, covered = 0;
    for (let rng = 1; rng < 40; rng++) {
      const state = game({ rng, inventory: [slot("woodShield")] }), none = game({ rng });
      bare += 100 - sufferBite(none, "jaguar").state.health;
      const hit = sufferBite(state, "jaguar").state;
      covered += 100 - hit.health;
      expect(hit.inventory[0]!.wear).toBe(items.woodShield.wear!.hit);
    }
    expect(covered / bare).toBeGreaterThan(0.45);
    expect(covered / bare).toBeLessThan(0.65);
    expect(sufferBite(game({ offhand: "woodShield", inventory: [{ ...slot("woodShield"), wear: 98 }] }), "jaguar").state).toMatchObject({ offhand: null, inventory: [] });
  });

  it("pochodnia pali się w lewej ręce także wtedy, gdy prawa trzyma siekierę, a rzuca się nią z pustą prawą", () => {
    const lit = game({ site: 0, light: 30, hand: "axe", offhand: "torch", inventory: [slot("axe")] });
    expect(wait(lit, 10).state.light).toBe(20);
    expect(readyShooter(lit)).toBeNull();
    const thrown = shoot({ ...lit, hand: null });
    expect(eventsOf(thrown, "shot")[0]).toMatchObject({ itemId: "torch" });
    expect(thrown.state.offhand).toBeNull();
  });

  it("podniesiona włócznia jest od razu gotowa, ale potrzebuje miejsca", () => {
    const inventory = Array.from({ length: SLOTS.pockets }, () => slot("knife")), state = game({ inventory, dropped: [{ itemId: "spear", site: null, x: 0, y: 0, z: 0 }] });
    expect(pickUp({ ...state, inventory: inventory.slice(1) }, 0).state.hand).toBe("spear");
    expect(rejection(pickUp(state, 0))).toBe("inventoryFull");
  });

  it("zapis pilnuje, w której ręce co jest", () => {
    expect(load(game({ hand: "torch", light: 20 }))).toBeNull();
    expect(load(game({ offhand: "axe", inventory: [slot("axe")] }))).toBeNull();
  });
});

describe("broń do walki", () => {
  it("wybrana broń wygrywa z mocniejszą, a bez wyboru jest ta najsilniejsza", () => {
    const state = game({ hand: "axe", inventory: [slot("axe"), slot("cutlass"), slot("obsidianClub")] });
    expect(weaponOf(state)).toBe("obsidianClub");
    const chosen = chooseWeapon(state, "cutlass").state;
    expect([weaponOf(chosen), chosen.hand]).toEqual(["cutlass", "axe"]);
    drawWeapon(chosen);
    expect(chosen.hand).toBe("cutlass");
    expect(weaponOf(chooseWeapon(state, "axe").state)).toBe("axe");
    expect(weaponOf(chooseWeapon(chosen, null).state)).toBe("obsidianClub");
  });
  it("gdy broń przepadnie, walczy się inną, a nowa taka sama znowu jest wybrana", () => {
    const state = game({ weapon: "spear", inventory: [slot("knife")] });
    expect([favourite(state), weaponOf(state)]).toEqual([null, "knife"]);
    expect(weaponOf({ ...state, inventory: [slot("knife"), slot("spear")] })).toBe("spear");
  });
  it("łuk strzela, dopóki są strzały, a z bliska bije coś innego", () => {
    const state = game({ weapon: "bow", inventory: [slot("bow"), slot("knife"), slot("arrow", 2)] });
    expect([chosenBow(state), weaponOf(state)]).toEqual(["bow", "knife"]);
    expect(chosenBow({ ...state, inventory: [slot("bow"), slot("knife")] })).toBeNull();
    expect(chosenBow({ ...state, inventory: [slot("bow"), slot("obsidianArrow")] })).toBe("bow");
    // Włócznią przycisk bije, a nie rzuca.
    expect(chosenBow(game({ weapon: "spear", inventory: [slot("spear")] }))).toBeNull();
    // Przycisk celowania sam wyjmuje wybraną broń.
    expect(waterWeapon({ ...state, hand: "stone", inventory: [...state.inventory, slot("stone")] })).toBe("bow");
  });
  it("wybrać można tylko broń, którą się ma, a zapis ją pamięta", () => {
    expect(rejection(chooseWeapon(game({ inventory: [slot("mango")] }), "mango"))).toBe("missingItem");
    expect(rejection(chooseWeapon(game(), "spear"))).toBe("missingItem");
    expect((["axe", "bow", "crossbow", "spear", "harpoon", "cutlass"] as const).every(isWeapon)).toBe(true);
    expect((["torch", "woodShield", "shellBlade", "stone"] as const).some(isWeapon)).toBe(false);
    const state = game({ weapon: "bow", inventory: [slot("bow")] });
    expect(load(state)?.weapon).toBe("bow");
    expect(load({ ...state, weapon: "mango" })).toBeNull();
  });
});
