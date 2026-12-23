// Does loomSteerTask depend on how long we look, and does it want the same window as optomotorTask?
//
// Round 14 found optomotorTask's index is an artefact of a short window; loomSteerTask at
// capability.mjs:71 is built from the same template -- a 1000-step baseline subtracted from a
// 2000-step window, read from the same steering DNs. But its stimulus is transient (the disc expands
// over 400 ms then holds) where the grating is sustained, so the two levers are separated here:
// settings B and C lengthen the baseline alone, D and E lengthen both.
//
// Diagnostic only: carries its own copy of the assay so the windows can be varied, imports nothing
// from capability.mjs, and changes no scored path.
//
//   node scripts/evolve/loomsteer_window.mjs --out public/data/evolve/fix/loomsteer_window.json
import fs from 'node:fs';
import path from 'node:path';
import { D, ORN_ALL, makeBrain, makeEyes, driveFromEyes, COLDIRS } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';

const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));

const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TURN_L = pop(DN_ROLES.turn, 1), TURN_R = pop(DN_ROLES.turn, 2);
const AZ = COLDIRS.map(d => d.map(([x, y]) => Math.atan2(y, x) * 180 / Math.PI));

// capability.mjs:71 loomSteerTask, with the two hardcoded window lengths lifted out as arguments.
// baseSteps 1000 and stimSteps 2000 reproduce the shipped assay exactly.
function loomSteerWindowed(cfg, seed, baseSteps, stimSteps) {
  const grey = new Float32Array(AZ[0].length).fill(0.5);
  const disc = (e, t, azc) => { const a = azc * Math.PI / 180, el = 10 * Math.PI / 180,
    c = [Math.cos(el) * Math.cos(a), Math.cos(el) * Math.sin(a), Math.sin(el)],
    r = (5 + 70 * Math.min(1, t / 0.4) ** 2) * Math.PI / 180;
    return Float32Array.from(COLDIRS[e], d => Math.acos(Math.min(1, d[0] * c[0] + d[1] * c[1] + d[2] * c[2])) < r ? 0.05 : 0.5); };
  const turn = azc => {
    const net = makeBrain({ ...cfg, seed }); net.setDrive(ORN_ALL, 6);
    const [e0, e1, vRest] = makeEyes(), eyes = [e0, e1]; const prev = new Uint32Array(D.N);
    const wm = ps => { let a = 0, w = 0; for (const [i, wt] of ps) { a += wt * (net.spikeCount[i] - prev[i]); w += wt; } return a / w; };
    const run = (steps, stim) => { prev.set(net.spikeCount);
      for (let s = 0; s < steps; s++) {
        if (s % 40 === 0) { const t = s * net.p.dt / 1000;
          for (let e = 0; e < 2; e++) { eyes[e].setInput(stim ? disc(e, t, azc) : grey); eyes[e].step(); }
          driveFromEyes(net, eyes, vRest); }
        net.step(); }
      return (wm(TURN_L) - wm(TURN_R)) / (steps * net.p.dt / 1000); };
    const b = run(baseSteps, false); return run(stimSteps, true) - b; };
  return (turn(-40) - turn(40)) / 2;
}

const SETTINGS = { A: [1000, 2000], B: [2000, 2000], C: [4000, 2000], D: [2000, 4000], E: [4000, 8000] };
const LOW = [4003, 4007, 4008, 4013, 4022, 4055];
const HIGH = [4000, 4001, 4002, 4004, 4005, 4009];
const REF_LOOMAWAY = JSON.parse(fs.readFileSync('scripts/evolve/reference.json')).loomAway;
const THRESH = 0.5 * REF_LOOMAWAY;   // capability.mjs:265 -- guard reads 1.000 at or above this
console.log('REF.loomAway', REF_LOOMAWAY, ' guard threshold', THRESH.toFixed(4));

const out = { thresh: THRESH, refLoomAway: REF_LOOMAWAY, settings: SETTINGS, low: LOW, high: HIGH, index: {} };
let done = 0, total = (LOW.length + HIGH.length) * Object.keys(SETTINGS).length;
for (const seed of [...LOW, ...HIGH]) {
  out.index[seed] = {};
  for (const [k, [b, s]] of Object.entries(SETTINGS)) {
    out.index[seed][k] = loomSteerWindowed(BASE, seed, b, s);
    process.stdout.write(`  ${++done}/${total}\r`); }
  const r = out.index[seed];
  console.log(String(seed).padEnd(6), Object.entries(r).map(([k, v]) => `${k} ${v >= 0 ? ' ' : ''}${v.toFixed(4)}`).join('  '), LOW.includes(seed) ? '[low]' : '[responder]');
}
fs.mkdirSync(path.dirname(opt('--out', 'public/data/evolve/fix/loomsteer_window.json')), { recursive: true });
fs.writeFileSync(opt('--out', 'public/data/evolve/fix/loomsteer_window.json'), JSON.stringify(out, null, 1));
console.log('\nwrote', opt('--out', 'public/data/evolve/fix/loomsteer_window.json'));
