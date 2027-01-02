// Round 25. sugarStop is the noisiest term in the whole objective: per-seed sd 0.282, against under
// 0.01 for sixteen of the eighteen guards. It is
//     clamp(((baseFwd - sugarFwd) / max(1, baseFwd) + 0.6) / 0.8, 0, 1)
// and both forward-walking rates are measured over 400 ms windows (calib_eval.mjs:122 and :132). A
// difference of two short-window rates divided by one of them is the same noise-amplifying form round
// 14 found in optomotor and loomSteer, whose windows were then lengthened to 4000/8000 steps.
// sugarStop never got that treatment. This sweeps the window and measures where the variance settles.
//
// Only the forward-walking rates are re-measured here. The shared 400 ms baseline sim that feeds
// baseActive, baseMN9, baseDN, baseKC, basePN, pnHz and kcHz is left alone, so the sweep moves
// sugarStop and nothing else.
//
//   node scripts/evolve/fwd_window_sweep.mjs --seeds 8 --seed0 17000
import fs from 'node:fs';
import { D, sim, ORN_ALL, ALL_SUGAR } from '../calib_eval.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const NS = +opt('--seeds', 8), S0 = +opt('--seed0', 17000);
const WINDOWS = (opt('--windows', '400,800,1600,3200')).split(',').map(Number);
const BASE = (() => { const o = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
  for (const k of Object.keys(o)) if (k[0] === '_') delete o[k]; return o; })();
// FWD_POP replicated exactly from calib_eval.mjs:69 -- same types, same weights.
const FWD_POP = Object.entries({ DNg100: 1, DNg97: 1, DNp09: 1, DNa05: 0.7, DNa07: 0.7, DNp26: 0.7, DNg25: 0.7, DNa01: 0.4, DNa02: 0.4 })
  .flatMap(([t, w]) => D.byType(t).map(i => [i, w]));
const WSUM = FWD_POP.reduce((a, [, w]) => a + w, 0);
const fwdRate = (net, ms) => FWD_POP.reduce((a, [i, w]) => a + w * net.spikeCount[i], 0) / WSUM / (ms / 1000);
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const drives = [[ORN_ALL, 6]];
console.log(`sugarStop window sweep - ${NS} seeds from ${S0}, windows ${WINDOWS.join(', ')} ms\n`);
console.log('window   mean sugarStop      sd     sd vs 400ms   mean baseFwd   mean sugarFwd');
const out = {};
let sd400 = null;
for (const W of WINDOWS) {
  const vals = [], bf = [], sf = [];
  for (let s = 0; s < NS; s++) {
    const C = { ...BASE, seed: S0 + s };
    const rb = sim(C, drives, W); const baseFwd = fwdRate(rb.net, W);
    const rs = sim(C, [...drives, [ALL_SUGAR, 150]], W); const sugarFwd = fwdRate(rs.net, W);
    vals.push(clamp(((baseFwd - sugarFwd) / Math.max(1, baseFwd) + 0.6) / 0.8));
    bf.push(baseFwd); sf.push(sugarFwd);
    process.stderr.write(`  W=${W} seed ${S0 + s} done\n`);
  }
  const s = sd(vals); sd400 = sd400 ?? s;
  out[W] = { mean: mean(vals), sd: s, baseFwd: mean(bf), sugarFwd: mean(sf), vals };
  console.log(`${String(W).padStart(5)}ms ${mean(vals).toFixed(4).padStart(14)} ${s.toFixed(4).padStart(8)} ${(s / sd400).toFixed(3).padStart(14)} ${mean(bf).toFixed(3).padStart(14)} ${mean(sf).toFixed(3).padStart(15)}`);
}
fs.mkdirSync('public/data/evolve/r25', { recursive: true });
fs.writeFileSync('public/data/evolve/r25/fwd_sweep.json', JSON.stringify({ seeds: NS, seed0: S0, windows: WINDOWS, out }, null, 1));
