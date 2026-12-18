# Quita el fondo magenta, deshace la mezcla del borde, completa el contorno oscuro de la carta donde
# Flow lo dejó cortado y añade un filete claro para que los brazos oscuros se lean sobre fondo oscuro.
import glob, numpy as np
from PIL import Image, ImageFilter
BG = np.array([247., 13., 229.])
MINT = np.array([106., 229., 208.])
LINE = np.array([40., 23., 66.])   # contorno oscuro del dibujo
EDGE = np.array([233., 227., 251.])
R = 11.5                            # grosor del contorno original, en píxeles
def uv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return np.stack([(-0.169 * r - 0.331 * g + 0.5 * b) / 255, (0.5 * r - 0.419 * g - 0.081 * b) / 255], -1)
buv = uv(BG)
T0, T1 = 0.10, 0.26
OFFS = [(dy, dx) for dy in range(-12, 13) for dx in range(-12, 13) if dy * dy + dx * dx <= R * R]
def grow(mask):
    # dilatación circular, limitada a la caja donde hay algo que crecer
    out = np.zeros_like(mask)
    ys, xs = np.nonzero(mask)
    if not len(ys): return out
    H, W = mask.shape
    y0, y1, x0, x1 = max(ys.min() - 12, 0), min(ys.max() + 13, H), max(xs.min() - 12, 0), min(xs.max() + 13, W)
    pad = np.pad(mask[y0:y1, x0:x1], 12)
    h, w = y1 - y0, x1 - x0
    acc = np.zeros((h, w), bool)
    for dy, dx in OFFS: acc |= pad[12 + dy:12 + dy + h, 12 + dx:12 + dx + w]
    out[y0:y1, x0:x1] = acc
    return out
blur = lambda m, r: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float64) / 255
for f in sorted(glob.glob('raw/*.png')):
    p = np.asarray(Image.open(f).convert('RGB')).astype(np.float64)
    d = np.sqrt(((uv(p) - buv) ** 2).sum(-1))
    a = np.clip((d - T0) / (T1 - T0), 0, 1)
    c = np.where(a[..., None] > 0.02, (p - (1 - a[..., None]) * BG) / np.maximum(a[..., None], 0.02), 0)
    c = np.clip(c, 0, 255)
    # menta que toca el fondo = tramo de carta sin contorno
    mint = (np.abs(c - MINT).sum(-1) < 70) & (a > 0.6)
    mx = lambda m, k: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k))) > 0
    bare = mint & mx(a < 0.3, 13)         # menta a menos de 6 px del fondo (el contorno bueno mide 11)
    bare &= blur(bare, 2) > 0.18          # fuera motas sueltas
    rim = (a >= 0.5) & mx(a < 0.5, 3) & mx(bare, 9)   # borde de la silueta pegado a esa menta
    # la línea fina teñida de magenta que quedaba en ese borde pasa a ser parte del contorno
    w = np.clip((np.abs(c - MINT).sum(-1) - 30) / 90, 0, 1) * mx(rim, 9)
    c = c * (1 - w[..., None]) + LINE * w[..., None]
    grown = blur(grow(rim), 2.4) > 0.5    # alisa el serrucho del borde
    o = blur(grown, 0.8) * (1 - a)        # contorno nuevo, solo por fuera del personaje
    a2 = a + o
    c2 = (c * a[..., None] + LINE * o[..., None]) / np.maximum(a2[..., None], 1e-3)
    A = Image.fromarray((np.clip(a2, 0, 1) * 255).astype(np.uint8))
    ring = np.asarray(A.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.1))).astype(np.float64) / 255
    out_a = a2 + ring * (1 - a2)
    out_c = (c2 * a2[..., None] + EDGE * (ring * (1 - a2))[..., None]) / np.maximum(out_a[..., None], 1e-3)
    rgba = np.dstack([np.clip(out_c, 0, 255), np.clip(out_a, 0, 1) * 255]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(f.replace('raw/', 'out/'))
