#!/usr/bin/env python3
"""Składa czcionkę z malowanymi ikonami gry: każde emoji dostaje obrazek z katalogu obrazki.

pip install fonttools brotli pillow numpy opencv-python-headless
python3 tools/icons/build.py

Obrazek nazywa się jak kody znaku (bez fe0f), na przykład 1f965.webp albo 2764-200d-1f525.webp,
ma 128 na 128 pikseli i przezroczyste tło. Listę znaków trzyma icons.txt. Obrazki powstały w Recraft
w jednym własnym stylu (tusz i akwarela), po dziewięć na arkuszu, a wyciął je cut.py.
"""
import io
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
import numpy as np
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import newTable
from fontTools.ttLib.tables.sbixGlyph import Glyph
from fontTools.ttLib.tables.sbixStrike import Strike
from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parents[1] / "src/ui/fonts/ikony.woff2"
EM, SIZE, COLORS = 1000, 104, 72


def painted(name):
    """Mały PNG z własną paletą. Kolory dobiera się z wagą przezroczystości, żeby krawędź nie miała obwódki."""
    picture = Image.open(HERE / "obrazki" / f"{name}.webp").convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS)
    dots = np.asarray(picture).reshape(-1, 4).astype(np.float32)
    dots[:, 3] = np.where(dots[:, 3] < 10, 0, np.where(dots[:, 3] > 245, 255, dots[:, 3]))
    seen = dots[:, 3] > 0
    ink = dots[seen]
    ink[:, :3] *= ink[:, 3:] / 255
    cv2.setRNGSeed(7)
    _, labels, centers = cv2.kmeans(ink, COLORS - 1, None, (cv2.TERM_CRITERIA_MAX_ITER, 14, 1), 1, cv2.KMEANS_PP_CENTERS)
    clear = centers[:, 3:].clip(1, 255)
    palette = np.concatenate([centers[:, :3] * 255 / clear, clear], 1).clip(0, 255).round().astype(np.uint8)
    palette[palette[:, 3] > 248, 3] = 255
    order = np.argsort(palette[:, 3])
    rank = np.empty_like(order)
    rank[order] = np.arange(len(order)) + 1
    marks = np.zeros(SIZE * SIZE, np.uint8)
    marks[seen] = rank[labels[:, 0]]
    flat = Image.fromarray(marks.reshape(SIZE, SIZE), "P")
    flat.putpalette([0, 0, 0, *palette[order][:, :3].reshape(-1).tolist()])
    file = io.BytesIO()
    flat.save(file, "PNG", optimize=True, transparency=bytes([0, *palette[order][:, 3].tolist()]))
    return file.getvalue()


signs = [line.split()[0] for line in (HERE / "icons.txt").read_text().splitlines() if line and not line.startswith("#")]
bare = lambda sign: [ord(mark) for mark in sign if ord(mark) != 0xFE0F]
files = ["-".join(f"{code:x}" for code in bare(sign)) for sign in signs]
with ThreadPoolExecutor() as pool:
    pictures = dict(zip(files, pool.map(painted, files)))

empty = TTGlyphPen(None).glyph()
# Przeglądarka odrzuca czcionkę bez ani jednego konturu, więc ma go znak zastępczy.
box = TTGlyphPen(None)
box.moveTo((100, 0)), box.lineTo((100, 700)), box.lineTo((600, 700)), box.lineTo((600, 0)), box.closePath()
glyphs, widths, cmap, joined = {".notdef": box.glyph()}, {".notdef": (EM, 0)}, {}, []
for name, code in (("vs", 0xFE0F), ("zwj", 0x200D), ("tone", 0x1F3FD)):
    glyphs[name], widths[name], cmap[code] = empty, (0, 0), name
strike = Strike(ppem=SIZE, resolution=72)
# Dwa niewidoczne okruchy w rogach mówią przeglądarce, jak duża jest ikona. Bez nich ucina ją na granicach kafli obrazu.
marks = TTGlyphPen(None)
for x, y in ((60, -170), (1055, 825)):
    marks.moveTo((x, y)), marks.lineTo((x, y + 5)), marks.lineTo((x + 5, y + 5)), marks.closePath()
corners = marks.glyph()
for sign, file in zip(signs, files):
    name, codes = f"u{file.replace('-', '_')}", bare(sign)
    glyphs[name], widths[name] = corners, (EM + 120, 60)
    # Przeglądarka liczy wysokość od dolnego okruchu, dlatego przesunięcie w pionie to zero.
    strike.glyphs[name] = Glyph(glyphName=name, graphicType="png ", imageData=pictures[file], originOffsetX=round(SIZE * 0.06), originOffsetY=0)
    if len(codes) == 1:
        cmap[codes[0]] = name
    else:
        joined.append((codes, name))
for name in glyphs:
    strike.glyphs.setdefault(name, Glyph(glyphName=name))

font = FontBuilder(EM, isTTF=True)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap, uvs=[(code, 0xFE0F, None) for code in cmap if code > 0x2000 and code not in (0xFE0F, 0x200D, 0x1F3FD)])
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(widths)
font.setupHorizontalHeader(ascent=900, descent=-200)
font.setupNameTable({"familyName": "Ikony Wyspy", "styleName": "Regular"})
font.setupOS2(sTypoAscender=900, sTypoDescender=-200, usWinAscent=1000, usWinDescent=250)
font.setupPost()
forms = lambda codes: {tuple(codes), tuple(mark for code in codes for mark in ((code, 0xFE0F) if code == 0x2764 else (code,)))}
rules = "".join(f"sub {' '.join(cmap[code] for code in form)} by {name};\n" for codes, name in joined for form in forms(codes))
if rules:
    addOpenTypeFeaturesFromString(font.font, f"feature ccmp {{\n{rules}}} ccmp;")
table = newTable("sbix")
table.version, table.flags, table.strikes = 1, 1, {SIZE: strike}
font.font["sbix"] = table
font.font.flavor = "woff2"
font.save(OUT)
print(len(signs), "ikon,", OUT.stat().st_size // 1024, "KB")
