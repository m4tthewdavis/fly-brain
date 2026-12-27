// Round 19 analysis. Reads one or more paired --rescore outputs, recomputes per-seed mean(ratios),
// guard product and C for every entry, and reports the pre-registered H-series: survival count, the
// survivors-only correlation between capability and the guard product, and how much of C's variance
// each explains. Survivor = no guard at exactly zero on any seed.
//
//   node scripts/evolve/corr_report.mjs public/data/evolve/r19/batch*.json
import fs from 'node:fs';
const files = process.argv.slice(2);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const cor = (x, y) => { const mx = mean(x), my = mean(y);
  return x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * y.reduce((s, v) => s + (v - my) ** 2, 0)); };
const per = e => { const ts = Object.keys(e.perSeedRatio), gs = Object.keys(e.perSeedGuard), n = e.perSeedRatio[ts[0]].length;
  const mr = [...Array(n).keys()].map(s => mean(ts.map(t => e.perSeedRatio[t][s])));
  const gp = [...Array(n).keys()].map(s => gs.reduce((p, g) => p * e.perSeedGuard[g][s], 1));
  return { mr, gp, C: mr.map((x, s) => x * gp[s]), zeros: gs.filter(g => e.perSeedGuard[g].some(x => x === 0)) }; };
let O = null; const rows = [];
for (const f of files) { const j = JSON.parse(fs.readFileSync(f)).results;
  for (const k of Object.keys(j)) { const p = per(j[k]);
    if (k === 'original') { O = O || p; continue; }
    const d = p.C.map((x, i) => x - O.C[i]), m = mean(d);
    const sd = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, d.length - 1));
    rows.push({ k, mr: mean(p.mr), gp: mean(p.gp), C: mean(p.C), d: m, sem: sd / Math.sqrt(d.length), zeros: p.zeros }); } }
rows.sort((a, b) => a.k < b.k ? -1 : 1);
const OM = mean(O.mr), OG = mean(O.gp), OC = mean(O.C);
console.log(`original  mean(ratios) ${OM.toFixed(4)}  guardProduct ${OG.toFixed(4)}  C ${OC.toFixed(4)}   (${rows.length} candidates)`);
for (const r of rows) console.log(`${r.k}  mr ${r.mr.toFixed(4)}  gp ${r.gp.toFixed(4)}  C ${r.C.toFixed(4)}  d ${(r.d >= 0 ? '+' : '') + r.d.toFixed(4)}  t ${(r.d / r.sem).toFixed(2)}  ${r.zeros.length ? 'zero: ' + r.zeros.join(',') : 'SURVIVOR'}`);
const surv = rows.filter(r => r.zeros.length === 0);
const nullSem = n => 1 / Math.sqrt(Math.max(1, n - 3));
console.log(`\nH1 survivors (no zero guard): ${surv.length}/${rows.length}`);
for (const [tag, set] of [['all', rows], ['survivors', surv]]) {
  if (set.length < 4) { console.log(`  ${tag}: n=${set.length}, too few`); continue; }
  const mr = set.map(r => r.mr), gp = set.map(r => r.gp), C = set.map(r => r.C);
  console.log(`  ${tag} (n=${set.length}, null sem ${nullSem(set.length).toFixed(3)}):`);
  console.log(`    H2  corr(mr, gp)        ${cor(mr, gp).toFixed(4)}`);
  console.log(`    H3  corr(C, gp)         ${cor(C, gp).toFixed(4)}   r2 ${(cor(C, gp) ** 2).toFixed(3)}`);
  console.log(`        corr(C, mr)         ${cor(C, mr).toFixed(4)}   r2 ${(cor(C, mr) ** 2).toFixed(3)}`);
  console.log(`    gp range ${Math.min(...gp).toFixed(4)}-${Math.max(...gp).toFixed(4)}   mr range ${Math.min(...mr).toFixed(4)}-${Math.max(...mr).toFixed(4)}`);
}
console.log(`\nH4 positive d: ${rows.filter(r => r.d > 0).length}/${rows.length}   clearing 2 sem: ${rows.filter(r => r.d > 2 * r.sem).length}/${rows.length}`);
console.log(`   above fly on mr: ${rows.filter(r => r.mr > OM).length}/${rows.length}   below fly on gp: ${rows.filter(r => r.gp < OG).length}/${rows.length}`);
