// Verifies that the arena's variant mechanism materially rewires fly 1: counts the edges whose
// gain the variant's rules change, and compares the two graphs allocBrainMemory writes.
import { loadAll } from '../lib_node.mjs';
import { readFileSync } from 'node:fs';
import { rewireGains } from '../../src/rewire.js';
import { modulatorySign } from '../../src/brainmodel.js';
import { allocBrainMemory } from '../../src/brainsetup.js';

const name = process.argv[2] || 'r21_candidate';
const rules = JSON.parse(readFileSync(`public/data/evolve/${name}.json`, 'utf8')).best.rules;
const d = loadAll();
const data = d.data ?? d;
const bp = JSON.parse(readFileSync('public/data/brain_params.json', 'utf8'));
const opts = Object.fromEntries(Object.entries(bp).filter(([k]) => !k.startsWith('_')));

const sign = modulatorySign(data, data.sign ?? d.sign, opts);
const { gain, stats } = rewireGains(data, sign, rules, opts.minSyn);
const changed = gain ? gain.reduce((n, g) => n + (g !== 1 ? 1 : 0), 0) : 0;
console.log(`rules ${rules.length}   edges with gain != 1: ${changed} of ${gain?.length ?? 0}  (${(100 * changed / (gain?.length || 1)).toFixed(2)}%)`);
let lo = Infinity, hi = -Infinity;
if (gain) for (const g of gain) if (g !== 1) { if (g < lo) lo = g; if (g > hi) hi = g; }
console.log(`gain range on changed edges: ${lo.toFixed(4)} .. ${hi.toFixed(4)}`);
console.log('per-rule edge counts:', stats.map(s => s.n ?? s.count ?? '?').join(','));

const mem = allocBrainMemory({ ...data, superclass: data.superclass }, d.size ?? data.size, d.sign ?? data.sign,
  { ...opts, variants: [[], rules] }, 2, null);
console.log(`graphs allocated: ${mem.graphs.length}  (arena gives fly k graphs[k % ${mem.graphs.length}])`);
const [g0, g1] = mem.graphs;
const w0 = new Float32Array(mem.memory.buffer, g0.weights ?? g0.w, 2000);
const w1 = new Float32Array(mem.memory.buffer, g1.weights ?? g1.w, 2000);
let diff = 0; for (let i = 0; i < 2000; i++) if (w0[i] !== w1[i]) diff++;
console.log(`first 2000 edge weights differing between graph 0 and graph 1: ${diff}`);
