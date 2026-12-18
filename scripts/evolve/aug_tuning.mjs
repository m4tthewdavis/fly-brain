// Tuning curve of the designed steering cell (branch claude/neuron-add).
//
// Before asking whether the added cell helps the fly play Pong, ask whether it does what it was
// designed to do: fire more when a small dark object sits on its own side of the frontal field. This
// places a stationary Pong ball at a series of lateral offsets, holds it there for one 120-step
// decision window, and records (a) each new cell's spike count in that window and (b) the steering
// z-score the Pong harness would read. The stimulus, the window and the z-score are copied from
// scripts/bench/pong.mjs so the numbers mean the same thing there.
//
//   NEURON_ADD=spec.json CAPABILITY_V=10 node scripts/evolve/aug_tuning.mjs --out t.json [--seed 1]
import fs from 'node:fs';
import { makeBrain, makeEyes, driveFromEyes, COLDIRS, ORN_ALL, D, AUG } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = opt('--out', null), SEED = +opt('--seed', '1');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TL = pop(DN_ROLES.turn, 1), TR = pop(DN_ROLES.turn, 2);
const NEW = AUG ? Array.from({ length: AUG.neurons }, (_, i) => AUG.firstNewIndex + i) : [];
// the cells that project INTO each new cell, read back from the spec, so the tuning curve can say
// whether a silent new cell is silent because its input is silent or because the synapse is too weak
const SPEC = process.env.NEURON_ADD ? JSON.parse(fs.readFileSync(process.env.NEURON_ADD)) : null;
const FEED = NEW.map(j => (SPEC ? SPEC.edges.filter(e => e[1] === j).map(e => e[0]) : []));
const DIRS = COLDIRS.map(d => d.map(([x, y, z]) => [x, y, z]));
const R = 0.03, EYE_BACK = 0.1;
function draw(e, bx, by, p) {
  const fx = by + EYE_BACK, lx = p - bx, d = Math.hypot(fx, lx), c = [fx / d, lx / d, 0], ang = Math.atan(R / d);
  return Float32Array.from(DIRS[e], v => Math.acos(Math.min(1, v[0] * c[0] + v[1] * c[1] + v[2] * c[2])) < ang ? 0.05 : 0.5);
}
const net = makeBrain({ ...BASE, seed: 70000 + SEED }); net.setDrive(ORN_ALL, 6);
const e = makeEyes(); const eyes = [e[0], e[1]], vRest = e[2];
const prev = new Uint32Array(D.N);
const grey = new Float32Array(DIRS[0].length).fill(0.5);
const wm = ps => { let a = 0, w = 0; for (const [i, wt] of ps) { a += wt * (net.spikeCount[i] - prev[i]); w += wt; } return a / w; };
const counts = () => NEW.map(i => net.spikeCount[i] - prev[i]);
const feeds = () => FEED.map(a => { let n = 0, act = 0; for (const i of a) { const d = net.spikeCount[i] - prev[i]; n += d; if (d) act++; } return [n, act, a.length]; });
function window(inp) { prev.set(net.spikeCount);
  for (let s = 0; s < 120; s++) { if (s % 40 === 0) { for (let k = 0; k < 2; k++) { eyes[k].setInput(inp(k)); eyes[k].step(); } driveFromEyes(net, eyes, vRest); } net.step(); }
  return { z: (wm(TL) - wm(TR)) / 0.06, l: wm(TL) / 0.06, r: wm(TR) / 0.06, nw: counts(), fd: feeds() }; }
for (let k = 0; k < 17; k++) window(() => grey);
const cal = []; for (let k = 0; k < 17; k++) cal.push(window(() => grey));
const mu = cal.reduce((a, b) => a + b.z, 0) / cal.length;
const sd = Math.sqrt(cal.reduce((a, b) => a + (b.z - mu) ** 2, 0) / (cal.length - 1)) || 1;
const restNew = NEW.map((_, j) => cal.reduce((a, b) => a + b.nw[j], 0) / cal.length);
console.log(`rest: mu ${mu.toFixed(2)} sd ${sd.toFixed(2)} | new-cell spikes/window ${restNew.map(v => v.toFixed(1)).join(', ')}`);
// the ball held at a fixed depth, swept across the court; p = 0.5 so offset = 0.5 - bx (positive = left)
const rows = [];
for (const by of [0.7, 0.35]) {
  for (const bx of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
    for (let k = 0; k < 3; k++) window(k => draw(k, bx, by, 0.5));       // let the response settle
    const w = window(k => draw(k, bx, by, 0.5));
    const z = (w.z - mu) / sd, move = z > 1 ? 'left' : z < -1 ? 'right' : '-';
    const want = 0.5 - bx > 0.02 ? 'left' : 0.5 - bx < -0.02 ? 'right' : '-';
    rows.push({ by, bx, offset: +(0.5 - bx).toFixed(2), az: +(Math.atan2(0.5 - bx, by + EYE_BACK) * 180 / Math.PI).toFixed(1),
      z: +z.toFixed(2), dnL: +w.l.toFixed(1), dnR: +w.r.toFixed(1), new: w.nw, feed: w.fd, move, want, right: move === want });
    console.log(`by ${by} bx ${bx.toFixed(1)} az ${rows[rows.length - 1].az.toFixed(1).padStart(6)}deg  z ${z.toFixed(2).padStart(6)}  DN L/R ${w.l.toFixed(1)}/${w.r.toFixed(1)}  new ${JSON.stringify(w.nw)} in ${JSON.stringify(w.fd)}  move ${move} (want ${want})`);
  }
}
const scored = rows.filter(r => r.want !== '-');
const correct = scored.filter(r => r.right).length;
console.log(`\ncorrect side: ${correct}/${scored.length}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ augment: AUG, rest: { mu, sd, newPerWindow: restNew }, rows, correct, scored: scored.length }, null, 1));
