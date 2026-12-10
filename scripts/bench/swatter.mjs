// Fly-swatter test: how early, if at all, does each brain react to an object approaching at
// constant speed? Not in the evolution objective (docs/58-benchmarks.md).
//
// An object of half-size l closing at speed v subtends a half-angle theta(t) = atan((l/v) / (tc - t))
// at time tc - t before collision, so the retinal image depends only on l/v (Fotowat et al. 2009;
// von Reyn et al. 2014). A swatter (about 5 cm half-width at about 5 m/s) has l/v of about 10 ms. A
// slow predator-like approach has 40-80 ms. Each approach starts when the dark disc is 5 deg in
// half-angle, grows to 85 deg at collision, and stays there for 200 ms. Before it, 300 ms of grey.
// The disc is centred at az +40 (left) or -40 (right), el 10, as in vision_bench.mjs's loom.
//
// Read from the connectome at its 0.5 ms step (the optic lobe updates every 20 ms, as in every other
// visual test here, so stimulus timing is quantised to 20 ms frames):
//   gfMs     time of the first giant-fibre (DNp01) spike before collision, ms (positive = before,
//            negative = after the hit, null = no spike by 200 ms after it). The giant fibre triggers the fast short-mode
//            takeoff (von Reyn et al. 2014).
//   gfDeg    the disc's half-angle at that spike
//   gfSpikes giant-fibre spikes per neuron from approach onset to collision
//   toMs     time before collision at which the takeoff DNs (DNp02, DNp04) first fire 6 spikes above
//            their own grey-period rate, summed over the population
//   away     steering-DN turn away from the disc during the approach, Hz (positive = away, as a real fly)
//   falseGF  giant-fibre spikes in the grey period (should be 0)
//
//   node scripts/bench/swatter.mjs --brain original|file.json --seeds 1-12 --lv 10,20,40,80 --out f.json
import fs from 'node:fs';
import { makeBrain, makeEyes, driveFromEyes, COLDIRS, ORN_ALL, D } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const BRAIN = opt('--brain', 'original'), [s0, s1] = opt('--seeds', '1-12').split('-').map(Number), OUT = opt('--out', null);
const LV = opt('--lv', '10,20,40,80').split(',').map(Number), EYE_MS = +opt('--eye-ms', 20);   // --eye-ms 5: optic lobe integrated at 5 ms (a check on the 20 ms frame)
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const RULES = BRAIN === 'original' ? [] : JSON.parse(fs.readFileSync(BRAIN)).best.rules;
const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TL = pop(DN_ROLES.turn, 1), TR = pop(DN_ROLES.turn, 2);
const GF = D.byType('DNp01'), TO = ['DNp02', 'DNp04'].flatMap(t => D.byType(t));
const DIRS = COLDIRS;
const grey = new Float32Array(DIRS[0].length).fill(0.5);
const GREY_MS = 300, HOLD_MS = 200, START_DEG = 5, END_DEG = 85;
const halfAngle = (lv, tToColl) => tToColl <= 0 ? END_DEG : Math.min(END_DEG, Math.atan(lv / tToColl) * 180 / Math.PI);
function disc(e, azc, deg) { const a = azc * Math.PI / 180, el = 10 * Math.PI / 180, c = [Math.cos(el) * Math.cos(a), Math.cos(el) * Math.sin(a), Math.sin(el)], r = deg * Math.PI / 180;
  return Float32Array.from(DIRS[e], d => Math.acos(Math.min(1, d[0] * c[0] + d[1] * c[1] + d[2] * c[2])) < r ? 0.05 : 0.5); }
function trial(seed, lv, azc) {
  const net = makeBrain({ ...BASE, seed, rewire: RULES }); net.setDrive(ORN_ALL, 6);
  const [e0, e1, vRest] = makeEyes(EYE_MS / 1000), eyes = [e0, e1]; const dt = net.p.dt, FRAME = Math.round(EYE_MS / dt);   // brain steps per eye update
  const approachMs = lv / Math.tan(START_DEG * Math.PI / 180), collMs = GREY_MS + approachMs, endMs = collMs + HOLD_MS;
  const steps = Math.round(endMs / dt), greySteps = Math.round(GREY_MS / dt), collStep = Math.round(collMs / dt);
  const sum = ix => ix.reduce((a, i) => a + net.spikeCount[i], 0);
  const turn = () => TL.reduce((a, [i, w]) => a + w * net.spikeCount[i], 0) / TL.reduce((a, [, w]) => a + w, 0) - TR.reduce((a, [i, w]) => a + w * net.spikeCount[i], 0) / TR.reduce((a, [, w]) => a + w, 0);
  let gf0 = 0, to0 = 0, turn0 = 0, turnG = 0, falseGF = 0, gfStep = null, toStep = null, gfColl = 0, toRest = 0;
  for (let s = 0; s < steps; s++) {
    if (s % FRAME === 0) { const tMs = s * dt; for (let e = 0; e < 2; e++) { eyes[e].setInput(tMs < GREY_MS ? grey : disc(e, azc, halfAngle(lv, collMs - tMs))); eyes[e].step(); } driveFromEyes(net, eyes, vRest); }
    if (s === greySteps) { falseGF = sum(GF); gf0 = falseGF; to0 = sum(TO); toRest = to0 / GREY_MS; turnG = turn(); turn0 = turnG; }
    net.step();
    if (s >= greySteps) {
      if (gfStep === null && sum(GF) > gf0) gfStep = s;
      if (toStep === null && sum(TO) - to0 - toRest * (s - greySteps) * dt >= 6) toStep = s;
      if (s === collStep) { gfColl = (sum(GF) - gf0) / GF.length; turnG = (turn() - turn0) / (approachMs / 1000) - turnG / (GREY_MS / 1000); }
    }
  }
  const before = st => st === null ? null : (collStep - st) * dt;
  const gfMs = before(gfStep);
  return { lv, azc, gfMs, gfDeg: gfMs === null ? null : halfAngle(lv, gfMs), gfAll: (sum(GF) - gf0) / GF.length, gfSpikes: gfColl, toMs: before(toStep), away: azc > 0 ? -turnG : turnG, falseGF };
}
const out = [];
for (let s = s0; s <= s1; s++) for (const lv of LV) { const L = trial(70000 + s, lv, 40), R = trial(70000 + s, lv, -40);
  const r = { seed: s, lv, left: L, right: R };
  out.push(r);
  const f = x => x === null ? '  —  ' : x.toFixed(0).padStart(5);
  console.log(`${BRAIN} seed ${s} l/v ${String(lv).padStart(3)} ms: GF ${f(L.gfMs)} ${f(R.gfMs)} ms before hit (${L.gfSpikes.toFixed(1)}/${R.gfSpikes.toFixed(1)} spikes), takeoff DNs ${f(L.toMs)} ${f(R.toMs)}, steer away ${L.away.toFixed(1)}/${R.away.toFixed(1)} Hz, false GF ${L.falseGF + R.falseGF}`); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ brain: BRAIN, lv: LV, trials: out }, null, 1));
