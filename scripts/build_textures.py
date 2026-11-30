"""Generates the aged-paper, leather and desk textures in assets/textures/.

Needs Pillow + numpy (use a venv):  python -I scripts/build_textures.py assets/textures
Everything is procedural, so there are no third-party images to license.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

rng = np.random.default_rng(1729)


def value_noise(h, w, cell, seed):
    """Smooth noise in [0, 1]: random grid upscaled with bicubic interpolation."""
    r = np.random.default_rng(seed)
    gh, gw = max(2, h // cell + 2), max(2, w // cell + 2)
    grid = Image.fromarray((r.random((gh, gw)) * 255).astype(np.uint8))
    return np.asarray(grid.resize((w + cell, h + cell), Image.BICUBIC), dtype=np.float32)[:h, :w] / 255


def fbm(h, w, cells, seed):
    out = np.zeros((h, w), np.float32)
    total = 0
    for i, c in enumerate(cells):
        amp = 0.55 ** i
        out += value_noise(h, w, c, seed + i) * amp
        total += amp
    return out / total


def blend(img, color, alpha):
    """img: HxWx3 float; color: (r,g,b); alpha: HxW in [0,1]."""
    a = np.clip(alpha, 0, 1)[..., None]
    return img * (1 - a) + np.array(color, np.float32) * a


def paper(w, h, seed):
    base = np.ones((h, w, 3), np.float32) * np.array([234, 219, 186], np.float32)

    # uneven toning: broad blotches of yellowing
    tone = fbm(h, w, [420, 180, 70], seed)
    base = blend(base, (205, 176, 125), (tone - 0.35) * 0.9)

    # fibres: fine noise stretched along the grain of the sheet
    fib = Image.fromarray((rng.random((h, w // 4)) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)
    fib = np.asarray(fib.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255
    base += (fib[..., None] - 0.5) * 10

    # edges: browned, darker toward the corners, with a ragged inner boundary
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    edge = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]) / min(w, h)
    rag = fbm(h, w, [60, 25], seed + 10) * 0.035
    burn = np.clip(1 - (edge - rag) / 0.075, 0, 1) ** 2.2
    corner = np.clip(1 - np.hypot(np.minimum(xx, w - xx) / w, np.minimum(yy, h - yy) / h) / 0.22, 0, 1) ** 2
    base = blend(base, (150, 108, 58), burn * 0.55 + corner * 0.35)

    # a faint water stain ring or two
    for _ in range(rng.integers(0, 2)):
        cx, cy, r = rng.uniform(0.1, 0.9) * w, rng.uniform(0.1, 0.9) * h, rng.uniform(0.12, 0.3) * w
        d = np.hypot(xx - cx, yy - cy) + (fbm(h, w, [90, 30], seed + 20) - 0.5) * r * 0.25
        ring = np.exp(-(((d - r) / (r * 0.025)) ** 2)) * 0.12 + np.clip(1 - d / r, 0, 1) * 0.05
        base = blend(base, (170, 125, 70), ring)

    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)

    # foxing: rust-brown spots, often in loose clusters
    for _ in range(rng.integers(6, 14)):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        for _ in range(rng.integers(1, 7)):
            x, y = cx + rng.normal(0, w * 0.03), cy + rng.normal(0, w * 0.03)
            r = rng.uniform(1.5, 9)
            a = int(rng.uniform(35, 110))
            draw.ellipse([x - r, y - r, x + r, y + r], fill=(160, 92, 32, a))
    layer = layer.filter(ImageFilter.GaussianBlur(1.6))

    # dust: specks and stray hairs that sit on top, sharp
    dust = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dust)
    for _ in range(int(w * h / 1600)):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        r = rng.choice([0.5, 0.8, 1.2, 1.8], p=[0.5, 0.3, 0.15, 0.05])
        g = int(rng.uniform(40, 110))
        dd.ellipse([x - r, y - r, x + r, y + r], fill=(g, g - 10, g - 20, int(rng.uniform(60, 170))))
    for _ in range(rng.integers(2, 6)):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        pts = [(x, y)]
        ang = rng.uniform(0, 6.28)
        for _ in range(12):
            ang += rng.normal(0, 0.35)
            x, y = x + np.cos(ang) * 4, y + np.sin(ang) * 4
            pts.append((x, y))
        dd.line(pts, fill=(70, 60, 50, 110), width=1)

    img = Image.alpha_composite(img.convert('RGBA'), layer)
    img = Image.alpha_composite(img, dust.filter(ImageFilter.GaussianBlur(0.3)))

    # print-shop grain
    arr = np.asarray(img.convert('RGB'), np.float32) + rng.normal(0, 3.2, (h, w, 1))
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def leather(w, h, seed):
    pebble = fbm(h, w, [9, 5], seed)
    big = fbm(h, w, [260, 110], seed + 5)
    # emboss the pebble grain with a light from the top-left
    shade = np.zeros_like(pebble)
    shade[1:, 1:] = pebble[1:, 1:] - pebble[:-1, :-1]
    base = np.ones((h, w, 3), np.float32) * np.array([88, 46, 26], np.float32)
    base *= (0.75 + big * 0.5)[..., None]
    base += shade[..., None] * 160
    # rubbed, lighter wear along the edges and corners
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    edge = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]) / min(w, h)
    wear = np.clip(1 - edge / 0.05, 0, 1) * (0.5 + fbm(h, w, [40, 15], seed + 9) * 0.8)
    base = blend(base, (140, 96, 62), wear * 0.55)
    base += rng.normal(0, 4, (h, w, 1))
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))


def desk(w, h, seed):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    warp = fbm(h, w, [300, 120], seed) * 40
    rings = np.sin((xx * 0.06 + warp + fbm(h, w, [60], seed + 3) * 6))
    grain = (np.asarray(Image.fromarray((rng.random((h // 6, w)) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR), np.float32) / 255)
    base = np.ones((h, w, 3), np.float32) * np.array([44, 27, 17], np.float32)
    base += (rings[..., None] * 0.5 + 0.5) * np.array([18, 11, 6], np.float32)
    base += (grain[..., None] - 0.5) * 10
    vignette = np.clip(np.hypot((xx - w / 2) / w, (yy - h / 2) / h) * 1.6, 0, 1)
    base *= (1 - vignette * 0.55)[..., None]
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for i in range(3):
        paper(900, 1600, 100 + i).save(os.path.join(out, f'paper{i + 1}.jpg'), quality=80, optimize=True)
    leather(800, 1400, 7).save(os.path.join(out, 'leather.jpg'), quality=80, optimize=True)
    desk(600, 1200, 3).save(os.path.join(out, 'desk.jpg'), quality=78, optimize=True)
    for f in sorted(os.listdir(out)):
        print(f, os.path.getsize(os.path.join(out, f)) // 1024, 'KB')
