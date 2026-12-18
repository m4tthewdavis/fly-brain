// The designed cell (branch claude/neuron-add, docs/56-evolve-log.md).
//
// Writes a NEURON_ADD spec for one new neuron per side: a small-object steering interneuron that the
// fly does not have. Each cell reads retinotopically from the small-object-selective medulla neurons
// (T2, T2a, T3) of ONE eye, restricted to a window of azimuth and elevation around the horizon ahead,
// and projects onto the ipsilateral steering descending neurons (DNa02, DNa01, DNp09).
//
// Why this cell and not a gain. Every search this project has run -- nine daily rounds, five Pong
// teams, five Pong-split teams -- scales edges the connectome already has, and on Pong all of them
// plateaued at or below a paddle that never moves. The reason is in the readout: the paddle follows
// (left turn DN rate - right turn DN rate), and nothing in the fly's own wiring makes that difference
// track where a small dark object is in the frontal field. The fly steers toward small objects, but
// through LC10/LC11 and a lobula-plate pathway tuned for a walking animal's own optic flow, pooled
// over an azimuth range far wider than a 1-court-wide Pong court. No gain on an existing edge can
// create a retinotopic frontal position signal that is not already in some cell, so the Pong searches
// could not have found one. This adds the cell instead.
//
// Retinotopy comes from the flyvis lattice (public/vision/flyvis_map.json): each visual node carries
// hex coordinates (u, v), and the lattice note gives az = +/-(thetaC - kTheta*v) (left positive) and
// el = elC - kEl*(u + v/2). The pairs list maps each node to the connectome neuron it drives, so an
// azimuth/elevation window selects a set of real connectome neurons.
//
//   node scripts/evolve/aug_design.mjs --out spec.json [--az 8,60] [--el 15] [--win 40] [--wout 400]
//       [--types T2,T2a,T3] [--contra]   (--contra: the mis-wired control, left field -> right DNs)
import fs from 'node:fs';
import { loadAll } from '../lib_node.mjs';
import { parseFlyVis } from '../../src/flyvis.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = opt('--out', null);
const [AZ0, AZ1] = opt('--az', '8,60').split(',').map(Number);
const ELMAX = +opt('--el', '15');
const WIN = +opt('--win', '40'), WOUT = +opt('--wout', '400');
const TYPES = opt('--types', 'T2,T2a,T3').split(',');
const CONTRA = args.includes('--contra');
// --surround: the second design iteration. Adds one GABAergic wide-field cell per side that reads the
// REST of its eye -- everything outside the steering cell's window -- and inhibits the steering cell.
// A small object inside the window drives the centre and leaves the surround cold; a looming disc or a
// full-field grating spills over the whole eye and shuts the steering cell off. This is the mechanism
// real small-object detectors use for size tuning, and it is here because iteration 1 won Pong by
// hijacking the steering pathway: with the bare centre, loomSteer went to 0.000 and optomotor to 0.323.
const SURR = args.includes('--surround');
const SELMAX = +opt('--selmax', '40');          // surround elevation half-width
const WSURR = +opt('--wsurr', '100');           // per-edge weight into the surround cell
const WINH = +opt('--winh', '2000');            // surround -> centre inhibitory weight
// How many surround cells per side. One is not enough and the reason is a rate limit, not a weight:
// a cell in this model saturates near 218 spikes per 2,000 steps, while the 251 centre inputs a looming
// disc recruits fire 7,148 between them. A single inhibitory cell cannot out-rate that however large
// its synapse -- raising the weight from 2,000 to 50,000 moved the centre from 218 spikes to 217. Wide-
// field inhibition in the optic glomeruli is a population, so this is a population: each surround cell
// draws a random half of the surround field, which keeps them near-identical for a full-field stimulus
// and graded for a partial one.
const NSURR = +opt('--nsurr', '1');
if (!OUT) { console.error('need --out'); process.exit(2); }

const D = loadAll();
const map = JSON.parse(fs.readFileSync('public/vision/flyvis_map.json'));
const FVB = fs.readFileSync('public/vision/flyvis.bin');
const FVM = parseFlyVis(FVB.buffer.slice(FVB.byteOffset, FVB.byteOffset + FVB.byteLength),
  JSON.parse(fs.readFileSync('public/vision/flyvis.json')), JSON.parse(fs.readFileSync('public/vision/flyvis_inputs.json')));
const L = map.lattice;   // { thetaC, kTheta, elC, kEl }

// side 1 = left eye, side 2 = right eye; azimuth is signed with left positive, so the right eye's
// window is the mirror image and |az| is what the window is written in.
const SIDES = [['L', 1], ['R', 2]];
const DN = ['DNa02', 'DNa01', 'DNp09'];

const neurons = [], edges = [], report = [];
for (const [sd, side] of SIDES) {
  const pairs = map.eyes[sd].pairs;
  const pre = new Set();
  const seenType = {};
  for (const [neuron, node] of pairs) {
    const t = FVM.types[FVM.tid[node]];
    if (!TYPES.includes(t)) continue;
    const u = FVM.u[node], v = FVM.v[node];
    const az = L.thetaC - L.kTheta * v;                 // degrees, ipsilateral-positive
    const el = L.elC - L.kEl * (u + v / 2);
    if (az < AZ0 || az > AZ1 || Math.abs(el) > ELMAX) continue;
    pre.add(neuron); seenType[t] = (seenType[t] || 0) + 1;
  }
  // the surround: every cell of the same types in this eye that is NOT in the centre's window
  const surr = new Set();
  if (SURR) for (const [neuron, node] of pairs) {
    const t = FVM.types[FVM.tid[node]];
    if (!TYPES.includes(t)) continue;
    const u = FVM.u[node], v = FVM.v[node];
    const az = L.thetaC - L.kTheta * v, el = L.elC - L.kEl * (u + v / 2);
    if (Math.abs(el) > SELMAX) continue;
    if (az >= AZ0 && az <= AZ1 && Math.abs(el) <= ELMAX) continue;   // that is the centre
    surr.add(neuron);
  }
  // soma: the mean soma position of the cells that project into it, so the new cell sits where its
  // input does rather than at the origin
  let sx = 0, sy = 0, sz = 0, n = 0;
  for (const i of pre) { sx += D.soma[i * 3]; sy += D.soma[i * 3 + 1]; sz += D.soma[i * 3 + 2]; n++; }
  neurons.push({ type: `XSTEER_${sd}`, nt: 'acetylcholine', sc: D.meta.superclasses.indexOf('visual_projection'),
    side, cls: 0, soma: n ? [sx / n, sy / n, sz / n] : [0, 0, 0] });
  report.push({ side: sd, inputs: pre.size, perType: seenType, surround: surr.size,
    _pre: [...pre].sort((a, b) => a - b), _surr: [...surr].sort((a, b) => a - b) });
}

// cell order: the two centres first (so their indices do not move between the surround and no-surround
// versions), then the two surrounds
if (SURR) for (const [sd, side] of SIDES) for (let n = 0; n < NSURR; n++) neurons.push({ type: `XSURR_${sd}`, nt: 'gaba',
  sc: D.meta.superclasses.indexOf('visual_projection'), side, cls: 0, soma: [0, 0, 0] });
const srng = (a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(20261217);

for (const [i, r] of report.entries()) {
  const self = D.N + i;
  if (SURR) { const first = D.N + SIDES.length + i * NSURR;
    for (let n = 0; n < NSURR; n++) { const su = first + n;
      for (const p of r._surr) if (NSURR === 1 || srng() < 0.5) edges.push([p, su, WSURR]);
      edges.push([su, self, WINH]); }
    r.surrCells = NSURR; r.surrFirst = first; }
  for (const p of r._pre) edges.push([p, self, WIN]);
  // output side: ipsilateral by design, contralateral for the mis-wired control
  const outSide = CONTRA ? (r.side === 'L' ? 2 : 1) : (r.side === 'L' ? 1 : 2);
  const targets = DN.flatMap(t => D.byType(t, outSide));
  for (const q of targets) edges.push([self, q, WOUT]);
  r.outSide = outSide; r.outTargets = targets.length; delete r._pre; delete r._surr;
}

const spec = { neurons, edges,
  _design: { az: [AZ0, AZ1], el: ELMAX, win: WIN, wout: WOUT, types: TYPES,
    surround: SURR ? { elmax: SELMAX, wsurr: WSURR, winh: WINH, cells: NSURR } : null, wiring: CONTRA ? 'contralateral (control)' : 'ipsilateral',
    dnTargets: DN, report } };
fs.writeFileSync(OUT, JSON.stringify(spec));
console.log(`${OUT}: ${neurons.length} neurons, ${edges.length} synapses, ${CONTRA ? 'CONTRALATERAL control' : 'ipsilateral'}`);
for (const r of report) console.log(`  XSTEER_${r.side}: ${r.inputs} inputs ${JSON.stringify(r.perType)} -> ${r.outTargets} DNs on side ${r.outSide}` + (SURR ? `; surround field ${r.surround} cells into ${NSURR} inhibitory cell(s) -> inhibits it at ${WINH}` : ''));
