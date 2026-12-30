/** Ekran telefonu nie gaśnie, póki gra jest na wierzchu, także gdy gracz tylko czeka przy ogniu. */
export function stayAwake(): void {
  const lock = (navigator as Navigator & { wakeLock?: { request(type: "screen"): Promise<{ released: boolean }> } }).wakeLock;
  if (!lock) return;
  let held: { released: boolean } | null = null, asking = false;
  const ask = () => {
    if (document.hidden || asking || (held && !held.released)) return;
    asking = true;
    // Telefon może odmówić, na przykład przy słabej baterii. Wtedy próbujemy przy następnym dotknięciu.
    lock.request("screen").then((one) => { held = one; }, () => {}).finally(() => { asking = false; });
  };
  document.addEventListener("visibilitychange", ask);
  window.addEventListener("pointerup", ask, true);
  ask();
}
