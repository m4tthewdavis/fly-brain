// Can a brain be edited anywhere that provably cannot move a guarded quantity?
//
// Round 22 measured the bottleneck: 68% of perturbations die on a guard, so a search spends almost
// its whole budget on brains scoring exactly 0 and has no gradient. If some region of the connectome
// cannot reach ANY guard's readout neurons, edits confined to it cannot change a guard at all, and
// the 18-factor penalty becomes a constraint on the search space instead.
//
// This computes, for each guard, the set of neurons its assay reads, then the ANCESTORS of that set
// -- every neuron with a directed path to it. Anything outside the union of all ancestor sets is
// causally invisible to every guard. Hop distance is reported too: influence through a long chain of
// chemical synapses is weak even when it is non-zero, so the distance histogram says whether a
// "nearly free" region exists even if a strictly free one does not.
// LIMIT, found by testing this script's own conclusion and being wrong: it models every guard as
// reading a SET OF CONNECTOME NEURONS. At least one does not. `fly` reads flyRest, a weighted
// composite of behavioural physiology terms (legs, rhythm, tarsalPER -- capability.mjs:187) measured
// from the embodied body, so its support includes everything upstream of the musculature even though
// no vnc_motor neuron appears in any readout set below. The free region this script reports is
// therefore an UPPER BOUND on what is really free. The paralysed probe (public/data/evolve/
// paralysed.json) was built on the unqualified reading and scored exactly 0: the fly guard caught it.
import { D, MN9 } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';

const N = D.N, { indptr, indices } = D, E = indices.length;
const types = D.meta.types, classes = D.meta.classes, supers = D.meta.superclasses;
const sc = D.superclass ?? D.sc;
const byType = (...t) => t.flatMap(x => D.byType(x));
const byClass = re => { const o = []; for (let i = 0; i < N; i++) if (re.test(classes[D.cls[i]] || '')) o.push(i); return o; };
const bySuper = re => { const o = []; for (let i = 0; i < N; i++) if (re.test(supers[sc[i]] || '')) o.push(i); return o; };
const byTypeRe = re => { const o = []; for (let i = 0; i < N; i++) if (re.test(types[i] || '')) o.push(i); return o; };

// Readout sets, each traced to the line of capability.mjs / calib_eval.mjs that measures it.
const READOUT = {
  'kcSignal/kcSparse': byClass(/Kenyon_Cell/),                    // capability.mjs:31  odourEvoked, kcFrac
  'gfReal/alarm':      byType('DNp01'),                           // capability.mjs:100 loomGF, flowGF
  'optomotor/loomSteer': Object.keys(DN_ROLES.turn).flatMap(t => byType(t)),  // :54 TURN_L/TURN_R
  'restDN/takeoff':    byType('DNp02', 'DNp04'),                  // calib_eval.mjs:187 restTO, loomTO
  'dnFloor/restDN:DN': bySuper(/^descending/),                    // calib_eval.mjs:72  DNALL -> baseDN
  'restMN9/poison/mix41': MN9,                                    // calib_eval.mjs:63  baseMN9, mixMN9ev
  'memFloor/memBoth/csRetain': byTypeRe(/MBON/),                  // memory.mjs:43 gamma-4 compartment MBONs
  'fly/sugarStop':     Object.keys(DN_ROLES.forward).flatMap(t => byType(t)), // baseFwd / sugarFwd
};
console.log(`connectome: N ${N.toLocaleString()}  E ${E.toLocaleString()}\n`);
console.log('guard group'.padEnd(28), 'readout neurons');
const R = new Set();
for (const [k, v] of Object.entries(READOUT)) { console.log(k.padEnd(28), v.length.toLocaleString()); for (const i of v) R.add(i); }
console.log('union of readouts'.padEnd(28), R.size.toLocaleString(), `(${(100 * R.size / N).toFixed(2)}% of the brain)\n`);

// reverse CSR: predecessors of each node
const rcount = new Uint32Array(N + 1);
for (let k = 0; k < E; k++) rcount[indices[k] + 1]++;
for (let i = 0; i < N; i++) rcount[i + 1] += rcount[i];
const rptr = rcount.slice(), fill = rcount.slice(0, N), rind = new Uint32Array(E);
for (let j = 0; j < N; j++) for (let k = indptr[j]; k < indptr[j + 1]; k++) rind[fill[indices[k]]++] = j;

// BFS backwards from every readout at once: dist[i] = hops from i to the nearest readout
const dist = new Int32Array(N).fill(-1);
let frontier = [...R]; for (const i of frontier) dist[i] = 0;
let d = 0;
while (frontier.length) {
  const next = [];
  for (const q of frontier) for (let k = rptr[q]; k < rptr[q + 1]; k++) { const p = rind[k]; if (dist[p] < 0) { dist[p] = d + 1; next.push(p); } }
  frontier = next; d++;
}
const hist = new Map(); let unreachable = 0;
for (let i = 0; i < N; i++) { if (dist[i] < 0) unreachable++; else hist.set(dist[i], (hist.get(dist[i]) || 0) + 1); }
console.log('hops to nearest guard readout:');
let cum = 0;
for (const h of [...hist.keys()].sort((a, b) => a - b)) { cum += hist.get(h); console.log(`  ${h}`.padEnd(5), String(hist.get(h)).padStart(8), ` cumulative ${(100 * cum / N).toFixed(2)}%`); }
console.log(`  none`.padEnd(5), String(unreachable).padStart(8), ` <-- cannot reach ANY guard readout`);
console.log(`\nFREE REGION: ${unreachable} neurons (${(100 * unreachable / N).toFixed(3)}% of the brain)`);

// What IS the free region? A population that cannot reach a guard is only useful if it can still
// reach something C rewards. Note `energy` reads the WHOLE brain's resting spikes (baseActive), so
// every neuron reaches that one by definition -- the question is whether the free region can reach
// any of the other four ratios' readouts.
const free = []; for (let i = 0; i < N; i++) if (dist[i] < 0) free.push(i);
const tally = (arr, f) => { const m = new Map(); for (const i of arr) { const k = f(i) || '(none)'; m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
console.log('\nfree region by superclass:');
for (const [k, v] of tally(free, i => supers[sc[i]]).slice(0, 10)) console.log('  ' + String(k).padEnd(26), v);
console.log('\nfree region by class:');
for (const [k, v] of tally(free, i => classes[D.cls[i]]).slice(0, 10)) console.log('  ' + String(k).padEnd(26), v);
let noOut = 0, noIn = 0;
for (const i of free) { if (indptr[i + 1] === indptr[i]) noOut++; if (rptr[i + 1] === rptr[i]) noIn++; }
console.log(`\nof the ${free.length}: ${noOut} have no outgoing edges at all, ${noIn} have no incoming edges`);
console.log(`${free.length - noOut} have outputs but none of them reach a guard readout`);
