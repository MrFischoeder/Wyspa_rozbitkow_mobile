import { existsSync, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ambience, drumsAt, drumsMuffle, busOf, dolphinVoices, fowl, tunes, SEA_REACH, cueOf, doorCue, jobCue, GAPS, layers, loops, nextVoice, surfaceOf, voiceOf, type Scene, type SoundId } from "../src/audio/mix";
import pack from "../src/audio/pack.json";
import { createPod, POD } from "../src/audio/pod";
import { createRng } from "../src/game/rng";
import { createSeaLife } from "../src/world/seaLife";

const beach: Scene = { place: "land", shore: 8, height: 2, weather: "sunny", dark: false, lush: false, indoors: false, fire: Infinity };
const bare = { armed: false, shielded: false };

describe("pliki dźwięków", () => {
  const ids = Object.keys(pack) as SoundId[];
  it("każdy dźwięk ma plik, a każdy plik swój opis", () => {
    for (const id of ids) expect(existsSync(`src/assets/sounds/${id}.mp3`), id).toBe(true);
    expect(readdirSync("src/assets/sounds").length).toBe(ids.length);
  });
  it("razem ważą mało, żeby telefon szybko je pobrał", () => {
    expect(ids.reduce((sum, id) => sum + statSync(`src/assets/sounds/${id}.mp3`).size, 0)).toBeLessThan(3_800_000);
    // Zaraz po starcie idą tylko krótkie dźwięki: pętle, głosy dżungli i gwizdanie dochodzą później.
    expect(ids.filter((id) => !(loops as readonly string[]).includes(id) && !layers.some((one) => one.id === id) && !(dolphinVoices as readonly string[]).includes(id) && ![...tunes.man, ...tunes.woman, ...fowl].some((one) => one === id)).reduce((sum, id) => sum + statSync(`src/assets/sounds/${id}.mp3`).size, 0)).toBeLessThan(700_000);
  });
  it("w pętli grają tylko te z listy tła", () => {
    expect(ids.filter((id) => "loop" in pack[id]).sort()).toEqual([...loops].sort());
    for (const id of ids) expect(pack[id].at.length, id).toBe(pack[id].len.length);
  });
});

describe("tło", () => {
  it("nad morzem słychać fale, a w głębi wyspy cichną", () => {
    expect(ambience(beach).waves).toBeGreaterThan(0.45);
    expect(ambience({ ...beach, shore: SEA_REACH }).waves).toBe(0);
    expect(ambience({ ...beach, shore: 30 }).waves).toBeLessThan(0.15);
  });
  it("w dzień cicho grają cykady, a w nocy grają świerszcze", () => {
    const jungle = { ...beach, shore: 120, lush: true }, day = ambience(jungle), night = ambience({ ...jungle, dark: true });
    expect([day.cicadas > 0, day.night > 0, night.cicadas > 0, night.night > 0]).toEqual([true, false, false, true]);
    // Właściciel prosił o spokojniejszą noc: świerszcze są ledwo słyszalne i przychodzą falami.
    const loud = ambience({ ...jungle, dark: true, buzz: 1 }).night, faint = ambience({ ...jungle, dark: true, buzz: 0 }).night;
    expect(loud).toBeLessThan(0.12);
    expect(faint).toBeLessThan(loud / 4);
  });
  it("w liściach szumi zawsze, mocniej przy podmuchu, a cykady są cichsze od liści", () => {
    const jungle = { ...beach, shore: 120, lush: true }, calm = ambience({ ...jungle, gust: 0 }), gusty = ambience({ ...jungle, gust: 1 });
    // Właściciel prosił o szum subtelniejszy niż dawniej (było do 0,46).
    expect(calm.leaves).toBeGreaterThan(0.06);
    expect(gusty.leaves).toBeLessThan(0.35);
    expect(gusty.leaves).toBeGreaterThan(calm.leaves * 2);
    expect(ambience({ ...jungle, buzz: 1 }).cicadas).toBeLessThan(ambience(jungle).leaves);
    expect(ambience({ ...jungle, buzz: 0 }).cicadas).toBe(0);
    for (const layer of layers) expect(layer.gain[1]).toBeLessThan(0.5);
  });
  it("zwierzęta odzywają się na zmianę, każde o swojej porze i z przerwami", () => {
    for (const [least, most] of Object.values(GAPS)) expect([least >= 8, most > least * 2]).toEqual([true, true]);
    const heard = (lush: boolean, dark: boolean) => {
      const list: string[] = [];
      for (let i = 0; i < 1000; i++) list.push(nextVoice({ lush, dark }, (list.at(-1) ?? null) as never, (i * i * 0.618034) % 1)!.id);
      for (let i = 1; i < list.length; i++) expect(list[i]).not.toBe(list[i - 1]);
      return [...new Set(list)].sort();
    };
    expect(heard(true, false)).toEqual(layers.filter(({ hours }) => hours !== "night").map(({ id }) => id).sort());
    expect(heard(true, true)).toEqual(["frog", "howler", "rustle"]);
    expect(heard(false, false)).toEqual(["parrots", "rustle", "songbird", "whistler", "woodpecker"]);
    expect(heard(false, true)).toEqual(["frog", "rustle"]);
  });
  it("kukabura i sroka australijska odzywają się tylko w dżungli, w dzień i rzadko", () => {
    const rare = layers.filter(({ rest }) => rest), pause = (GAPS.lush[0] + GAPS.lush[1]) / 2;
    expect(rare.map(({ id }) => id)).toEqual(["kookaburra", "magpie"]);
    let time = 0, ready = 60, last: Parameters<typeof nextVoice>[1] = null;
    const calls: number[] = [];
    for (let i = 0; i < 4000; i++) {
      const one: NonNullable<ReturnType<typeof nextVoice>> = nextVoice({ lush: true, dark: false }, last, (i * 0.618034) % 1, time >= ready)!;
      if (one.rest) { calls.push(time); ready = time + one.rest; }
      last = one.id; time += pause;
    }
    // Średnio raz na 4-8 minut, a nigdy częściej niż co 3.
    expect(time / calls.length / 60).toBeGreaterThan(4);
    expect(time / calls.length / 60).toBeLessThan(8);
    for (let i = 1; i < calls.length; i++) expect(calls[i]! - calls[i - 1]!).toBeGreaterThanOrEqual(180);
  });
  it("w burzę słychać deszcz i sztorm, a pod dachem ciszej", () => {
    const out = ambience({ ...beach, weather: "storm" }), inside = ambience({ ...beach, weather: "storm", indoors: true });
    expect(out.storm).toBeGreaterThan(out.waves);
    expect(inside.rainHeavy).toBeLessThan(out.rainHeavy);
    expect(inside.storm).toBeLessThan(out.storm);
  });
  it("zwykły deszcz brzmi na zmianę na trzy sposoby, a ulewa i wodospad mają swój", () => {
    const drizzles = [1, 2, 3].map((day) => { const all = ambience({ ...beach, weather: "rain", day }); return (["rainSoft", "rain", "rainShifting", "rainHeavy"] as const).filter((id) => all[id] > 0).join(); });
    expect(new Set(drizzles)).toEqual(new Set(["rainSoft", "rain", "rainShifting"]));
    expect(ambience({ ...beach, weather: "downpour" }).rainHeavy).toBeGreaterThan(0.9);
    expect(ambience({ ...beach, falls: 10 }).rainHeavy).toBeGreaterThan(0.5);
  });
  it("pod wodą i pod ziemią nie słychać wyspy", () => {
    for (const place of ["dive", "site"] as const) { const { waves, rainHeavy, leaves, wind } = ambience({ ...beach, place, weather: "storm" }); expect([waves, rainHeavy, leaves, wind]).toEqual([0, 0, 0, 0]); }
  });
  it("ogień słychać tylko z bliska", () => {
    expect(ambience({ ...beach, fire: 1 }).fire).toBeGreaterThan(0.4);
    expect(ambience({ ...beach, fire: 20 }).fire).toBe(0);
  });
  it("żadna głośność nie wychodzi poza zakres", () => {
    for (const weather of ["sunny", "cloudy", "rain", "storm"] as const) for (const shore of [-300, -5, 0, 30, 400]) for (const dark of [true, false]) for (const height of [0, 60])
      for (const level of Object.values(ambience({ ...beach, weather, shore, dark, height, lush: true, fire: 0 }))) { expect(level).toBeGreaterThanOrEqual(0); expect(level).toBeLessThanOrEqual(1); }
  });
});

it("kroki brzmią tak jak podłoże", () => {
  const on = { place: "land", deck: false, above: 0, deep: -2, shore: 100, biome: "jungle" } as const;
  expect(surfaceOf(on)).toBe("stepGrass");
  expect(surfaceOf({ ...on, shore: 5 })).toBe("stepSand");
  expect(surfaceOf({ ...on, deep: 0.3 })).toBe("stepWater");
  expect(surfaceOf({ ...on, deck: true, deep: 0.3 })).toBe("stepWood");
  expect(surfaceOf({ ...on, above: 3 })).toBe("stepStone");
  expect(surfaceOf({ ...on, place: "site" })).toBe("stepStone");
});
it("cios bronią brzmi inaczej niż pięścią, a tarcza zagłusza ranę", () => {
  const hit = { type: "creatureHit", kind: "wildBoar", left: 50 } as const, hurt = { type: "damaged", cause: "wildBoar", amount: 5 } as const;
  expect(cueOf(hit, bare)?.id).toBe("punch");
  expect(cueOf(hit, { ...bare, armed: true })?.id).toBe("blade");
  expect(cueOf(hurt, { ...bare, shielded: true })?.id).toBe("shield");
  expect(cueOf({ ...hurt, cause: "hunger" }, bare)).toBeNull();
});
it("strzał z łuku i rzut włócznią to dwa różne dźwięki", () => {
  expect(cueOf({ type: "shot", itemId: "arrow" }, bare)?.id).toBe("bow");
  expect(cueOf({ type: "shot", itemId: "spear" }, bare)?.id).toBe("swing");
});
it("zwierzęta mają własne głosy, a praca własne odgłosy", () => {
  expect([voiceOf("wildBoar")?.id, voiceOf("viper")?.id, voiceOf("jaguar")?.id, voiceOf("crocodile")?.id, voiceOf("zombie")?.id, voiceOf("crab")]).toEqual(["boar", "snake", "jaguar", "crocodile", "zombie", null]);
  expect([jobCue("axe").id, jobCue("hammer").id, jobCue("pickaxe").id, jobCue("saw").id, jobCue("shovel").id, jobCue("anvil").id, jobCue(null).id]).toEqual(["axe", "hammer", "pick", "saw", "shovel", "anvil", "stepGrass"]);
});
it("zebrana rzecz szeleści, z kokosa się łyka, a woda i leki nie", () => {
  const found = (itemId: "stick" | "water") => cueOf({ type: "itemFound", itemId, quantity: 1 }, bare)?.id, ate = (itemId: "coconut" | "bandage") => cueOf({ type: "consumed", itemId }, bare)?.id;
  expect([found("stick"), found("water"), ate("coconut"), ate("bandage")]).toEqual(["pickup", undefined, "gulp", undefined]);
});
it("kanibale krzyczą, gdy wysiądą na brzeg", () => { expect(cueOf({ type: "raidLanded", size: 4 }, bare)?.id).toBe("warcry"); });
it("kroki, postać i przyroda mają osobne głośności", () => {
  expect([busOf("stepSand"), busOf("hammer"), busOf("swing"), busOf("waves"), busOf("songbird"), busOf("jaguar")]).toEqual(["steps", "body", "body", "nature", "nature", "nature"]);
});
it("drzwi zamykają się głośniej, niż się otwierają, a brama brzmi niżej", () => {
  expect(doorCue("house", false).gain!).toBeGreaterThan(doorCue("house", true).gain!);
  expect(doorCue("gate", false).rate!).toBeLessThan(doorCue("house", false).rate!);
});

describe("delfiny", () => {
  const listen = (under = false) => {
    const life = createSeaLife(7), pod = createPod(createRng(3)), player = { x: 0, z: 0 }, heard: string[] = [], calls: number[] = [];
    let seen = 0;
    for (let t = 0; t < 60; t += 0.05) {
      player.z += 0.2;
      life.update(0.05, { player, swimming: false, ship: { heading: 0, speed: 4 }, shoreAt: () => -200, waveAt: () => 0 });
      if (life.near().length) seen += 0.05;
      for (const { cue } of pod(life.near(), 0.05, under)) { heard.push(cue.id); if (cue.id !== "splash" && cue.id !== "dolphinBlow" && !cue.after) calls.push(t); }
    }
    return { heard, calls, seen };
  };
  it("płynące stado gwiżdże i terkocze z przerwami, parska przy wyskoku i pluska przy powrocie", () => {
    const { heard, calls, seen } = listen();
    expect(seen).toBeGreaterThan(20);
    for (const id of ["dolphinWhistle", "dolphinClicks", "dolphinBlow", "splash"]) expect(heard, id).toContain(id);
    // Skacze trójka naraz, ale woda ma być tylko dodatkiem do głosów.
    expect(heard.filter((id) => id === "splash" || id === "dolphinBlow").length / seen).toBeLessThan(1);
    for (let i = 1; i < calls.length; i++) expect(calls[i]! - calls[i - 1]!).toBeGreaterThan(POD.calls[0] - 0.1);
  });
  it("pod wodą słychać same głosy, a bez delfinów jest cisza", () => {
    expect(listen(true).heard.filter((id) => id === "splash" || id === "dolphinBlow")).toEqual([]);
    const pod = createPod(createRng(1));
    for (let t = 0; t < 40; t++) expect(pod([{ x: 0, z: 0, y: 0, spawn: { kind: "reefShark" } }], 1)).toEqual([]);
    for (const id of dolphinVoices) expect(busOf(id)).toBe("nature");
  });
});

it("bębny kanibali: cisza bez najazdu, z daleka stłumione, z bliska głośne i jasne", () => {
  expect(drumsAt(undefined)).toBe(0);
  const far = drumsAt(400), mid = drumsAt(100), close = drumsAt(5);
  expect(far).toBeGreaterThan(0);
  expect(mid).toBeGreaterThan(far);
  expect(close).toBeGreaterThan(mid);
  expect(drumsMuffle(far)).toBeLessThan(500);
  expect(drumsMuffle(close)).toBeGreaterThan(8000);
});
