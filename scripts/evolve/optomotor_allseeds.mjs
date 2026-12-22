// Round 15 diagnostic. Round 14 measured the long window on eighteen seeds chosen by their
// shipped-window behaviour, which is a selected sample. This runs setting D (4000/8000) on all
// sixty of seeds 4000-4059 to test whether the conclusion holds on an unselected set.
//
// Round 13 found that nine of the original fly's ten zero-scoring seeds in sixty are the optomotor
// guard reading exactly 0, and claimed repeats inside the assay would average the noise down. That
// claim is only true if something inside the assay is random given the seed. This script tests that
// first (E1), then measures the index at four window lengths on nine zero seeds and nine responders.
//
// It is a diagnostic only: it imports nothing from capability.mjs, writes nothing to reference.json,
// and changes no scored path. It carries its own copy of the assay so the window can be varied.
//
//   node scripts/evolve/optomotor_window.mjs --out public/data/evolve/r14/window.json
import fs from 'node:fs';
import path from 'node:path';
import { D, ORN_ALL, makeBrain, makeEyes, driveFromEyes, COLDIRS } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';

const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
// --genome file.json applies that genome's winning rules, so a rewired brain can be measured too.
const GF = opt('--genome', null);
if (GF) { BASE.rewire = JSON.parse(fs.readFileSync(GF)).best.rules; console.log('rewire:', BASE.rewire.length, 'rules from', GF); }

// identical to capability.mjs:53-55
const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TURN_L = pop(DN_ROLES.turn, 1), TURN_R = pop(DN_ROLES.turn, 2);
const AZ = COLDIRS.map(d => d.map(([x, y]) => Math.atan2(y, x) * 180 / Math.PI));

// capability.mjs:56 optomotorTask, with the two hardcoded window lengths lifted out as arguments.
// baseSteps 1000 and stimSteps 2000 reproduce the shipped assay exactly.
function optomotorWindowed(cfg, seed, baseSteps, stimSteps) {
  const grey = new Float32Array(AZ[0].length).fill(0.5);
  const turn = dir => {
    const net = makeBrain({ ...cfg, seed }); net.setDrive(ORN_ALL, 6);
    const [e0, e1, vRest] = makeEyes(), eyes = [e0, e1]; const prev = new Uint32Array(D.N);
    const wm = ps => { let a = 0, w = 0; for (const [i, wt] of ps) { a += wt * (net.spikeCount[i] - prev[i]); w += wt; } return a / w; };
    const run = (steps, stim) => { prev.set(net.spikeCount);
      for (let s = 0; s < steps; s++) {
        if (s % 40 === 0) { const t = s * net.p.dt / 1000;
          for (let e = 0; e < 2; e++) { eyes[e].setInput(stim ? Float32Array.from(AZ[e], az => 0.5 + 0.35 * (Math.sin(2 * Math.PI * (az - dir * 60 * t) / 30) >= 0 ? 1 : -1)) : grey); eyes[e].step(); }
          driveFromEyes(net, eyes, vRest); }
        net.step(); }
      return (wm(TURN_L) - wm(TURN_R)) / (steps * net.p.dt / 1000); };
    const b = run(baseSteps, false); return run(stimSteps, true) - b; };
  return (turn(1) - turn(-1)) / 2;
}

const SETTINGS = { D: [4000, 8000] };
const ZERO = [...Array(60)].map((_, i) => 4000 + i);
const ONE  = [];
const THRESH = 0.5 * 2.3333333333333317;   // the guard's denominator; index >= this reads 1.000

// E1: is a repeat at a fixed seed identical?
const r1 = optomotorWindowed(BASE, ZERO[0], 1000, 2000), r2 = optomotorWindowed(BASE, ZERO[0], 1000, 2000);
const r3 = optomotorWindowed(BASE, ONE[0], 1000, 2000), r4 = optomotorWindowed(BASE, ONE[0], 1000, 2000);
const e1 = { seedA: ZERO[0], a1: r1, a2: r2, seedB: ONE[0], b1: r3, b2: r4, identical: r1 === r2 && r3 === r4 };
console.log('E1 repeat at fixed seed identical:', e1.identical, `(${ZERO[0]}: ${r1} vs ${r2}; ${ONE[0]}: ${r3} vs ${r4})`);

const out = { thresh: THRESH, settings: SETTINGS, e1, index: {} };
let done = 0, total = (ZERO.length + ONE.length) * Object.keys(SETTINGS).length;
for (const seed of [...ZERO, ...ONE]) {
  out.index[seed] = {};
  for (const [k, [b, s]] of Object.entries(SETTINGS)) {
    out.index[seed][k] = optomotorWindowed(BASE, seed, b, s);
    process.stdout.write(`  ${++done}/${total}\r`); }
  const r = out.index[seed];
  console.log(String(seed).padEnd(6), Object.entries(r).map(([k, v]) => `${k} ${v >= 0 ? ' ' : ''}${v.toFixed(4)}`).join('  '), ZERO.includes(seed) ? '[zero]' : '[responder]');
}
fs.mkdirSync(path.dirname(opt('--out', 'public/data/evolve/r15/window.json')), { recursive: true });
fs.writeFileSync(opt('--out', 'public/data/evolve/r14/window.json'), JSON.stringify(out, null, 1));
console.log('\nwrote', opt('--out', 'public/data/evolve/r14/window.json'));
