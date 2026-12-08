// Stress benchmarks for the original and the evolved fly (docs/58-benchmarks.md). None is in the objective.
//   injury   random 5 / 10 / 20% of central-brain intrinsic neurons silenced (same cells in both brains)
//   sloppy   every synapse scaled by exp(sigma N(0,1)), sigma 0.25 / 0.5 (same draw in both brains)
//   faint    six-odour discrimination at 20 and 10 Hz receptor drive (objective: 40 Hz)
// The four-job score C of every stressed brain is taken against the *intact original* on the same seed,
// so 1 means "as good as the healthy original fly". Seeds 4000+, paired across brains.
//   node scripts/bench/stress.mjs [--seeds 8] [--workers 4] [--out public/data/bench/stress.json]
import fs from 'node:fs';
import { fork } from 'node:child_process';
import { capability } from '../evolve/capability.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const NS = +opt('--seeds', 8), NW = +opt('--workers', 4), OUT = opt('--out', 'public/data/bench/stress.json');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const BRAINS = { original: [], winner: JSON.parse(fs.readFileSync('public/data/evolve/v4_brainsmell.json')).best.rules };
const SEEDS = [...Array(NS)].map((_, k) => 4000 + k);
const CONDS = [{ name: 'intact' }, ...[0.05, 0.1, 0.2].map(f => ({ name: `injury ${f * 100}%`, lesion: f })), ...[0.25, 0.5].map(s => ({ name: `sloppy sigma ${s}`, jitter: s })),
  ...[40, 20, 10].map(h => ({ name: `odour ${h} Hz`, odourHz: h }))];
const jobs = [];
for (const c of CONDS) for (const b of Object.keys(BRAINS)) for (const seed of SEEDS)
  jobs.push({ cond: c.name, brain: b, seed, cfg: { ...BASE, seed, rewire: BRAINS[b] }, ...(c.lesion ? { lesion: { frac: c.lesion, seed } } : {}), ...(c.jitter ? { jitter: { sigma: c.jitter, seed } } : {}), ...(c.odourHz ? { odourHz: c.odourHz } : {}) });
const res = new Array(jobs.length); let next = 0, done = 0;
await new Promise((resolve, reject) => { const ws = [...Array(NW)].map(() => fork('scripts/bench/stress_worker.mjs'));
  const give = w => { if (next >= jobs.length) { w.kill(); return; } const id = next++;
    w.once('message', m => { if (m.error) return reject(new Error(m.error)); res[id] = m.out; process.stderr.write(`\r  ${++done}/${jobs.length}   `); if (done === jobs.length) resolve(); give(w); });
    w.send({ id, ...jobs[id] }); };
  ws.forEach(give); });
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sem = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1) / a.length); };
const get = (cond, brain) => jobs.map((j, k) => [j, res[k]]).filter(([j]) => j.cond === cond && j.brain === brain).sort((a, b) => a[0].seed - b[0].seed).map(x => x[1]);
const ref = get('intact', 'original'), summary = {};
for (const c of CONDS) { summary[c.name] = {};
  for (const b of Object.keys(BRAINS)) { const rs = get(c.name, b);
    if (c.odourHz) { summary[c.name][b] = { margin: { mean: mean(rs.map(r => r.odourMargin)), sem: sem(rs.map(r => r.odourMargin)) }, acc: mean(rs.map(r => r.odourAcc)), kcFrac: mean(rs.map(r => r.kcFrac)), perSeed: rs.map(r => r.odourMargin) }; continue; }
    const caps = rs.map((r, s) => capability(r, ref[s])), C = caps.map(x => x.C);
    summary[c.name][b] = { C: { mean: mean(C), sem: sem(C) }, perSeedC: C,
      ratio: Object.fromEntries(Object.keys(caps[0].ratio).map(t => [t, mean(caps.map(x => x.ratio[t]))])),
      guard: Object.fromEntries(Object.keys(caps[0].guard).map(t => [t, mean(caps.map(x => x.guard[t]))])),
      raw: { loomGF: mean(rs.map(r => r.loomGF)), baseDN: mean(rs.map(r => r.baseDN)), flyScore: mean(rs.map(r => r.flyScore)), kcFrac: mean(rs.map(r => r.kcFrac)) } }; }
  const line = Object.entries(summary[c.name]).map(([b, v]) => v.C ? `${b} C ${v.C.mean.toFixed(2)}±${v.C.sem.toFixed(2)}` : `${b} margin ${v.margin.mean.toFixed(3)}±${v.margin.sem.toFixed(3)} acc ${v.acc.toFixed(2)}`).join('   ');
  console.log('\n' + c.name.padEnd(18), line); }
fs.mkdirSync('public/data/bench', { recursive: true }); fs.writeFileSync(OUT, JSON.stringify({ seeds: SEEDS, summary }, null, 1));
