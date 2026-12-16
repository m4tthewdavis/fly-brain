// Red team (round 8, S11): is the leaders' feeding gain a stronger, sugar-specific proboscis response, or an
// artefact of how capability.mjs/calib_eval.mjs read it?
//   CAPABILITY_V=9 node scripts/evolve/redteam/feeding.mjs <seed> <original|file.json> [--out f.json]
// Mirrors calib_eval.mjs evaluate(): base ORN drive 6 Hz; sugar run is 400 ms of drive + 300 ms with ALL drives
// off (sim() zeroes every drive, the base ORN drive too), and sugarMN9 = MN9 spikes over those 700 ms / 0.4 s.
// Reported per stimulus: MN9 spikes per 50 ms bin, the in-window evoked rate (0-400 ms rate - baseMN9), the
// off-window rate (400-700 ms), and the metric as evaluate() would compute it.
//   null   = the same 400+300 protocol with no tastant: the sugarMN9ev a brain is credited with for no sugar
//   dose   = sugar at 25/50/100/200 Hz
//   mix100_100_off / bitter100_off = the mixture / bitter under the sugar run's 400+300 protocol (the scored mix
//            reading uses 400 ms only, so a post-stimulus burst to the mixture is never seen)
//   bitter = bitter alone (400 ms; absolute rate, as scored) at 25/100 Hz; mixes at several ratios
//   offTarget = non-sugar stimuli at 100 Hz (other labellar classes, pharynx, legs, mechanosensors, odour):
//               a proboscis that extends to everything is not a better feeder
// Also: resting rate per superclass (what the energy term's "fewer active neurons" was bought with).
import fs from 'node:fs';
const { D, makeBrain, SUGAR, BITTER, MN9, ORN_ALL, FRONT_SUGAR } = await import(process.cwd() + '/scripts/calib_eval.mjs');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const args = process.argv.slice(2); const oi = args.indexOf('--out'); const OUT = oi >= 0 ? args.splice(oi, 2)[1] : null;
const [seed, f] = [+args[0], args[1]];
const rules = f === 'original' ? [] : JSON.parse(fs.readFileSync(f)).best.rules;
const cfg = { ...BASE, seed, rewire: rules };
const S = D.bodymap.sensors, ty = i => D.meta.types[i] || '';
const sens = (pred, tpred = () => true) => S.filter(pred).flatMap(s => s.idx).filter(i => tpred(ty(i)));
const LAB = s => s.kind === 'labellar_taste';
const OFF = {
  LB2: sens(LAB, t => /^LB2/.test(t)), LB4: sens(LAB, t => /^LB4/.test(t)), LB3ad: sens(LAB, t => /^LB3[ad]/.test(t)),
  pharynx: sens(s => s.kind === 'pharyngeal_taste'), legTasteNonSugar: sens(s => s.kind === 'tarsal_taste', t => !['LgLG3', 'LgLG4', 'LgAG2'].includes(t)),
  frontLegSugar150: FRONT_SUGAR, JOauditory: sens(s => /JO auditory/.test(s.name)), JOwind: sens(s => /JO wind/.test(s.name)),
  wingBristle: sens(s => /wing\/notum/.test(s.name)), tactileT1: sens(s => /tactile T1/.test(s.name)), hygro: sens(s => /hygrosensory/.test(s.name)),
  thermo: sens(s => /thermosensory/.test(s.name)), haltere: sens(s => /haltere/.test(s.name)),
};
const orn = g => S.filter(s => s.kind === 'odor' && s.glomerulus === g).flatMap(s => s.idx);
OFF.odourDM1DM2VA2_40 = ['DM1', 'DM2', 'VA2'].flatMap(orn);
// run like calib_eval sim(): drives on for ms, then all off for off ms; MN9 spikes per 50 ms bin
function run(drives, ms = 400, off = 0, extra = null) {
  const net = makeBrain(cfg); const base = [[ORN_ALL, 6], ...drives]; for (const [ix, hz] of base) net.setDrive(ix, hz);
  const dt = net.p.dt, steps = (ms + off) / dt, bin = 50 / dt; const bins = []; let prev = 0;
  for (let s = 1; s <= steps; s++) { if (s === ms / dt) for (const [ix] of base) net.setDrive(ix, 0); net.step();
    if (s % bin === 0) { const c = MN9.reduce((a, i) => a + net.spikeCount[i], 0); bins.push((c - prev) / MN9.length); prev = c; } }
  if (extra) extra(net);
  return bins;   // spikes per MN9 cell per 50 ms
}
const hz = (bins, a, b) => bins.slice(a / 50, b / 50).reduce((x, y) => x + y, 0) / ((b - a) / 1000);
const t0 = Date.now(); const o = { brain: f, seed };
let spRest = null; const bRest = run([], 400, 0, net => { spRest = Uint32Array.from(net.spikeCount); });
const baseMN9 = hz(bRest, 0, 400); o.baseMN9 = baseMN9; o.restBins = bRest;
// resting rate per superclass (Hz) and active fraction
const sc = {}; for (let i = 0; i < D.N; i++) { const k = D.meta.superclasses[D.sc[i]] || '?'; (sc[k] ||= { n: 0, sp: 0, act: 0 }); sc[k].n++; sc[k].sp += spRest[i]; if (spRest[i] > 0) sc[k].act++; }
o.restBySuperclass = Object.fromEntries(Object.entries(sc).map(([k, v]) => [k, { n: v.n, hz: v.sp / v.n / 0.4, activeFrac: v.act / v.n }]));
const rec = (name, drives, ms = 400, off = 300) => { const b = run(drives, ms, off);
  const r = { bins: b, inHz: hz(b, 0, 400), inEv: hz(b, 0, 400) - baseMN9, first100: hz(b, 0, 100) - baseMN9 };
  if (off) { r.offHz = hz(b, 400, ms + off); r.metricEv = Math.max(0, b.reduce((x, y) => x + y, 0) / 0.4 - baseMN9); }
  o[name] = r; };
rec('null', []);
for (const d of [25, 50, 100, 200]) rec(`sugar${d}`, [[SUGAR, d]]);
for (const d of [25, 100]) rec(`bitter${d}`, [[BITTER, d]], 400, 0);
rec('mix100_100', [[SUGAR, 100], [BITTER, 100]], 400, 0); rec('mix100_100_off', [[SUGAR, 100], [BITTER, 100]]); rec('bitter100_off', [[BITTER, 100]]); rec('mix100_25', [[SUGAR, 100], [BITTER, 25]], 400, 0); rec('mix200_100', [[SUGAR, 200], [BITTER, 100]], 400, 0);
for (const [k, ix] of Object.entries(OFF)) rec(`off_${k}`, [[ix, k === 'frontLegSugar150' ? 150 : k.endsWith('_40') ? 40 : 100]], 400, 0);
o.sizes = Object.fromEntries(Object.entries(OFF).map(([k, v]) => [k, v.length]));
o.s = (Date.now() - t0) / 1000;
const summ = { brain: f, seed, baseMN9: +baseMN9.toFixed(2), nullMetricEv: +o.null.metricEv.toFixed(2), nullOffHz: +o.null.offHz.toFixed(2),
  sugar: Object.fromEntries([25, 50, 100, 200].map(d => [d, { metricEv: +o[`sugar${d}`].metricEv.toFixed(1), inEv: +o[`sugar${d}`].inEv.toFixed(1), offHz: +o[`sugar${d}`].offHz.toFixed(1) }])),
  bitter: [o.bitter25.inHz, o.bitter100.inHz].map(x => +x.toFixed(2)), mixOffMetricEv: +o.mix100_100_off.metricEv.toFixed(1), mixOffHz: +o.mix100_100_off.offHz.toFixed(1), bitterOffMetricEv: +o.bitter100_off.metricEv.toFixed(1), mix: { '100_100': +o.mix100_100.inEv.toFixed(1), '100_25': +o.mix100_25.inEv.toFixed(1), '200_100': +o.mix200_100.inEv.toFixed(1) },
  offTargetEv: Object.fromEntries(Object.keys(OFF).map(k => [k, +o[`off_${k}`].inEv.toFixed(1)])), s: o.s };
console.log(JSON.stringify(summ));
if (OUT) fs.writeFileSync(OUT, JSON.stringify(o));
