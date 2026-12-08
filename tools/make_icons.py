"""Draw the PianoFlow icon (the logo's three keys on a yellow tile) at every size browsers and Google ask for.
Run once: python3 tools/make_icons.py  -> tools/icons/. The build copies them to the site."""
from PIL import Image, ImageDraw
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icons')
INK, SUN, COBALT, WHITE = (20, 21, 28), (255, 200, 58), (47, 69, 255), (255, 255, 255)

def tile(px, pad_frac=0.0):
    S = 1024; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    p = int(S * pad_frac)
    d.rounded_rectangle([p, p, S - 1 - p, S - 1 - p], radius=int((S - 2 * p) * .22), fill=SUN, outline=INK, width=int(S * .06))
    # three keys: short black, tall blue, short black (same as the header logo)
    kw, gap = S * .17, S * .05
    x0 = (S - (3 * kw + 2 * gap)) / 2; top = S * .24; bot_tall = S * .76; bot_short = S * .58
    for i, (col, bot) in enumerate([(INK, bot_short), (COBALT, bot_tall), (INK, bot_short)]):
        x = x0 + i * (kw + gap)
        d.rounded_rectangle([x, top, x + kw, bot], radius=int(kw * .28), fill=col)
    return im.resize((px, px), Image.LANCZOS)

os.makedirs(OUT, exist_ok=True)
tile(48).save(f'{OUT}/favicon-48.png'); tile(96).save(f'{OUT}/favicon-96.png')
tile(192).save(f'{OUT}/icon-192.png'); tile(512).save(f'{OUT}/icon-512.png')
apple = Image.new('RGBA', (180, 180), SUN + (255,)); apple.alpha_composite(tile(180, .0)); apple.convert('RGB').save(f'{OUT}/apple-touch-icon.png')
tile(256).save(f'{OUT}/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
print(sorted(os.listdir(OUT)))
