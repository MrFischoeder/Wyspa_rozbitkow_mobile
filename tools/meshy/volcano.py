"""Zamienia model wulkanu z Meshy na tabelę wysokości i kolorów, z której gra układa teren.

python3 -I tools/meshy/volcano.py wulkan3d.glb src/world/volcanoShape.ts
Tabela jest biegunowa: TURNS kierunków dookoła i STEPS odległości od krawędzi krateru do podnóża. W każdym miejscu jest bajt wysokości i trzy bajty koloru."""
import base64, importlib.util, math, sys
from pathlib import Path
import numpy as np

spec = importlib.util.spec_from_file_location("bake", Path(__file__).with_name("bake.py")); bake = importlib.util.module_from_spec(spec); spec.loader.exec_module(bake)
TURNS, STEPS = 64, 32
points, uv, faces, image = bake.load(Path(sys.argv[1]))
low = points[:, 1].min(); size = np.abs(points[:, [0, 2]]).max()
corners = points[faces]


def top(x, z):
    """Najwyższe miejsce modelu nad punktem i jego kolor."""
    a, b, c = corners[:, 0], corners[:, 1], corners[:, 2]
    d = (b[:, 2] - c[:, 2]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 2] - c[:, 2]); d = np.where(np.abs(d) < 1e-12, 1e-12, d)
    u = ((b[:, 2] - c[:, 2]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (z - c[:, 2])) / d
    v = ((c[:, 2] - a[:, 2]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (z - c[:, 2])) / d
    w = 1 - u - v; inside = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6)
    if not inside.any(): return None
    y = np.where(inside, u * a[:, 1] + v * b[:, 1] + w * c[:, 1], -9); i = int(y.argmax())
    at = (u[i] * uv[faces[i, 0]] + v[i] * uv[faces[i, 1]] + w[i] * uv[faces[i, 2]]) % 1
    px, py = int(at[0] * 511), int(at[1] * 511)
    return y[i], image[max(0, py - 3):py + 4, max(0, px - 3):px + 4].reshape(-1, 3).mean(0)


rows, rims = [], []
for turn in range(TURNS):
    angle = turn / TURNS * 2 * math.pi; dx, dz = math.cos(angle), math.sin(angle)
    line = [(r, top(dx * r, dz * r)) for r in np.linspace(0.02, size * 1.3, 260)]; line = [(r, *o) for r, o in line if o]
    rim = max(line, key=lambda o: o[1])[0]; rims.append(rim); foot = line[-1][0]
    r, y = np.array([o[0] for o in line]), np.array([o[1] for o in line]); tone = np.array([o[2] for o in line])
    rows.append([(np.interp(at, r, y), [np.interp(at, r, tone[:, i]) for i in range(3)]) for at in np.linspace(rim, foot, STEPS)])
base = np.array([[o[0] for o in row] for row in rows]); peak = base[:, 0].mean()
# Podnóże schodzi do zera, a krawędź krateru ma średnio jeden.
high = (base - base[:, -1:]) / (peak - base[:, -1].mean())
high = np.clip(high, 0, 1.25)
# Nigdzie nie jest bardziej stromo, niż da się wejść: MAX_CLIMB w walker.ts, z zapasem na nierówności gruntu.
for j in range(STEPS - 2, -1, -1): high[:, j] = np.minimum(high[:, j], high[:, j + 1] + 0.07)
out = bytearray()
for i, row in enumerate(rows):
    for j, (_, tone) in enumerate(row): out += bytes([round(high[i, j] / 1.25 * 255), *(round(min(1, max(0, v)) * 255) for v in tone)])
Path(sys.argv[2]).write_text(f'''// Plik z tools/meshy/volcano.py: kształt i kolory wulkanu z Meshy. Nie poprawiaj go ręcznie.
export const TURNS = {TURNS}, STEPS = {STEPS};
/** Dla każdego kierunku i odległości: wysokość (255 to 1,25 średniej krawędzi krateru) i kolor. */
export const VOLCANO_SHAPE = "{base64.b64encode(bytes(out)).decode()}";
''')
print("krater", np.mean(rims) / size, "profil", [round(float(v), 2) for v in high.mean(0)], "rozrzut", [round(float(v), 2) for v in high.std(0)])
