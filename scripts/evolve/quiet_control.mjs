// Quietness-matched control for an evolved olfactory winner (follow-up to evolve.mjs; changes no shared code).
// Question: is the winner better than the original only because it is quieter? Build one-knob "just quieter"
// brains -- (A) every inhibitory olfactory pathway scaled up by one common gain, (B) every excitatory olfactory
// pathway scaled down by one common gain -- tune the knob until resting whole-brain activity (baseActive) matches
// the winner's, then score them on the same held-out seeds as the winner. If the winner still beats them, the
// extra is wiring; if not, it is quietness.
//
//   node scripts/evolve/quiet_control.mjs sweep [--workers 4]           tune knobs on seeds 3000-3003
//   node scripts/evolve/quiet_control.mjs held --A k --B k [--workers 4] held-out scoring on seeds 2000-2011
import fs from 'node:fs';
import { fork } from 'node:child_process';
import { GENOMES, toRules } from './genomes.mjs';
import { capability } from './capability.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const MODE = args[0], NW = +opt('--workers', 4);
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const W = JSON.parse(fs.readFileSync('public/data/evolve/olfactory.json'));
const genes = GENOMES.olfactory;
const INH = ['iLN->PN', 'iLN->LN', 'inh PN->KC', 'APL->KC'];
// excitation onto inhibitory cells (eLN->iLN, PN->LN, KC->APL) is left alone: turning it down would un-quiet the circuit
const EXC = ['ORN->sister PN', 'ORN->other PN', 'eLN->PN', 'PN->PN', 'exc PN->KC', 'KC->KC'];
// family A: log2 gain a on every inhibitory gene; family B: log2 gain b on every excitatory gene
const famA = a => toRules(genes, genes.map(([n]) => INH.includes(n) ? a : 0));
const famB = b => toRules(genes, genes.map(([n]) => EXC.includes(n) ? b : 0));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sem = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1) / a.length); };
const pool = () => { const ws = [...Array(NW)].map(() => fork('scripts/evolve/capability.mjs', ['--worker']));
  const run = cfgs => new Promise((res, rej) => { const out = new Array(cfgs.length); let next = 0, done = 0;
    const give = w => { if (next >= cfgs.length) return; const id = next++; w.once('message', m => { if (m.error) return rej(new Error(m.error)); out[id] = m.out; process.stderr.write(`\r  ${++done}/${cfgs.length}   `); if (done === cfgs.length) res(out); else give(w); }); w.send({ id, cfg: cfgs[id] }); };
    ws.forEach(give); });
  return { run, close: () => ws.forEach(w => w.kill()) }; };
const show = r => `base ${mean(r.map(x => x.baseActive)).toFixed(0)}  kcHz ${mean(r.map(x => x.kcHz)).toFixed(2)}  pnHz ${mean(r.map(x => x.pnHz)).toFixed(1)}  fly ${mean(r.map(x => x.flyScore)).toFixed(3)}`;

if (MODE === 'sweep') {
  const seeds = [3000, 3001, 3002, 3003];
  const entries = [['original', []], ['winner', W.best.rules],
    ...[0.5, 1, 1.5, 2].map(a => [`A inh x${(2 ** a).toFixed(2)}`, famA(a)]),
    ...[-0.25, -0.5, -0.75, -1].map(b => [`B exc x${(2 ** b).toFixed(2)}`, famB(b)])];
  const p = pool(); const rs = await p.run(entries.flatMap(([, rules]) => seeds.map(seed => ({ ...BASE, seed, rewire: rules })))); p.close();
  const out = {};
  entries.forEach(([label], k) => { const r = rs.slice(k * seeds.length, (k + 1) * seeds.length); out[label] = r;
    const C = r.map(x => capability(x).C); console.log('\n' + label.padEnd(16), show(r), ` C(vs ref) ${mean(C).toFixed(3)}`); });
  fs.writeFileSync('public/data/evolve/quiet_sweep.json', JSON.stringify({ seeds, results: Object.fromEntries(Object.entries(out).map(([k, r]) => [k, r.map(({ flyTerms, ...x }) => x)])) }, null, 1));
  process.exit(0);
}

if (MODE === 'held') {
  const a = Math.log2(+opt('--A', 1)), b = Math.log2(+opt('--B', 1)), seeds = [...Array(12)].map((_, s) => 2000 + s);
  const entries = [['original', []], ['olfactory winner', W.best.rules], [`A: inhibition x${(2 ** a).toFixed(3)}`, famA(a)], [`B: excitation x${(2 ** b).toFixed(3)}`, famB(b)]];
  const p = pool(); const rs = await p.run(entries.flatMap(([, rules]) => seeds.map(seed => ({ ...BASE, seed, rewire: rules })))); p.close();
  const per = entries.map((_, k) => rs.slice(k * 12, (k + 1) * 12)), orig = per[0], res = {};
  const winC = per[1].map((r, s) => capability(r, orig[s]).C);
  entries.forEach(([label, rules], k) => { const caps = per[k].map((r, s) => capability(r, orig[s])), C = caps.map(c => c.C), d = winC.map((w, s) => w - C[s]);
    res[label] = { C: { mean: mean(C), sem: sem(C) }, winnerMinus: { mean: mean(d), sem: sem(d) },
      ratio: Object.fromEntries(Object.keys(caps[0].ratio).map(t => [t, { mean: mean(caps.map(c => c.ratio[t])), sem: sem(caps.map(c => c.ratio[t])) }])),
      guard: Object.fromEntries(Object.keys(caps[0].guard).map(t => [t, mean(caps.map(c => c.guard[t]))])),
      raw: Object.fromEntries(Object.keys(per[k][0]).filter(n => typeof per[k][0][n] === 'number').map(n => [n, mean(per[k].map(r => r[n]))])), perSeedC: C, rules };
    const v = res[label]; console.log('\n' + label.padEnd(26), `C ${v.C.mean.toFixed(3)}±${v.C.sem.toFixed(3)}`, Object.entries(v.ratio).map(([t, x]) => `${t} ${x.mean.toFixed(2)}±${x.sem.toFixed(2)}`).join(' '),
      ` ${show(per[k])}  winner-minus ${v.winnerMinus.mean.toFixed(3)}±${v.winnerMinus.sem.toFixed(3)}`); });
  fs.writeFileSync('public/data/evolve/quiet_control.json', JSON.stringify({ seeds, A: 2 ** a, B: 2 ** b, matchedOn: 'baseActive (resting whole-brain spikes), tuned on seeds 3000-3003', results: res }, null, 1));
  process.exit(0);
}
console.error('usage: quiet_control.mjs sweep | held --A k --B k');
