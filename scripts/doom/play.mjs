// The fly plays Doom (docs/57-doom.md). The game screen is projected onto the fly's two compound eyes:
// 721 ommatidial columns each, through the trained optic-lobe model (flyvis) into the connectome, exactly
// as the loom test in scripts/calib_eval.mjs drives it. The brain's own descending neurons press the buttons,
// read with the roles src/sim/motor.js gives them:
//   turn left / right   steering DNs (DNa02, DNa01, DNp09; ipsilateral), left minus right, as a z-score
//                       against the same brain's own resting imbalance, pressed beyond |z| > 1
//   attack              the looming-escape DNs (giant fibre DNp01 + takeoff DNp02/DNp04) above their own resting
//                       rate, as a z-score, beyond z > 1: the escape reflex pulls the trigger
//   move forward        walking DN drive (forward - 2 x MDN) above motor.js's 4 Hz walking threshold
// Nothing is trained or tuned for the game. Both brains get identical game seeds and noise seeds.
//
//   node scripts/doom/play.mjs --brain original|winner|file.json [--name label] --scenario defend_the_center|health_gathering
//        --seeds 1-12 [--mode fly|blind|random] [--record dir] [--out file.json]
//   blind: the eyes see only the first frame, all game long (does vision matter?)
//   random: no brain; each button pressed at random with probability 0.5
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { makeBrain, makeEyes, driveFromEyes, COLDIRS, ORN_ALL, D } from '../calib_eval.mjs';
import { DN_ROLES, READOUT } from '../../src/sim/motor.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const BRAIN = opt('--brain', 'original'), SCEN = opt('--scenario', 'defend_the_center'), MODE = opt('--mode', 'fly');
const [s0, s1] = opt('--seeds', '1-4').split('-').map(Number), SEEDS = [...Array(s1 - s0 + 1)].map((_, k) => s0 + k);
const RECORD = opt('--record', null), OUT = opt('--out', null), Z = +opt('--z', 1);
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
// --brain also takes an evolve JSON path; --name labels its files (default: the --brain value)
const NAME = opt('--name', BRAIN);
const RULES = BRAIN === 'original' ? [] : JSON.parse(fs.readFileSync(BRAIN === 'winner' ? 'public/data/evolve/v4_brainsmell.json' : BRAIN)).best.rules;

const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TL = pop(DN_ROLES.turn, 1), TR = pop(DN_ROLES.turn, 2), FWD = pop(DN_ROLES.forward), BACK = pop(DN_ROLES.backward), GF = D.byType('DNp01'), LOOM = [...pop(DN_ROLES.escape), ...pop(DN_ROLES.takeoff)];
const DIRS = COLDIRS.flatMap(d => d.map(([x, y, z]) => [Math.atan2(y, x) * 180 / Math.PI, Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI]));
const NC = COLDIRS[0].length;

function bridge() {
  const py = spawn('python3', ['scripts/doom/doom_env.py'], { stdio: ['pipe', 'pipe', 'inherit'] });
  const rl = readline.createInterface({ input: py.stdout }); const q = [];
  rl.on('line', l => q.shift()(JSON.parse(l)));
  return { send: m => new Promise(res => { q.push(res); py.stdin.write(JSON.stringify(m) + '\n'); }), close: () => { py.stdin.write('{"cmd":"close"}\n'); py.stdin.end(); return new Promise(r => py.on('exit', r)); } };
}
const rnd = (a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; });

async function episode(seed) {
  const env = bridge();
  let st = await env.send({ cmd: 'init', scenario: SCEN, seed, dirs: DIRS, ...(RECORD ? { record: `${RECORD}/${SCEN}_${NAME}_${MODE}_s${seed}.npz` } : {}) });
  // button layouts: [left, right, attack] for the fighting scenarios (basic strafes instead of turning);
  // [left, right, forward] for health_gathering; my_way_home adds two strafe buttons, never pressed
  const fight = !['health_gathering', 'my_way_home'].includes(SCEN), pad = SCEN === 'my_way_home' ? [0, 0] : [];
  const stats = { seed, steps: 0, left: 0, right: 0, attack: 0, forward: 0, gfSpikes: 0 };
  if (MODE === 'random') { const r = rnd(seed * 7919);
    while (!st.done) { const b = [r() < 0.5, r() < 0.5, r() < 0.5, ...pad].map(Number); stats.steps++; stats.left += b[0]; stats.right += b[1]; stats[fight ? 'attack' : 'forward'] += b[2]; const last = st; st = await env.send({ cmd: 'step', buttons: b, tics: 2 }); if (st.done) st.vars = last.vars; }
  } else {
    const net = makeBrain({ ...BASE, seed: 50000 + seed, rewire: RULES }); net.setDrive(ORN_ALL, 6);
    const [e0, e1, vRest] = makeEyes(), eyes = [e0, e1];
    const first = Float32Array.from(st.lum), see = lum => { for (let e = 0; e < 2; e++) eyes[e].setInput(Float32Array.from(lum.slice(e * NC, (e + 1) * NC))); };
    const prev = new Uint32Array(D.N);
    const wm = (ps, ms) => { let s = 0, w = 0; for (const [i, wt] of ps) { s += wt * (net.spikeCount[i] - prev[i]); w += wt; } return s / w / (ms / 1000); };
    const window = (steps) => { prev.set(net.spikeCount); for (let s = 0; s < steps; s++) { if (s % 40 === 0) { eyes[0].step(); eyes[1].step(); driveFromEyes(net, eyes, vRest); } net.step(); }
      const ms = steps * net.p.dt; return { turn: wm(TL, ms) - wm(TR, ms), fwd: wm(FWD, ms) - 2 * wm(BACK, ms), loom: wm(LOOM, ms), gf: GF.reduce((a, i) => a + net.spikeCount[i] - prev[i], 0) }; };
    // settle on the opening frame (1 s), then measure this brain's own resting steering imbalance (1 s)
    see(first); for (let k = 0; k < 17; k++) window(120);
    const cal = []; for (let k = 0; k < 17; k++) cal.push(window(120));
    const ms = x => { const m = x.reduce((a, b) => a + b, 0) / x.length; return [m, Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1)) || 1]; };
    const [mu, sd] = ms(cal.map(c => c.turn)), [lmu, lsd] = ms(cal.map(c => c.loom));
    stats.calib = { turnMu: +mu.toFixed(2), turnSd: +sd.toFixed(2), loomMu: +lmu.toFixed(2), loomSd: +lsd.toFixed(2) };
    while (!st.done) {
      if (MODE === 'fly') see(st.lum);
      const r = window(120), z = (r.turn - mu) / sd;
      const b = [z > Z ? 1 : 0, z < -Z ? 1 : 0, fight ? ((r.loom - lmu) / lsd > Z ? 1 : 0) : (r.fwd > READOUT.fwdThreshold ? 1 : 0), ...pad];
      stats.steps++; stats.left += b[0]; stats.right += b[1]; stats[fight ? 'attack' : 'forward'] += b[2]; stats.gfSpikes += r.gf;
      const last = st; st = await env.send({ cmd: 'step', buttons: b, tics: 2 }); if (st.done) st.vars = last.vars;
    }
  }
  await env.close();
  // the final step reports the score; health and kills are read from the last live state
  Object.assign(stats, { reward: st.total, tics: st.tic, dead: st.dead, kills: st.vars.KILLCOUNT ?? 0, ammoLeft: st.vars.AMMO2 ?? null, health: st.vars.HEALTH ?? null });
  return stats;
}

const res = [];
for (const s of SEEDS) { const t = Date.now(); const r = await episode(s); res.push(r);
  console.log(`${SCEN} ${NAME} ${MODE} seed ${s}: reward ${r.reward} kills ${r.kills} survived ${r.tics} tics dead ${r.dead} | L ${r.left} R ${r.right} ${!['health_gathering', 'my_way_home'].includes(SCEN) ? 'fire ' + r.attack : 'fwd ' + r.forward } of ${r.steps} | ${((Date.now() - t) / 1000).toFixed(0)} s`); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ brain: BRAIN, name: NAME, scenario: SCEN, mode: MODE, z: Z, episodes: res }, null, 1));
