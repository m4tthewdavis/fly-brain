// Correctness tests for src/augment.js, independent of any biology.
//   node scripts/evolve/aug_check.mjs
// Checks that appending cells and synapses leaves the existing graph exactly as it was, that the
// rebuilt CSR is well formed, and that the zero-addition case is the identity.
import { loadAll } from '../lib_node.mjs';
import { augment, ntCode } from '../../src/augment.js';

const D = loadAll();
let fail = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!cond) fail++; };

// ---- 1. zero addition is the identity, not a lookalike
{
  const Z = augment(D, { neurons: [], edges: [] });
  ok('zero addition returns the same arrays', Z.indptr === D.indptr && Z.indices === D.indices && Z.weights === D.weights && Z.nt === D.nt);
  ok('zero addition keeps N and E', Z.N === D.N && Z.E === D.E, `N ${Z.N} E ${Z.E}`);
}

// ---- 2. a real addition: 2 new cells, edges in both directions and between them
const ACH = ntCode(D.meta, 'acetylcholine');
const hubs = [D.byType('DNa01')[0], D.byType('DNa02')[0], D.byType('DNp09')[0]].filter(x => x !== undefined);
const busiest = (() => { let best = 0, bn = 0; for (let j = 0; j < D.N; j++) { const n = D.indptr[j + 1] - D.indptr[j]; if (n > bn) { bn = n; best = j; } } return best; })();
const A = augment(D, {
  neurons: [{ type: 'TEST-cellL', nt: 'acetylcholine', side: 1, soma: [1, 2, 3] }, { type: 'TEST-cellR', nt: ACH, side: 2 }],
  edges: [
    [busiest, D.N, 12],          // existing -> new, inserted mid-row in the densest row in the graph
    [0, D.N, 7],                 // existing -> new, row 0
    [D.N, hubs[0], 20],          // new -> existing
    [D.N, hubs[1], 20],
    [D.N + 1, hubs[2], 20],
    [D.N, D.N + 1, 5],           // new -> new
  ],
});
ok('N and E grew by exactly what was added', A.N === D.N + 2 && A.E === D.E + 6, `N ${A.N} E ${A.E}`);
ok('indptr is the right length and ends at E', A.indptr.length === A.N + 1 && A.indptr[A.N] === A.E);
ok('new cells carry their type and nt', A.meta.types[D.N] === 'TEST-cellL' && A.nt[D.N] === ACH && A.nt[D.N + 1] === ACH);
ok('new cell soma was stored', A.soma[D.N * 3] === 1 && A.soma[D.N * 3 + 1] === 2 && A.soma[D.N * 3 + 2] === 3);
ok('byType finds a new cell', A.byType('TEST-cellL').length === 1 && A.byType('TEST-cellL')[0] === D.N);
ok('existing types are untouched', A.byType('DNa01').length === D.byType('DNa01').length);

// every pre-existing edge must still be present, with the same weight, under the same presynaptic neuron
{
  let bad = 0, checked = 0;
  for (let j = 0; j < D.N; j++) {
    const old = new Map(); for (let q = D.indptr[j]; q < D.indptr[j + 1]; q++) old.set(D.indices[q], D.weights[q]);
    const now = new Map(); for (let q = A.indptr[j]; q < A.indptr[j + 1]; q++) now.set(A.indices[q], A.weights[q]);
    for (const [t, w] of old) { checked++; if (now.get(t) !== w) { bad++; if (bad < 4) console.log(`   row ${j}: edge ->${t} was ${w}, now ${now.get(t)}`); } }
  }
  ok('every pre-existing edge survives with its weight', bad === 0, `${checked.toLocaleString()} edges checked, ${bad} wrong`);
}
// rows must stay sorted by target, which the merge is responsible for
{
  let unsorted = 0;
  for (let j = 0; j < A.N; j++) for (let q = A.indptr[j] + 1; q < A.indptr[j + 1]; q++) if (A.indices[q] < A.indices[q - 1]) unsorted++;
  ok('every CSR row stays sorted by target', unsorted === 0, `${unsorted} inversions`);
}
// the new edges are all there
{
  const has = (p, q, w) => { for (let i = A.indptr[p]; i < A.indptr[p + 1]; i++) if (A.indices[i] === q) return A.weights[i] === w; return false; };
  ok('new edges are present with their weights', has(busiest, D.N, 12) && has(0, D.N, 7) && has(D.N, hubs[0], 20) && has(D.N, D.N + 1, 5) && has(D.N + 1, hubs[2], 20));
}
// degrees
ok('degrees updated for the touched cells',
  A.indeg[D.N] === D.indeg[D.N - 1] * 0 + 2 && A.outdeg[D.N] === 3 && A.outdeg[D.N + 1] === 1 && A.outdeg[busiest] === D.outdeg[busiest] + 1,
  `indeg[new0] ${A.indeg[D.N]} outdeg[new0] ${A.outdeg[D.N]} outdeg[new1] ${A.outdeg[D.N + 1]}`);
ok('input data was not mutated', D.N === 165122 && D.E === 10511038 && D.indptr.length === 165123 && D.meta.types.length === 165122);

// ---- 3. the spec is validated rather than trusted
const rejects = (name, spec) => { let threw = false; try { augment(D, spec); } catch { threw = true; } ok(`rejects ${name}`, threw); };
rejects('an out-of-range endpoint', { neurons: [], edges: [[D.N + 99, 0, 1]] });
rejects('a duplicate ordered pair', { neurons: [{ type: 'T', nt: 'gaba' }], edges: [[0, D.N, 1], [0, D.N, 2]] });
rejects('a weight above Uint16', { neurons: [], edges: [[0, 1, 70000]] });
rejects('a neuron with no type', { neurons: [{ nt: 'gaba' }], edges: [] });
rejects('an unknown neurotransmitter', { neurons: [{ type: 'T', nt: 'unobtainium' }], edges: [] });

console.log(fail ? `\n${fail} CHECK(S) FAILED` : '\nall checks passed');
process.exit(fail ? 1 : 0);
