// Round 24. Round 23's four-seed screening stage picked two candidates that both turned out to be
// null on twelve seeds. This measures how often that stage declares a KNOWN null a winner, by
// reconstructing every n-of-12 screen that could have run on round 23's confirmation data.
//
// A run's reported guard is exactly the mean of its per-seed guards (verified), so a subset's guard
// product is the product over guards of the subset mean. Paired d is the subset mean of per-seed C
// differences. Both are therefore exact, not estimated.
//
//   node scripts/evolve/screen_power.mjs public/data/evolve/r23/confirm_r23.json
import fs from 'node:fs';
const R = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).results;
const O = R.original, GK = Object.keys(O.guard), S = O.perSeedC.length;
const mean = a => a.reduce((s, x) => s + (+x), 0) / a.length;
const combos = (arr, k) => k === 0 ? [[]] : arr.flatMap((v, i) => combos(arr.slice(i + 1), k - 1).map(c => [v, ...c]));
const SEEDS = [...Array(S).keys()];
const D_BAR = 0.05, CLEAN = 0.999;

for (const name of Object.keys(R)) {
  if (name === 'original') continue;
  const e = R[name];
  const dAll = e.perSeedC.map((x, i) => x - O.perSeedC[i]), m12 = mean(dAll);
  const sd12 = Math.sqrt(dAll.reduce((s, x) => s + (x - m12) ** 2, 0) / (dAll.length - 1));
  console.log(`\n=== ${name} ===  twelve-seed truth: d ${(m12 >= 0 ? '+' : '') + m12.toFixed(4)}, t ${(m12 / (sd12 / Math.sqrt(S))).toFixed(2)}  -> a KNOWN NULL`);
  console.log('   n   subsets    d>+0.05   guardProd>=0.999   BOTH      max d    min d     sd(d)');
  for (const n of [2, 3, 4, 6, 8]) {
    if (n > S) continue;
    const cs = combos(SEEDS, n);
    let passD = 0, passG = 0, passBoth = 0, mx = -9, mn = 9; const ds = [];
    for (const c of cs) {
      const d = mean(c.map(i => dAll[i]));
      const gprod = GK.reduce((a, k) => a * mean(c.map(i => +e.perSeedGuard[k][i])), 1);
      const okD = d > D_BAR, okG = gprod >= CLEAN;
      if (okD) passD++; if (okG) passG++; if (okD && okG) passBoth++;
      if (d > mx) mx = d; if (d < mn) mn = d; ds.push(d);
    }
    const mu = mean(ds), sd = Math.sqrt(ds.reduce((s, x) => s + (x - mu) ** 2, 0) / (ds.length - 1));
    console.log(`  ${String(n).padStart(2)} ${String(cs.length).padStart(9)} ${(100 * passD / cs.length).toFixed(1).padStart(10)}% ${(100 * passG / cs.length).toFixed(1).padStart(18)}% ${(100 * passBoth / cs.length).toFixed(1).padStart(7)}% ${mx.toFixed(4).padStart(10)} ${mn.toFixed(4).padStart(8)} ${sd.toFixed(4).padStart(9)}`);
  }
}

// How many seeds would the screen actually need? Subsets drawn from twelve seeds are sampled WITHOUT
// replacement, so their spread already carries a finite-population correction: var = (s^2/n)*((S-n)/(S-1)).
// Undo it to recover the per-seed sd of the paired difference, then ask what n of INDEPENDENT seeds
// holds a one-sided 5% false-positive rate against the screen's own +0.05 bar for a brain whose true
// difference is zero.
console.log('\n=== required screen size ===');
console.log('brain   per-seed sd   sd check n=4 (obs)      n for 5% FP at d>+0.05');
for (const name of Object.keys(R)) {
  if (name === 'original') continue;
  const e = R[name], dAll = e.perSeedC.map((x, i) => x - O.perSeedC[i]);
  const mu = mean(dAll), sigma = Math.sqrt(dAll.reduce((s, x) => s + (x - mu) ** 2, 0) / (dAll.length - 1));
  const fpc = n => Math.sqrt((S - n) / (S - 1));
  const pred4 = sigma / 2 * fpc(4);
  const cs = combos(SEEDS, 4).map(c => mean(c.map(i => dAll[i])));
  const m4 = mean(cs), obs4 = Math.sqrt(cs.reduce((s, x) => s + (x - m4) ** 2, 0) / (cs.length - 1));
  const need = Math.ceil((sigma * 1.645 / D_BAR) ** 2);
  console.log(`${name.padEnd(7)} ${sigma.toFixed(4).padStart(11)}   ${pred4.toFixed(4)} vs ${obs4.toFixed(4)} ${String(need).padStart(22)}`);
}
console.log('\n(1.645 = one-sided 5% normal quantile; the bar is the screen\'s own d > +0.05.)');
