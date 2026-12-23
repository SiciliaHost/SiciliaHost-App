"""Rifinisce i rendering di render.py e disegna le immagini delle notifiche.

Uso: python tools/cactus/finish.py <cartella-rendering>   (serve Pillow)
<cartella> deve contenere guide/story/arrived/lost.png e busto-guide.png (lato 768).
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
RENDERS = Path(sys.argv[1])
SIDE = 600  # 200 pt @3x


def glow(image):
    """Un alone ciano attorno a occhi e bocca, come nel disegno di riferimento."""
    r, g, b, a = image.split()
    mask = ImageChops.multiply(
        ImageChops.multiply(g.point(lambda v: 255 if v > 200 else 0), b.point(lambda v: 255 if v > 200 else 0)),
        r.point(lambda v: 255 if v < 120 else 0),
    )
    halo = mask.filter(ImageFilter.GaussianBlur(image.width / 110)).point(lambda v: min(255, int(v * 0.9)))
    halo = ImageChops.multiply(halo, a)  # mai fuori dalla sagoma
    lit = ImageChops.screen(image.convert('RGB'), Image.composite(
        Image.new('RGB', image.size, (0, 200, 230)), Image.new('RGB', image.size), halo))
    lit.putalpha(a)
    return lit


def render(name, side):
    image = glow(Image.open(RENDERS / f'{name}.png').convert('RGBA'))
    return image.resize((side, side), Image.LANCZOS)  # Pillow pesa i colori con l'alfa


def save(image, path, colors=None):
    if colors:
        image = image.quantize(colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    image.save(path, optimize=True)
    print(f'{path.relative_to(ROOT).as_posix()}  {image.size[0]}x{image.size[1]}  {path.stat().st_size / 1024:.0f} KB')


def status_icon():
    """Sagoma bianca per la barra di stato: Android usa solo l'alfa. Coordinate su 96 px."""
    k = 8
    mask = Image.new('L', (96 * k, 96 * k), 0)

    def ellipse(cx, cy, rx, ry, angle=0, fill=255, grow=0):
        rx, ry = (rx + grow) * k, (ry + grow) * k
        side = int(max(rx, ry) * 2) + 4
        tile = Image.new('L', (side, side), 0)
        ImageDraw.Draw(tile).ellipse((side / 2 - rx, side / 2 - ry, side / 2 + rx, side / 2 + ry), fill=255)
        tile = tile.rotate(-angle, resample=Image.BICUBIC)  # angolo positivo: senso orario
        mask.paste(fill, (round(cx * k - side / 2), round(cy * k - side / 2)), tile)

    def part(cx, cy, rx, ry, angle=0, gap=4.5):
        ellipse(cx, cy, rx, ry, angle, fill=0, grow=gap)  # il vuoto che separa il pezzo
        ellipse(cx, cy, rx, ry, angle)

    part(21, 35, 12.5, 17.5, -36)  # pala sinistra
    part(64, 33, 14, 19, 32)  # pala destra
    for fx, fy in ((65, 8.5), (80.5, 14), (88, 28.5)):  # frutti
        part(fx, fy, 6, 6, gap=3)
    draw = ImageDraw.Draw(mask)
    for x0, y0, x1, y1 in ((21, 60, 9, 57), (22, 74, 11, 78), (68, 60, 81, 57), (67, 74, 79, 78)):  # spine
        draw.line((x0 * k, y0 * k, x1 * k, y1 * k), fill=255, width=4 * k)
    part(44.5, 63, 25.5, 30)  # corpo
    for x in (30.5, 49.5):  # occhi ritagliati
        draw.rounded_rectangle((x * k, 51 * k, (x + 9) * k, 68 * k), radius=4.5 * k, fill=0)
    draw.arc((32 * k, 61 * k, 57 * k, 82 * k), 35, 145, fill=0, width=round(4.5 * k))  # sorriso

    alpha = mask.resize((96, 96), Image.LANCZOS)
    icon = Image.new('RGBA', (96, 96), (255, 255, 255, 0))
    icon.putalpha(alpha)
    return icon


for pose in ('guide', 'story', 'arrived', 'lost'):
    save(render(pose, SIDE), ROOT / 'assets' / 'cactus' / f'{pose}.png')
save(render('busto-guide', 512), ROOT / 'assets' / 'images' / 'notification-large.png')
save(status_icon(), ROOT / 'assets' / 'images' / 'notification-icon.png')
