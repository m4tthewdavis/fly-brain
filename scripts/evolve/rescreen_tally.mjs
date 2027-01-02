// Running tally of the 65-seed re-screen: every genome with all three blocks in.
import fs from 'fs';
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const rows = [];
for (let g = 1; g <= 8; g++) {
  const fs_ = ['A', 'B', 'C'].map(b => `public/data/evolve/r25/g${g}_block${b}.json`);
  if (!fs_.every(f => fs.existsSync(f))) continue;
  const per = {}, guards = {}, ratios = {};
  for (const f of fs_) {
    const j = JSON.parse(fs.readFileSync(f));
    for (const [k, r] of Object.entries(j.results)) {
      (per[k] ??= []).push(...r.perSeedC);
      for (const [gk, gv] of Object.entries(r.perSeedGuard)) ((guards[k] ??= {})[gk] ??= []).push(...gv);
      for (const [rk, rv] of Object.entries(r.perSeedRatio)) ((ratios[k] ??= {})[rk] ??= []).push(...rv);
    }
  }
  const o = per.original, n = o.length;
  for (const k of Object.keys(per)) {
    if (k === 'original') continue;
    const v = per[k], d = v.map((x, i) => x - o[i]), m = mean(d);
    const sem = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) / Math.sqrt(n);
    rows.push({ k, g, C: mean(v), gp: Object.values(guards[k]).reduce((a, b) => a * mean(b), 1),
      mr: mean(Object.values(ratios[k]).map(mean)), d: m, t: m / sem, wins: d.filter(x => x > 0).length, n,
      origMr: mean(Object.values(ratios.original).map(mean)) });
  }
}
rows.sort((a, b) => b.d - a.d);
console.log(`65-seed re-screen: ${rows.length} of 40 genomes complete\n`);
console.log('label  grp     C       gp      mr      paired d     t      wins   ratio gain');
for (const r of rows) console.log(
  `${r.k.padEnd(5)}  ${r.g}    ${r.C.toFixed(4)}  ${r.gp.toFixed(4)}  ${r.mr.toFixed(4)}  ${r.d.toFixed(4).padStart(8)} ${r.t.toFixed(2).padStart(7)}  ${(r.wins + '/' + r.n).padStart(6)}   ${(r.mr > r.origMr ? '+' : '') + (r.mr - r.origMr).toFixed(4)}`);
const surv = rows.filter(r => r.d > 0.05 && r.t > 2);
console.log(`\nsurvivors (d > +0.05 and t > 2): ${surv.length}`);
console.log(`beat the original at all (d > 0): ${rows.filter(r => r.d > 0).length}`);
console.log(`ratio gain but net loss:          ${rows.filter(r => r.mr > r.origMr && r.d < 0).length}`);
console.log(`median wins per genome:           ${rows.length ? rows.map(r => r.wins).sort((a, b) => a - b)[rows.length >> 1] : '-'}/65`);
