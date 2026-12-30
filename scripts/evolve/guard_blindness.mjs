// Round 22: how far can a raw quantity degrade before its guard leaves 1.0?
//
// Every guard in capability.mjs is clamp(...) with full credit above (or below) a threshold and a
// ramp beyond it. Where the ORIGINAL sits past that threshold there is a blind band: a range the
// quantity can move through with no effect on C at all. This measures each one.
//
// Each row quotes the guard's formula from capability.mjs so the threshold can be checked against
// the source rather than taken on trust. `dir` is the direction that HURTS: 'down' means the
// quantity falling is the damage, 'up' means rising is.
import { readFileSync } from 'node:fs';
const REF = JSON.parse(readFileSync('scripts/evolve/reference.json', 'utf8'));
// Thresholds are defined by the formulas in terms of ref.X, so they use REF. The ORIGINAL's
// operating point must come from a measurement, not from REF: for a guard of the form
// clamp(x / (0.5 * REF.x)) the band is exactly 50% by construction if REF is used for both,
// which measures the arithmetic rather than the instrument. MEAS is the original re-run on the
// twelve confirmation seeds of round 21.
const MEAS = JSON.parse(readFileSync(process.argv[2] ||
  '../fly-brain-r21/public/data/evolve/r21/confirm_r21.json', 'utf8')).results.original.raw;
const g = (k, d) => REF[k] ?? d;                    // threshold side
const m = (k, d) => MEAS[k] ?? REF[k] ?? d;         // the original's measured operating point

// guard, formula, raw quantity, the original's value, the full-credit threshold, damage direction
const G = [
  ['fly',      'clamp(1 - max(0, ref.flyRest - 0.03 - r.flyRest) * 10)',      'flyRest',     m('flyRest'),      g('flyRest') - 0.03,        'down'],
  ['alarm',    'clamp(1 - r.flowGF / 2) * clamp(1 - ...afterSugar...)',       'flowGF',      m('flowGF'),       0,                          'up'],
  ['poison',   'clamp(1 - r.mixMN9ev / 10)',                                  'mixMN9ev',    m('mixMN9ev'),     0,                          'up'],
  ['kcSignal', 'clamp(r.odourEvoked / (0.5 * ref.odourEvoked))',              'odourEvoked', m('odourEvoked'),  0.5 * g('odourEvoked'),     'down'],
  ['restMN9',  'clamp(1 - max(0, r.baseMN9 - ref.baseMN9 - 3) / 20)',         'baseMN9',     m('baseMN9'),      g('baseMN9') + 3,           'up'],
  ['restDN:TO','clamp(1 - max(0, r.restTO - ref.restTO - 3) / 10)',           'restTO',      m('restTO'),       g('restTO') + 3,            'up'],
  ['restDN:DN','clamp(1 - max(0, r.baseDN / ref.baseDN - 1.15) / 0.5)',       'baseDN',      m('baseDN'),       1.15 * g('baseDN'),         'up'],
  ['gfReal',   'clamp(1 - max(0, r.loomGF - 3) / 6)',                         'loomGF',      m('loomGF'),       3,                          'up'],
  ['dnFloor',  'clamp((r.baseDN / ref.baseDN - 0.3) / 0.3)',                  'baseDN',      m('baseDN'),       0.6 * g('baseDN'),          'down'],
  ['kcSparse', 'clamp(1 - max(0, r.kcFrac / ref.kcFrac - 1.1) / 0.5)',        'kcFrac',      m('kcFrac'),       1.1 * g('kcFrac'),          'up'],
  ['optomotor','clamp(r.optomotor / (0.5 * REF.optomotor))',                  'optomotor',   m('optomotor'),    0.5 * g('optomotor'),       'down'],
  ['loomSteer','clamp(r.loomAway / (0.5 * REF.loomAway))',                    'loomAway',    m('loomAway'),     0.5 * g('loomAway'),        'down'],
  ['memFloor', 'clamp(r.memNaiveMin / 20)',                                   'memNaiveMin', m('memNaiveMin'),  20,                         'down'],
  ['memBoth',  'clamp((min(r.memRelA, r.memRelB) + 0.1) / 0.13)',             'min(memRelA,memRelB)', Math.min(m('memRelA', NaN), m('memRelB', NaN)), 0.03, 'down'],
  ['csRetain', 'clamp((r.memRetain - 0.2) / 0.3)',                            'memRetain',   m('memRetain'),    0.5,                        'down'],
  ['sugarStop','clamp(((r.baseFwd - r.sugarFwd) / max(1, r.baseFwd) + 0.6) / 0.8)', 'walk slowdown on sugar',
     (m('baseFwd', NaN) - m('sugarFwd', NaN)) / Math.max(1, m('baseFwd', NaN)), 0.2, 'down'],
  // mix41 is EXCLUDED, not forgotten: the guard's threshold is a ratio (<=25% of the brain's own
  // sugar response) while reference.json's mix41 is an evoked rate (-12.60). Comparing them is a
  // unit error -- my first pass did exactly that and produced a meaningless 102% "blind band" that
  // beat every real one. Scoring it would need the ratio recomputed from its two components.
];

console.log('guard'.padEnd(11), 'quantity'.padEnd(22), 'original'.padStart(10), 'threshold'.padStart(10), 'blind band'.padStart(11), ' hurts');
const rows = [];
for (const [name, formula, q, orig, thr, dir] of G) {
  if (!Number.isFinite(orig) || !Number.isFinite(thr)) {
    console.log(name.padEnd(11), q.padEnd(22), '  (reference value not in reference.json - reported as unknown)');
    rows.push({ name, band: null }); continue;
  }
  // fraction the quantity can move from the original before the guard starts to move
  const band = orig === 0 ? 0 : Math.abs(orig - thr) / Math.abs(orig);
  rows.push({ name, q, orig, thr, band, dir, formula });
  console.log(name.padEnd(11), q.padEnd(22), orig.toFixed(4).padStart(10), thr.toFixed(4).padStart(10),
    (100 * band).toFixed(1).padStart(10) + '%', ' ' + dir);
}
const known = rows.filter(r => r.band != null);
const wide = known.filter(r => r.band >= 0.20);
console.log(`\nP1  guards with a blind band >= 20%: ${wide.length} of ${rows.length}  [${wide.map(r => r.name).join(', ')}]`);
const ls = known.find(r => r.name === 'loomSteer');
console.log(`P2  loomSteer blind band ${(100 * ls.band).toFixed(1)}%`);
const max = known.reduce((a, b) => b.band > a.band ? b : a);
console.log(`P3  largest blind band: ${max.name} at ${(100 * max.band).toFixed(1)}%`);

// ---- P4: how often does a brain sit inside a blind band? ----
// For each candidate: is any raw quantity degraded more than 20% from the original's measured value,
// in the direction that hurts, while the guard reading it still reports exactly 1.000?
const files = process.argv.slice(3);
if (files.length) {
  const QG = known.filter(r => r.band >= 0.20).map(r => ({ ...r, guard: r.name.split(':')[0] }));
  let hit = 0, total = 0; const tally = {};
  for (const f of files) {
    const res = JSON.parse(readFileSync(f, 'utf8')).results;
    const orig = res.original;
    for (const [label, e] of Object.entries(res)) {
      if (label === 'original') continue;
      total++; let any = false;
      for (const r of QG) {
        const o = orig.raw[r.q], v = e.raw[r.q];
        if (o == null || v == null || !o) continue;
        const drop = r.dir === 'down' ? (o - v) / Math.abs(o) : (v - o) / Math.abs(o);
        const gv = e.guard[r.guard];
        if (drop > 0.20 && gv === 1) { any = true; tally[r.name] = (tally[r.name] || 0) + 1; }
      }
      if (any) hit++;
    }
  }
  console.log(`\nP4  brains with a raw quantity degraded >20% while its guard still reads exactly 1.000: ${hit} of ${total}`);
  console.log('    by guard:', Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || '(none)');
}
