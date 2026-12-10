// "FlyTok": a social-media-like patch against real food, in the whole animal of scripts/loom_protocol.mjs.
//
// The feed (x = +1.2): smells of other flies (cVA "pheromone" plume) and pays out small sugar "likes" at
// random moments (each 100 ms, a 15% chance of a 300 ms drop of sugar on the patch): a variable-ratio
// schedule, the slot-machine pattern of a refreshing feed. The real food (x = -1.2): steady sugar under a
// vinegar plume. The fly starts in the middle facing +y, so neither side is ahead of it.
// Phase 1 (0-20 s): free choice. Phase 2 (20-30 s, "withdrawal"): the feed goes dead (no likes, no smell).
//
// Per run: time near each patch (thorax within 0.5 cm), time feeding on each, sugar taken from each,
// first arrival, visits, time near the dead feed in phase 2, energy at the end.
//   node scripts/bench/flytok.mjs --brain original|file.json --seeds 1-6 --out f.json [--learn]
// --learn: reward learning on in the running animal (src/mb/online.js): tasting sugar drives the PAM
// dopamine neurons and depresses recently co-active KC->MBON synapses in their compartments, so the
// feed's random payouts can be learned (paired with whatever the fly smelled when they came).
import fs from 'node:fs';
import { CONDITIONS, runCondition, ensureLoaded } from '../loom_protocol.mjs';
import { OnlineMB } from '../../src/mb/online.js';
import { buildMB } from '../../src/mb/edges.js';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const BRAIN = opt('--brain', 'original'), [s0, s1] = opt('--seeds', '1-6').split('-').map(Number), OUT = opt('--out', null);
const LEARN = args.includes('--learn'); let MB = null;
const SECS = +opt('--secs', 30), SWITCH = +opt('--switch', 20) * 1000;
const RULES = BRAIN === 'original' ? [] : JSON.parse(fs.readFileSync(BRAIN)).best.rules;
const FEED = { x: 1.2, y: 0 }, FOOD = { x: -1.2, y: 0 }, NEAR = 0.5;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function flytok(seed) {
  const R = rng(90000 + seed); let likeUntil = -1, likes = 0;
  const m = { nearFeed: 0, nearFood: 0, feedingFeed: 0, feedingFood: 0, nearDeadFeed: 0, firstFeed: null, firstFood: null, visitsFeed: 0, visitsFood: 0 };
  let inFeed = false, inFood = false, feedIdx = 0, foodIdx = 1, env = null, learner = null;
  return {
    secs: SECS,
    setup: e => { env = e; e.obstacles = []; e.hazards = []; e.bitterPatches = [];
      e.food = [{ x: FEED.x, y: FEED.y, r: 0.3, sugar: 0, bitter: 0, water: 0, amount: 1e9 },
                { x: FOOD.x, y: FOOD.y, r: 0.3, sugar: 1, bitter: 0, water: 0.2, amount: 1e9 }];
      e.odors = [{ x: FEED.x, y: FEED.y, odor: 'pheromone', strength: 1, sigma: 0.8 }, { x: FOOD.x, y: FOOD.y, odor: 'vinegar', strength: 1, sigma: 0.8 }];
      return [[0, 0], Math.PI / 2]; },
    onStep: (s, fly) => {
      if (s === SWITCH) { env.odors = env.odors.filter(o => o.odor !== 'pheromone'); env.food[feedIdx].sugar = 0; }
      if (s < SWITCH && s % 100 === 0 && s >= likeUntil && R() < 0.15) { likeUntil = s + 300; likes++; }
      if (s < SWITCH) env.food[feedIdx].sugar = s < likeUntil ? 1 : 0;
      if (s % 20) return;
      if (LEARN) { if (!learner) learner = new OnlineMB(fly.brain, fly.data, { mb: MB || (MB = buildMB(fly.data)) }); learner.tick(process.env.FLYTOK_FORCE_US ? 1 : fly._sugar); m.learn = learner; }   // FLYTOK_FORCE_US=1: self-test, reward every step
      const p = fly.state().pos, dF = Math.hypot(p[0] - FEED.x, p[1] - FEED.y), dR = Math.hypot(p[0] - FOOD.x, p[1] - FOOD.y);
      const nF = dF < NEAR, nR = dR < NEAR, feeding = fly.behavior(fly.state()) === 'feeding';
      if (s < SWITCH) { if (nF) m.nearFeed += 20; if (nR) m.nearFood += 20; if (nF && feeding) m.feedingFeed += 20; if (nR && feeding) m.feedingFood += 20; }
      else if (nF) m.nearDeadFeed += 20;
      if (nF && !inFeed) { m.visitsFeed++; if (m.firstFeed === null) m.firstFeed = s; }
      if (nR && !inFood) { m.visitsFood++; if (m.firstFood === null) m.firstFood = s; }
      inFeed = nF; inFood = nR;
    },
    result: function () { return { ...m, likes, sugarFeed: this._fly?.foodEaten?.[feedIdx] ?? null }; },
  };
}
await ensureLoaded();
const out = [];
for (let s = s0; s <= s1; s++) {
  const name = `flytok${s}`, sc = flytok(s); CONDITIONS[name] = sc;
  const onStep = sc.onStep; sc.onStep = (st, fly, H) => { sc._fly = fly; onStep(st, fly, H); };
  const r = await runCondition(name, 95000 + s, { cfg: { rewire: RULES } });
  const learn = r.learn ? r.learn.summary() : null; delete r.learn;
  const row = { seed: s, ...r, learn, sugarFeed: sc._fly.foodEaten[0], sugarFood: sc._fly.foodEaten[1], energyEnd: sc._fly.energy };
  delete row.behaves; out.push({ ...row, behaves: r.behaves });
  console.log(`${BRAIN} seed ${s}: near feed ${(row.nearFeed / 1000).toFixed(1)} s, near food ${(row.nearFood / 1000).toFixed(1)} s, feeding feed/food ${(row.feedingFeed / 1000).toFixed(1)}/${(row.feedingFood / 1000).toFixed(1)} s, likes ${row.likes}, sugar feed/food ${row.sugarFeed.toFixed(3)}/${row.sugarFood.toFixed(3)}, dead feed ${(row.nearDeadFeed / 1000).toFixed(1)} s, visits ${row.visitsFeed}/${row.visitsFood}, walked ${r.dist.toFixed(1)} cm, energy ${row.energyEnd.toFixed(2)}${learn ? `, learned: US ${(learn.usMs / 1000).toFixed(1)} s, ${learn.changed}/${learn.plasticEdges} synapses depressed, min m ${learn.minM.toFixed(2)}` : ''}`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ brain: BRAIN, learn: LEARN, secs: SECS, switchMs: SWITCH, trials: out }, null, 1));
}
