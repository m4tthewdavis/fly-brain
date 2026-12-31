// Running tally across whatever r23 batches exist. No expectation is scored until all 40 are in.
import fs from 'node:fs';
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const mr = e => mean(Object.values(e.ratio).map(x => x.mean));
const gp = e => Object.values(e.guard).reduce((a, b) => a * b, 1);
const rows = []; const zt = {}; let orig = null;
for (const f of process.argv.slice(2)) {
  if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, 'utf8')).results;
  orig = orig || j.original;
  for (const [n, e] of Object.entries(j)) { if (n === 'original') continue;
    const g = gp(e), d = e.perSeedC.map((x, i) => x - j.original.perSeedC[i]), m = mean(d);
    const sd = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (d.length - 1)), sem = sd / Math.sqrt(d.length);
    const zs = Object.entries(e.guard).filter(([, v]) => v === 0).map(([k]) => k);
    for (const z of zs) zt[z] = (zt[z] || 0) + 1;
    rows.push({ n, mr: mr(e), g, c: mr(e) * g, m, t: sem > 0 ? m / sem : 0, zs }); }
}
const surv = rows.filter(r => r.g > 0), beat = rows.filter(r => r.m > 0);
const gps = rows.map(r => r.g).sort((a, b) => a - b);
console.log(`original C ${(mr(orig) * gp(orig)).toFixed(4)}   brains scored: ${rows.length}/40`);
console.log(`survival      ${surv.length}/${rows.length} = ${(100 * surv.length / rows.length).toFixed(0)}%   (round 21 gain half: 32/100 = 32%)`);
console.log(`median guard product ${gps[Math.floor(gps.length / 2)].toFixed(4)}   (N2 threshold 0.80)`);
console.log(`beat the original    ${beat.length}   (round 21: 3/100)`);
console.log(`zero-guard tally     ${Object.entries(zt).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`);
// N4: among survivors, do mean(ratios) and guard product move together?
if (surv.length > 2) { const x = surv.map(r => r.mr), y = surv.map(r => r.g), mx = mean(x), my = mean(y);
  const num = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0);
  const den = Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * y.reduce((s, v) => s + (v - my) ** 2, 0));
  console.log(`N4 corr(mean ratios, guard product) among survivors = ${(num / den >= 0 ? '+' : '') + (num / den).toFixed(4)}   (gain half: +0.61)`); }
console.log('\ntop by paired d:');
for (const r of [...rows].sort((a, b) => b.m - a.m).slice(0, 5))
  console.log('  ' + r.n.padEnd(5), 'd ' + ((r.m >= 0 ? '+' : '') + r.m.toFixed(4)).padStart(8), 't ' + r.t.toFixed(2).padStart(6), ' gp ' + r.g.toFixed(4));
