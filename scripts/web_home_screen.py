"""Lets the web version be added to a phone's home screen like an app: icons, a web app
manifest, and the iOS meta tags, written into the exported index.html.

  python -I scripts/web_home_screen.py assets/icon.png <web-build-dir>
"""
import json
import os
import sys

from PIL import Image

icon, out = sys.argv[1], sys.argv[2]
src = Image.open(icon).convert('RGB')
for size in (180, 192, 512):
    src.resize((size, size), Image.LANCZOS).save(os.path.join(out, f'icon-{size}.png'))
with open(os.path.join(out, 'manifest.json'), 'w') as f:
    json.dump({
        'name': 'Wordlore: An Old School Dictionary',
        'short_name': 'Wordlore',
        'start_url': '.',
        'display': 'standalone',
        'orientation': 'portrait',
        'background_color': '#2c160c',
        'theme_color': '#2c160c',
        'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
                  {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'}],
    }, f, indent=1)
page = os.path.join(out, 'index.html')
html = open(page, encoding='utf-8').read()
tags = (
    '<link rel="manifest" href="manifest.json">'
    '<link rel="apple-touch-icon" href="icon-180.png">'
    '<meta name="apple-mobile-web-app-capable" content="yes">'
    '<meta name="mobile-web-app-capable" content="yes">'
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
    '<meta name="apple-mobile-web-app-title" content="Wordlore">'
    '<meta name="theme-color" content="#2c160c">'
)
# the book's own gestures turn pages; Safari's double-tap and pinch zoom would fight them
# (the reading glass is the way to zoom)
html = html.replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"',
                    'content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"')
if 'apple-touch-icon' not in html:
    html = html.replace('</head>', tags + '</head>', 1)
open(page, 'w', encoding='utf-8').write(html)
print('home-screen icons and manifest added')
