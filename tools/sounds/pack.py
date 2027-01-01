"""Składa wybrane dźwięki w małe pliki dla gry. Uruchom: python3 tools/sounds/pack.py <folder z próbkami> [nazwa...]. Z nazwami robi tylko te dźwięki, a reszty nie rusza. Wymaga numpy i ffmpeg.

Folder ma podfoldery `runda1`-`runda6` z wynikami `make.py`, `mix.py`, `runda3.py`-`runda6.py` `eleven` z próbkami z `eleven.py` oraz `suno` z plikami WAV pobranymi z Suno (numery są w `ZRODLA.md`). Powstają `src/assets/sounds/*.mp3` i opis `src/audio/pack.json`.
Każdy kawałek (`at`, `len` w sekundach, trzecia liczba to ściszanie końca) ma przed sobą chwilę ciszy, bo przeglądarki różnie liczą początek pliku MP3.
Pętla ma na obu końcach zapas z drugiego końca, więc gra bez szwu od `at` do `at + len`."""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

SR, GAP, PAD = 44100, .08, .12
root = Path(__file__).resolve().parents[2]
src, out = Path(sys.argv[1]), root / "src/assets/sounds"
out.mkdir(parents=True, exist_ok=True)

STEPS = [(.03 + k * .52, .5) for k in range(6)]
# nazwa: (próbka, kawałki albo None dla pętli, kanały, jakość MP3)
sounds = {
    "waves": ("runda1/fale", None, 1, 6), "storm": ("runda1/sztorm", None, 1, 7), "wind": ("runda1/wiatr", None, 1, 7),
    "night": ("eleven/noc-a", None, 1, 7), "cave": ("runda2/jaskinia-b", None, 1, 6),
    "fire": ("runda2/ognisko-a", None, 1, 6), "underwater": ("runda2/podwoda-a", None, 1, 7),
    "leaves": ("eleven/wiatr-a", None, 1, 7), "cicadas": ("eleven/cykady-c", None, 1, 7),
    # Głosy dżungli: każda wersja to osobny kawałek, przycięty tam, gdzie zaczyna się i kończy dźwięk.
    **{name: ([f"eleven/{sample}-{v}" for v in versions], [], 1, 7) for name, sample, versions in (
        ("songbird", "ptak-spiew", "abc"), ("whistler", "ptak-gwizd", "abc"), ("parrots", "papugi", "abc"), ("toucan", "tukan", "ab"), ("monkeys", "malpy", "abc"),
        ("howler", "wyjec", "ab"), ("frog", "zaba", "ab"), ("rustle", "krzaki", "ab"), ("woodpecker", "dzieciol", "ab"))},
    "kookaburra": (["eleven/kukabura-smiech-b", "eleven/kukabura-chichot-b", "eleven/kukabura-duet-b", "eleven/kukabura-zawolanie-a", "eleven/kukabura-zawolanie-b"], [], 1, 9),
    "magpie": (["eleven/sroka-spiew-a", "eleven/sroka-krotko-b", "eleven/sroka-poranek-a", "eleven/sroka-flet-a@0+1.95", "eleven/sroka-poranek-b", "eleven/sroka-flet-b@0+1.45", "eleven/sroka-cicho-a"], [], 1, 9),
    # Delfiny: z dłuższej próbki idą same dobre kawałki, `@początek+sekundy`.
    "dolphinWhistle": (["eleven/delfin-swist-c", "eleven/delfin-gwizd-b@0+1.9", "eleven/delfin-gwizd-b@2+2", "eleven/delfin-swist-a"], [], 1, 7),
    "dolphinClicks": (["eleven/delfin-klik-b@0+1.5", "eleven/delfin-klik-c@0+1.5"], [], 1, 7),
    "dolphinBlow": ("eleven/delfin-skok-b", [(.95, 1.6, .5)], 1, 7),
    # Gwizdanie i mruczenie przy dłuższej pracy (wybór właściciela: wszystkie próbki).
    **{name: ([f"eleven/{sample}-{i}-a" for i in range(1, count + 1)], [], 1, 8) for name, sample, count in (("whistleMan", "gwizd-on", 4), ("humMan", "mruk-on", 3), ("whistleWoman", "gwizd-ona", 4), ("humWoman", "mruk-ona", 3))},
    # Kogut i kura z podwórka i z dziczy (wybór właściciela: kogut K1, kura S1).
    "rooster": (["eleven/kogut-a"], [], 1, 7), "hen": (["eleven/kura-gdak-a"], [], 1, 8),
    "gull": ("runda1/mewa", [(.03, 4.2)], 1, 5),
    "axe": ("runda1/siekiera", [(.03 + k * .75, .74) for k in range(4)], 1, 5), "pick": ("runda1/kilof", [(.03 + k * .78, .77) for k in range(4)], 1, 5),
    "swing": ("runda1/zamach", [(.02, .6), (.72, .6)], 1, 5), "blade": ("runda1/ostrze", [(.04, .9)], 1, 5), "shield": ("runda1/tarcza", [(.01, 1.2)], 1, 5),
    "punch": ("runda2/piesc-a", [(.02, .6), (.66, .6), (1.31, .6)], 1, 5), "bow": ("runda3/luk-a", [(.4, .7)], 1, 5),
    "splash": ("runda3/plusk-c", [(0, 2.5)], 1, 5), "chest": ("runda2/skrzynia-a", [(0, 1.5)], 1, 5), "treefall": ("runda3/drzewo-c", [(0, 4.5)], 1, 5), "rock": ("runda2/glaz-b", [(.01, 3)], 1, 5),
    "predator": ("runda1/drapieznik", [(.02, 1.65), (1.7, 1.9)], 1, 5), "snake": ("runda1/waz", [(.02, 1.8)], 1, 5), "boar": ("runda2/dzik-b", [(0, .88), (.9, .9)], 1, 5),
    "hammer": ("runda4/hammer", [(0, .3)], 1, 5), "pickup": ("runda5/pickup-c", [(0, .3)], 1, 5), 
    # Jedzenie losuje się z trzech nagrań. Picie z naczynia to chlupot, a z kokosa łyk (wybór właściciela).
    "eat": (["eleven/jedz-jablko-a~.004", "eleven/jedz-chrupanie-a~.004", "eleven/jedz-miekkie-a~.004"], [], 1, 9), "drink": (["eleven/pij-plusk-b~.004"], [], 1, 9), "gulp": (["eleven/pij-gul-a~.004"], [], 1, 9),
   
    "jaguar": ("runda4/jaguar", [(0, 2.1, .2)], 1, 5), "warcry": ("suno/warcry", [(0, 2.55, .5), (4.2, 1.45, .4)], 1, 5),
    "saw": ("runda5/saw-c", [(0, .6)], 1, 5), "shovel": ("runda5/shovel-a", [(0, 1.15)], 1, 5), "anvil": ("runda5/anvil-a", [(0, 1.5, .3)], 1, 5), "door": ("runda5/door-c", [(0, .8, .2)], 1, 5),
    # Bez kłapnięcia szczęk na końcu, na życzenie właściciela.
    "crocodile": ("runda5/crocodile-a", [(0, 1.35, .15)], 1, 5), "zombie": ("runda5/zombie-a", [(0, 2.4, .4)], 1, 5),
    "stepSand": ("runda2/krok-piasek-b", STEPS, 1, 5), "stepGrass": ("runda2/krok-trawa-a", STEPS, 1, 5), "stepStone": ("runda2/krok-kamien-a", STEPS, 1, 5),
    "stepWood": ("runda2/krok-drewno-a", STEPS, 1, 5), "stepWater": ("runda3/krok-woda-c", STEPS, 1, 5),
}


def load(name):
    path = next(p for p in (src / (name + e) for e in (".wav", ".mp3")) if p.exists())
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").astype(float)


def trimmed(name):
    """Sam głos, bez ciszy przed nim i po nim, zawsze tak samo głośny."""
    name, _, floor = name.partition("~")
    name, _, part = name.partition("@")
    x, step = load(name), SR // 50
    if part:
        start, secs = map(float, part.split("+"))
        x = x[int(start * SR):int((start + secs) * SR)]
    loud = np.sqrt((x[:len(x) // step * step].reshape(-1, step) ** 2).mean(1))
    on = np.nonzero(loud > loud.max() * float(floor or .03))[0]
    x = x[max(0, on[0] * step - 1000):(on[-1] + 1) * step + 3000]
    return x * .12 / np.sort(loud)[-max(5, len(loud) // 4):].mean()


wanted = sys.argv[2:] or list(sounds)
book = root / "src/audio/pack.json"
known = json.loads(book.read_text()) if book.exists() else {}
pack = {}
for name, (sample, slices, _, quality) in sounds.items():
    if name not in wanted:
        pack[name] = known[name]
        continue
    if isinstance(sample, list):
        voices = [trimmed(one) for one in sample]
        starts = np.cumsum([0, *map(len, voices)]) / SR
        x, slices = np.concatenate(voices), [(starts[k], round(len(one) / SR - .001, 3), .1) for k, one in enumerate(voices)]
    else:
        x = load(sample)
    if slices is None:
        # Plik MP3 dokłada na końcach ciszę. Obcinamy ją i sklejamy końce, jeśli próbka sama się nie zapętla.
        live = np.nonzero(np.abs(x) > 1e-4)[0]
        x = x[live[0]:live[-1] + 1]
        fade = int(.6 * SR)
        ramp = np.sqrt(np.linspace(0, 1, fade))
        x = np.concatenate([x[-fade:] * ramp[::-1] + x[:fade] * ramp, x[fade:-fade]])
        pad = int(PAD * SR)
        y, info = np.concatenate([x[-pad:], x, x[:pad]]), dict(loop=True, at=[PAD], len=[round(len(x) / SR, 4)])
    else:
        parts, at = [], []
        for start, secs, *tail in slices:
            piece = x[int(start * SR):int((start + secs) * SR)].copy()
            end = min(len(piece), int((tail[0] if tail else .04) * SR))
            piece[-end:] *= np.linspace(1, 0, end)
            piece[:88] *= np.linspace(0, 1, 88)
            at.append(round(sum(map(len, parts)) / SR + GAP, 4))
            parts += [np.zeros(int(GAP * SR)), piece]
        parts.append(np.zeros(int(GAP * SR)))
        y, info = np.concatenate(parts), dict(at=at, len=[one[1] for one in slices])
    # Ta sama głośność wszystkich: najgłośniejsze pół sekundy na jednym poziomie. Resztą rządzi gra.
    power = np.add.reduceat(y ** 2, np.arange(0, len(y), SR // 4)) / (SR // 4)
    y = np.tanh(y * (.12 if slices is None else .2) / power.max() ** .5)
    with wave.open(str(out / "x.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32000).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", out / "x.wav", "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", str(quality), out / f"{name}.mp3"], check=True)
    pack[name] = info
(out / "x.wav").unlink()
(root / "src/audio").mkdir(exist_ok=True)
# Cztery deszcze robi `rain.py`, a bębny kanibali i trzy pioruny to wybrane próbki z ElevenLabs, więc zostają takie, jakie są.
pack.update({name: one for name, one in known.items() if name.startswith("rain") or name in ("drums", "thunder")})
book.write_text("{\n" + ",\n".join(f'  "{k}": {json.dumps(v)}' for k, v in pack.items()) + "\n}\n")
