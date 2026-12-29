# Litery napisu z ekranu wczytywania. Są wbudowane w stronę (`<!--pismo-->`), więc napis od pierwszej chwili ma pismo gry.
# Uruchom po zmianie napisu: python3 tools/icons/start.py
import glob, json
from fontTools.merge import Merger
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

text = "Wczytuję wyspę…"
letters = set(text + json.load(open("src/i18n/en.json", encoding="utf8"))[text])
parts = []
for kind in ("latin", "latin-ext"):
    font = TTFont(f"node_modules/@fontsource/caveat-brush/files/caveat-brush-{kind}-400-normal.woff2")
    font.flavor = None
    options = Options(); options.layout_features = []; options.hinting = False; options.name_IDs = []; options.notdef_outline = True
    cut = Subsetter(options); cut.populate(unicodes=[ord(c) for c in letters if ord(c) in font.getBestCmap()]); cut.subset(font)
    parts.append(font)
import os, tempfile
files = []
for font in parts:
    with tempfile.NamedTemporaryFile(suffix=".ttf", delete=False) as out: font.save(out.name); files.append(out.name)
whole = Merger().merge(files)
for file in files: os.unlink(file)
missing = letters - {chr(c) for c in whole.getBestCmap()}
assert not missing, missing
whole.flavor = "woff2"
whole.save("src/ui/fonts/start.woff2")
