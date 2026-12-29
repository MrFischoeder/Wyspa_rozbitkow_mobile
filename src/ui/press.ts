import type { Sound } from "../audio/sound";

// Przyciski wciskają się pod palcem, rozjaśniają i stukają jak drewno (życzenie właściciela).

/** Te przyciski sterują postacią i mają własne dźwięki czynności. */
const quiet = "#action, #dodge, #aim, #fish, #run, #sneak, #haul, #lift, #kindle, #fold, #raze, #stick";
/** Tyle milisekund menu czeka, zanim zmieni ekran, żeby było widać wciśnięty przycisk. */
export const PRESS = 130;
const buttonAt = (event: Event) => { const at = event.target instanceof Element ? event.target.closest<HTMLElement>(":is(button,a.entry,a.wide)") : null; return at && !at.matches(":disabled") ? at : null; };

export function createPresses(sound: Pick<Sound, "knock">): void {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const up = { scale: "1", filter: "brightness(1)" }, down = { scale: still ? "1" : "0.94", filter: "brightness(1.22)" };
  let held: { button: HTMLElement; press: Animation } | null = null;
  const release = () => {
    if (!held) return;
    const { button, press } = held;
    held = null;
    press.cancel();
    button.animate([down, { ...up, scale: still ? "1" : "1.02", offset: 0.6 }, up], { duration: 220, easing: "ease-out" });
  };
  window.addEventListener("pointerdown", (event) => {
    release();
    const button = buttonAt(event);
    if (button) held = { button, press: button.animate([up, down], { duration: 60, easing: "ease-out", fill: "forwards" }) };
  }, { capture: true, passive: true });
  for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, () => setTimeout(release, 70), { capture: true, passive: true });
  // Dopiero „click”, bo przesunięcie listy palcem to nie naciśnięcie.
  window.addEventListener("click", (event) => { if (buttonAt(event)?.matches(`:not(${quiet})`)) sound.knock(); }, { capture: true, passive: true });
}
