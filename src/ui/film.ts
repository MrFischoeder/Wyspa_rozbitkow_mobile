import { MUSIC, readVolume } from "../audio/volume";
import tall from "../assets/film/intro-pion.mp4";
import wide from "../assets/film/intro-poziom.mp4";

/** Podpisy intra: od której sekundy filmu. Długości ujęć są w `tools/film/shots.cjs`. */
export const captions: readonly (readonly [number, string])[] = [
  [0.4, "Na tym morzu statki giną bez śladu."],
  [3.9, "Tylko ciebie oddały fale."],
  [8.0, "Inni rozbili się tu przed tobą."],
  [11.6, "Ich statki nigdy nie odpłynęły."],
  [15.2, "Wyspa potrafi napoić i nakarmić."],
  [18.8, "Ale sama też poluje."],
  [22.9, "Wodę da się poprowadzić aż do grządek."],
  [27.5, "Morze karmi cierpliwych."],
  [31.6, "Drewno jest pod ręką."],
  [36.2, "Z niego stanie dom."],
  [40.8, "Kury upominają się o ziarno."],
  [44.4, "A kolacja piecze się na ogniu."],
  [48.5, "Ktoś mieszka tu od dawna."],
  [52.5, "Nie każdy jest przyjacielem."],
  [56.1, "Broń się, zanim podejdą."],
  [60.2, "W wodzie też nie jesteś bez szans."],
  [64.3, "Na dnie czeka piracki galeon."],
  [69.4, "A góra właśnie się budzi."],
];
/** Za pierwszym razem intro pokazuje tylko tyle sekund, żeby nie trzymać gracza przed menu. Całe jest pod przyciskiem „Intro”. */
export const TEASER = 18.5;
const SEEN_KEY = "wyspa-mobile-intro";

export interface Film {
  /** Film w tle menu. Za pierwszym razem najpierw początek intra z podpisami, bez menu. */
  start(): void;
  /** Całe intro od początku. */
  replay(): void;
  stop(): void;
  isPlaying(): boolean;
}

/** Intro nagrane z gry, z muzyką i dźwiękami (`tools/film/sound.cjs`). Gdy przeglądarka nie chce go odtworzyć, menu po prostu stoi nad wyspą. */
export function createFilm(onEnd: () => void): Film {
  const root = document.getElementById("menu")!, video = document.getElementById("film") as HTMLVideoElement, line = document.getElementById("film-line")!, skip = document.getElementById("film-skip")!, sound = document.getElementById("film-sound")!;
  const seen = () => { try { return localStorage.getItem(SEEN_KEY) !== null; } catch { return true; } };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
  let full = false, end = Infinity;
  /** Dźwięk filmu. Gdy gra, muzyka i przyroda z gry milkną (`data-film` na stronie). */
  const voice = (on: boolean) => {
    video.muted = !on;
    document.body.dataset.film = on ? "sound" : "";
    sound.hidden = !full || on;
  };
  const finish = () => {
    if (!full) return;
    full = false;
    root.classList.remove("film");
    line.textContent = "";
    skip.hidden = true;
    voice(false);
    video.loop = true;
    if (video.ended) void video.play().catch(() => {});
    try { localStorage.setItem(SEEN_KEY, "1"); } catch { /* Bez pamięci przeglądarki intro pokaże się znowu. */ }
    onEnd();
  };
  const play = (whole: boolean, until = Infinity) => {
    end = until;
    const source = innerHeight > innerWidth ? tall : wide;
    if (!video.src.endsWith(source)) video.src = source;
    video.hidden = false;
    full = whole;
    video.loop = !whole;
    root.classList.toggle("film", whole);
    skip.hidden = !whole;
    if (whole) video.currentTime = 0;
    // Kto wyciszył muzykę w grze, dostaje film bez dźwięku.
    voice(whole && readVolume(MUSIC) > 0);
    const give = () => { video.hidden = true; finish(); };
    video.play().catch(() => {
      if (video.muted) return give();
      // Przed pierwszym dotknięciem przeglądarka nie puszcza dźwięku. Film gra cicho, a przycisk go włącza.
      voice(false);
      video.play().catch(give);
    });
  };
  video.addEventListener("playing", () => { root.classList.add("moving"); });
  video.addEventListener("ended", finish);
  video.addEventListener("error", () => { video.hidden = true; root.classList.remove("moving"); finish(); });
  video.addEventListener("timeupdate", () => {
    if (!full) return;
    if (video.currentTime > end) return finish();
    const now = video.currentTime, at = captions.filter(([since]) => now >= since).length - 1, said = at < 0 || now > (captions[at + 1]?.[0] ?? Infinity) - 0.5 ? "" : captions[at]![1];
    line.classList.toggle("on", said !== "");
    if (said) line.textContent = said;
  });
  skip.addEventListener("click", finish);
  sound.addEventListener("click", () => { voice(true); void video.play().catch(() => voice(false)); });
  return {
    start() { if (!calm()) play(!seen(), TEASER); },
    replay() { play(true); },
    stop() { full = false; voice(false); root.classList.remove("film", "moving"); video.pause(); video.removeAttribute("src"); video.load(); video.hidden = true; skip.hidden = true; line.textContent = ""; },
    isPlaying: () => full,
  };
}
