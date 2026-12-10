// Fly-swatter test in the whole animal: the body, legs, eyes and brain of scripts/loom_protocol.mjs,
// standing in the open arena. The model's threat (a dark sphere, radius 0.35 cm) flies straight at the
// fly at constant speed from 30 deg above the horizon, 0.6 rad off the fly's heading, and stops when
// it touches the point 1 mm above the thorax. Its speed is set from l/v (half-size over speed, ms),
// the one number that fixes the retinal image of an approach (Fotowat et al. 2009): l/v 10 ms is
// a swatter (about 5 cm half-width at 5 m/s); 40-80 ms is a slow predator-like approach. The approach
// starts when the sphere subtends 5 deg half-angle (4 cm away).
//
// Per trial: did the fly jump or fly before the hit (firstJumpMs < hit), how many ms before the hit,
// and did it survive (thorax more than the sphere's radius from the impact point at the hit).
//
//   node scripts/bench/swatter_body.mjs --brain original|file.json --seeds 1-10 --lv 10,40 --out f.json
import fs from 'node:fs';
import { CONDITIONS, runCondition, ensureLoaded } from '../loom_protocol.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const BRAIN = opt('--brain', 'original'), [s0, s1] = opt('--seeds', '1-10').split('-').map(Number), OUT = opt('--out', null);
const LV = opt('--lv', '10,40').split(',').map(Number);
const RULES = BRAIN === 'original' ? [] : JSON.parse(fs.readFileSync(BRAIN)).best.rules;
const R = 0.35, EL = 30 * Math.PI / 180, D0 = R / Math.sin(5 * Math.PI / 180), ONSET = 2000;
function swat(lv) {
  const v = R / lv;                      // cm per ms
  const T = (D0 - R) / v;                // ms from onset to touch
  let target = null, hitPos = null, hitStep = null;
  return {
    secs: Math.ceil((ONSET + T + 400) / 1000), threatAt: ONSET,
    setup: env => { env.obstacles = []; env.hazards = []; env.food = []; env.odors = []; env.bitterPatches = []; return [[0, 0], 0]; },
    path: (ms, H) => { if (!target) target = [H.p[0], H.p[1], H.p[2] + 0.1];
      const d = R + Math.max(0, v * (T - ms));
      return { x: target[0] + Math.cos(H.a) * Math.cos(EL) * d, y: target[1] + Math.sin(H.a) * Math.cos(EL) * d, z: target[2] + Math.sin(EL) * d }; },
    onStep: (s, fly) => { if (hitStep === null && s >= ONSET + T) { hitStep = s; hitPos = fly.state().pos.slice(); } },
    result: () => { const dist = hitPos && target ? Math.hypot(hitPos[0] - target[0], hitPos[1] - target[1], hitPos[2] - target[2]) : null;
      return { lv, hitMs: ONSET + T, distAtHit: dist, survived: dist !== null && dist > R ? 1 : 0 }; },
  };
}
await ensureLoaded();
const out = [];
for (let s = s0; s <= s1; s++) for (const lv of LV) {
  const name = `swat${lv}`; CONDITIONS[name] = swat(lv);
  const r = await runCondition(name, 80000 + s, { cfg: { rewire: RULES } });
  const lead = r.firstJumpMs === null ? null : r.hitMs - r.firstJumpMs;
  const row = { seed: s, lv, jumpedBeforeHit: lead !== null && lead > 0 ? 1 : 0, leadMs: lead, survived: r.survived, distAtHit: r.distAtHit, jumps: r.jumps, gfMax: r.gfMax, takeoffMax: r.takeoffMax };
  out.push(row);
  console.log(`${BRAIN} seed ${s} l/v ${lv} ms: ${lead === null ? 'no jump' : lead > 0 ? `jumped ${lead.toFixed(0)} ms before the hit` : `jumped ${(-lead).toFixed(0)} ms after the hit`}, ${r.survived ? 'SURVIVED' : 'swatted'} (${r.distAtHit?.toFixed(2)} cm from impact)`);
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ brain: BRAIN, lv: LV, trials: out }, null, 1));
process.exit(0);
