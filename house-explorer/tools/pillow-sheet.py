# python3 -I tools/pillow-sheet.py sections.json out-prefix: sheets of side views, the cushion in red
import json, sys
from PIL import Image, ImageDraw
D = json.load(open(sys.argv[1])); W, H, N = 250, 230, 35
for s in range(0, len(D), N):
    im = Image.new('RGB', (W * 7, H * 5), 'white'); d = ImageDraw.Draw(im)
    for i, q in enumerate(D[s:s + N]):
        X, Y = i % 7 * W, i // 7 * H; cz = (q['lo'][2] + q['hi'][2]) / 2; cy = (q['lo'][1] + q['hi'][1]) / 2; t = Image.new('RGB', (W - 4, H - 18), 'white'); e = ImageDraw.Draw(t); f = lambda z, y: (W / 2 + (z - cz) * 210, H / 2 - (y - cy) * 210)
        for o in (0, 1):
            for g in q['segs']:
                if g[0] == o: e.line([f(g[1], g[2]), f(g[3], g[4])], fill='#d00' if o else '#345', width=2 if o else 1)
        im.paste(t, (X, Y + 14)); d.text((X + 3, Y + 1), f"{s+i} {q['k']} {q['tilt']} @{q['n']}", fill='black')
    im.save(f'{sys.argv[2]}{s // N}.png')
