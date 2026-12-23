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

    part(22, 34, 14, 18.5, -32)  # pala sinistra
    part(65, 32, 16, 21.5, 30)  # pala destra
    for fx, fy in ((64.5, 7), (80.5, 12.5), (88, 27)):  # frutti
        part(fx, fy, 6.5, 6.5, gap=3)
    part(44.5, 65.5, 24, 29.5, gap=3.5)  # corpo, a uovo
    draw = ImageDraw.Draw(mask)
    for x in (30, 50):  # occhi ritagliati
        draw.rounded_rectangle((x * k, 51 * k, (x + 9) * k, 66 * k), radius=4.5 * k, fill=0)
    draw.arc((33 * k, 58 * k, 56 * k, 80 * k), 40, 140, fill=0, width=round(4.5 * k))  # sorriso

    # Centrata con il margine di 4 px che Android si aspetta attorno alle icone di stato.
    shape = mask.crop(mask.getbbox())
    scale = 88 * k / max(shape.size)
    shape = shape.resize((round(shape.width * scale), round(shape.height * scale)), Image.LANCZOS)
    mask = Image.new('L', mask.size, 0)
    mask.paste(shape, ((mask.width - shape.width) // 2, (mask.height - shape.height) // 2))
    alpha = mask.resize((96, 96), Image.LANCZOS)
    icon = Image.new('RGBA', (96, 96), (255, 255, 255, 0))
    icon.putalpha(alpha)
    return icon


for pose in ('guide', 'story', 'arrived', 'lost'):
    save(render(pose, SIDE), ROOT / 'assets' / 'cactus' / f'{pose}.png')
save(render('busto-guide', 512), ROOT / 'assets' / 'images' / 'notification-large.png')
save(status_icon(), ROOT / 'assets' / 'images' / 'notification-icon.png')
