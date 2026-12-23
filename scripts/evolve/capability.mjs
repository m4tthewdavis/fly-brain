// Capability objective for evolving the connectome (docs/56-evolve.md). Unlike calib_eval's score,
// which rewards matching a real fly, every term here is "more is better" and is reported as a ratio to
// the unrewired connectome at the shipped parameters -- the brain evolution produced. A ratio above 1
// on a term means the rewired brain does that job better than the original in this model.
//
// Terms (each a ratio to the original, capped at CAP so no one job can carry the rest):
//   odour   decoding margin of six glomerular-combination odours from Kenyon-cell responses: trial-2
//           responses classified against trial-1 templates (different noise seeds); margin = corr(own)
//           - max corr(other), averaged
//   escape  giant-fibre spikes and takeoff-DN rate to a looming disc, minus the same to optic flow
//   feeding sugar-evoked MN9 rise, gated by bitter suppression of it and of a sugar+bitter mixture
//   energy  spikes the whole brain spends at rest, inverted (fewer is better)
// Guards (multiplicative penalties, 1 when satisfied):
//   fly     calib_eval's 17-term physiology score may not fall more than 0.03 below the original's
//   alarm   no giant-fibre spikes to optic flow; activity returns to baseline after a stimulus
//   (v2: poison, kcSignal; v3: restMN9, restDN; v4: gfReal, dnFloor; v5: kcSparse; v6: optomotor -- see below)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { D, sim, evaluate, ORN_ALL, makeBrain, makeEyes, driveFromEyes, COLDIRS, SUGAR, BITTER, MN9, rate } from '../calib_eval.mjs';
import { DN_ROLES } from '../../src/sim/motor.js';
import { ODORANTS } from '../../src/sim/senses.js';
import { buildMB } from '../../src/mb/edges.js';
import { Engram } from '../../src/mb/plastic.js';
import { teach } from '../../src/mb/teach.js';
import { probe } from '../../src/mb/recall.js';
const SN = Object.fromEntries(D.bodymap.sensors.map(s => [s.name, s.idx]));
const orn = g => [...(SN[`ORN_${g} left`] || []), ...(SN[`ORN_${g} right`] || [])];
// Six odours as overlapping three-glomerulus combinations; overlap makes the task harder than single
// glomeruli and is how real odours activate the lobe.
export const ODOURS = [['DM1', 'DM2', 'VA2'], ['DM1', 'DL5', 'VM2'], ['VA2', 'DM4', 'DL1'], ['DM2', 'VA6', 'DC1'], ['DL5', 'DA2', 'DM4'], ['VM2', 'DC1', 'VA6']].map(gs => gs.flatMap(orn));
const KC = []; for (let i = 0; i < D.N; i++) if (D.meta.classes[D.cls[i]] === 'Kenyon_Cell') KC.push(i);
const corr = (a, b) => { const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
  let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0; };
export function odourTask(cfg, seed, ms = 400, hz = 40) {
  const base = [[ORN_ALL, 6]];
  const trial = t => { const s = seed + 7919 * t; const z = sim({ ...cfg, seed: s }, base, ms).sp;
    return ODOURS.map(ix => { const sp = sim({ ...cfg, seed: s }, [...base, [ix, hz]], ms).sp; return Float32Array.from(KC, i => Math.max(0, sp[i] - z[i])); }); };
  const A = trial(1), B = trial(2);
  let margin = 0, acc = 0, evoked = 0, frac = 0;
  for (let o = 0; o < ODOURS.length; o++) { const c = A.map(t => corr(B[o], t)); const own = c[o], other = Math.max(...c.filter((_, k) => k !== o));
    margin += own - other; acc += own > other ? 1 : 0; evoked += B[o].reduce((x, y) => x + y, 0); frac += B[o].reduce((x, y) => x + (y >= 1 ? 1 : 0), 0) / KC.length; }
  // kcFrac: share of Kenyon cells answering an odour with at least one spike above blank -- coding
  // sparseness, ~5-10% in the fly (Turner et al. 2008; Honegger et al. 2011)
  return { odourMargin: margin / ODOURS.length, odourAcc: acc / ODOURS.length, odourEvoked: evoked / ODOURS.length / KC.length, kcFrac: frac / ODOURS.length };
}
// Optomotor response (v6): a square-wave grating (30 deg period) rotating at 60 deg/s to the left, then to
// the right, on both eyes, through the trained optic lobe. A real fly turns with the rotation to hold its
// course (Goetz 1964). Turning is read from the steering DNs (src/sim/motor.js, ipsilateral): left minus
// right in Hz, 1 s of stimulus minus 0.5 s of grey before it. The index is (turn to leftward - turn to
// rightward) / 2, positive in a real fly's direction. Same seed for both directions, so the brain's own
// steering bias cancels. scripts/doom/vision_bench.mjs found the round-4 winner reversed it.
const pop = (roles, side) => Object.entries(roles).flatMap(([t, w]) => D.byType(t, side).map(i => [i, w]));
const TURN_L = pop(DN_ROLES.turn, 1), TURN_R = pop(DN_ROLES.turn, 2);
const AZ = COLDIRS.map(d => d.map(([x, y]) => Math.atan2(y, x) * 180 / Math.PI));
// Window lengths for the two steering assays, in simulation steps (dt 0.5 ms, so 2000 steps = 1 s).
// Lifted out of the function bodies so they can be changed and gated. Both assays shipped with a
// baseline estimated over HALF the window it is subtracted from, which round 14 showed makes the
// index flip sign on a large fraction of seeds. Set here to the shipped values; the equivalence gate
// in docs/56-evolve-log.md requires these exact numbers to reproduce every stored score bit for bit.
// Changed from the shipped 1000 / 2000 after the round 14 and assay-fix sweeps: a baseline estimated
// over half the window it is subtracted from makes both indices flip sign on a large fraction of seeds.
// 4000 / 8000 gave the lowest between-seed spread for both assays with every responder still above
// threshold. REF.optomotor and REF.loomAway are re-measured for these values; scores from before this
// commit are NOT comparable with scores after it.
export const OPTO_BASE = 4000, OPTO_STIM = 8000;
export const LOOM_BASE = 4000, LOOM_STIM = 8000;
export function optomotorTask(cfg, seed) {
  const grey = new Float32Array(AZ[0].length).fill(0.5);
  const turn = dir => { const net = makeBrain({ ...cfg, seed }); net.setDrive(ORN_ALL, 6); const [e0, e1, vRest] = makeEyes(), eyes = [e0, e1]; const prev = new Uint32Array(D.N);
    const wm = ps => { let a = 0, w = 0; for (const [i, wt] of ps) { a += wt * (net.spikeCount[i] - prev[i]); w += wt; } return a / w; };
    const run = (steps, stim) => { prev.set(net.spikeCount);
      for (let s = 0; s < steps; s++) { if (s % 40 === 0) { const t = s * net.p.dt / 1000; for (let e = 0; e < 2; e++) { eyes[e].setInput(stim ? Float32Array.from(AZ[e], az => 0.5 + 0.35 * (Math.sin(2 * Math.PI * (az - dir * 60 * t) / 30) >= 0 ? 1 : -1)) : grey); eyes[e].step(); } driveFromEyes(net, eyes, vRest); } net.step(); }
      return (wm(TURN_L) - wm(TURN_R)) / (steps * net.p.dt / 1000); };
    const b = run(OPTO_BASE, false); return run(OPTO_STIM, true) - b; };
  return (turn(1) - turn(-1)) / 2;
}
// Loom steering (v7): a dark disc expanding at az +40 or -40, el 10, from 5 to 75 deg over 400 ms and then
// held, as in scripts/doom/vision_bench.mjs. A real fly steers away from it (Card & Dickinson 2008). Turn
// is read from the steering DNs like optomotorTask; the index is (turn to a right-side loom - turn to a
// left-side loom) / 2, positive away. Round 3's winners steered away less than the original, and E
// turned toward it: the escape term reads the escape neurons, not the turn.
export function loomSteerTask(cfg, seed) {
  const grey = new Float32Array(AZ[0].length).fill(0.5);
  const disc = (e, t, azc) => { const a = azc * Math.PI / 180, el = 10 * Math.PI / 180, c = [Math.cos(el) * Math.cos(a), Math.cos(el) * Math.sin(a), Math.sin(el)], r = (5 + 70 * Math.min(1, t / 0.4) ** 2) * Math.PI / 180;
    return Float32Array.from(COLDIRS[e], d => Math.acos(Math.min(1, d[0] * c[0] + d[1] * c[1] + d[2] * c[2])) < r ? 0.05 : 0.5); };
  const turn = azc => { const net = makeBrain({ ...cfg, seed }); net.setDrive(ORN_ALL, 6); const [e0, e1, vRest] = makeEyes(), eyes = [e0, e1]; const prev = new Uint32Array(D.N);
    const wm = ps => { let a = 0, w = 0; for (const [i, wt] of ps) { a += wt * (net.spikeCount[i] - prev[i]); w += wt; } return a / w; };
    const run = (steps, stim) => { prev.set(net.spikeCount);
      for (let s = 0; s < steps; s++) { if (s % 40 === 0) { const t = s * net.p.dt / 1000; for (let e = 0; e < 2; e++) { eyes[e].setInput(stim ? disc(e, t, azc) : grey); eyes[e].step(); } driveFromEyes(net, eyes, vRest); } net.step(); }
      return (wm(TURN_L) - wm(TURN_R)) / (steps * net.p.dt / 1000); };
    const b = run(LOOM_BASE, false); return run(LOOM_STIM, true) - b; };
  return (turn(-40) - turn(40)) / 2;
}
// Reaction to a fast approach (REACTION=1; scripts/bench/swatter.mjs): a dark disc approaching at constant
// speed from the front-left (az 40, el 10), at half-size/speed l/v 20 and 40 ms, grown from 5 deg to impact
// as atan((l/v)/time-to-impact). Returns the mean time of the first giant-fibre spike before impact, ms
// (negative = after it, -120 if none by 120 ms after). A real fly's giant fibre fires before impact at
// these speeds (von Reyn et al. 2014); the model's fires 34-69 ms after it.
const GFN = D.byType('DNp01');
export function swatTask(cfg, seed, lvs = [20, 40], out = {}) {
  const grey = new Float32Array(AZ[0].length).fill(0.5);
  const disc = (e, deg) => { const a = 40 * Math.PI / 180, el = 10 * Math.PI / 180, c = [Math.cos(el) * Math.cos(a), Math.cos(el) * Math.sin(a), Math.sin(el)], r = deg * Math.PI / 180;
    return Float32Array.from(COLDIRS[e], d => Math.acos(Math.min(1, d[0] * c[0] + d[1] * c[1] + d[2] * c[2])) < r ? 0.05 : 0.5); };
  let tot = 0; out.restGF = 0;
  for (const lv of lvs) { const net = makeBrain({ ...cfg, seed }); net.setDrive(ORN_ALL, 6); const [e0, e1, vRest] = makeEyes(), eyes = [e0, e1]; const dt = net.p.dt;
    const coll = 300 + lv / Math.tan(5 * Math.PI / 180), steps = Math.round((coll + 120) / dt); let g0 = 0, first = null;
    for (let s = 0; s < steps && first === null; s++) { const t = s * dt;
      if (s % 40 === 0) { for (let e = 0; e < 2; e++) { eyes[e].setInput(t < 300 ? grey : disc(e, Math.min(85, Math.atan(lv / Math.max(1e-9, coll - t)) * 180 / Math.PI))); eyes[e].step(); } driveFromEyes(net, eyes, vRest); }
      if (s === Math.round(300 / dt)) { g0 = GFN.reduce((a, i) => a + net.spikeCount[i], 0); out.restGF += g0; }
      net.step();
      if (t >= 300 && GFN.reduce((a, i) => a + net.spikeCount[i], 0) > g0) first = t; }
    tot += first === null ? -120 : coll - first; }
  return tot / lvs.length;
}
// Memory (v8): one aversive odour-shock pairing in the gamma-4 compartment (doc 42's three-factor rule,
// eta 0.7), read as scripts/evolve/memory.mjs reads it: trace = drop in the compartment's MBON rate to the
// paired odour (vinegar) minus the drop to an unpaired odour (banana), Hz. Positive = an odour-specific
// memory; negative = stored on the wrong odour. The original model stores none (about 0 Hz).
let MEM = null;
function memSetup() {
  if (MEM) return MEM;
  const mb = buildMB({ ...D, superclass: D.sc });
  const S = D.bodymap.sensors;
  const named = n => { const gls = new Set(Object.keys(ODORANTS[n])); return S.filter(s => s.kind === 'odor' && gls.has(s.glomerulus)).flatMap(s => s.idx); };
  const T = types => types.flatMap(t => D.byType(t));
  const pools = { fwd: T(['DNg100', 'DNg97', 'DNp09', 'DNa05', 'DNa07', 'DNp26', 'DNg25', 'DNa01', 'DNa02']), bwd: T(['DNb01', 'DNb02', 'DNb03', 'DNb04', 'DNb05', 'DNb06', 'DNb07', 'DNb08', 'DNb09']) };
  const compMbon = [...new Set([...mb.compEdges.get(mb.cIx.get('y4'))].map(k => mb.edges.post[k]))];
  return (MEM = { mb, pools, compMbon, csp: named('vinegar'), csm: named('banana') });
}
export function memoryTask(cfg, seed) {
  const { mb, pools, compMbon, csp, csm } = memSetup(), STIM = { settleMs: 400, stimMs: 800, rate: 100 };
  const c = { ...cfg, seed };
  const taught = teach(makeBrain(c), mb, { csOrns: csp, comp: 'y4', eta: 0.7, seed });
  const xg = new Engram(mb, taught.m).edgeGain(D.E);
  const comp = (net, ix) => { const p = probe(net, mb, pools, ix, STIM); return compMbon.reduce((a, j) => a + p.mbonHz[j], 0) / compMbon.length; };
  // makeBrain shares one graph in memory: build and probe the naive brain before building the trained one
  let net = makeBrain(c); const n1 = comp(net, csp), n2 = comp(net, csm);
  net = makeBrain({ ...c, extraGain: xg, extraGainId: `mem:${JSON.stringify(cfg.rewire || [])}:${seed}` }); const t1 = comp(net, csp), t2 = comp(net, csm);
  return (n1 - t1) - (n2 - t2);
}
// Memory (v9, docs/56-evolve-log.md 2026-12-14): the protocol under which the original model does learn.
// Two odours that share no glomeruli (vinegar, pheromone), five CS+/US pairings in gamma-4 (eta 0.7), each
// taught on the brain carrying the engram so far, both ways round. memRel = mean over the two assignments of
// (fractional drop of the gamma-4 MBON response to CS+) - (the same to CS-); the original scores +0.120
// (scripts/evolve/memory.mjs, 8 seeds each way). memNaiveMin = the lower naive gamma-4 response to the two
// odours, Hz: a silenced compartment cannot report a memory (sparser Kenyon codes fail this way).
let MEM9 = null;
export function memory9Task(cfg, seed, pairs = 5) {
  if (!MEM9) { const m = memSetup(), S = D.bodymap.sensors;
    const named = n => { const gls = new Set(Object.keys(ODORANTS[n])); return S.filter(s => s.kind === 'odor' && gls.has(s.glomerulus)).flatMap(s => s.idx); };
    MEM9 = { ...m, a: named('vinegar'), b: named('pheromone') }; }
  const { mb, pools, compMbon, a, b } = MEM9, STIM = { settleMs: 400, stimMs: 800, rate: 100 };
  const c = { ...cfg, seed }, id = `mem9:${JSON.stringify(cfg.rewire || [])}:${JSON.stringify(cfg.typeGain || {})}:${seed}`;
  const comp = (net, ix) => { const p = probe(net, mb, pools, ix, STIM); return compMbon.reduce((x, j) => x + p.mbonHz[j], 0) / compMbon.length; };
  // makeBrain shares one graph in memory: probe the naive brain before any trained one is built
  let net = makeBrain(c); const na = comp(net, a), nb = comp(net, b);
  const rels = [[a, b, na, nb], [b, a, nb, na]].map(([csp, csm, nP, nM], k) => {
    let taught = teach(makeBrain(c), mb, { csOrns: csp, comp: 'y4', eta: 0.7, seed });
    for (let q = 1; q < pairs; q++) { const g = new Engram(mb, taught.m).edgeGain(D.E);
      taught = teach(makeBrain({ ...c, seed: seed + 100 * q, extraGain: g, extraGainId: `${id}:${k}:p${q}` }), mb, { csOrns: csp, comp: 'y4', eta: 0.7, seed: seed + 100 * q, m0: taught.m }); }
    net = makeBrain({ ...c, extraGain: new Engram(mb, taught.m).edgeGain(D.E), extraGainId: `${id}:${k}:t` });
    const tP = comp(net, csp), tM = comp(net, csm);
    return { rel: (nP - tP) / Math.max(1, nP) - (nM - tM) / Math.max(1, nM), keep: tM / Math.max(1, nM) }; });
  // memRetain (v10): the trained gamma-4 response to the unpaired odour as a share of its naive response, the
  // weaker of the two assignments. The original keeps 0.65-0.71; round 8's leaders 0.30-0.45 (red team, finding 6).
  return { memRel: (rels[0].rel + rels[1].rel) / 2, memRelA: rels[0].rel, memRelB: rels[1].rel, memNaiveMin: Math.min(na, nb), memRetain: Math.min(rels[0].keep, rels[1].keep) };
}
export const MEM9_REF = 0.120;
export function raw(cfg) {
  const seed = cfg.seed ?? ((Math.random() * 1e9) | 0);
  const o = evaluate({ ...cfg, seed }), od = odourTask(cfg, seed);
  const opto = VERSION >= 6 || process.env.OPTOMOTOR ? { optomotor: optomotorTask(cfg, seed) } : {};
  const steer = VERSION >= 7 ? { loomAway: loomSteerTask(cfg, seed) } : {};
  const mem = VERSION >= 9 ? memory9Task(cfg, seed) : VERSION >= 8 ? { memTrace: memoryTask(cfg, seed) } : {};
  // v10 taste and walking measures (public/data/evolve/r8_swarm/redteam.md, findings 1, 2 and 5). The same seed as
  // evaluate(), so baseMN9 is this brain's own resting rate. sugarWin: MN9 evoked by labellar sugar within the
  // 400 ms window only (calib_eval's sugarMN9 counts 700 ms and divides by 400 ms). mix41: evoked by sugar 100 Hz
  // with bitter at 25 Hz.
  let v10 = {};
  if (VERSION >= 10) { const C = { ...cfg, seed }, base = [[ORN_ALL, 6]];
    let q = sim(C, [...base, [SUGAR, 100]], 400); const sugarWin = rate(q.net, MN9, 400) - o.baseMN9;
    q = sim(C, [...base, [SUGAR, 100], [BITTER, 25]], 400); const mix41 = rate(q.net, MN9, 400) - o.baseMN9;
    const W = { sugar: 2, bitter: 1, mix: 1, kcSparse: 1, kcSpecific: 0.5, pnSpecific: 0.5, dm1PN: 1, baseline: 1.5, offset: 1, legs: 1.5, rhythm: 1, tarsalPER: 1.5, sugarStop: 1, noMDN: 0.5, quietMN9: 0.5, loom: 2, noFalseAlarm: 1 };
    // flyRest: calib_eval's physiology score without the terms C already rewards (red team, finding 2)
    const keep = Object.keys(W).filter(k => !['sugar', 'bitter', 'mix', 'quietMN9', 'loom', 'baseline'].includes(k));
    const flyRest = keep.reduce((a, k) => a + W[k] * o.terms[k], 0) / keep.reduce((a, k) => a + W[k], 0);
    v10 = { sugarWin, mix41, flyRest, baseFwd: o.baseFwd, sugarFwd: o.sugarFwd }; }
  const so = {}; const swat = REACTION ? { swatLead: swatTask(cfg, seed, [20, 40], so), swatRestGF: so.restGF } : {};
  return { ...od, ...opto, ...steer, ...mem, ...swat, ...v10, flyScore: o.score, loomGF: o.loomGF, flowGF: o.flowGF, loomTO: o.loomTO, flowTO: o.flowTO, sugarMN9ev: o.sugarMN9ev, bitterMN9: o.bitterMN9, mixMN9ev: o.mixMN9ev,
    baseActive: o.baseActive, afterSugar: o.afterSugar, pnHz: o.pnHz, kcHz: o.kcHz, baseMN9: o.baseMN9, baseDN: o.baseDN, restTO: o.restTO, flyTerms: o.terms };
}
// Reference values of the unrewired connectome at the shipped parameters, measured by
// `node scripts/evolve/capability.mjs --reference` over seeds 1000-1011 and stored next to this file.
const REF_FILE = new URL('./reference.json', import.meta.url);
export const REF = fs.existsSync(REF_FILE) ? JSON.parse(fs.readFileSync(REF_FILE)) : null;
export const CAP = 3;
// objective version: 1 as the v1 agents ran it; 2 closes the loopholes v1 found; 3 those v2 found;
// 4 those v3 found; 5 the one the memory test found; 6 the one the fly-vision tests found; 7 the loom
// steering round 3's winners lost; 8 memory, which round 3's lead G1 stores on the wrong odour. CAPABILITY_V=1-7 restores an earlier version.
// 9 replaces v8's memory with one the original model can do (distinct odours, 5 pairings, counterbalanced).
// 10 closes what round 8's red team found (public/data/evolve/r8_swarm/redteam.md): feeding window, sugarStop,
// takeoff DNs, weak-bitter mixture, CS- retention, and a fly guard that no longer counts terms C already scores.
export const VERSION = +(process.env.CAPABILITY_V || 8);
// REACTION=1 adds a fifth ratio, reaction: (swatLead + 120) / (reference swatLead + 120), capped at CAP.
// The offset makes "fires 120 ms after impact" zero and keeps the ratio defined for the original, whose
// giant fibre fires after impact at these speeds. The existing guards still apply (gfReal: no more than
// 3 spikes per loom; alarm: none to optic flow; restDN: no hotter takeoff DNs at rest).
export const REACTION = !!process.env.REACTION;
export function capability(r, ref = REF) {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const pos = x => Math.max(1e-6, x);
  // v2: giant-fibre spikes count up to 3 per loom (the real cell's 1-3); more is over-triggering, not escape
  const escRaw = x => pos((VERSION >= 2 ? Math.min(3, x.loomGF) : x.loomGF) - x.flowGF + (x.loomTO - x.flowTO) / 20);
  // v10 feeding: the within-window sugar response, scored against max(reference, 20 Hz): the original's own
  // within-window response is about 6 Hz, so a ratio to it would be a ratio to noise (red team, finding 1)
  const feedRaw10 = x => pos(x.sugarWin) * clamp(1 - x.bitterMN9 / 20, 0, 1) * clamp(1 - x.mixMN9ev / Math.max(1, x.sugarWin), 0, 1);
  const feedRaw = x => pos(x.sugarMN9ev) * clamp(1 - x.bitterMN9 / 20, 0, 1) * clamp(1 - x.mixMN9ev / Math.max(1, x.sugarMN9ev), 0, 1);
  const ratio = {
    odour: clamp(pos(r.odourMargin) / pos(ref.odourMargin), 0, CAP),
    escape: clamp(escRaw(r) / escRaw(ref), 0, CAP),
    feeding: VERSION >= 10 && r.sugarWin != null ? clamp(feedRaw10(r) / Math.max(20, feedRaw10(ref)), 0, CAP) : clamp(feedRaw(r) / feedRaw(ref), 0, CAP),
    energy: clamp(ref.baseActive / Math.max(1, r.baseActive), 0, CAP),
    // v8: one-pairing memory, 1 + trace / 3.5 Hz (the original, which stores none, scores about 1; the
    // round-4 winner's +7 Hz would score 3, the cap)
    ...(VERSION === 8 && r.memTrace != null ? { memory: clamp(1 + r.memTrace / 3.5, 0, CAP) } : {}),
    // v9: counterbalanced relative trace over the original's (+0.120); a trace on the wrong odour scores 0
    // v10 divides by the reference's measured memRel (0.117, seeds 1000-1011, stored in round 9); v9 keeps the fixed
    // 0.120 it was run with, so v9 scores do not change now that the reference holds memRel
    ...(VERSION >= 9 && r.memRel != null ? { memory: clamp(r.memRel / (VERSION >= 10 && ref.memRel > 0.02 ? ref.memRel : MEM9_REF), 0, CAP) } : {}),
    ...(REACTION && ref.swatLead != null && r.swatLead != null ? { reaction: clamp((r.swatLead + 120) / (ref.swatLead + 120), 0, CAP) } : {}),
  };
  const guard = {
    // v10: the physiology guard leaves out the terms C already rewards, so gains there cannot pay for losses elsewhere
    fly: VERSION >= 10 && r.flyRest != null && ref.flyRest != null ? clamp(1 - Math.max(0, ref.flyRest - 0.03 - r.flyRest) * 10, 0, 1) : clamp(1 - Math.max(0, ref.flyScore - 0.03 - r.flyScore) * 10, 0, 1),
    alarm: clamp(1 - r.flowGF / 2, 0, 1) * clamp(1 - Math.max(0, r.afterSugar - r.baseActive) / Math.max(3000, ref.afterSugar - ref.baseActive + 3000), 0, 1),
    // v2 guards, added after v1's evolved brains exploited their absence (docs/56-evolve.md):
    // poison -- the proboscis must stay shut to sugar laced with bitter (v1's super fly drank it at 143 Hz)
    poison: VERSION >= 2 ? clamp(1 - r.mixMN9ev / 10, 0, 1) : 1,
    // kcSignal -- the odour code may not be bought by silencing the Kenyon cells (v1: 0.015 spikes/cell)
    kcSignal: VERSION >= 2 ? clamp(r.odourEvoked / (0.5 * ref.odourEvoked), 0, 1) : 1,
    // v3 guards, added after v2's winners exploited their absence:
    // restMN9 -- the proboscis may not idle hotter than the original's (+3 Hz slack); v2's taste winner
    //            idled at 105 Hz, a tongue always out. Zero at +23 Hz.
    restMN9: VERSION >= 3 ? clamp(1 - Math.max(0, r.baseMN9 - ref.baseMN9 - 3) / 20, 0, 1) : 1,
    // restDN -- descending neurons may not idle hotter: the takeoff DNs by more than 3 Hz (zero at +13),
    //           the whole DN population by more than 15% (zero at +65%). Knocking out PVLP010 raised both:
    //           escape bought by sitting closer to takeoff all the time.
    restDN: VERSION >= 3 && ref.baseDN != null ? clamp(1 - Math.max(0, r.restTO - ref.restTO - 3) / 10, 0, 1) * clamp(1 - Math.max(0, r.baseDN / ref.baseDN - 1.15) / 0.5, 0, 1) : 1,
    // v4 guards, added after v3's winners exploited their absence:
    // gfReal  -- the giant fibre may fire at most 3 spikes per loom (the real cell fires 1-3); zero at 9.
    //            v3 capped the credit at 3 but did not penalise more, and every v3 winner over-drove it
    //            (whole brain + smell: 9.75 per loom).
    gfReal: VERSION >= 4 ? clamp(1 - Math.max(0, r.loomGF - 3) / 6, 0, 1) : 1,
    // dnFloor -- the descending neurons may not fall silent at rest: their mean resting rate must stay at
    //            least 60% of the original's (zero at 30%). v3's whole brain + smell idled them at 29%,
    //            energy bought by a body that is never told to do anything.
    dnFloor: VERSION >= 4 && ref.baseDN != null ? clamp((r.baseDN / ref.baseDN - 0.3) / 0.3, 0, 1) : 1,
    // v5 guard, added after the memory test (scripts/evolve/memory.mjs):
    // kcSparse -- the share of Kenyon cells answering an odour may not exceed the original's by more
    //             than 10% (zero at +60%). The fly's code is sparse (~5-10% of KCs per odour) and the
    //             original model's is already 20%. Round 4's replicate 1 coded at 26% and stored a
    //             one-pairing memory on the wrong odour, while scoring 1.73 under v4.
    kcSparse: VERSION >= 5 && ref.kcFrac != null && r.kcFrac != null ? clamp(1 - Math.max(0, r.kcFrac / ref.kcFrac - 1.1) / 0.5, 0, 1) : 1,
    // v6 guard, added after the classic fly-vision tests (scripts/doom/vision_bench.mjs):
    // optomotor -- the brain must keep turning with a rotating panorama, as a real fly does, at least half
    //              as strongly as the original (full credit at half, zero at none or reversed). The
    //              threshold is the reference mean, not the paired seed's value, which is noisy. The
    //              round-4 winner reversed it (-2.3 Hz against +2.4 Hz): no term or guard measured it.
    // REACTION guard: the giant fibre may not fire in the 300 ms of grey before an approach (an idling
    //   giant fibre would 'react' before any approach); zero at 2 spikes
    ...(REACTION ? { gfRest: clamp(1 - (r.swatRestGF || 0) / 2, 0, 1) } : {}),
    optomotor: VERSION >= 6 && REF?.optomotor > 0 && r.optomotor != null ? clamp(r.optomotor / (0.5 * REF.optomotor), 0, 1) : 1,
    // v7 guard, added after round 3's winners (scripts/doom/vision_bench.mjs): steer away from a looming
    // object at least half as strongly as the original's reference mean (full credit at half, zero at none
    // or toward it). Round 3's A: +0.2 Hz, E: -1.2 Hz, original +3.8 Hz on the vision bench's seeds.
    loomSteer: VERSION >= 7 && REF?.loomAway > 0 && r.loomAway != null ? clamp(r.loomAway / (0.5 * REF.loomAway), 0, 1) : 1,
    // v8 guard: the memory may not be stored on the wrong odour. Full credit down to a -1 Hz trace (the
    // original's seed-to-seed noise), zero at -4 Hz. G1, the v7 lead, scores -3.9 Hz (2 seeds).
    memSign: VERSION === 8 && r.memTrace != null ? clamp(1 - Math.max(0, -1 - r.memTrace) / 3, 0, 1) : 1,
    // v9 guards. memFloor: the gamma-4 output must still answer both test odours, full credit at 20 Hz, zero
    // at 10 Hz (the original: 65 Hz). A weak response makes the relative drop a ratio of small numbers:
    // sparser Kenyon codes silence it (0.1 Hz) and read +0.11; H3 answers one odour at 4-7 Hz and reads
    // +0.21 to +0.31, all of it from the assignment where that odour is paired. memBoth: the memory must
    // be odour-specific both ways round, full credit when the weaker assignment reads +0.03 (the
    // original's: +0.06 to +0.09), zero at 0 or below. Both tightened from the definition after the
    // pre-launch check on H3, before any search ran (docs/56-evolve-log.md, 2026-12-15).
    // Ramps, not cliffs (2026-12-15, after the first launch): with zero at 10 Hz and at 0, every one of the
    // 64 first-generation candidates from H3 scored C = 0 and the search had nothing to select on. Full
    // credit is unchanged; credit now falls linearly to zero at 0 Hz and at a weaker assignment of -0.10.
    // v10 guards (red team, findings 2, 3, 5 and 6), each a ramp:
    // sugarStop -- walking must slow on leg sugar: full credit at 20% slower (the original: 40%), zero at 60% faster
    // takeoff   -- the loom-specific takeoff-DN response may not fall below 0.75 x the original's (zero at none)
    // mix41     -- sugar laced with weak bitter (4:1) may evoke at most 25% of the brain's own sugar response
    //              (zero at 50%; the original is suppressed, round 8's leaders reached 25-45%)
    // csRetain  -- after training, the unpaired odour must keep half its naive gamma-4 response (zero at 0.2)
    // The zero points are wide on purpose: S5, the start of round 9, speeds up 40% on sugar and keeps 0.36 (seed
    // 1000), and a guard at zero for every starting candidate leaves a search nothing to select on (round 8).
    ...(VERSION >= 10 && r.sugarWin != null ? {
      sugarStop: clamp(((r.baseFwd - r.sugarFwd) / Math.max(1, r.baseFwd) + 0.6) / 0.8, 0, 1),
      takeoff: clamp((r.loomTO - r.flowTO) / (0.75 * Math.max(1, ref.loomTO - ref.flowTO)), 0, 1),
      mix41: clamp(1 - Math.max(0, r.mix41 / Math.max(10, r.sugarWin) - 0.25) / 0.25, 0, 1),
      csRetain: r.memRetain != null ? clamp((r.memRetain - 0.2) / 0.3, 0, 1) : 1 } : {}),
    ...(VERSION >= 9 && r.memNaiveMin != null ? { memFloor: clamp(r.memNaiveMin / 20, 0, 1), memBoth: clamp((Math.min(r.memRelA, r.memRelB) + 0.1) / 0.13, 0, 1) } : {}),
  };
  const mean = Object.values(ratio).reduce((a, b) => a + b, 0) / Object.keys(ratio).length;
  return { C: mean * Object.values(guard).reduce((a, b) => a * b, 1), ratio, guard, version: VERSION };
}
export function evaluateCapability(cfg) { const r = raw(cfg); return { ...r, ...(REF ? capability(r) : {}) }; }
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.on('message', msg => { try { process.send({ id: msg.id, cfg: msg.cfg, out: evaluateCapability(msg.cfg) }); } catch (e) { process.send({ id: msg.id, cfg: msg.cfg, error: String(e.stack) }); } });
  if (process.argv[2] && process.argv[2] !== '--worker') { const t0 = Date.now(); const o = evaluateCapability(JSON.parse(process.argv[2])); console.log(JSON.stringify(o, (k, v) => typeof v === 'number' ? +v.toFixed(4) : v), (Date.now() - t0) / 1000 + 's'); }
}
