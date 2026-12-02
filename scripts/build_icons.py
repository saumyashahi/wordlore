"""Generates the app icon, Android adaptive-icon layers, splash mark and favicon.

The cover in miniature: grained leather, a gilt double border, a gold-stamped W in
IM Fell English SC (SIL Open Font License), and the crimson ribbon down the spine edge.

Needs Pillow + numpy (use a venv):  python -I scripts/build_icons.py assets
"""
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_textures import leather  # noqa: E402

FONT = os.path.join(os.path.dirname(__file__), '..', 'node_modules', '@expo-google-fonts', 'im-fell-english-sc',
                    '400Regular', 'IMFellEnglishSC_400Regular.ttf')
GOLD_TOP, GOLD_MID, GOLD_BOTTOM = (246, 222, 150), (201, 162, 74), (122, 88, 32)
RIBBON, RIBBON_DARK, RIBBON_LIGHT = (155, 27, 34), (94, 14, 19), (194, 52, 59)


def gold_fill(size):
    """A vertical gilt gradient, bright at the top like foil catching light."""
    w, h = size
    t = np.linspace(0, 1, h)[:, None, None]
    top, mid, bot = (np.array(c, np.float32) for c in (GOLD_TOP, GOLD_MID, GOLD_BOTTOM))
    col = np.where(t < 0.45, top + (mid - top) * (t / 0.45), mid + (bot - mid) * ((t - 0.45) / 0.55))
    return Image.fromarray(np.broadcast_to(col, (h, w, 3)).astype(np.uint8))


def stamp(base, mask, depth):
    """Gold pressed into leather: a dark lip above-left, a lit edge below-right, gilt inside."""
    dark = Image.new('RGB', base.size, (20, 9, 3))
    light = Image.new('RGB', base.size, (255, 236, 180))
    shifted = lambda dx, dy: ImageChops.offset(mask, dx, dy).filter(ImageFilter.GaussianBlur(depth * 0.6))
    base = Image.composite(dark, base, shifted(-depth, -depth).point(lambda v: v * 0.8))
    base = Image.composite(light, base, shifted(depth // 2, depth // 2).point(lambda v: v * 0.35))
    return Image.composite(gold_fill(base.size), base, mask)


def monogram_mask(size, scale=1.0, border=True):
    """White-on-black mask of the double gilt border and the W, centred."""
    mask = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(mask)
    if border:
        m = int(size * (0.5 - 0.39 * scale))
        r = int(size * 0.06 * scale)
        d.rounded_rectangle([m, m, size - m, size - m], radius=r, outline=255, width=max(4, int(size * 0.016 * scale)))
        m2 = m + int(size * 0.035 * scale)
        d.rounded_rectangle([m2, m2, size - m2, size - m2], radius=max(2, r - 8), outline=255, width=max(2, int(size * 0.006 * scale)))
    font = ImageFont.truetype(FONT, int(size * 0.56 * scale))
    box = d.textbbox((0, 0), 'W', font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    d.text(((size - tw) / 2 - box[0], (size - th) / 2 - box[1] - size * 0.01), 'W', font=font, fill=255)
    return mask


def ribbon(img, x, width, length):
    """The silk bookmark down the spine edge, forked at its end (the fork shows the leather)."""
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(width):  # cross-wise sheen: dark edges, lit centre
        t = abs(i / (width - 1) - 0.5) * 2
        c = tuple(int(RIBBON_LIGHT[k] * (1 - t) + RIBBON_DARK[k] * t) for k in range(3))
        d.line([(x + i, 0), (x + i, length)], fill=c + (255,))
    notch = int(width * 0.8)
    d.polygon([(x - 1, length + 1), (x + width / 2, length - notch), (x + width + 1, length + 1)], fill=(0, 0, 0, 0))
    shadow = Image.new('RGBA', img.size, (0, 0, 0, 0))
    shadow.paste((10, 4, 2, 150), (0, 0), layer.split()[3].filter(ImageFilter.GaussianBlur(4)))
    out = Image.alpha_composite(img.convert('RGBA'), ImageChops.offset(shadow, 5, 4))
    return Image.alpha_composite(out, layer).convert('RGB')


def icon(size=1024):
    base = leather(size, size, 11)
    base = stamp(base, monogram_mask(size), depth=max(2, size // 220))
    base = ribbon(base, int(size * 0.135), int(size * 0.05), int(size * 0.80))
    # a soft vignette so the edges read as the curve of a book cover
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size - 0.5
    v = np.clip(np.hypot(xx, yy) * 1.5, 0, 1) ** 2
    arr = np.asarray(base, np.float32) * (1 - v[..., None] * 0.45)
    return Image.fromarray(arr.clip(0, 255).astype(np.uint8))


def adaptive_foreground(size=1024):
    """Android crops adaptive icons to the centre ~66%: keep the mark well inside it."""
    mask = monogram_mask(size, scale=0.62)
    fg = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    gilt = gold_fill((size, size)).convert('RGBA')
    shadow = Image.new('RGBA', (size, size), (15, 6, 2, 200))
    fg = Image.composite(shadow, fg, ImageChops.offset(mask, -4, -4).filter(ImageFilter.GaussianBlur(2)))
    return Image.composite(gilt, fg, mask)


def monochrome(size=1024):
    mask = monogram_mask(size, scale=0.62)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    return Image.composite(Image.new('RGBA', (size, size), (255, 255, 255, 255)), out, mask)


def splash_mark(size=600):
    """The gilt mark alone, shown on the leather-brown launch screen."""
    mask = monogram_mask(size, scale=0.95)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    return Image.composite(gold_fill((size, size)).convert('RGBA'), out, mask)


if __name__ == '__main__':
    out = sys.argv[1]
    big = icon(1024)
    big.save(os.path.join(out, 'icon.png'))  # iOS: opaque, no rounded corners (the system adds them)
    leather(1024, 1024, 11).save(os.path.join(out, 'android-icon-background.png'))
    adaptive_foreground().save(os.path.join(out, 'android-icon-foreground.png'))
    monochrome().save(os.path.join(out, 'android-icon-monochrome.png'))
    splash_mark().save(os.path.join(out, 'splash-icon.png'))
    big.resize((48, 48), Image.LANCZOS).save(os.path.join(out, 'favicon.png'))
    for f in ['icon.png', 'android-icon-background.png', 'android-icon-foreground.png', 'android-icon-monochrome.png', 'splash-icon.png', 'favicon.png']:
        print(f, os.path.getsize(os.path.join(out, f)) // 1024, 'KB')
