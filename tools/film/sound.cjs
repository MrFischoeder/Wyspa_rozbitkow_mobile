// Ścieżka dźwiękowa intra: melodia z menu przez cały film, a pod nią przyroda i odgłosy dopasowane do ujęć.
// Dźwięki są te same, co w grze. node tools/film/sound.cjs <film.mp4> dokłada ścieżkę do sklejonego obrazu.
const { execFileSync } = require("node:child_process");
const { renameSync } = require("node:fs");
const path = require("node:path");
const { shots } = require("./shots.cjs");

const FADE = 0.4, assets = path.join(__dirname, "../../src/assets");
// Tło ujęcia: [dźwięk, głośność]. Odgłosy: [dźwięk, głośność, sekundy od początku ujęcia...].
const scenes = {
  sztorm: { bed: [["rainHeavy", 0.8], ["storm", 0.6], ["waves", 0.6]], cues: [["thunder", 0.8, 0.5]] },
  wrak: { bed: [["waves", 0.7]], cues: [["gull", 0.5, 0.8, 2.9]] },
  samolot: { bed: [["waves", 0.35], ["cicadas", 0.35]], cues: [["songbird", 0.45, 0.3]] },
  statek: { bed: [["waves", 0.6]], cues: [["gull", 0.45, 1.2]] },
  wodospad: { bed: [["rainHeavy", 0.35], ["cicadas", 0.25]], cues: [["parrots", 0.4, 0.4]] },
  wlocznia: { bed: [["cicadas", 0.35]], cues: [["jaguar", 0.9, 0.2, 2.4], ["punch", 0.5, 1.0, 1.9, 2.8]] },
  akwedukt: { bed: [["cicadas", 0.25]], cues: [["songbird", 0.5, 0.2], ["parrots", 0.3, 2]] },
  wedka: { bed: [["waves", 0.7]], cues: [["splash", 0.45, 1.1], ["gull", 0.35, 2.4]] },
  drzewo: { bed: [["cicadas", 0.35]], cues: [["axe", 0.8, 0.1, 0.9], ["treefall", 1, 1.6]] },
  budowa: { bed: [["cicadas", 0.25]], cues: [["hammer", 0.6, 0.1, 0.6, 1.1], ["monkeys", 0.3, 2.2]] },
  kury: { bed: [["cicadas", 0.2]], cues: [["hen", 0.75, 0.2, 2.2], ["rooster", 0.55, 1.1]] },
  pieczen: { bed: [["fire", 0.9], ["cicadas", 0.4]], cues: [] },
  osada: { bed: [["cicadas", 0.25], ["drums", 0.3]], cues: [["howler", 0.35, 0.8]] },
  poscig: { bed: [["drums", 0.5]], cues: [["warcry", 0.8, 0.5]] },
  luk: { bed: [["drums", 0.35]], cues: [["bow", 0.9, 0.7, 2.4], ["warcry", 0.4, 2.9]] },
  rekin: { bed: [["underwater", 0.9]], cues: [["splash", 0.45, 0.2]] },
  galeon: { bed: [["underwater", 0.9]], cues: [] },
  erupcja: { bed: [["storm", 0.4]], cues: [["thunder", 1, 0.2, 2.6], ["rock", 0.8, 1.4, 3.6]] },
};

let at = 0;
const clips = [];
for (const { name, seconds } of shots) {
  const scene = scenes[name];
  if (!scene) throw new Error(`Brak dźwięku dla ujęcia ${name}`);
  // Tło przenika razem z obrazem.
  for (const [sound, gain] of scene.bed) clips.push({ sound, gain, at, long: seconds, loop: true });
  for (const [sound, gain, ...times] of scene.cues) for (const time of times) clips.push({ sound, gain, at: at + time });
  at += seconds - FADE;
}
const total = at + FADE;

const inputs = ["-stream_loop", "-1", "-i", path.join(assets, "music/theme.mp3")];
const graph = [`[1:a]atrim=0:${total.toFixed(2)},afade=t=in:d=1,afade=t=out:st=${(total - 2).toFixed(2)}:d=2,volume=0.9[a0]`];
clips.forEach(({ sound, gain, at: from, long, loop }, i) => {
  inputs.push(...(loop ? ["-stream_loop", "-1"] : []), "-i", path.join(assets, `sounds/${sound}.mp3`));
  const cut = loop ? `atrim=0:${long},afade=t=in:d=${FADE},afade=t=out:st=${(long - FADE).toFixed(2)}:d=${FADE},` : "";
  graph.push(`[${i + 2}:a]${cut}aformat=channel_layouts=stereo,aresample=44100,volume=${gain},adelay=${Math.round(from * 1000)}:all=1[a${i + 1}]`);
});
graph[0] = graph[0].replace("[1:a]", "[1:a]aformat=channel_layouts=stereo,aresample=44100,");
graph.push(`${graph.map((_, i) => `[a${i}]`).join("")}amix=inputs=${clips.length + 1}:normalize=0:dropout_transition=0,alimiter=limit=0.9,atrim=0:${total.toFixed(2)}[out]`);

const film = path.resolve(process.argv[2]), silent = film.replace(/\.mp4$/, "-niemy.mp4");
renameSync(film, silent);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, ...inputs, "-filter_complex", graph.join(";"), "-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "112k", "-movflags", "+faststart", film], { stdio: "inherit" });
require("node:fs").unlinkSync(silent);
