"""Nalewa wodę do malowanej pustej butelki (1f37e): python3 tools/icons/butelka.py

Powstają z niej dwie ikony: butelka z czystą wodą (1f964) i z mętną (1f943). Potem uruchom build.py.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).parent / "obrazki"
K = 8  # maluje się w powiększeniu, żeby brzegi były gładkie
# Wnętrze butelki w obrazku 128 na 128: szkło w środku kreski, a z góry lustro wody.
LEVEL = 58
GLASS = [(27, 58), (27, 72), (30, 90), (34, 106), (38, 117), (47, 123), (60, 125), (72, 124), (81, 120), (85, 112), (89, 96), (93, 78), (94, 58)]


def pour(name, deep, light, line, specks):
    pic = Image.open(HERE / "1f37e.webp").convert("RGBA")
    big = (128 * K, 128 * K)
    mask, top = Image.new("L", big), Image.new("L", big)
    ring = [27 * K, (LEVEL - 5) * K, 94 * K, (LEVEL + 5) * K]
    pen = ImageDraw.Draw(mask)
    pen.polygon([(x * K, y * K) for x, y in GLASS], fill=255)
    pen.ellipse(ring, fill=255)
    ImageDraw.Draw(top).ellipse(ring, fill=255)
    edge = Image.new("L", big)
    ImageDraw.Draw(edge).ellipse(ring, outline=255, width=int(1.3 * K))
    dots = Image.new("L", big)
    rng = np.random.default_rng(4)
    for _ in range(specks):
        x, y, r = rng.uniform(34, 86), 124 - 52 * rng.random() ** 1.7, rng.uniform(0.8, 2.1)
        ImageDraw.Draw(dots).ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill=210)
    small = lambda one, blur=0.5: np.asarray(one.resize((128, 128), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur)), float)[..., None] / 255
    body, face, rim, dirt = small(mask), small(top, 0.3), small(edge, 0.2), small(dots, 0.3)
    rgba = np.asarray(pic, float)
    rgb, alpha = rgba[..., :3], rgba[..., 3:]
    # Barwa mnoży się przez rysunek, więc zostają kreski tuszu i odblaski szkła.
    down = np.clip((np.arange(128) - LEVEL) / 66, 0, 1)[:, None, None]
    tint = np.array(light) * (1 - down) + np.array(deep) * down
    grey = rgb.mean(2, keepdims=True) / 255
    wet = tint * np.clip(grey * 1.12, 0, 1) + 255 * np.clip(grey - 0.97, 0, 1) * 4
    wet = wet * (1 - dirt) + np.array(line) * dirt
    out = rgb * (1 - body) + wet * body
    out = out * (1 - face * 0.55) + (np.array(light) * 0.45 + 140) * face * 0.55
    out = out * (1 - rim * 0.75) + np.array(line) * rim * 0.75
    Image.fromarray(np.dstack([out.clip(0, 255), alpha]).astype(np.uint8), "RGBA").save(HERE / f"{name}.webp", quality=92)


pour("1f964", (38, 120, 196), (120, 196, 236), (28, 70, 112), 0)
pour("1f943", (96, 78, 36), (156, 140, 78), (62, 50, 24), 16)
