// What the added cells do under the two stimuli that broke capability (branch claude/neuron-add).
//
// Expectation 4 failed because loomSteer went to 0.000 and optomotor to 0.323, and a collapsed score
// cannot say why. This runs the same two stimuli the guards use -- the expanding dark disc at azimuth
// +/-40, elevation 10, and the rotating square-wave grating -- and prints, per 40-step visual frame,
// each added cell's spike count and the steering index the guard reads. Stimuli are copied from
// scripts/evolve/capability.mjs so the numbers mean the same thing there.
//
//   NEURON_ADD=spec.json node scripts/evolve/aug_vision.mjs [--seed 2000]
import fs from 'node:fs';
import { makeBrain, makeEyes, driveFromEyes, COLDIRS, ORN_ALL, D, AUG } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SEED = +opt('--seed', '2000'), OUT = opt('--out', null);
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TL = pop(DN_ROLES.turn, 1), TR = pop(DN_ROLES.turn, 2);
const NEW = AUG ? Array.from({ length: AUG.neurons }, (_, i) => AUG.firstNewIndex + i) : [];
const LABEL = NEW.map(i => D.meta.types[i]);
const SPEC = process.env.NEURON_ADD ? JSON.parse(fs.readFileSync(process.env.NEURON_ADD)) : null;
const FEED = NEW.map(j => (SPEC ? SPEC.edges.filter(e => e[1] === j && e[0] < AUG.firstNewIndex).map(e => e[0]) : []));
const AZ = COLDIRS.map(d => d.map(([x, y]) => Math.atan2(y, x) * 180 / Math.PI));
const grey = new Float32Array(AZ[0].length).fill(0.5);
const disc = (e, t, azc) => { const a = azc * Math.PI / 180, el = 10 * Math.PI / 180,
  c = [Math.cos(el) * Math.cos(a), Math.cos(el) * Math.sin(a), Math.sin(el)], r = (5 + 70 * Math.min(1, t / 0.4) ** 2) * Math.PI / 180;
  return Float32Array.from(COLDIRS[e], d => Math.acos(Math.min(1, d[0] * c[0] + d[1] * c[1] + d[2] * c[2])) < r ? 0.05 : 0.5); };
const grating = (e, t, dir) => Float32Array.from(AZ[e], az => 0.5 + 0.35 * (Math.sin(2 * Math.PI * (az - dir * 60 * t) / 30) >= 0 ? 1 : -1));
const res = {};
function run(name, stim) {
  const net = makeBrain({ ...BASE, seed: SEED }); net.setDrive(ORN_ALL, 6);
  const [e0, e1, vRest] = makeEyes(), eyes = [e0, e1]; const prev = new Uint32Array(D.N);
  const wm = ps => { let a = 0, w = 0; for (const [i, wt] of ps) { a += wt * (net.spikeCount[i] - prev[i]); w += wt; } return a / w; };
  const block = (steps, on) => { prev.set(net.spikeCount);
    for (let s = 0; s < steps; s++) { if (s % 40 === 0) { const t = s * net.p.dt / 1000; for (let e = 0; e < 2; e++) { eyes[e].setInput(on ? stim(e, t) : grey); eyes[e].step(); } driveFromEyes(net, eyes, vRest); } net.step(); }
    return { turn: (wm(TL) - wm(TR)) / (steps * net.p.dt / 1000),
      nw: NEW.map(i => net.spikeCount[i] - prev[i]),
      fd: FEED.map(a => { let n = 0, act = 0; for (const i of a) { const d = net.spikeCount[i] - prev[i]; if (d) { n += d; act++; } } return [n, act, a.length]; }) }; };
  const b = block(1000, false), s = block(2000, true);
  res[name] = { base: b, stim: s, turn: s.turn - b.turn };
  console.log(`${name.padEnd(14)} turn ${(s.turn - b.turn).toFixed(2).padStart(8)}  new cells grey ${JSON.stringify(b.nw)} / stimulus ${JSON.stringify(s.nw)}`);
  console.log(`${' '.repeat(14)} inputs active during stimulus ${JSON.stringify(s.fd)}`);
  return s.turn - b.turn;
}
console.log(`cells: ${LABEL.map((l, i) => `${i}=${l}`).join(' ')}\n`);
const l1 = run('loom az -40', (e, t) => disc(e, t, -40));
const l2 = run('loom az +40', (e, t) => disc(e, t, 40));
console.log(`\nloomSteer index (away) = ${(((l1) - (l2)) / 2).toFixed(2)}\n`);
const g1 = run('grating left', (e, t) => grating(e, t, 1));
const g2 = run('grating right', (e, t) => grating(e, t, -1));
console.log(`\noptomotor index = ${(((g1) - (g2)) / 2).toFixed(2)}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ augment: AUG, cells: LABEL, res, loomSteer: (l1 - l2) / 2, optomotor: (g1 - g2) / 2 }, null, 1));
