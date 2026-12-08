#!/usr/bin/env python3
"""ViZDoom bridge for scripts/doom/play.mjs. One JSON object per line on stdin, one per line on stdout.

  {"cmd": "init", "scenario": "defend_the_center", "seed": 1, "dirs": [[az, el], ...]}   az/el in degrees, az > 0 = left
  {"cmd": "step", "buttons": [0, 1, 0], "tics": 2}
  {"cmd": "close"}

Every reply carries `lum`: the luminance (0..1) each fly ommatidial column sees. A column looks along
(az, el) through a pinhole camera with Doom's 90-degree horizontal field of view; it averages a 3x3
pixel patch (about 3 degrees, near the fly's acceptance angle). Columns outside the screen see the
frame's mean, so the edge of the screen is a fixed border, not a moving stimulus.
"""
import json, math, sys, os
import numpy as np
import vizdoom as vzd

game, cols, W, H = None, None, 0, 0

def make(scenario, seed):
    global game, W, H
    g = vzd.DoomGame()
    g.load_config(os.path.join(vzd.scenarios_path, scenario + '.cfg'))
    g.set_screen_resolution(vzd.ScreenResolution.RES_160X120)
    g.set_screen_format(vzd.ScreenFormat.RGB24)
    g.set_window_visible(False)
    g.set_sound_enabled(False)
    g.set_seed(int(seed))
    if g.get_episode_timeout() == 0: g.set_episode_timeout(2100)   # defend_the_line has none: cap at 60 s like the others
    g.init()
    W, H = 160, 120
    return g

def map_cols(dirs):
    hf = math.tan(math.radians(45)); vf = hf * H / W
    out = []
    for az, el in dirs:
        a, e = math.radians(az), math.radians(el)
        if abs(az) >= 89: out.append(None); continue
        # direction in camera frame: forward x, left y, up z
        x, y, z = math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)
        if x <= 0: out.append(None); continue
        u, v = (y / x) / hf, (z / x) / vf       # -1..1 across the screen; u > 0 = left
        if abs(u) > 1 or abs(v) > 1: out.append(None); continue
        px = int(round((1 - u) / 2 * (W - 1))); py = int(round((1 - v) / 2 * (H - 1)))
        out.append((max(1, min(W - 2, px)), max(1, min(H - 2, py))))
    return out

def lum():
    st = game.get_state()
    if st is None: return None
    rgb = st.screen_buffer
    if rec is not None and step_no % 2 == 0: rec.append(rgb.copy())
    f = (rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114).astype(np.float32) / 255.0
    f = 0.05 + 0.9 * np.power(f, 0.6)          # Doom is dark: lift the midtones into the eye's range
    m = float(f.mean()); o = []
    for c in cols:
        if c is None: o.append(m)
        else: px, py = c; o.append(float(f[py - 1:py + 2, px - 1:px + 2].mean()))
    return [round(x, 4) for x in o]

def info():
    vs = {}
    for v in game.get_available_game_variables():
        vs[str(v).split('.')[-1]] = game.get_game_variable(v)
    vs['KILLCOUNT'] = game.get_game_variable(vzd.GameVariable.KILLCOUNT)
    return vs

last_lum = None
rec, rec_path, step_no = None, None, 0
for line in sys.stdin:
    msg = json.loads(line)
    if msg['cmd'] == 'init':
        if game: game.close()
        game = make(msg['scenario'], msg['seed']); game.new_episode()
        rec_path = msg.get('record'); rec = [] if rec_path else None; step_no = 0
        cols = map_cols(msg['dirs'])
        last_lum = lum()
        rep = {'lum': last_lum, 'done': False, 'reward': 0, 'vars': info(), 'inView': sum(c is not None for c in cols)}
    elif msg['cmd'] == 'step':
        step_no += 1
        r = game.make_action([int(b) for b in msg['buttons']], int(msg.get('tics', 2)))
        done = game.is_episode_finished()
        if not done: last_lum = lum()
        rep = {'lum': last_lum, 'done': done, 'reward': r, 'vars': info() if not done else {}, 'tic': game.get_episode_time(),
               'total': game.get_total_reward(), 'dead': game.is_player_dead()}
    elif msg['cmd'] == 'close':
        if rec_path and rec: np.savez_compressed(rec_path, frames=np.stack(rec))
        if game: game.close()
        break
    sys.stdout.write(json.dumps(rep) + '\n'); sys.stdout.flush()
