import { items, type ItemId } from "../game/data/items";
import { isHeld } from "../game/hands";
import { quickSlots } from "../game/quick";
import type { GameState } from "../game/state";

/** Pasek na dole ekranu. Dotknięte narzędzie idzie do ręki, a dotknięte jeszcze raz wraca. */
export function createQuickbar(bar: HTMLElement, pick: (id: ItemId) => void) {
  let drawn = "", shown: (ItemId | null)[] = [];
  bar.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    const id = button && shown[Number(button.dataset.at)];
    if (id) pick(id);
  });
  return {
    draw(state: GameState): void {
      const slots = quickSlots(state), key = slots.map((id) => (id ? `${id}${isHeld(state, id) ? "*" : ""}` : "")).join(",");
      const any = slots.some(Boolean);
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
      }));
    },
    /** Klawisze 1-6 na komputerze. */
    press: (at: number) => { const id = shown[at]; if (id) pick(id); },
  };
}
