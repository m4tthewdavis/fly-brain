// P5, DIAGNOSTIC ONLY. Not an objective, not a proposal, and capability.mjs is untouched.
// Recomputes C with each wide-blind-band guard replaced by a censor-free version: any degradation
// from the ORIGINAL's measured level is penalised in proportion, with no dead zone above threshold.
//
// LIMIT, stated up front: `raw` is persisted as a mean over seeds, not per seed, so this cannot be
// the paired per-seed d with a t that P5 asked for. It is a point estimate at the means. P5 is
// therefore recorded as NOT ANSWERABLE from the stored data; this is the nearest thing that is.
import { readFileSync } from 'node:fs';
const R = JSON.parse(readFileSync(process.argv[2], 'utf8')).results;
const O = R.original, C = R[process.argv[3] || 'r21'];
const mr = e => { const v = Object.values(e.ratio).map(x => x.mean); return v.reduce((a, b) => a + b, 0) / v.length; };
const gp = e => Object.values(e.guard).reduce((a, b) => a * b, 1);

// quantity, guard it feeds, direction that hurts -- the wide-band guards from guard_blindness.mjs
const Q = [['odourEvoked', 'kcSignal', 'down'], ['restTO', 'restDN', 'up'], ['loomGF', 'gfReal', 'up'],
  ['baseDN', 'dnFloor', 'down'], ['optomotor', 'optomotor', 'down'], ['loomAway', 'loomSteer', 'down'],
  ['memNaiveMin', 'memFloor', 'down'], ['memRetain', 'csRetain', 'down']];

const uncensored = e => {
  const g = { ...e.guard };
  for (const [q, name, dir] of Q) {
    const o = O.raw[q], v = e.raw[q];
    if (o == null || v == null || !o) continue;
    const keep = dir === 'down' ? v / o : o / v;      // 1.0 when undamaged, <1 for any loss
    g[name] = Math.min(g[name], Math.max(0, Math.min(1, keep)));
  }
  return Object.values(g).reduce((a, b) => a * b, 1);
};

const rows = [['original', O], [process.argv[3] || 'r21', C]].map(([n, e]) =>
  ({ brain: n, meanRatios: +mr(e).toFixed(4), guardAsScored: +gp(e).toFixed(4),
     guardUncensored: +uncensored(e).toFixed(4), C_scored: +(mr(e) * gp(e)).toFixed(4),
     C_uncensored: +(mr(e) * uncensored(e)).toFixed(4) }));
console.table(rows);
const d = rows[1].C_scored - rows[0].C_scored, du = rows[1].C_uncensored - rows[0].C_uncensored;
console.log(`difference at the means:  as scored ${(d >= 0 ? '+' : '') + d.toFixed(4)}   uncensored ${(du >= 0 ? '+' : '') + du.toFixed(4)}`);
console.log(du < d ? 'uncensoring moves it DOWN' : 'uncensoring does NOT move it down');
