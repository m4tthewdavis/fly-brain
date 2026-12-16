// Pong specialist search (docs/56-evolve-log.md, 2026-12-16 "Pong branch"). Same genome and CEM as evolve.mjs,
// but the objective is Pong itself (scripts/bench/pong.mjs, unchanged rules and readout). The starting brain's
// file is only read, never written, so the source brain (S5) is untouched.
//   node scripts/evolve/pong_evolve.mjs --init S5.json --out out.json [--gens 12] [--pop 16] [--evals 2]
//        [--balls 12] [--sd 0.4] [--only i,j,k] [--workers 4] [--continue] [--chunk k]
// --chunk k: run at most k generations in this call, save, and exit (so each call stays well under 2 h); the next
// call with --continue carries on. The final pick runs in the call that finishes the last generation.
// Fitness per ball: closeness of the paddle to the ball when it arrives, max(0, 1 - |ball - paddle| / 0.5);
// a hit scores about 0.74 or more. Shaped instead of hit/miss because 24 balls of hit/miss are too noisy to rank by.
// --fit gain (Pong v2, 2026-12-16): fitness is the paddle's advantage over a paddle that never moves, on the same balls
// (the ball's path does not depend on the paddle). Half from the second half of each ball's flight (by < 0.5): mean of
// (|ball - 0.5| - |ball - paddle|) / 0.5 per decision; half from arrival, the same difference at by = 0. A still
// paddle scores exactly 0, so doing nothing no longer earns the ~0.5 that 'close' gives it.
// --fit gainm (Pong v2.1, 2026-12-16): gain minus a stillness penalty, 0.5 * max(0, 0.2 - moving) / 0.2, where moving
// is the fraction of steps the paddle moves. A silent paddle scores -0.5, so it no longer wins by default when every
// moving candidate is worse than standing still (Q1 gen 1 leader scored exactly 0.000; team PD went fully silent).
// Training games use seeds 1000+ (fresh every generation, the same for every candidate in it). Pong seeds 1-10, the
// benchmark games, are never played during the search.
import fs from 'node:fs';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const W = process.argv.includes('--worker');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));

export async function pongEpisode(rules, seed, nball) {
  const { makeBrain, makeEyes, driveFromEyes, COLDIRS, ORN_ALL, D } = await import('../calib_eval.mjs');
  const { DN_ROLES } = await import('../../src/sim/motor.js');
  const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
  const TL = pop(DN_ROLES.turn, 1), TR = pop(DN_ROLES.turn, 2), DIRS = COLDIRS;
  const rng = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = 0.03, VY = 0.5, VP = 0.6, HALF = 0.1, EYE_BACK = 0.1, Z = 1;
  const draw = (e, bx, by, p) => { const fx = by + EYE_BACK, lx = p - bx, d = Math.hypot(fx, lx), c = [fx / d, lx / d, 0], ang = Math.atan(R / d);
    return Float32Array.from(DIRS[e], v => Math.acos(Math.min(1, v[0] * c[0] + v[1] * c[1] + v[2] * c[2])) < ang ? 0.05 : 0.5); };
  const r = rng(seed * 31337), st = { seed, hits: 0, balls: 0, close: 0, moves: 0, steps: 0, late: 0, lateN: 0, arrive: 0 };
  let p = 0.5, bx, by, vx; const serve = () => { bx = 0.2 + 0.6 * r(); by = 1; vx = (r() * 2 - 1) * 0.3; }; serve();
  const net = makeBrain({ ...BASE, seed: 70000 + seed, rewire: rules }); net.setDrive(ORN_ALL, 6);
  const e = makeEyes(), eyes = [e[0], e[1]], vRest = e[2], prev = new Uint32Array(D.N);
  const grey = new Float32Array(DIRS[0].length).fill(0.5);
  const wm = ps => { let a = 0, w = 0; for (const [i, wt] of ps) { a += wt * (net.spikeCount[i] - prev[i]); w += wt; } return a / w; };
  const window = inp => { prev.set(net.spikeCount); for (let s = 0; s < 120; s++) { if (s % 40 === 0) { for (let k = 0; k < 2; k++) { eyes[k].setInput(inp(k)); eyes[k].step(); } driveFromEyes(net, eyes, vRest); } net.step(); } return (wm(TL) - wm(TR)) / 0.06; };
  for (let k = 0; k < 17; k++) window(() => grey);
  const cal = []; for (let k = 0; k < 17; k++) cal.push(window(() => grey));
  const mu = cal.reduce((a, b) => a + b, 0) / cal.length, sd = Math.sqrt(cal.reduce((a, b) => a + (b - mu) ** 2, 0) / (cal.length - 1)) || 1, dt = 0.06;
  while (st.balls < nball) {
    const z = (window(k => draw(k, bx, by, p)) - mu) / sd, move = z > Z ? -1 : z < -Z ? 1 : 0;
    p = Math.max(HALF, Math.min(1 - HALF, p + move * VP * dt)); st.moves += move !== 0; st.steps++;
    bx += vx * dt; by -= VY * dt; if (bx < R) { bx = 2 * R - bx; vx = -vx; } if (bx > 1 - R) { bx = 2 * (1 - R) - bx; vx = -vx; }
    if (by > 0 && by < 0.5) { st.late += (Math.abs(bx - 0.5) - Math.abs(bx - p)) / 0.5; st.lateN++; }
    if (by <= 0) { st.balls++; const off = Math.abs(bx - p); st.hits += off <= HALF + R; st.close += Math.max(0, 1 - off / 0.5); st.arrive += (Math.abs(bx - 0.5) - off) / 0.5; serve(); }
  }
  st.close /= st.balls; st.gain = 0.5 * st.late / Math.max(1, st.lateN) + 0.5 * st.arrive / st.balls;
  st.gainm = st.gain - 0.5 * Math.max(0, 0.2 - st.moves / Math.max(1, st.steps)) / 0.2; return st;
}

if (W) {
  process.on('message', async ({ id, job }) => { try { process.send({ id, out: await pongEpisode(job.rules, job.seed, job.balls) }); } catch (err) { process.send({ id, error: String(err.stack || err) }); } });
} else {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, flag = k => args.includes(k);
  const { GENOMES, LO, HI, toRules } = await import('./genomes.mjs');
  const INIT = opt('--init', null), OUT = opt('--out', null), GENS = +opt('--gens', 12), POP = +opt('--pop', 16), EVALS = +opt('--evals', 2);
  const FIT = opt('--fit', 'close'), NB = +opt('--balls', 12), SD0 = +opt('--sd', 0.4), NW = +opt('--workers', 4), ONLY = opt('--only', null), CHUNK = +opt('--chunk', 1e9);
  if (!INIT || !OUT) { console.error('need --init and --out'); process.exit(1); }
  const GENOME = opt('--genome', 'brainsmell'), genes = GENOMES[GENOME], K = genes.length;
  // an init with fewer genes (a brainsmell brain under pongsplit) starts the extra genes at 0, i.e. unchanged; --init original starts every gene at 0
  const start = INIT === 'original' ? Array(K).fill(0) : JSON.parse(fs.readFileSync(INIT)).best.values.slice(0, K); while (start.length < K) start.push(0);
  const FROZEN = ONLY ? new Set([...Array(K).keys()].filter(i => !ONLY.split(',').map(Number).includes(i))) : new Set();
  const gauss = () => { const u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const clampV = v => Math.max(LO, Math.min(HI, v)), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  let mu = start.slice(), sd = start.map(() => SD0), best = null, G0 = 0; const history = [];
  if (flag('--continue') && fs.existsSync(OUT)) { const j = JSON.parse(fs.readFileSync(OUT));
    if (j.state) { mu = j.state.mu; sd = j.state.sd; G0 = j.state.gen + 1; best = j.best; history.push(...j.history); console.log(`continuing ${OUT} from generation ${G0}`); }
    else if (j.final) { console.log(`${OUT} is finished`); process.exit(0); } }
  const ws = [...Array(NW)].map(() => fork(fileURLToPath(import.meta.url), ['--worker']));
  const run = jobs => new Promise((res, rej) => { const out = new Array(jobs.length); let next = 0, done = 0;
    const give = w => { if (next >= jobs.length) return; const id = next++; w.once('message', m => { if (m.error) return rej(new Error(m.error)); out[id] = m.out; process.stderr.write(`\r  ${++done}/${jobs.length}   `); if (done === jobs.length) res(out); else give(w); }); w.send({ id, job: jobs[id] }); };
    ws.forEach(give); });
  const save = extra => fs.writeFileSync(OUT, JSON.stringify({ kind: 'pong', init: INIT, genome: GENOME, settings: { GENS, POP, EVALS, NB, SD0, ONLY, FIT }, best, history, ...extra }, null, 1));
  for (let g = G0; g < Math.min(GENS, G0 + CHUNK); g++) {
    const V = [...Array(POP)].map((_, n) => n === 0 ? (best ? best.values : mu.slice()) : mu.map((m, i) => FROZEN.has(i) ? m : clampV(m + sd[i] * gauss())));
    if (g === 0) V[1] = start.slice();   // the starting brain competes in generation 0
    const s0 = 1000 + ((Math.random() * 1e6) | 0);
    const rs = await run(V.flatMap(v => [...Array(EVALS)].map((_, k) => ({ rules: toRules(genes, v), seed: s0 + k, balls: NB }))));
    const scored = V.map((v, n) => { const r = rs.slice(EVALS * n, EVALS * n + EVALS); return { values: v, F: mean(r.map(x => x[FIT])), hits: mean(r.map(x => x.hits / x.balls)) }; }).sort((a, b) => b.F - a.F);
    best = scored[0]; const elite = scored.slice(0, Math.max(4, POP >> 2));
    mu = mu.map((_, i) => mean(elite.map(e => e.values[i])));
    sd = sd.map((_, i) => FROZEN.has(i) ? 0 : Math.max(0.1, Math.sqrt(mean(elite.map(e => (e.values[i] - mu[i]) ** 2)))));
    history.push({ gen: g, best: +best.F.toFixed(4), bestHits: +best.hits.toFixed(3), mean: +mean(scored.map(s => s.F)).toFixed(4) });
    console.log(`\ngen ${g} best ${best.F.toFixed(3)} (hits ${(100 * best.hits).toFixed(0)}%) mean ${mean(scored.map(s => s.F)).toFixed(3)}`);
    save({ state: { gen: g, mu, sd } });
  }
  if (G0 + CHUNK < GENS) { console.log(`chunk done at generation ${G0 + CHUNK - 1}; run again with --continue`); ws.forEach(w => w.kill()); process.exit(0); }
  // final pick: the last leader against the distribution mean, on 4 fresh training games each
  const cands = [best.values, mu.map(clampV)], s0 = 900000 + ((Math.random() * 1e5) | 0);
  const rs = await run(cands.flatMap(v => [0, 1, 2, 3].map(k => ({ rules: toRules(genes, v), seed: s0 + k, balls: NB }))));
  const fs2 = [0, 1].map(n => mean(rs.slice(4 * n, 4 * n + 4).map(x => x[FIT])));
  const pick = fs2[1] > fs2[0] ? 1 : 0; best = { values: cands[pick], F: fs2[pick], rules: toRules(genes, cands[pick]) };
  console.log(`final pick: ${pick ? 'distribution mean' : 'leader'} ${fs2.map(x => x.toFixed(3)).join(' vs ')}`);
  save({ final: true }); ws.forEach(w => w.kill()); process.exit(0);
}
