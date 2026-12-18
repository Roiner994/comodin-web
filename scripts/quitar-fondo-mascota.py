# Quita el fondo magenta del clip de la mascota de cuerpo entero (intro de la landing).
# Uso: en una carpeta con raw/*.png (cuadros del clip) → escribe out/*.png recortados y transparentes.
# Además de quitar el fondo: devuelve el blanco a los ojos y a las zapatillas (el dibujo de partida los traía
# transparentes y Flow los pintó de magenta) sin tapar los huecos entre brazo y cuerpo, y añade un filete claro
# para que brazos y piernas oscuros se lean sobre fondo oscuro.
import glob, os, numpy as np
from PIL import Image, ImageFilter, ImageDraw
EDGE = np.array([233., 227., 251.])
WHITE = np.array([255., 255., 255.])
T0, T1 = 0.10, 0.26
S = int(os.environ.get('ESCALA', '1'))  # 2 si los cuadros se ampliaron al doble antes de recortar
def uv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return np.stack([(-0.169 * r - 0.331 * g + 0.5 * b) / 255, (0.5 * r - 0.419 * g - 0.081 * b) / 255], -1)
files = sorted(glob.glob('raw/*.png'))
first = np.asarray(Image.open(files[0]).convert('RGB')).astype(np.float64)
BG = np.median(np.concatenate([first[:40, :40].reshape(-1, 3), first[:40, -40:].reshape(-1, 3)]), 0)
buv = uv(BG)
os.makedirs('out', exist_ok=True)
frames = []
for f in files:
    p = np.asarray(Image.open(f).convert('RGB')).astype(np.float64)
    H, W = p.shape[:2]
    d = np.sqrt(((uv(p) - buv) ** 2).sum(-1))
    a = np.clip((d - T0) / (T1 - T0), 0, 1)
    c = np.where(a[..., None] > 0.02, (p - (1 - a[..., None]) * BG) / np.maximum(a[..., None], 0.02), 0)
    c = np.clip(c, 0, 255)
    # resto de magenta en los bordes (sobre todo alrededor de los ojos): se estima cuánto fondo queda y se descuenta
    e = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]
    t = np.clip((e - 30) / 210, 0, 0.9)[..., None]
    c = np.clip((c - t * BG) / (1 - t), 0, 255)
    mint = (c[..., 1] > 150) & (c[..., 2] > 140) & (c[..., 0] < c[..., 1] - 40) & (a > 0.8)
    # huecos: fondo que no llega al borde del cuadro
    m = Image.fromarray(((a < 0.5) * 255).astype(np.uint8)).copy()  # sin la copia el relleno no escribe
    for seed in ((0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)):
        if m.getpixel(seed) == 255: ImageDraw.floodfill(m, seed, 128)
    hole = np.asarray(m) == 255
    fill = np.zeros((H, W), bool)
    if hole.any() and mint.any():
        rows = np.nonzero(mint.any(1))[0]; bottom = rows.max()
        left = np.where(mint.any(1), mint.argmax(1), W)
        right = np.where(mint.any(1), W - 1 - mint[:, ::-1].argmax(1), -1)
        xs = np.arange(W)[None, :]
        inside = (xs > left[:, None]) & (xs < right[:, None])      # menta a los dos lados: ojos
        below = np.zeros((H, W), bool); below[bottom - 4 * S:] = True  # por debajo del cuerpo: zapatillas
        fill = hole & (inside | below)
        # el relleno cubre también el borde suave del hueco
        soft = np.asarray(Image.fromarray((fill * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(4 * S + 1))) > 0
        fill = soft
    w = np.where(fill, 1 - a, 0)
    c = (c * a[..., None] + WHITE * w[..., None]) / np.maximum((a + w)[..., None], 1e-3)
    a = a + w
    A = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    ring = np.asarray(A.filter(ImageFilter.MaxFilter(8 * S + 1)).filter(ImageFilter.GaussianBlur(1.0 * S))).astype(np.float64) / 255
    oa = a + ring * (1 - a)
    oc = (c * a[..., None] + EDGE * (ring * (1 - a))[..., None]) / np.maximum(oa[..., None], 1e-3)
    frames.append((f, np.dstack([np.clip(oc, 0, 255), np.clip(oa, 0, 1) * 255]).astype(np.uint8), mint))
# recorte común a todos los cuadros
ys = np.concatenate([np.nonzero((fr[..., 3] > 20).any(1))[0] for _, fr, _ in frames])
xs = np.concatenate([np.nonzero((fr[..., 3] > 20).any(0))[0] for _, fr, _ in frames])
x0, x1, y0, y1 = max(xs.min() - 14 * S, 0), xs.max() + 14 * S + 1, max(ys.min() - 14 * S, 0), ys.max() + 14 * S + 1
x1 -= (x1 - x0) % 2; y1 -= (y1 - y0) % 2
print('recorte', x0, y0, x1 - x0, y1 - y0, 'fondo', BG.round())
for i, (f, fr, mint) in enumerate(frames):
    Image.fromarray(fr[y0:y1, x0:x1], 'RGBA').save(f.replace('raw/', 'out/'))
    if i % 6 == 0 or 60 <= i <= 84:
        my, mx = np.nonzero(mint[y0:y1, x0:x1])
        op = np.nonzero((fr[y0:y1, x0:x1, 3] > 128).any(1))[0]
        if len(mx): print(i + 1, 'menta x', mx.min(), mx.max(), 'y', my.min(), my.max(), 'pies', op.max())
