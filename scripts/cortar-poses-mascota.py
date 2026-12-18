# Corta las hojas de poses de la mascota (hechas con ChatGPT sobre blanco) y las deja en un lienzo común,
# alineadas por el centro de la carta y la línea de los pies, para animarlas pose a pose en la intro.
# Uso: python3 cortar-poses-mascota.py hoja-saludo.png hoja-salto.png carpeta-salida
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
LINE = np.array([52., 28., 84.])
CW, CH, CX, BASE = 900, 960, 450, 930
def cut(im):
    w, h = im.size
    m = im.copy()
    for seed in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1)):
        ImageDraw.floodfill(m, seed, (255, 0, 255), thresh=60)
    a = np.asarray(m); bg = (a[..., 0] == 255) & (a[..., 1] == 0) & (a[..., 2] == 255)
    p = np.asarray(im).astype(float)
    mx = lambda mask, k: np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k))) > 0
    al = np.clip((250 - p.mean(-1)) / (250 - LINE.mean()), 0, 1)
    edge = mx(bg, 7) & ~bg          # borde de la figura: contorno mezclado con blanco
    ring = bg & mx(~bg, 3)          # primer píxel de fondo: conserva el suavizado
    alpha = np.where(bg, 0.0, 1.0)
    alpha = np.where(edge, np.clip(al * 1.15, 0, 1), alpha)
    alpha = np.where(ring, al, alpha)
    c = p.copy(); c[edge | ring] = LINE
    mint = (p[..., 1] > 200) & (p[..., 0] < 180) & (p[..., 2] > 180) & ~bg
    return Image.fromarray(np.dstack([c, alpha * 255]).astype(np.uint8), 'RGBA'), mint
def place(fig, mint, scale, name, out):
    ys, xs = np.nonzero(mint)
    a = np.asarray(fig)[..., 3]; fy = np.nonzero((a > 40).any(1))[0]
    cx = (xs.min() + xs.max()) / 2 * scale; bottom = (fy.max() + 1) * scale
    f = fig.resize((round(fig.width * scale), round(fig.height * scale)), Image.LANCZOS)
    cv = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    ox, oy = round(CX - cx), round(BASE - bottom)
    cv.alpha_composite(f, (ox, oy))
    cv.save(f'{out}/{name}.webp', quality=92, method=6)
    box = cv.getbbox()
    print(name, 'figura', box, 'carta x', round(ox + xs.min() * scale), round(ox + xs.max() * scale), 'y', round(oy + ys.min() * scale), round(oy + ys.max() * scale))
    return cv
wave, jump, out = sys.argv[1:4]
sheet = Image.open(wave).convert('RGB'); w = sheet.width // 3
ref = None
for i in range(3):
    fig, mint = cut(sheet.crop((i * w, 0, (i + 1) * w, sheet.height)).copy())
    if ref is None: ref = mint.sum()
    place(fig, mint, 1.0, f'saludo-{i + 1}', out)
sheet = Image.open(jump).convert('RGB'); w = sheet.width // 2
for i, name in enumerate(('agachada', 'salto')):
    fig, mint = cut(sheet.crop((i * w, 0, (i + 1) * w, sheet.height)).copy())
    place(fig, mint, (ref / mint.sum()) ** 0.5, name, out)
