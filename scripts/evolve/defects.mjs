// Defect screen (docs/56-evolve.md): knock out one cell type at a time -- every outgoing synapse of
// every neuron of that type silenced, through the existing `typeGain` mechanism -- and keep the knock-
// outs that make the fly more capable on scripts/evolve/capability.mjs. A type whose removal helps is a
// candidate "defect": in this model, wiring the job would be better without.
//
// Candidates: the cell types with the most synapses onto the circuits the capability score reads out
// (Kenyon cells, PNs, the loom detectors, the giant fibre and takeoff DNs, the taste relay and MN9),
// excluding the sensory neurons the tasks drive and the readouts themselves.
//   node scripts/evolve/defects.mjs [--n 160] [--confirm 15] [--workers 4] [--out evolve_defects.json]
// Stage 1 screens every candidate on two fixed seeds, paired against the original on the same seeds.
// Stage 2 re-scores the best `confirm` on 12 held-out seeds. Stage 3 stacks the confirmed helpers
// greedily, best first, keeping each only if the stack still improves on held-out seeds.
import fs from 'node:fs';
import { fork } from 'node:child_process';
import { loadAll } from '../lib_node.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const NC = +opt('--n', 160), NCONF = +opt('--confirm', 15), NW = +opt('--workers', 4), OUT = opt('--out', 'public/data/evolve/defects.json');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const { capability } = await import('./capability.mjs');
const D = loadAll(), T = D.meta.types, C = D.meta.classes, SCN = D.meta.superclasses;
const READ = new Set(), readTypes = /^(MN9|DNp01|DNp02|DNp04|DNp11|GNG232|DNge080|GNG120|LPLC2|LC4|APL)$/;
for (let i = 0; i < D.N; i++) if (readTypes.test(T[i]) || C[D.cls[i]] === 'Kenyon_Cell' || C[D.cls[i]] === 'ALPN') READ.add(i);
const syn = {};
for (let p = 0; p < D.N; p++) { const t = T[p]; if (!t || READ.has(p) || /sensory/.test(SCN[D.sc[p]])) continue;
  for (let k = D.indptr[p]; k < D.indptr[p + 1]; k++) if (D.weights[k] >= BASE.minSyn && READ.has(D.indices[k])) syn[t] = (syn[t] ?? 0) + D.weights[k]; }
const cands = Object.entries(syn).sort((a, b) => b[1] - a[1]).slice(0, NC).map(([t, s]) => ({ type: t, synapses: s }));
const ws = [...Array(NW)].map(() => fork('scripts/evolve/capability.mjs', ['--worker']));
const run = cfgs => new Promise((res, rej) => { const out = new Array(cfgs.length); let next = 0, done = 0;
  const give = w => { if (next >= cfgs.length) return; const id = next++; w.once('message', m => { if (m.error) return rej(new Error(m.error)); out[id] = m.out; process.stderr.write(`\r  ${++done}/${cfgs.length}   `); if (done === cfgs.length) res(out); else give(w); }); w.send({ id, cfg: cfgs[id] }); };
  ws.forEach(give); });
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sem = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1) / a.length); };
const ko = types => ({ ...BASE, typeGain: Object.fromEntries(types.map(t => [t, 0])) });
// paired evaluation: each config against the original on the same seeds; dC per seed
async function paired(configs, seeds) {
  const rs = await run([{ ...BASE }, ...configs].flatMap(c => seeds.map(seed => ({ ...c, seed }))));
  const orig = rs.slice(0, seeds.length);
  return configs.map((_, k) => { const mine = rs.slice((k + 1) * seeds.length, (k + 2) * seeds.length);
    const caps = mine.map((r, s) => capability(r, orig[s])), d = caps.map(c => c.C - 1);
    return { dC: mean(d), sem: sem(d), ratio: Object.fromEntries(Object.keys(caps[0].ratio).map(t => [t, mean(caps.map(c => c.ratio[t]))])), guard: Object.fromEntries(Object.keys(caps[0].guard).map(t => [t, mean(caps.map(c => c.guard[t]))])), flyScore: mean(mine.map(r => r.flyScore)) }; });
}
console.log(`stage 1: ${cands.length} single-type knockouts, 2 seeds each`);
const s1 = await paired(cands.map(c => ko([c.type])), [3000, 3001]);
cands.forEach((c, k) => Object.assign(c, { screen: s1[k] }));
const ranked = cands.slice().sort((a, b) => b.screen.dC - a.screen.dC);
console.log('\ntop of screen:', ranked.slice(0, 20).map(c => `${c.type} ${c.screen.dC >= 0 ? '+' : ''}${c.screen.dC.toFixed(3)}`).join(', '));
fs.writeFileSync(OUT, JSON.stringify({ candidates: cands }, null, 1));
const top = ranked.slice(0, NCONF).filter(c => c.screen.dC > 0);
const HELD = [...Array(12)].map((_, s) => 2000 + s);
console.log(`\nstage 2: ${top.length} confirmations on 12 held-out seeds`);
const s2 = await paired(top.map(c => ko([c.type])), HELD);
top.forEach((c, k) => Object.assign(c, { heldOut: s2[k] }));
const confirmed = top.filter(c => c.heldOut.dC > 2 * c.heldOut.sem).sort((a, b) => b.heldOut.dC - a.heldOut.dC);
console.log('\nconfirmed:', confirmed.map(c => `${c.type} +${c.heldOut.dC.toFixed(3)}±${c.heldOut.sem.toFixed(3)}`).join(', ') || 'none');
console.log('\nstage 3: greedy stack');
let stack = [], stackScore = { dC: 0 };
for (const c of confirmed) { const [r] = await paired([ko([...stack, c.type])], HELD);
  console.log(`\n  +${c.type}: stack dC ${r.dC.toFixed(3)}±${r.sem.toFixed(3)} (was ${stackScore.dC.toFixed(3)})`);
  if (r.dC > stackScore.dC) { stack.push(c.type); stackScore = r; } }
ws.forEach(w => w.kill());
fs.writeFileSync(OUT, JSON.stringify({ candidates: cands, confirmed: confirmed.map(c => c.type), stack, stackScore, typeGain: ko(stack).typeGain }, null, 1));
console.log('\nfinal knockout stack:', stack.join(', ') || 'none', JSON.stringify(stackScore));
