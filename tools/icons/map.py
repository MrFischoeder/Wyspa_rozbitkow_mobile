"""Wycina stemple mapy i części kompasu z obrazków z Recraft: python3 tools/icons/map.py katalog
W katalogu: a.img i b.img (arkusze po dziewięć rysunków), ring.img (obręcz kompasu) i rose.img (róża wiatrów)."""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageEnhance as E

out = Path(__file__).parents[2] / "src/ui/img/map"
out.mkdir(parents=True, exist_ok=True)
SHEETS = {"a": "jungle palms hills mountain volcano swamp savanna - waves".split(),
          "b": "serpent whale ship cave ruins wreck hut raft chest".split()}
# Rysunki liści wychodzą brązowe, więc zieleń nakłada się tutaj: nazwa -> (odcień 0-255, do jakiej wysokości obrazka).
GREEN = {"jungle": (68, 0.74), "hills": (60, 1.0), "palms": (62, 0.55), "savanna": (58, 0.55)}


def solid(path):
    """Obrazek RGBA bez jasnego tła połączonego z brzegiem."""
    rgb = np.array(Image.open(path).convert("RGB")).astype(np.int16)
    d = np.abs(rgb - np.median(rgb.reshape(-1, 3), 0)).max(2)
    ink = cv2.morphologyEx((d > 13).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    _, lab = cv2.connectedComponents(1 - ink, connectivity=4)
    mask = (lab != lab[2, 2]).astype(np.uint8)
    return rgb, mask, d


def cut(rgb, mask):
    a = cv2.GaussianBlur(cv2.erode(mask * 255, np.ones((3, 3), np.uint8)), (0, 0), 0.8)
    ys, xs = np.where(a > 40)
    box = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    return Image.fromarray(np.dstack([rgb[box].clip(0, 255).astype(np.uint8), a[box]]), "RGBA")


def save(name, pic, size):
    s = size / max(pic.size)
    pic = pic.resize((max(1, round(pic.width * s)), max(1, round(pic.height * s))), Image.LANCZOS)
    alpha = pic.getchannel("A")
    rich = E.Color(pic.convert("RGB")).enhance(1.3)
    rich.putalpha(alpha)
    rich.save(out / f"{name}.webp", quality=86, method=6)


def green(pic, hue, part):
    q = np.array(pic)
    hsv = np.array(Image.fromarray(q[..., :3]).convert("HSV")).astype(np.int16)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    leaf = (h > 8) & (h < 60) & (s > 40) & (v > 25)
    leaf[int(q.shape[0] * part):] = False
    h[leaf] = hue
    s[leaf] = np.minimum(255, s[leaf] * 1.15)
    v[leaf] = np.minimum(255, v[leaf] * 1.12)
    q[..., :3] = np.array(Image.fromarray(hsv.astype(np.uint8), "HSV").convert("RGB"))
    return Image.fromarray(q, "RGBA")


here = Path(sys.argv[1])
for sheet, names in SHEETS.items():
    rgb, mask, _ = solid(here / f"{sheet}.img")
    H, W = mask.shape
    n, lab, stats, _ = cv2.connectedComponentsWithStats(cv2.dilate(mask, np.ones((9, 9), np.uint8)), connectivity=8)
    for k, name in enumerate(names):
        if name == "-":
            continue
        keep = np.zeros_like(mask)
        for i in range(1, n):
            x, y, w, h, area = stats[i]
            if area > 200 and min(2, int((y + h / 2) * 3 / H)) * 3 + min(2, int((x + w / 2) * 3 / W)) == k:
                keep |= ((lab == i) & (mask > 0)).astype(np.uint8)
        pic = cut(rgb, keep)
        if name in GREEN:
            pic = green(pic, *GREEN[name])
        save(name, pic, 112)

rgb, mask, d = solid(here / "ring.img")
# Sama obręcz, bez pyłków obok. Środek zostaje pusty: tarczę rysuje strona.
_, lab, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
mask = (lab == 1 + stats[1:, 4].argmax()).astype(np.uint8)
ys, xs = np.where(mask > 0)
cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
r = (xs.max() - xs.min()) / 2
yy, xx = np.mgrid[: mask.shape[0], : mask.shape[1]]
mask[np.hypot(xx - cx, yy - cy) < r * 0.70] = 0
save("ring", cut(rgb, mask), 240)
rgb, mask, _ = solid(here / "rose.img")
save("rose", cut(rgb, mask), 200)
