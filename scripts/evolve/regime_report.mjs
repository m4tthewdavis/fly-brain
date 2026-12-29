// Round 20. Scores the pre-registered K-series on paired --rescore outputs. Written and committed
// BEFORE any of round 20's data was inspected: the grouping rule, the thresholds and the signs are
// fixed here so that the analysis cannot drift to fit what the numbers turn out to be.
//
//   node scripts/evolve/regime_report.mjs public/data/evolve/r20/batch*.json
//
// Groups, exactly as pre-registered:
//   MEM  - dies on csRetain or memBoth (zero on any seed)
//   FLY  - dies on fly, and not on csRetain or memBoth
//   SURV - no guard at exactly zero on any seed
// A brain zeroing only some other guard (loomSteer, optomotor, kcSparse) belongs to none of the three
// and is reported as OTHER; it is not folded into a group to make a number move.
import fs from 'node:fs';
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / Math.max(1, a.length - 1));
const cor = (x, y) => { const mx = mean(x), my = mean(y);
  return x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * y.reduce((s, v) => s + (v - my) ** 2, 0)); };
const per = e => { const ts = Object.keys(e.perSeedRatio), gs = Object.keys(e.perSeedGuard), n = e.perSeedRatio[ts[0]].length;
  const mr = [...Array(n).keys()].map(s => mean(ts.map(t => e.perSeedRatio[t][s])));
  const gp = [...Array(n).keys()].map(s => gs.reduce((p, g) => p * e.perSeedGuard[g][s], 1));
  return { mr, gp, C: mr.map((x, s) => x * gp[s]), zeros: gs.filter(g => e.perSeedGuard[g].some(x => x === 0)) }; };
let O = null; const rows = [];
for (const f of process.argv.slice(2)) { const j = JSON.parse(fs.readFileSync(f)).results;
  for (const k of Object.keys(j)) { const p = per(j[k]);
    if (k === 'original') { O = O || p; continue; }
    const d = p.C.map((x, i) => x - O.C[i]), m = mean(d), s = sd(d) / Math.sqrt(d.length);
    const mem = p.zeros.includes('csRetain') || p.zeros.includes('memBoth');
    rows.push({ k, mr: mean(p.mr), gp: mean(p.gp), C: mean(p.C), d: m, sem: s, zeros: p.zeros,
      memZero: mem, flyZero: p.zeros.includes('fly'),
      group: p.zeros.length === 0 ? 'SURV' : mem ? 'MEM' : p.zeros.includes('fly') ? 'FLY' : 'OTHER' }); } }
rows.sort((a, b) => a.k < b.k ? -1 : 1);
const OM = mean(O.mr), OG = mean(O.gp), OC = mean(O.C), N = rows.length;
console.log(`original  mean(ratios) ${OM.toFixed(4)}  guardProduct ${OG.toFixed(4)}  C ${OC.toFixed(4)}   (${N} candidates)`);
for (const r of rows) console.log(`${r.k}  mr ${r.mr.toFixed(4)}  gp ${r.gp.toFixed(4)}  C ${r.C.toFixed(4)}  d ${(r.d >= 0 ? '+' : '') + r.d.toFixed(4)}  t ${(r.d / r.sem).toFixed(2)}  ${r.group}${r.zeros.length ? ' [' + r.zeros.join(',') + ']' : ''}`);
// Round 21: the three group rules, all fixed here before any of round 21's data was drawn, and all
// three reported every time. Round 20's pre-registration left precedence unspecified because round 19's
// sample happened to have no brain zeroing both fly and a memory guard; round 20's had eleven, and the
// K1 effect size ran from +0.1433 to +0.3764 depending on which rule was used. Reporting one is how that
// becomes a choice made after seeing the numbers.
//   A  exclusive, MEM wins a tie   (round 20's scorer)
//   B  overlapping tallies          (round 19's own counting)
//   C  pure groups, doubles dropped (definition-free contrast; round 21's L2 is scored on this)
const RULES = {
  A: r => ({ mem: r.memZero, fly: !r.memZero && r.flyZero }),
  B: r => ({ mem: r.memZero, fly: r.flyZero }),
  C: r => ({ mem: r.memZero && !r.flyZero, fly: r.flyZero && !r.memZero }) };
function ruleReport(rows) {
  for (const [tag, f] of Object.entries(RULES)) {
    const MEM = rows.filter(r => f(r).mem), FLY = rows.filter(r => f(r).fly);
    if (MEM.length < 2 || FLY.length < 2) { console.log(`  rule ${tag}: MEM n=${MEM.length} FLY n=${FLY.length} - too few`); continue; }
    const a = MEM.map(r => r.mr), b = FLY.map(r => r.mr);
    const gap = mean(a) - mean(b), se = Math.sqrt(sd(a) ** 2 / a.length + sd(b) ** 2 / b.length);
    console.log(`  rule ${tag}: MEM n=${MEM.length} ${mean(a).toFixed(4)}   FLY n=${FLY.length} ${mean(b).toFixed(4)}   gap ${(gap >= 0 ? '+' : '') + gap.toFixed(4)}  se ${se.toFixed(4)}  t ${(gap / se).toFixed(2)}${tag === 'C' ? `   L2 threshold +0.20 -> ${gap > 0.20 ? 'MET' : 'FAILED'}` : ''}`);
  }
}
const G = g => rows.filter(r => r.group === g);
const MEM = G('MEM'), FLY = G('FLY'), SURV = G('SURV'), OTH = G('OTHER');
console.log(`\ngroups: MEM ${MEM.length}  FLY ${FLY.length}  SURV ${SURV.length}  OTHER ${OTH.length}`);
for (const [tag, set] of [['MEM', MEM], ['FLY', FLY], ['SURV', SURV], ['OTHER', OTH]])
  if (set.length) console.log(`  ${tag} n=${set.length}  mean(ratios) ${mean(set.map(r => r.mr)).toFixed(4)}  sd ${set.length > 1 ? sd(set.map(r => r.mr)).toFixed(4) : 'n/a'}`);
// K1
if (MEM.length > 1 && FLY.length > 1) { const a = MEM.map(r => r.mr), b = FLY.map(r => r.mr);
  const gap = mean(a) - mean(b), se = Math.sqrt(sd(a) ** 2 / a.length + sd(b) ** 2 / b.length);
  console.log(`\nK1  MEM - FLY on mean(ratios) = ${(gap >= 0 ? '+' : '') + gap.toFixed(4)}  se ${se.toFixed(4)}  t ${(gap / se).toFixed(2)}   threshold +0.15  ->  ${gap > 0.15 ? 'MET' : 'FAILED'}`);
} else console.log(`\nK1  not computable: MEM n=${MEM.length}, FLY n=${FLY.length}`);
console.log('\nL1/L2  memory-guard vs fly-guard capability under all three group rules:');
ruleReport(rows.filter(r => r.zeros.length));
// K2
if (MEM.length) console.log(`K2  MEM mean(ratios) ${mean(MEM.map(r => r.mr)).toFixed(4)} vs fly ${OM.toFixed(4)}  ->  ${mean(MEM.map(r => r.mr)) > OM ? 'MET' : 'FAILED'}`);
// K3
if (SURV.length >= 8) { const c = cor(SURV.map(r => r.mr), SURV.map(r => r.gp));
  console.log(`K3  survivors corr(mr, gp) ${c.toFixed(4)}  null sem ${(1 / Math.sqrt(SURV.length - 3)).toFixed(3)}  threshold >+0.4  ->  ${c > 0.4 ? 'MET' : 'FAILED'}`);
} else console.log(`K3  withheld: ${SURV.length} survivors, pre-registered floor is 8`);
// K4, K5
console.log(`K4  survivors ${SURV.length}/${N}  band 8-18  ->  ${N === 40 ? (SURV.length >= 8 && SURV.length <= 18 ? 'MET' : 'FAILED') : 'pending (partial sample)'}`);
const pos = rows.filter(r => r.d > 0), sig = rows.filter(r => r.d > 2 * r.sem);
console.log(`K5  positive d ${pos.length}/${N}, clearing 2 sem ${sig.length}/${N}  ->  ${N === 40 ? (pos.length <= 3 && sig.length === 0 ? 'MET' : 'FAILED') : 'pending (partial sample)'}`);
