#!/usr/bin/env python3
"""Side-by-side clips of the original and the evolved fly playing the same Doom game (docs/57-doom.md).

  python3 scripts/doom/clips.py <recordings dir> <scenario> <seed> <out.gif> [right brain name] [right label]

Recordings are written by scripts/doom/play.mjs --record: every second decision (4 game tics, 1/8.75 s),
so the clip plays at game speed. The shorter game holds its last frame, marked with how it ended.
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

rec, scen, seed, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
RB = sys.argv[5] if len(sys.argv) > 5 else 'winner'
RL = sys.argv[6] if len(sys.argv) > 6 else 'Evolved "super fly"'
S = 2   # scale
def load(brain):
    f = np.load(f'{rec}/{scen}_{brain}_fly_s{seed}.npz')['frames']
    st = next(e for e in json.load(open(f'public/data/doom/{scen}_{brain}_fly.json'))['episodes'] if e['seed'] == seed)
    return f, st
(fo, so), (fw, sw) = load('original'), load(RB)
n = max(len(fo), len(fw)); h, w = fo.shape[1] * S, fo.shape[2] * S
try: font = ImageFont.truetype('DejaVuSans-Bold.ttf', 15); small = ImageFont.truetype('DejaVuSans.ttf', 12)
except OSError: font = small = ImageFont.load_default()
def summary(st):
    t = f"{st['tics'] / 35:.1f} s"
    return f"{st['kills']} kills, survived {t}" if scen != 'health_gathering' else f"survived {t}"
frames = []
for k in range(n):
    canvas = Image.new('RGB', (2 * w + 12, h + 52), (18, 18, 22)); d = ImageDraw.Draw(canvas)
    for j, (f, st, name) in enumerate([(fo, so, 'Original fly'), (fw, sw, RL)]):
        x0 = j * (w + 12)
        im = Image.fromarray(f[min(k, len(f) - 1)]).resize((w, h), Image.NEAREST)
        if k >= len(f):   # this fly's game is over
            im = Image.blend(im, Image.new('RGB', im.size, (0, 0, 0)), 0.55)
            dd = ImageDraw.Draw(im); msg = 'DEAD' if st['dead'] else 'TIME UP'
            dd.text((w // 2, h // 2), msg, fill=(255, 80, 80), font=font, anchor='mm')
        canvas.paste(im, (x0, 26))
        d.text((x0 + 4, 4), name, fill=(255, 255, 255), font=font)
        d.text((x0 + 4, h + 31), summary(st) if k >= len(f) - 1 else f"t = {k * 4 / 35:.1f} s", fill=(200, 200, 200), font=small)
    frames.append(canvas)
frames += [frames[-1]] * 12   # hold the end
frames[0].save(out, save_all=True, append_images=frames[1:], duration=114, loop=0, optimize=True)
print(out, len(frames), 'frames')
