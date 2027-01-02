// Pool a genome group's seed blocks into one 65-seed paired comparison.
// Usage: node scripts/evolve/pool_rescreen.mjs <group-number>
// Blocks are disjoint seed ranges, so per-seed C values concatenate directly
// and the paired statistics are computed once over the whole 65.
import fs from 'fs';
const g = process.argv[2];
const files = ['A', 'B', 'C'].map(b => `public/data/evolve/r25/g${g}_block${b}.json`);
const have = files.filter(f => fs.existsSync(f));
const seeds = [], per = {}, guards = {}, ratios = {};
for (const f of have) {
  const j = JSON.parse(fs.readFileSync(f));
  seeds.push(...j.seeds);
  for (const [k, r] of Object.entries(j.results)) {
    (per[k] ??= []).push(...r.perSeedC);
    for (const [gk, gv] of Object.entries(r.perSeedGuard ?? {})) ((guards[k] ??= {})[gk] ??= []).push(...gv);
    for (const [rk, rv] of Object.entries(r.perSeedRatio ?? {})) ((ratios[k] ??= {})[rk] ??= []).push(...rv);
  }
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const o = per.original, n = o.length;
console.log(`group ${g}: ${have.length} block(s), ${n} seeds (${seeds[0]}..${seeds[n - 1]})`);
console.log('label      C       gp      mr      paired d    sem      t     wins');
for (const k of Object.keys(per)) {
  const v = per[k];
  const gp = Object.values(guards[k]).reduce((a, b) => a * mean(b), 1);
  const mr = mean(Object.values(ratios[k]).map(mean));
  if (k === 'original') { console.log(`${k.padEnd(9)} ${mean(v).toFixed(4)}  ${gp.toFixed(4)}  ${mr.toFixed(4)}`); continue; }
  const d = v.map((x, i) => x - o[i]);
  const m = mean(d), sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), sem = sd / Math.sqrt(n);
  const wins = d.filter(x => x > 0).length;
  console.log(`${k.padEnd(9)} ${mean(v).toFixed(4)}  ${gp.toFixed(4)}  ${mr.toFixed(4)}  ${m.toFixed(4).padStart(8)} ${sem.toFixed(4)} ${(m / sem).toFixed(2).padStart(6)}  ${wins}/${n}`);
}
