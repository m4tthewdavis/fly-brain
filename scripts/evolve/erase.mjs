// Memory erasure (docs/56-evolve-log.md, "claude/memory-erase" pre-registration).
// Trains two odours into one engram, then resets or silences only the KC->MBON edges whose
// presynaptic Kenyon cell belongs to odour A's contrast set, and asks whether A's memory is gone
// while B's survives.
//
//   node scripts/evolve/erase.mjs [--seed0 3000] [--seeds 2] [--a vinegar] [--b pheromone]
//                                 [--floor 20] [--margin 20] [--comp y4] [--eta 0.7] [--out f.json]
//
// A-set  = { KC : hz_A >= floor and hz_A - hz_B >= margin }  -- disjoint from B-set by construction.
// Conditions per seed: naive, intact (A then B taught), sham (erase machinery, empty set),
//   eraseA_reset (m=1 on A's edges), eraseA_silence (m=0), eraseB_reset (mirror), random_reset
//   (a random KC set of |A-set|, erased with the same code path).
// Readout: the taught compartment's mean MBON rate to each odour. The learned trace for odour X is
//   naive(X) - intact(X); retention under condition c is (naive(X) - c(X)) / (naive(X) - intact(X)).
import fs from 'node:fs';
import { D, makeBrain } from '../calib_eval.mjs';
import { ODORANTS } from '../../src/sim/senses.js';
import { buildMB } from '../../src/mb/edges.js';
import { Engram } from '../../src/mb/plastic.js';
import { teach } from '../../src/mb/teach.js';
import { probe } from '../../src/mb/recall.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SEED0 = +opt('--seed0', 3000), NS = +opt('--seeds', 2);
const A = opt('--a', 'vinegar'), B = opt('--b', 'pheromone');
const FLOOR = +opt('--floor', 20), MARGIN = +opt('--margin', 20);
const COMP = opt('--comp', 'y4'), ETA = +opt('--eta', 0.7);
const OUT = opt('--out', `public/data/evolve/memerase/erase_${A}_${B}_${SEED0}-${SEED0 + NS - 1}.json`);

const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const mb = buildMB({ ...D, superclass: D.sc });
const S = D.bodymap.sensors;
const named = n => { const gl = new Set(Object.keys(ODORANTS[n])); return S.filter(s => s.kind === 'odor' && gl.has(s.glomerulus)).flatMap(s => s.idx); };
const ORN = { A: named(A), B: named(B) };
const STIM = { settleMs: 400, stimMs: 800, rate: 100 };
const POOLS = { fwd: [], bwd: [] };
const { pre } = mb.edges;
const compMbon = [...new Set([...mb.compEdges.get(mb.cIx.get(COMP))].map(k => mb.edges.post[k]))];
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const mulberry32 = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Reset (v=1) or silence (v=0) every KC->MBON edge whose presynaptic cell is in `set`. */
const eraseSet = (m, set, v) => { const out = Float32Array.from(m); let n = 0; for (let k = 0; k < out.length; k++) if (set.has(pre[k]) && out[k] !== v) { out[k] = v; n++; } return { m: out, edges: n }; };

const rows = [];
for (let s = 0; s < NS; s++) {
  const seed = SEED0 + s, cfg = { ...BASE, seed, rewire: [] };
  const t0 = Date.now();

  // 1. naive probes, and the contrast sets they define
  const naive = {}; const hz = {};
  for (const o of ['A', 'B']) { const p = probe(makeBrain(cfg), mb, POOLS, ORN[o], STIM); naive[o] = mean(compMbon.map(j => p.mbonHz[j])); hz[o] = p.kcHz; }
  const setA = new Set(), setB = new Set();
  for (let i = 0; i < hz.A.length; i++) {
    if (hz.A[i] >= FLOOR && hz.A[i] - hz.B[i] >= MARGIN) setA.add(i);
    if (hz.B[i] >= FLOOR && hz.B[i] - hz.A[i] >= MARGIN) setB.add(i);
  }
  // matched random set: |setA| Kenyon cells drawn uniformly, same erase code path
  const rnd = mulberry32(seed >>> 0), all = [...mb.kc.keys()];
  for (let i = all.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]]; }
  const setR = new Set(all.slice(0, setA.size));
  // threshold-defined set: every cell responding to A, overlap with B included. Shows the ceiling.
  const setAall = new Set(); for (let i = 0; i < hz.A.length; i++) if (hz.A[i] >= FLOOR) setAall.add(i);

  // 2. train A, then B on top of it (counterbalanced by --order on a second run)
  const tA = teach(makeBrain(cfg), mb, { csOrns: ORN.A, comp: COMP, eta: ETA, seed });
  const gA = new Engram(mb, tA.m).edgeGain(D.E);
  const tB = teach(makeBrain({ ...cfg, seed: seed + 100, extraGain: gA, extraGainId: `me:${seed}:A:${COMP}` }), mb,
    { csOrns: ORN.B, comp: COMP, eta: ETA, seed: seed + 100, m0: tA.m });
  const mAB = tB.m;

  // 3. conditions
  const conds = {
    intact: { m: mAB, edges: 0 },
    sham: eraseSet(mAB, new Set(), 1),
    eraseA_reset: eraseSet(mAB, setA, 1),
    eraseA_silence: eraseSet(mAB, setA, 0),
    eraseB_reset: eraseSet(mAB, setB, 1),
    random_reset: eraseSet(mAB, setR, 1),
    eraseAall_reset: eraseSet(mAB, setAall, 1),
  };
  // Where A's engram lives: of the edges the teaching rule actually changed for A, how many have a
  // presynaptic cell inside A's contrast set, and how many inside the full threshold-defined set?
  let engA = 0, engInContrast = 0, engInAall = 0;
  for (let k = 0; k < tA.m.length; k++) if (tA.m[k] !== 1) { engA++; if (setA.has(pre[k])) engInContrast++; if (setAall.has(pre[k])) engInAall++; }

  const out = { seed, a: A, b: B, floor: FLOOR, margin: MARGIN, comp: COMP, eta: ETA,
    kcA: setA.size, kcB: setB.size, kcR: setR.size, nKC: mb.kc.length, nEdge: mb.edges.csr.length,
    changedA: tA.changed, changedB: tB.changed, kcAall: setAall.size,
    engramA: { edges: engA, inContrastSet: engInContrast, inThresholdSet: engInAall },
    naive, cond: {} };
  for (const [name, c] of Object.entries(conds)) {
    const xg = new Engram(mb, c.m).edgeGain(D.E);
    const r = {};
    for (const o of ['A', 'B']) {
      const p = probe(makeBrain({ ...cfg, extraGain: xg, extraGainId: `me:${seed}:${name}:${COMP}:${A}:${B}` }), mb, POOLS, ORN[o], STIM);
      r[o] = mean(compMbon.map(j => p.mbonHz[j]));
    }
    r.erasedEdges = c.edges;
    out.cond[name] = r;
  }
  // 4. traces and retention, relative to intact
  const trace = o => out.naive[o] - out.cond.intact[o];
  out.trace = { A: trace('A'), B: trace('B') };
  out.retain = {};
  for (const name of Object.keys(conds)) out.retain[name] = {
    A: trace('A') !== 0 ? (out.naive.A - out.cond[name].A) / trace('A') : NaN,
    B: trace('B') !== 0 ? (out.naive.B - out.cond[name].B) / trace('B') : NaN,
  };
  out.secs = Math.round((Date.now() - t0) / 1000);
  rows.push(out);
  console.log(`seed ${seed}  A-set ${out.kcA} KCs  B-set ${out.kcB}  trace A ${out.trace.A.toFixed(2)} Hz B ${out.trace.B.toFixed(2)} Hz  ` +
    `| retain after eraseA_reset: A ${(100 * out.retain.eraseA_reset.A).toFixed(0)}% B ${(100 * out.retain.eraseA_reset.B).toFixed(0)}%  ` +
    `silence: A ${(100 * out.retain.eraseA_silence.A).toFixed(0)}% B ${(100 * out.retain.eraseA_silence.B).toFixed(0)}%  ` +
    `random: A ${(100 * out.retain.random_reset.A).toFixed(0)}%  all-A: A ${(100 * out.retain.eraseAall_reset.A).toFixed(0)}% B ${(100 * out.retain.eraseAall_reset.B).toFixed(0)}%  ` +
    `| engram A ${engA} edges, ${(100 * engInContrast / Math.max(1, engA)).toFixed(0)}% in contrast set, ${(100 * engInAall / Math.max(1, engA)).toFixed(0)}% in threshold set  (${out.secs}s)`);
  fs.writeFileSync(OUT, JSON.stringify({ a: A, b: B, floor: FLOOR, margin: MARGIN, comp: COMP, eta: ETA, rows }, null, 1));
}
console.log('wrote', OUT);
