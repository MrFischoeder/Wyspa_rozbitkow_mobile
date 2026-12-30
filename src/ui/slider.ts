// Wybór liczby sztuk: suwak, a po bokach strzałki do dokładnego ustawienia. Ten sam przy skrzyni, ognisku i wyrzucaniu.

let held = false;
/** Czy palec trzyma teraz suwak. Okna nie wolno wtedy układać od nowa, bo suwak uciekłby spod palca. */
export const sliding = () => held;
if (typeof window !== "undefined") for (const type of ["pointerup", "pointercancel", "blur"]) window.addEventListener(type, () => { held = false; });

export function slider(key: string, max: number, value: number, changed: (count: number) => void): HTMLElement {
  const box = document.createElement("div"), range = document.createElement("input"), shown = document.createElement("b");
  box.className = "count";
  const clamp = (to: number) => Math.min(max, Math.max(1, to));
  range.type = "range";
  range.min = "1";
  range.max = String(max);
  range.value = String(clamp(value));
  range.dataset.key = `${key}-range`;
  range.setAttribute("aria-label", "Ile sztuk");
  const arrow = (side: "less" | "more", label: string, name: string, by: number) => {
    const made = document.createElement("button");
    made.type = "button";
    made.classList.add("do", "plain", "arrow");
    made.dataset.key = `${key}-${side}`;
    made.textContent = label;
    made.setAttribute("aria-label", name);
    made.addEventListener("click", () => { range.value = String(clamp(Number(range.value) + by)); show(); });
    return made;
  };
  const less = arrow("less", "‹", "O jedną mniej", -1), more = arrow("more", "›", "O jedną więcej", 1);
  const show = () => {
    const count = Number(range.value);
    shown.textContent = `${count} z ${max}`;
    less.disabled = count <= 1;
    more.disabled = count >= max;
    changed(count);
  };
  range.addEventListener("pointerdown", () => { held = true; });
  range.addEventListener("input", show);
  box.append(shown, less, range, more);
  show();
  return box;
}
