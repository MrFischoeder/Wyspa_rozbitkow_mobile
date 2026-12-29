"""Wycina drewno, ramę i skórzane okienka interfejsu z arkuszy z Recraft: python3 tools/icons/ui.py katalog-z-arkuszami

Arkusze mają numery (03 rama, 04 okienka i plaster, 51 deski i obręcz) i nie trafiają do repozytorium.
"""
import sys
import cv2
import numpy as np
from PIL import Image

source, out = sys.argv[1], "src/ui/img"
sheet = lambda n: np.array(Image.open(f"{source}/{n}.webp").convert("RGB"))


def cut(img, box, light=26, holes=False):
    """Kawałek arkusza bez jasnego tła wokół: tło to to, co łączy się z brzegiem i jest prawie takie jak ono."""
    x0, y0, x1, y1 = box
    part = img[y0:y1, x0:x1]
    back = np.median(np.concatenate([part[0], part[-1], part[:, 0], part[:, -1]]), axis=0)
    close = (np.abs(part.astype(int) - back).max(2) < light).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(close, connectivity=4)
    edge = set(labels[0]) | set(labels[-1]) | set(labels[:, 0]) | set(labels[:, -1])
    gone = np.isin(labels, [i for i in range(1, n) if i in edge or (holes and stats[i][4] > 400)]) & (close > 0)
    solid = (~gone).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    solid = (labels == 1 + np.argmax(stats[1:, 4])).astype(np.uint8) * 255
    solid = cv2.GaussianBlur(cv2.erode(solid, np.ones((3, 3), np.uint8)), (3, 3), 0)
    ys, xs = np.nonzero(solid > 20)
    return np.dstack([part, solid])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def tint(img, colour, rich=1.0, gain=1.0):
    """Barwi drewno: kreski zostają ciemne, a jasne miejsca biorą kolor."""
    rgb = img[..., :3].astype(float) / 255
    grey = rgb.mean(2, keepdims=True)
    rgb = np.clip((grey + (rgb - grey) * rich) * np.array(colour) / 255 * gain, 0, 1)
    return np.dstack([(rgb * 255).astype(np.uint8), img[..., 3:]])


def save(name, img, size, quality=82):
    image = Image.fromarray(img)
    image = image.resize(size, Image.LANCZOS)
    image.save(f"{out}/{name}.webp", quality=quality, method=6)


ui, slots, frame = sheet("51"), sheet("04"), sheet("03")
light, dark = cut(ui, (190, 95, 835, 255)), cut(ui, (190, 315, 835, 475))
for name, wood, colour, rich, gain in (("bright", light, (255, 206, 118), 1.0, 1.12), ("pale", light, (250, 226, 180), 0.8, 1.06), ("plank", dark, (255, 222, 180), 1.0, 1.6), ("dark", dark, (255, 214, 176), 1.0, 1.2), ("blood", dark, (225, 105, 85), 0.7, 1.15)):
    save(name, tint(wood, colour, rich, gain), (420, 84))
save("hoop", cut(ui, (590, 620, 945, 955), holes=True), (260, 260))

# Plaster pnia widziany z góry: lico z arkusza 04 rozciągnięte do koła, a wokół kora z boku plastra z arkusza 51.
R = 150
face = cv2.resize(slots[683:893, 380:640], (2 * R, 2 * R), interpolation=cv2.INTER_CUBIC)
yy, xx = np.mgrid[0:2 * R, 0:2 * R]
far, angle = np.hypot(xx - R, yy - R), np.arctan2(yy - R, xx - R)
rim = R - 4 + 2.2 * np.sin(angle * 7) + 1.6 * np.sin(angle * 12 + 1)
bark = ui[828:905, 110:410]
u = np.abs((angle / np.pi + 1) * 2 % 2 - 1) * (bark.shape[1] - 1)
v = np.clip((rim - far) / 20, 0, 1) * (bark.shape[0] - 1)
wood = cv2.remap(bark, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR)
mix = np.clip((rim - 17 - far) / 2, 0, 1)[..., None]
disc = face * mix + wood * (1 - mix)
disc *= (1 - 0.5 * np.exp(-(((far - rim + 17) / 3) ** 2)))[..., None]
disc = np.dstack([disc.clip(0, 255).astype(np.uint8), (np.clip(rim - far, 0, 1) * 255).astype(np.uint8)])
save("slice", tint(disc, (255, 226, 170), 1.2, 1.06), (264, 264))
save("knob", tint(disc, (236, 205, 165), 1.0, 0.95), (140, 140))
save("hot", tint(disc, (245, 140, 84), 0.8, 1.0), (264, 264))


def hide(img, colour, frame, gain):
    """Okienko na rzecz: skórzana ramka, a w środku jasna, wyprawiona skóra, na której widać każdą ikonę."""
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    # Zaokrąglony prostokąt wnętrza: ujemne w środku.
    dx, dy = np.abs(xx / w - 0.5) - 0.315, np.abs(yy / h - 0.468) - 0.275
    off = np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - 0.07
    inside = np.clip(-off / 0.02, 0, 1)[..., None]
    grey = img[..., :3].astype(np.float32).mean(2)
    grain = (grey - cv2.GaussianBlur(grey, (0, 0), 18)) / 255
    shade = np.clip(1.0 + grain * 0.55 - 0.3 * np.exp(-np.clip(-off, 0, 1) / 0.035), 0, 1)[..., None]
    rim = tint(img, frame, 1.1, gain)[..., :3]
    rgb = rim * (1 - inside) + shade ** np.array([0.6, 1.0, 1.7]) * np.array(colour) * inside
    return np.dstack([rgb.clip(0, 255).astype(np.uint8), img[..., 3:]])


save("slot", hide(cut(slots, (120, 350, 440, 670)), (250, 236, 204), (255, 214, 168), 2.1), (170, 170))
save("lit", hide(cut(slots, (565, 350, 885, 670)), (255, 238, 168), (255, 214, 150), 1.9), (170, 170))

# Papier ze środka ramy: wyrównany, a brzegi przechodzą w siebie, żeby kafle układały się bez szwu.
paper = frame[300:860, 200:700].astype(float)
paper = paper - cv2.GaussianBlur(paper, (0, 0), 40, borderType=cv2.BORDER_REFLECT)
for turn in range(2):
    fade = np.linspace(0, 1, 100)[:, None, None]
    paper = np.concatenate([paper[:100] * fade + paper[-100:] * (1 - fade), paper[100:-100]]).transpose(1, 0, 2)
paper = np.clip(paper * 0.9 + np.array([240, 223, 184]), 0, 255).astype(np.uint8)
save("parchment", paper, (360, 414), 60)

# Rama: same belki, bez jasnych skrawków poza drewnem. W CSS idzie w wąski brzeg okna, a jej środek zasłania papier.
rim = frame[44:1172, 26:866]
rim = np.dstack([rim, np.full(rim.shape[:2], 255, np.uint8)])
save("frame", tint(rim, (255, 222, 180), 1.3, 0.92), (420, 564))
