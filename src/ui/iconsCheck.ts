/** Gdy przeglądarka nie umie narysować malowanych ikon, w ich miejscu byłaby pustka. Wtedy wracają zwykłe emoji. */
export async function checkIcons(): Promise<void> {
  await document.fonts.load("32px Ikony", "❤");
  const pen = Object.assign(document.createElement("canvas"), { width: 48, height: 48 }).getContext("2d", { willReadFrequently: true });
  if (!pen) return;
  pen.font = "32px Ikony";
  pen.textBaseline = "middle";
  pen.fillText("❤", 4, 24);
  const { data } = pen.getImageData(0, 0, 48, 48);
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 100 && data[i]! > data[i + 1]! + 60) return;
  document.documentElement.classList.add("plain-icons");
}
