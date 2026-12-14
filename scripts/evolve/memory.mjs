// Does an evolved brain still learn? (docs/56-evolve.md, "outside the objective")
// One aversive odour-shock pairing on the mushroom body, read back the way doc 42 reads it, on the
// rewired brain against the original. Nothing here was in the capability objective.
//   node scripts/evolve/memory.mjs <name>=<file.json|original> [--seeds 6] [--comp y4] [--eta 0.7]
// For each brain and seed:
//   1. build the rewired brain; teach CS+ (vinegar) paired with the compartment's dopamine neurons
//      (src/mb/teach.js, the three-factor rule): the engram is a per-KC->MBON-edge multiplier
//   2. probe CS+, CS- (banana) and a novel odour (geosmin) on the naive and the trained brain, same seed
//   3. memory trace = drop in the taught compartment's MBON rate to CS+, minus the same to CS-
//      (odour-specific depression, Hz); behaviour = shift in DN approach/avoid preference to CS+,
//      minus the shift to CS-
// --pairs N: N CS+/US pairings, each taught on the brain carrying the engram so far (default 1)
// --odours a,b: CS+ and CS- odorants (default vinegar,banana, which share 4 of banana's 5 glomeruli)
// --swap: banana is CS+ and vinegar CS- (counterbalanced control; objective v8 always pairs vinegar)
import fs from 'node:fs';
import { D, makeBrain } from '../calib_eval.mjs';
import { ODORANTS } from '../../src/sim/senses.js';
import { buildMB } from '../../src/mb/edges.js';
import { Engram } from '../../src/mb/plastic.js';
import { teach } from '../../src/mb/teach.js';
import { probe, preference } from '../../src/mb/recall.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const SWAP = args.includes('--swap') && !!args.splice(args.indexOf('--swap'), 1);
const PAIRS = +opt('--pairs', 1);
const [OA, OB] = opt('--odours', 'vinegar,banana').split(',');
const NS = +opt('--seeds', 6), COMP = opt('--comp', 'y4'), ETA = +opt('--eta', 0.7), OUT = opt('--out', null);
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const brains = args.map(a => { const [name, f] = a.split('='); return { name, rules: f === 'original' ? [] : JSON.parse(fs.readFileSync(f)).best.rules }; });

const mb = buildMB({ ...D, superclass: D.sc });
const S = D.bodymap.sensors;
const ornFor = gls => S.filter(s => s.kind === 'odor' && gls.has(s.glomerulus)).flatMap(s => s.idx);
const named = n => ornFor(new Set(Object.keys(ODORANTS[n])));
const ODORS = SWAP ? { csp: named(OB), csm: named(OA), nov: named('geosmin') } : { csp: named(OA), csm: named(OB), nov: named('geosmin') };
const T = types => types.flatMap(t => D.byType(t));
const pools = {
  fwd: T(['DNg100', 'DNg97', 'DNp09', 'DNa05', 'DNa07', 'DNp26', 'DNg25', 'DNa01', 'DNa02']),
  bwd: T(['DNb01', 'DNb02', 'DNb03', 'DNb04', 'DNb05', 'DNb06', 'DNb07', 'DNb08', 'DNb09', 'DNbe001', 'DNbe002', 'DNbe003', 'DNbe004', 'DNbe005', 'DNbe006', 'DNbe007']),
};
const STIM = { settleMs: 400, stimMs: 800, rate: 100 };
const compMbon = [...new Set([...mb.compEdges.get(mb.cIx.get(COMP))].map(k => mb.edges.post[k]))];   // MBON positions in the taught compartment
const corr = (a, b) => { const n = a.length; let ma = 0, mb2 = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb2 += b[i]; } ma /= n; mb2 /= n; let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { const u = a[i] - ma, v = b[i] - mb2; x += u * v; y += u * u; z += v * v; } return y > 0 && z > 0 ? x / Math.sqrt(y * z) : 0; };
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sem = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1) / a.length); };

const out = {};
for (const b of brains) {
  const rows = [];
  for (let s = 0; s < NS; s++) {
    const seed = 3000 + s, cfg = { ...BASE, seed, rewire: b.rules };
    let taught = teach(makeBrain(cfg), mb, { csOrns: ODORS.csp, comp: COMP, eta: ETA, seed });
    for (let q = 1; q < PAIRS; q++) {   // later pairings run on the brain that already carries the engram
      const g = new Engram(mb, taught.m).edgeGain(D.E);
      taught = teach(makeBrain({ ...cfg, seed: seed + 100 * q, extraGain: g, extraGainId: `${b.name}:${seed}:p${q}:${COMP}:${SWAP}:${OA}:${OB}` }), mb, { csOrns: ODORS.csp, comp: COMP, eta: ETA, seed: seed + 100 * q, m0: taught.m });
    }
    const xg = new Engram(mb, taught.m).edgeGain(D.E);
    const probeAll = net => Object.fromEntries(Object.entries(ODORS).map(([k, ix]) => { const p = probe(net, mb, pools, ix, STIM); return [k, { pref: preference(p), comp: mean(compMbon.map(j => p.mbonHz[j])), kc: mean([...p.kcHz]), kcv: p.kcHz }]; }));
    const N = probeAll(makeBrain(cfg));
    const Tr = probeAll(makeBrain({ ...cfg, extraGain: xg, extraGainId: `${b.name}:${seed}:${PAIRS}:${COMP}:${SWAP}:${OA}:${OB}` }));
    const r = {
      seed, changed: taught.changed,
      trace: (N.csp.comp - Tr.csp.comp) - (N.csm.comp - Tr.csm.comp),          // CS+-specific MBON depression, Hz
      behav: (Tr.csp.pref - N.csp.pref) - (Tr.csm.pref - N.csm.pref),          // CS+-specific preference shift
      novel: Tr.nov.pref - N.nov.pref,
      naiveComp: N.csp.comp, kcHz: N.csp.kc, swap: SWAP, pairs: PAIRS, compName: COMP, odours: [OA, OB], kcCorr: corr(N.csp.kcv, N.csm.kcv),
      rel: (N.csp.comp - Tr.csp.comp) / Math.max(1, N.csp.comp) - (N.csm.comp - Tr.csm.comp) / Math.max(1, N.csm.comp),   // relative, CS+ minus CS-
      comp: { cspNaive: N.csp.comp, cspTrained: Tr.csp.comp, csmNaive: N.csm.comp, csmTrained: Tr.csm.comp },
    };
    rows.push(r);
    console.log(b.name.padEnd(12), 'seed', seed, 'trace', r.trace.toFixed(2), 'Hz  behav', r.behav.toFixed(3), ' novel', r.novel.toFixed(3), ' compMBON naive', r.naiveComp.toFixed(1), 'Hz  KC', r.kcHz.toFixed(2), 'Hz  edges', r.changed);
  }
  const f = k => ({ mean: mean(rows.map(r => r[k])), sem: sem(rows.map(r => r[k])) });
  out[b.name] = { trace: f('trace'), behav: f('behav'), novel: f('novel'), naiveComp: f('naiveComp'), kcHz: f('kcHz'), sameSignBehav: rows.filter(r => r.behav < 0).length, rows };
  const o = out[b.name];
  console.log(`== ${b.name}: trace ${o.trace.mean.toFixed(2)} ± ${o.trace.sem.toFixed(2)} Hz, behaviour ${o.behav.mean.toFixed(3)} ± ${o.behav.sem.toFixed(3)} (avoid-ward on ${o.sameSignBehav}/${rows.length}), novel ${o.novel.mean.toFixed(3)}`);
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ comp: COMP, eta: ETA, seeds: NS, results: out }, null, 1));
