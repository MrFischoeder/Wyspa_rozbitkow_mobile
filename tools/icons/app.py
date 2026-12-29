# Ikona gry w wielkościach dla telefonu i przeglądarki. Obraz (Recraft) leży w `gra.webp`.
# Uruchom po zmianie obrazu: python3 tools/icons/app.py
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

whole = Image.open("tools/icons/gra.webp").convert("RGB")
edge = round(whole.width * 0.012)
whole = whole.crop((edge, edge, whole.width - edge, whole.height - edge))
# Właściciel chce wesołych, żywych kolorów.
whole = ImageEnhance.Brightness(ImageEnhance.Color(whole).enhance(1.3)).enhance(1.05)

def make(size: int, name: str, round_corners: bool) -> None:
    image = whole.resize((size, size), Image.LANCZOS)
    if round_corners:
        big = Image.new("L", (size * 4, size * 4))
        ImageDraw.Draw(big).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), round(size * 4 * 0.22), fill=255)
        image = image.convert("RGBA")
        image.putalpha(big.resize((size, size), Image.LANCZOS))
        image = image.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    else:
        image = image.quantize(256, dither=Image.Dither.FLOYDSTEINBERG)
    image.save(f"public/{name}.png", optimize=True)

make(48, "ikona-48", True)
make(192, "ikona-192", True)
make(512, "ikona-512", True)
# Telefon sam przycina te dwie, czasem do koła. Dodatkowa woda z lewej i z dołu chroni tratwę przed obcięciem.
more = round(whole.width * 0.03)
whole = Image.fromarray(np.pad(np.asarray(whole)[:, :-more], ((0, more), (more * 2, 0), (0, 0)), "reflect"))
make(180, "ikona-180", False)
make(512, "ikona-pelna-512", False)
