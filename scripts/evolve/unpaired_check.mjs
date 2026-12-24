// Round 16 diagnostic. The search scores a candidate with capability(r) -- ratios against the fixed
// 12-seed constants in reference.json -- while --rescore scores it with capability(r, orig[s]), ratios
// against the original re-run on that same seed. Those are different objectives, and every power
// calculation this project has made was done on the paired one. This measures the unpaired objective
// the search actually selects on, for the original brain, on seeds the paired numbers already cover.
import fs from 'node:fs';
import { fork } from 'node:child_process';
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const NW = 4, N = +(process.argv[2] || 20), S0 = 4000;
const ws = [...Array(NW)].map(() => fork('scripts/evolve/capability.mjs', ['--worker']));
const run = cfgs => new Promise((res, rej) => { const out = new Array(cfgs.length); let next = 0, done = 0;
  const give = w => { if (next >= cfgs.length) return; const id = next++;
    w.once('message', m => { if (m.error) return rej(new Error(m.error)); out[id] = m.out;
      if (++done === cfgs.length) res(out); give(w); });
    w.send({ id, cfg: cfgs[id] }); };
  ws.forEach(give); });
const rs = await run([...Array(N)].map((_, s) => ({ ...BASE, seed: S0 + s })));
ws.forEach(w => w.kill());
const { capability } = await import('./capability.mjs');
const unp = rs.map(r => capability(r));
fs.writeFileSync('public/data/evolve/r16/unpaired.json', JSON.stringify({
  note: 'original brain, unpaired capability(r) as the SEARCH scores it, seeds 4000+',
  seeds: [...Array(N)].map((_, s) => S0 + s), C: unp.map(c => c.C),
  ratio: Object.fromEntries(Object.keys(unp[0].ratio).map(t => [t, unp.map(c => c.ratio[t])])),
  guard: Object.fromEntries(Object.keys(unp[0].guard).map(t => [t, unp.map(c => c.guard[t])])) }, null, 1));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
const C = unp.map(c => c.C);
console.log(`\nUNPAIRED (what the search selects on), original, ${N} seeds from ${S0}`);
console.log('  mean', mean(C).toFixed(4), ' sd', sd(C).toFixed(4), ' zeros', C.filter(x => x === 0).length + '/' + N);
console.log('  per-seed', C.map(x => x.toFixed(3)).join(' '));
