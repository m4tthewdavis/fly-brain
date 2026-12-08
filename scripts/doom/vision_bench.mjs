// Classic fly-vision benchmarks, none of them in the evolution objective (docs/57-doom.md). Stimuli are drawn
// on the 2 x 721 ommatidial columns and drive the trained optic lobe and the connectome as in the loom test.
// Turning is read from the steering DNs (src/sim/motor.js DN_ROLES.turn, ipsilateral): left minus right, Hz;
// positive = turn left. Each trial: 500 ms grey (baseline), then 1000 ms of stimulus.
//   rotL / rotR   optomotor: square-wave grating, 30 deg period, drifting 60 deg/s to the left / right.
//                 A real fly turns with the motion (Goetz 1964): rotL -> turn left.
//   barL / barR   fixation: dark vertical bar, 10 deg wide, at az +30 / -30, jittering +-5 deg at 2 Hz.
//                 A real walking fly turns toward a dark bar (Goetz 1987; Buridan's paradigm).
//   loomL / loomR loom: dark disc expanding at az +40 / -40, el 10, 5 -> 75 deg over 400 ms, then held.
//                 A real fly steers and jumps away (Card & Dickinson 2008): loomL -> turn right.
//
//   node scripts/doom/vision_bench.mjs --brain original|winner|file.json --seeds 1-12 --out file.json
import fs from 'node:fs';
import { makeBrain, makeEyes, driveFromEyes, COLDIRS, ORN_ALL, D } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const BRAIN = opt('--brain', 'original'), [s0, s1] = opt('--seeds', '1-12').split('-').map(Number), OUT = opt('--out', null);
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const RULES = BRAIN === 'original' ? [] : JSON.parse(fs.readFileSync(BRAIN === 'winner' ? 'public/data/evolve/v4_brainsmell.json' : BRAIN)).best.rules;
const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TL = pop(DN_ROLES.turn, 1), TR = pop(DN_ROLES.turn, 2), LOOM = [...pop(DN_ROLES.escape), ...pop(DN_ROLES.takeoff)];
const AZEL = COLDIRS.map(d => d.map(([x, y, z]) => [Math.atan2(y, x) * 180 / Math.PI, Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI, [x, y, z]]));
const sq = x => (Math.sin(x) >= 0 ? 1 : -1);
const STIM = {
  rotL: (e, t) => Float32Array.from(AZEL[e], ([az]) => 0.5 + 0.35 * sq(2 * Math.PI * (az - 60 * t) / 30)),
  rotR: (e, t) => Float32Array.from(AZEL[e], ([az]) => 0.5 + 0.35 * sq(2 * Math.PI * (az + 60 * t) / 30)),
  barL: (e, t) => { const c = 30 + 5 * Math.sin(2 * Math.PI * 2 * t); return Float32Array.from(AZEL[e], ([az]) => Math.abs(az - c) < 5 ? 0.05 : 0.5); },
  barR: (e, t) => { const c = -30 + 5 * Math.sin(2 * Math.PI * 2 * t); return Float32Array.from(AZEL[e], ([az]) => Math.abs(az - c) < 5 ? 0.05 : 0.5); },
  loomL: (e, t) => loom(e, t, 40), loomR: (e, t) => loom(e, t, -40),
};
function loom(e, t, azc) { const a = azc * Math.PI / 180, el = 10 * Math.PI / 180, c = [Math.cos(el) * Math.cos(a), Math.cos(el) * Math.sin(a), Math.sin(el)];
  const rad = (5 + 70 * Math.min(1, t / 0.4) ** 2) * Math.PI / 180;
  return Float32Array.from(AZEL[e], ([, , d]) => Math.acos(Math.min(1, d[0] * c[0] + d[1] * c[1] + d[2] * c[2])) < rad ? 0.05 : 0.5); }
const grey = new Float32Array(COLDIRS[0].length).fill(0.5);
function trial(seed, name) {
  const net = makeBrain({ ...BASE, seed, rewire: RULES }); net.setDrive(ORN_ALL, 6);
  const [e0, e1, vRest] = makeEyes(), eyes = [e0, e1]; const prev = new Uint32Array(D.N);
  const wm = ps => { let s = 0, w = 0; for (const [i, wt] of ps) { s += wt * (net.spikeCount[i] - prev[i]); w += wt; } return s / w; };
  const run = (steps, t0, stim) => { prev.set(net.spikeCount);
    for (let s = 0; s < steps; s++) { if (s % 40 === 0) { const t = t0 + s * net.p.dt / 1000; for (let e = 0; e < 2; e++) { eyes[e].setInput(stim ? stim(e, t) : grey); eyes[e].step(); } driveFromEyes(net, eyes, vRest); } net.step(); }
    const sec = steps * net.p.dt / 1000; return { turn: (wm(TL) - wm(TR)) / sec, loom: wm(LOOM) / sec }; };
  const base = run(1000, 0, null), stim = run(2000, 0, STIM[name]);
  return { turn: stim.turn - base.turn, loom: stim.loom - base.loom };
}
const out = [];
for (let s = s0; s <= s1; s++) { const r = { seed: s };
  for (const n of Object.keys(STIM)) r[n] = trial(60000 + s, n);
  r.optomotor = (r.rotL.turn - r.rotR.turn) / 2; r.fixation = (r.barL.turn - r.barR.turn) / 2; r.loomAway = (r.loomR.turn - r.loomL.turn) / 2; r.loomDN = (r.loomL.loom + r.loomR.loom) / 2;
  out.push(r); console.log(`${BRAIN} seed ${s}: optomotor ${r.optomotor.toFixed(1)} Hz, fixation ${r.fixation.toFixed(1)}, loom-away ${r.loomAway.toFixed(1)}, loom DN +${r.loomDN.toFixed(1)} Hz`); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ brain: BRAIN, trials: out }, null, 1));
