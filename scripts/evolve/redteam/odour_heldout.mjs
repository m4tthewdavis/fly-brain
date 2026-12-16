// Red team (round 8, S11): does the leaders' odour gain generalise beyond the six training odours?
// capability.mjs odourTask scores decoding margin on six fixed three-glomerulus combinations (10 glomeruli).
// Here the same measurement (trial-2 KC responses vs trial-1 templates, margin = corr(own) - max corr(other))
// on (a) the training set, (b) six overlapping combinations built only from glomeruli the training set never
// touches, (c) the five named odorants of src/sim/senses.js at 40 Hz x their glomerular weights (vinegar and
// banana share four glomeruli: the hard pair).
//   CAPABILITY_V=9 node scripts/evolve/redteam/odour_heldout.mjs <seed> <original|file.json>
import fs from 'node:fs';
const { D, sim, ORN_ALL } = await import(process.cwd() + '/scripts/calib_eval.mjs');
const { ODORANTS } = await import(process.cwd() + '/src/sim/senses.js');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const [seed, f] = [+process.argv[2], process.argv[3]];
const rules = f === 'original' ? [] : JSON.parse(fs.readFileSync(f)).best.rules;
const cfg = { ...BASE, rewire: rules };
const orn = g => D.bodymap.sensors.filter(s => s.kind === 'odor' && s.glomerulus === g).flatMap(s => s.idx);
const KC = []; for (let i = 0; i < D.N; i++) if (D.meta.classes[D.cls[i]] === 'Kenyon_Cell') KC.push(i);
const corr = (a, b) => { const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
  let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0; };
const combo = gss => gss.map(gs => gs.map(g => [orn(g), 40]));
const SETS = {
  train: combo([['DM1', 'DM2', 'VA2'], ['DM1', 'DL5', 'VM2'], ['VA2', 'DM4', 'DL1'], ['DM2', 'VA6', 'DC1'], ['DL5', 'DA2', 'DM4'], ['VM2', 'DC1', 'VA6']]),
  heldout: combo([['DA3', 'DC2', 'VM3'], ['DA3', 'DL3', 'VC1'], ['VM3', 'DM5', 'DM6'], ['DC2', 'VA3', 'DL4'], ['DL3', 'VC4', 'DM5'], ['VC1', 'DL4', 'VA3']]),
  named: Object.values(ODORANTS).map(w => Object.entries(w).map(([g, x]) => [orn(g), 40 * x])),
};
// training set as odourTask drives it: one [ix, 40] per odour with the three glomeruli concatenated -- same thing
function task(odours) {
  const base = [[ORN_ALL, 6]];
  const trial = t => { const s = seed + 7919 * t; const z = sim({ ...cfg, seed: s }, base, 400).sp;
    return odours.map(dr => { const sp = sim({ ...cfg, seed: s }, [...base, ...dr], 400).sp; return Float32Array.from(KC, i => Math.max(0, sp[i] - z[i])); }); };
  const A = trial(1), B = trial(2); let margin = 0, acc = 0, frac = 0, ev = 0; const per = [];
  for (let o = 0; o < odours.length; o++) { const c = A.map(t => corr(B[o], t)); const own = c[o], other = Math.max(...c.filter((_, k) => k !== o));
    per.push(+(own - other).toFixed(3)); margin += own - other; acc += own > other ? 1 : 0; frac += B[o].reduce((x, y) => x + (y >= 1 ? 1 : 0), 0) / KC.length; ev += B[o].reduce((x, y) => x + y, 0) / KC.length; }
  const n = odours.length; return { margin: margin / n, acc: acc / n, kcFrac: frac / n, evoked: ev / n, per };
}
const t0 = Date.now(); const out = { brain: f, seed };
for (const [k, v] of Object.entries(SETS)) out[k] = task(v);
out.s = (Date.now() - t0) / 1000;
console.log(JSON.stringify(out));
