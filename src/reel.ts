import "@fontsource/caveat-brush/latin-400.css";
import "@fontsource/caveat-brush/latin-ext-400.css";
import "./reel.css";
import tall from "./assets/film/intro-pion.mp4";
import wide from "./assets/film/intro-poziom.mp4";
import { captions } from "./ui/film";

// Strona z samym filmem, do wysłania znajomym: obraz, dźwięk i podpisy.
const video = document.getElementById("reel") as HTMLVideoElement, line = document.getElementById("line")!, cover = document.getElementById("cover")!, play = document.getElementById("play")!;
const source = innerHeight > innerWidth ? tall : wide;
video.src = source;
(document.getElementById("save") as HTMLAnchorElement).href = source;
const begin = () => { cover.hidden = true; void video.play().catch(() => { cover.hidden = false; }); };
play.addEventListener("click", begin);
video.addEventListener("click", () => { if (video.paused) begin(); else { video.pause(); cover.hidden = false; } });
video.addEventListener("ended", () => { cover.hidden = false; line.textContent = ""; });
video.addEventListener("timeupdate", () => {
  const now = video.currentTime, at = captions.filter(([since]) => now >= since).length - 1;
  line.textContent = at < 0 || now > (captions[at + 1]?.[0] ?? Infinity) - 0.5 ? "" : captions[at]![1];
});
