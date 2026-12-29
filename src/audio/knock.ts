// Stuknięcie w drewno pod palcem. Liczy się je w locie, bez pliku, żeby było słychać już pierwszy przycisk.

export const KNOCK = { length: 0.16, kinds: 3 } as const;

/** Krótkie puknięcie w deskę: kilka szybko gasnących tonów drewna i suchy stuk na początku. */
export function knockWave(sampleRate: number, kind: number): Float32Array<ArrayBuffer> {
  const wave = new Float32Array(Math.round(KNOCK.length * sampleRate)), pitch = [1, 0.92, 1.09][kind % KNOCK.kinds]!;
  const tones = [[330, 1, 38], [815, 0.55, 62], [1480, 0.28, 95], [2350, 0.12, 140]] as const;
  let grain = 7 + kind, soft = 0;
  for (let i = 0; i < wave.length; i++) {
    const t = i / sampleRate;
    grain = (grain * 16807) % 2147483647;
    soft += 0.35 * ((grain / 1073741823.5) - 1 - soft);
    const body = tones.reduce((sum, [hertz, loud, dying]) => sum + loud * Math.sin(2 * Math.PI * hertz * pitch * t) * Math.exp(-dying * t), 0);
    wave[i] = 0.42 * (body + 0.9 * soft * Math.exp(-420 * t)) * Math.min(1, t / 0.0008) * Math.min(1, (KNOCK.length - t) / 0.02);
  }
  return wave;
}
