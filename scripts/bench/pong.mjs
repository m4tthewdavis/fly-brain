// One-player Pong for the fly (docs/58-benchmarks.md), in the spirit of DishBrain (Kagan et al. 2022).
// Top view: a court 1 wide; the fly *is* the paddle, on the near wall, looking up the court. The ball, a
// dark disc of radius 0.03, flies toward it at 0.5 court/s (2 s per ball) with a random sideways speed,
// bouncing off the side walls. Every 20 ms the ball is drawn on the fly's 2 x 721 ommatidial columns at its
// true azimuth and angular size from the paddle's eye, so it drifts sideways and looms as it comes in.
// The paddle (0.2 wide) moves at 0.6 court/s when the steering DNs say so, with the rule play.mjs uses in
// Doom: left minus right steering DN rate as a z-score against the brain's own resting imbalance, |z| > 1.
// A hit is the paddle under the ball when it arrives. Each episode is 20 balls, served from the far wall.
//   node scripts/bench/pong.mjs --brain original|winner|file.json --mode fly|blind|still|random --seeds 1-10 --out f.json
//   blind: the ball is never drawn; still: the paddle never moves (chance for a centred paddle)
import fs from 'node:fs';
import { makeBrain, makeEyes, driveFromEyes, COLDIRS, ORN_ALL, D } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const BRAIN = opt('--brain', 'original'), MODE = opt('--mode', 'fly'), OUT = opt('--out', null), TRACE = opt('--trace', null);
const [s0, s1] = opt('--seeds', '1-10').split('-').map(Number), NBALL = +opt('--balls', 20), Z = 1;
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const RULES = BRAIN === 'original' ? [] : JSON.parse(fs.readFileSync(BRAIN === 'winner' ? 'public/data/evolve/v4_brainsmell.json' : BRAIN)).best.rules;
const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TL = pop(DN_ROLES.turn, 1), TR = pop(DN_ROLES.turn, 2);
const DIRS = COLDIRS.map(d => d.map(([x, y, z]) => [x, y, z]));
const rng = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = 0.03, VY = 0.5, VP = 0.6, HALF = 0.1, EYE_BACK = 0.1;   // eye sits 0.1 behind the paddle line
// ball in eye coordinates: forward = up the court, left = -x
function draw(e, bx, by, p) {
  const fx = by + EYE_BACK, lx = p - bx, d = Math.hypot(fx, lx), c = [fx / d, lx / d, 0], ang = Math.atan(R / d);
  return Float32Array.from(DIRS[e], v => Math.acos(Math.min(1, v[0] * c[0] + v[1] * c[1] + v[2] * c[2])) < ang ? 0.05 : 0.5);
}
function episode(seed) {
  const r = rng(seed * 31337), st = { seed, hits: 0, balls: 0, moves: 0, steps: 0 }, trace = [];
  let p = 0.5, bx, by, vx;
  const serve = () => { bx = 0.2 + 0.6 * r(); by = 1; vx = (r() * 2 - 1) * 0.3; };
  serve();
  let net, eyes, vRest, prev, mu = 0, sd = 1;
  const grey = new Float32Array(DIRS[0].length).fill(0.5);
  if (MODE === 'fly' || MODE === 'blind') {
    net = makeBrain({ ...BASE, seed: 70000 + seed, rewire: RULES }); net.setDrive(ORN_ALL, 6); const e = makeEyes(); eyes = [e[0], e[1]]; vRest = e[2]; prev = new Uint32Array(D.N);
  }
  const wm = ps => { let a = 0, w = 0; for (const [i, wt] of ps) { a += wt * (net.spikeCount[i] - prev[i]); w += wt; } return a / w; };
  const window = (inp) => { prev.set(net.spikeCount); for (let s = 0; s < 120; s++) { if (s % 40 === 0) { for (let k = 0; k < 2; k++) { eyes[k].setInput(inp(k)); eyes[k].step(); } driveFromEyes(net, eyes, vRest); } net.step(); } return (wm(TL) - wm(TR)) / 0.06; };
  if (net) { for (let k = 0; k < 17; k++) window(() => grey); const cal = []; for (let k = 0; k < 17; k++) cal.push(window(() => grey));
    mu = cal.reduce((a, b) => a + b, 0) / cal.length; sd = Math.sqrt(cal.reduce((a, b) => a + (b - mu) ** 2, 0) / (cal.length - 1)) || 1; st.calib = { mu: +mu.toFixed(2), sd: +sd.toFixed(2) }; }
  const dt = 0.06; const mv = rng(seed * 7 + 1);
  while (st.balls < NBALL) {
    let move = 0;
    if (net) { const z = (window(k => MODE === 'blind' ? grey : draw(k, bx, by, p)) - mu) / sd; move = z > Z ? -1 : z < -Z ? 1 : 0; }   // turn left = move left (-x)
    else if (MODE === 'random') { const u = mv(); move = u < 1 / 3 ? -1 : u < 2 / 3 ? 1 : 0; }
    p = Math.max(HALF, Math.min(1 - HALF, p + move * VP * dt)); st.moves += move !== 0; st.steps++;
    bx += vx * dt; by -= VY * dt; if (bx < R) { bx = 2 * R - bx; vx = -vx; } if (bx > 1 - R) { bx = 2 * (1 - R) - bx; vx = -vx; }
    if (TRACE && seed === s0) trace.push([+p.toFixed(3), +bx.toFixed(3), +by.toFixed(3)]);
    if (by <= 0) { st.balls++; const hit = Math.abs(bx - p) <= HALF + R; st.hits += hit; if (TRACE && seed === s0) trace.push(['ball', hit]); serve(); }
  }
  if (TRACE && seed === s0) fs.writeFileSync(TRACE, JSON.stringify(trace));
  return st;
}
const res = [];
for (let s = s0; s <= s1; s++) { const t = Date.now(), e = episode(s); res.push(e);
  console.log(`pong ${BRAIN} ${MODE} seed ${s}: ${e.hits}/${e.balls} hits, moving ${(100 * e.moves / e.steps).toFixed(0)}% | ${((Date.now() - t) / 1000).toFixed(0)} s`); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ brain: BRAIN, mode: MODE, episodes: res }, null, 1));
