import { items, type ItemId } from "../game/data/items";
import { isHeld } from "../game/hands";
import { quickSlots } from "../game/quick";
import type { GameState } from "../game/state";

/** Stałe miejsce na końcu paska: chowa wszystko, co postać ma w rękach. */
const hands = (state: GameState) => {
  const button = document.createElement("button"), icon = document.createElement("span");
  button.type = "button";
  button.dataset.at = "hands";
  icon.className = "icon";
  icon.textContent = "🤲";
  button.append(icon);
  button.setAttribute("aria-label", "Puste ręce");
  button.setAttribute("aria-pressed", String(!state.hand && !state.offhand));
  return button;
};

/** Pasek na dole ekranu. Dotknięte narzędzie idzie do ręki, a dotknięte jeszcze raz wraca. */
export function createQuickbar(bar: HTMLElement, pick: (id: ItemId) => void, empty: () => void) {
  let drawn = "", shown: (ItemId | null)[] = [];
  bar.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (button?.dataset.at === "hands") return empty();
    const id = button && shown[Number(button.dataset.at)];
    if (id) pick(id);
  });
  return {
    draw(state: GameState): void {
      const slots = quickSlots(state), key = slots.map((id) => (id ? `${id}${isHeld(state, id) ? "*" : ""}` : "")).join(",");
      const any = slots.some(Boolean) || Boolean(state.hand ?? state.offhand);
      bar.hidden = !any;
      document.body.classList.toggle("quick", any);
      shown = slots;
      if (key === drawn) return;
      drawn = key;
      bar.replaceChildren(...slots.map((id, at) => {
        const button = document.createElement("button"), icon = document.createElement("span");
        button.type = "button";
        button.dataset.at = String(at);
        button.disabled = !id;
        icon.className = "icon";
        icon.textContent = id ? items[id].icon : "";
        button.append(icon);
        if (id) { button.setAttribute("aria-label", items[id].name); button.setAttribute("aria-pressed", String(isHeld(state, id))); }
        return button;
      }), hands(state));
    },
    /** Klawisze 1-6 na komputerze, szósty to puste ręce. */
    press: (at: number) => { if (at === shown.length) return empty(); const id = shown[at]; if (id) pick(id); },
  };
}
