// Extra Kenyon cells (branch claude/neuron-add, docs/56-evolve-log.md, addition 2).
//
// Writes a NEURON_ADD spec that appends Kenyon cells wired like the ones the fly has. Every number
// below is measured from the connectome in this script rather than assumed, and printed, so the
// addition can be checked against the real population it imitates.
//
// A new KC gets:
//   * type `KCg-m+` (buildMB finds Kenyon cells by /^KC/, so the added cells enter the mushroom-body
//     edge table and the engram exactly like real ones), class Kenyon_Cell so the high spike threshold
//     of a real KC applies, superclass cb_intrinsic, acetylcholine.
//   * a claw count drawn from the measured distribution of claw counts over real KCs of its subtype,
//     and that many distinct olfactory projection neurons as input, with synapse counts drawn from the
//     measured PN->KC count distribution.
//   * the output pattern of a randomly chosen real KC of the same subtype: the same MBON targets with
//     the same synapse counts, so the new cell writes into the same compartments at the same strength.
//
// --control samples the input PNs uniformly at random from every olfactory projection neuron instead
// of in proportion to how often real KCs of the subtype use them. Same cells, same claw counts, same
// weights, same outputs; only which PNs they listen to changes. An improvement that survives that is
// an improvement from having more cells, not from wiring them like Kenyon cells.
//
//   node scripts/evolve/aug_kc.mjs --out spec.json --add 203 [--sub KCg-m] [--seed 1] [--control]
import fs from 'node:fs';
import { loadAll } from '../lib_node.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = opt('--out', null), ADD = +opt('--add', '0'), SUB = opt('--sub', 'KCg-m'), SEED = +opt('--seed', '1');
const CONTROL = args.includes('--control');
if (!OUT || !ADD) { console.error('need --out and --add'); process.exit(2); }

const D = loadAll();
const types = D.meta.types, classes = D.meta.classes;
const KC_CLASS = classes.indexOf('Kenyon_Cell');
const SC = D.meta.superclasses.indexOf('cb_intrinsic');
const rng = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const r = rng(SEED * 1013904223);
const pick = a => a[Math.min(a.length - 1, (r() * a.length) | 0)];

// ---- the real population this imitates
const donors = []; for (let i = 0; i < D.N; i++) if (types[i] === SUB) donors.push(i);
if (!donors.length) { console.error(`no cells of subtype ${SUB}`); process.exit(2); }
const isPN = new Uint8Array(D.N);
let nPN = 0; for (let i = 0; i < D.N; i++) if (classes[D.cls[i]] === 'ALPN') { isPN[i] = 1; nPN++; }
const isDonor = new Set(donors);
// PN -> KC edges of the subtype, from the CSR (indexed by presynaptic neuron)
const clawsOf = new Map(donors.map(i => [i, []]));          // KC -> [[pn, weight], ...]
const pnUse = new Map();                                     // PN -> how many KCs of the subtype it claws
for (let p = 0; p < D.N; p++) {
  if (!isPN[p]) continue;
  for (let k = D.indptr[p]; k < D.indptr[p + 1]; k++) {
    const q = D.indices[k];
    if (isDonor.has(q)) { clawsOf.get(q).push([p, D.weights[k]]); pnUse.set(p, (pnUse.get(p) || 0) + 1); }
  }
}
const clawCounts = donors.map(i => clawsOf.get(i).length);
const synCounts = donors.flatMap(i => clawsOf.get(i).map(c => c[1]));
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
// MBON output patterns, for cloning
const isMBON = new Uint8Array(D.N); for (let i = 0; i < D.N; i++) if (classes[D.cls[i]] === 'MBON') isMBON[i] = 1;
const outOf = new Map(donors.map(i => { const o = [];
  for (let k = D.indptr[i]; k < D.indptr[i + 1]; k++) if (isMBON[D.indices[k]]) o.push([D.indices[k], D.weights[k]]);
  return [i, o]; }));
const outCounts = donors.map(i => outOf.get(i).length);

console.log(`subtype ${SUB}: ${donors.length} cells, ${nPN} olfactory projection neurons in the data`);
console.log(`  claws per cell: mean ${mean(clawCounts).toFixed(2)}, min ${Math.min(...clawCounts)}, max ${Math.max(...clawCounts)}`);
console.log(`  PN->KC synapse count: mean ${mean(synCounts).toFixed(2)}, max ${Math.max(...synCounts)}`);
console.log(`  distinct PNs clawed by the subtype: ${pnUse.size}`);
console.log(`  MBON targets per cell: mean ${mean(outCounts).toFixed(2)}, min ${Math.min(...outCounts)}, max ${Math.max(...outCounts)}`);

// ---- sampling weights for the inputs
const pnList = [...pnUse.keys()];
const cum = []; let tot = 0; for (const p of pnList) { tot += pnUse.get(p); cum.push(tot); }
const allPN = []; for (let i = 0; i < D.N; i++) if (isPN[i]) allPN.push(i);
const drawPN = () => {
  if (CONTROL) return pick(allPN);
  const x = r() * tot; let lo = 0, hi = cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
  return pnList[lo];
};

const neurons = [], edges = [];
for (let n = 0; n < ADD; n++) {
  const j = D.N + n;
  const donor = pick(donors);
  neurons.push({ type: `${SUB}+`, nt: 'acetylcholine', sc: SC, cls: KC_CLASS, side: D.side[donor],
    soma: [D.soma[donor * 3], D.soma[donor * 3 + 1], D.soma[donor * 3 + 2]] });
  const want = clawCounts[(r() * clawCounts.length) | 0];
  const got = new Set();
  for (let g = 0; g < want * 20 && got.size < want; g++) got.add(drawPN());
  for (const p of got) edges.push([p, j, synCounts[(r() * synCounts.length) | 0]]);
  for (const [q, w] of outOf.get(donor)) edges.push([j, q, w]);
}
const spec = { neurons, edges, _design: { subtype: SUB, add: ADD, seed: SEED, wiring: CONTROL ? 'random PN sampling (control)' : 'measured claw statistics',
  measured: { donors: donors.length, clawMean: +mean(clawCounts).toFixed(2), synMean: +mean(synCounts).toFixed(2), pnsUsed: pnUse.size, outMean: +mean(outCounts).toFixed(2) } } };
fs.writeFileSync(OUT, JSON.stringify(spec));
console.log(`${OUT}: +${neurons.length} KCs, ${edges.length} synapses, ${CONTROL ? 'RANDOM-PN control' : 'measured claw statistics'}`);
