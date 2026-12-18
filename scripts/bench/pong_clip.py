#!/usr/bin/env python3
"""Top-down side-by-side Pong clip: the original fly and the evolved fly on the same balls (seed 1).

  python3 scripts/bench/pong_clip.py <trace_original.json> <trace_winner.json> <out.gif> [n_balls] [right label]
  python3 scripts/bench/pong_clip.py <trace_original.json> <trace_2.json> <out.gif> <n_balls> <label 2> <trace_3.json> <label 3>
      (three panels: original, then the two others)

Traces come from scripts/bench/pong.mjs --trace: one [paddle x, ball x, ball y] per 60 ms decision, with
['ball', hit] after each ball. The clip plays at real time (60 ms a frame).
"""
import json, sys
from PIL import Image, ImageDraw, ImageFont

to, tw, out = sys.argv[1], sys.argv[2], sys.argv[3]
NB = int(sys.argv[4]) if len(sys.argv) > 4 else 8
RIGHT = sys.argv[5] if len(sys.argv) > 5 else 'Evolved "super fly"'
W, H, M = 240, 300, 20   # court pixels, margin
try: font = ImageFont.truetype('DejaVuSans-Bold.ttf', 15); small = ImageFont.truetype('DejaVuSans.ttf', 12)
except OSError: font = small = ImageFont.load_default()

def frames(path):
    out, hits, balls, flash = [], 0, 0, None
    for x in json.load(open(path)):
        if x[0] == 'ball':
            balls += 1; hits += bool(x[1]); flash = ('HIT' if x[1] else 'MISS', 6)
            if balls >= NB: break
            continue
        out.append((x, hits, balls, flash)); flash = (flash[0], flash[1] - 1) if flash and flash[1] > 1 else None
    return out

def panel(state, name):
    (p, bx, by), hits, balls, flash = state
    im = Image.new('RGB', (W + 2 * M, H + 2 * M + 40), (18, 18, 22)); d = ImageDraw.Draw(im)
    d.text((M, 4), name, fill=(255, 255, 255), font=font)
    x0, y0 = M, 30
    d.rectangle([x0, y0, x0 + W, y0 + H], outline=(120, 120, 130), width=2, fill=(40, 42, 50))
    X = lambda x: x0 + x * W; Y = lambda y: y0 + H - y * H
    r = 0.03 * W
    d.ellipse([X(bx) - r, Y(by) - r, X(bx) + r, Y(by) + r], fill=(235, 235, 235))
    d.rectangle([X(p - 0.1), Y(0) - 6, X(p + 0.1), Y(0)], fill=(90, 200, 255))
    d.text((x0, y0 + H + 8), f"{hits} / {balls} hits", fill=(220, 220, 220), font=small)
    if flash: d.text((x0 + W // 2, y0 + H // 2), flash[0], fill=(120, 255, 120) if flash[0] == 'HIT' else (255, 90, 90), font=font, anchor='mm')
    return im

runs = [(frames(to), 'Original fly'), (frames(tw), RIGHT)]
if len(sys.argv) > 7: runs.append((frames(sys.argv[6]), sys.argv[7]))
n = max(len(f) for f, _ in runs); seq = []
for k in range(n):
    ps = [panel(f[min(k, len(f) - 1)], lab) for f, lab in runs]
    c = Image.new('RGB', (ps[0].width * len(ps) + 8 * (len(ps) - 1), ps[0].height), (18, 18, 22))
    for j, im in enumerate(ps): c.paste(im, (j * (im.width + 8), 0))
    seq.append(c)
seq += [seq[-1]] * 15
seq[0].save(out, save_all=True, append_images=seq[1:], duration=60, loop=0, optimize=True)
print(out, len(seq), 'frames')
