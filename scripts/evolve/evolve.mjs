// In-silico evolution of a connectome region (docs/56-evolve.md). Cross-entropy search over a genome of
// pathway gains (scripts/evolve/genomes.mjs) on the capability objective (scripts/evolve/capability.mjs),
// starting from the fly's own wiring (all gains 1), at the shipped global parameters, which are never
// changed: only the wiring evolves. The winner is then re-scored on held-out seeds against the original
// connectome and against controls that apply the winner's own gains to the wrong pathways.
//
//   node scripts/evolve/evolve.mjs <genome> [--gens 15] [--pop 24] [--workers 4] [--out evolve_<genome>.json]
//   node scripts/evolve/evolve.mjs --reference          measure the original on seeds 1000-1011
//   node scripts/evolve/evolve.mjs --rescore file.json[:label]  held-out rescoring of a saved genome (or several, comma-joined)
import fs from 'node:fs';
import { fork } from 'node:child_process';
import { GENOMES, LO, HI, toRules } from './genomes.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; }, flag = k => { const i = args.indexOf(k); return i >= 0 ? (args.splice(i, 1), true) : false; };
// --evals k: seeds per candidate (default 2). --crn: every candidate in a generation gets the same seeds
// (common random numbers), so ranking compares brains, not luck; standard variance reduction for noisy ES.
const EVALS = +opt('--evals', 2), CRN = flag('--crn');
const GENS = +opt('--gens', 15), POP = +opt('--pop', 24), NW = +opt('--workers', 4), RESCORE = opt('--rescore', null), HELD = +opt('--held', 12);
const REFERENCE = flag('--reference'), RESUME = opt('--resume', null), INIT = opt('--init', null);
// --only i,j,k: search only these genes (indices into the genome); every other gene stays fixed at its
// starting value. --sd x: starting spread for --init (default 0.6). Both added for the round-8 swarm.
const ONLY = opt('--only', null), SD0 = +opt('--sd', 0.6);
// --seed0 n: first held-out seed for --rescore (default 2000); 3000+ is the fresh confirmation set
const SEED0 = +opt('--seed0', 2000);
// --chunk k (round 9): run at most k generations in this call, save, and exit, so every call ends by itself well
// under the 2 h command limit. The call that finishes the last generation also makes the final pick and exits;
// the held-out stage then runs in its own call. Each next call uses --continue.
const CHUNK = +opt('--chunk', 0);
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const pool = () => { const ws = [...Array(NW)].map(() => fork('scripts/evolve/capability.mjs', ['--worker']));
  const run = cfgs => new Promise((res, rej) => { const out = new Array(cfgs.length); let next = 0, done = 0;
    const give = w => { if (next >= cfgs.length) return; const id = next++; w.once('message', m => { if (m.error) return rej(new Error(m.error)); out[id] = m.out; process.stderr.write(`\r  ${++done}/${cfgs.length}   `); if (done === cfgs.length) res(out); else give(w); }); w.send({ id, cfg: cfgs[id] }); };
    ws.forEach(give); });
  return { run, close: () => ws.forEach(w => w.kill()) }; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sem = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1) / a.length); };
const NUMS = ['odourMargin', 'odourAcc', 'odourEvoked', 'flyScore', 'loomGF', 'flowGF', 'loomTO', 'flowTO', 'sugarMN9ev', 'bitterMN9', 'mixMN9ev', 'baseActive', 'afterSugar', 'pnHz', 'kcHz', 'baseMN9', 'baseDN', 'restTO', 'kcFrac', 'optomotor', 'loomAway', 'swatLead', 'swatRestGF', 'memRel', 'memRelA', 'memRelB', 'memNaiveMin', 'memTrace', 'memRetain', 'sugarWin', 'mix41', 'flyRest', 'baseFwd', 'sugarFwd'];

if (REFERENCE) {
  const p = pool(); const rs = await p.run([...Array(12)].map((_, s) => ({ ...BASE, seed: 1000 + s }))); p.close();
  const ref = Object.fromEntries(NUMS.map(k => [k, mean(rs.map(r => r[k]))])); ref.seeds = [1000, 1011];
  // keep every value already stored (earlier objective versions are scored against them); only add new keys
  const old = fs.existsSync('scripts/evolve/reference.json') ? JSON.parse(fs.readFileSync('scripts/evolve/reference.json')) : {};
  const added = Object.keys(ref).filter(k => old[k] == null && ref[k] != null); console.log('\nadded to reference:', added.join(', '));
  fs.writeFileSync('scripts/evolve/reference.json', JSON.stringify({ ...ref, ...Object.fromEntries(Object.entries(old).filter(([, v]) => v != null)) }, null, 1)); console.log('\n', ref); process.exit(0);
}
const { capability } = await import('./capability.mjs');
async function rescore(entries, seed0 = SEED0) {   // entries: [{ label, rules }]
  const seeds = [...Array(HELD)].map((_, s) => seed0 + s), p = pool();
  const rs = await p.run(entries.flatMap(e => seeds.map(seed => ({ ...BASE, seed, rewire: e.rules, ...(e.typeGain ? { typeGain: e.typeGain } : {}) })))); p.close();
  const per = entries.map((e, k) => rs.slice(k * seeds.length, (k + 1) * seeds.length));
  // ratios are taken against the original measured on the *same* held-out seeds, paired seed by seed
  const orig = per[0], out = {};
  entries.forEach((e, k) => { const caps = per[k].map((r, s) => capability(r, orig[s])), C = caps.map(c => c.C);
    out[e.label] = { C: { mean: mean(C), sem: sem(C) }, ratio: Object.fromEntries(Object.keys(caps[0].ratio).map(t => [t, { mean: mean(caps.map(c => c.ratio[t])), sem: sem(caps.map(c => c.ratio[t])) }])),
      // round 15: per-seed ratio values, the companion to perSeedGuard. C is mean(ratios) x prod(guards),
      // so with both stored a counterfactual C can be computed for a changed guard without rescoring.
      perSeedRatio: Object.fromEntries(Object.keys(caps[0].ratio).map(t => [t, caps.map(c => c.ratio[t])])),
      guard: Object.fromEntries(Object.keys(caps[0].guard).map(t => [t, mean(caps.map(c => c.guard[t]))])),
      // round 13: per-seed guard values. A guard mean of 0.938 cannot be told apart from
      // "1.000 on fifty-six seeds, 0 on four", and the zero events are what dominate the variance.
      perSeedGuard: Object.fromEntries(Object.keys(caps[0].guard).map(t => [t, caps.map(c => c.guard[t])])), raw: Object.fromEntries(NUMS.map(n => [n, mean(per[k].map(r => r[n]))])), perSeedC: C, rules: e.rules, typeGain: e.typeGain };
    console.log('\n' + e.label.padEnd(22), `C ${out[e.label].C.mean.toFixed(3)}±${out[e.label].C.sem.toFixed(3)}`, Object.entries(out[e.label].ratio).map(([t, v]) => `${t} ${v.mean.toFixed(2)}`).join(' '), `fly ${out[e.label].raw.flyScore.toFixed(3)}`); });
  return { seeds, results: out };
}
const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mulberry32 = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function controlsFor(genes, values, label) {
  const out = [{ label: 'original', rules: [] }, { label, rules: toRules(genes, values) }];
  for (let s = 1; s <= 3; s++) out.push({ label: `${label} shuffled ${s}`, rules: toRules(genes, shuffle(values, mulberry32(s * 101))) });
  return out;
}

if (RESCORE) {
  const files = RESCORE.split(','), entries = [{ label: 'original', rules: [] }];
  // a genome file contributes its winning rules; a defect-screen file its knockout stack (typeGain)
  for (const fl of files) { const [f, lab] = fl.split(':'), j = JSON.parse(fs.readFileSync(f));   // file.json:label names an entry
    if (j.best) entries.push({ label: lab || j.label || j.genome, rules: j.best.rules });
    else if (j.typeGain) entries.push({ label: 'defects', rules: [], typeGain: j.typeGain }); }
  // --combine: everything at once -- every region's evolved wiring and the knockout stack, the "super fly"
  if (flag('--combine')) entries.push({ label: 'super fly (all combined)', rules: entries.slice(1).flatMap(e => e.rules), typeGain: Object.assign({}, ...entries.slice(1).map(e => e.typeGain || {})) });
  const r = await rescore(entries); fs.writeFileSync(opt('--out', 'public/data/evolve/rescore.json'), JSON.stringify(r, null, 1)); process.exit(0);
}

const NAME = args[0]; if (!GENOMES[NAME]) { console.error('genome must be one of', Object.keys(GENOMES).join(', ')); process.exit(1); }
const genes = GENOMES[NAME], K = genes.length, OUT = opt('--out', `public/data/evolve/${NAME}.json`);
// round 11: EVOLVE_SEED=n makes every random draw in the search deterministic -- the Gaussian
// perturbations, each generation's evaluation seeds and the final pick's seeds. With the variable
// unset (the default) rnd IS Math.random, so an ordinary run is the run this driver made before
// the change, draw for draw. Reusing mulberry32, already in this file for the shuffled controls.
const rnd = process.env.EVOLVE_SEED ? mulberry32(+process.env.EVOLVE_SEED | 0) : Math.random;
const gauss = () => { const u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const clampV = v => Math.max(LO, Math.min(HI, v));
let mu = new Array(K).fill(0), sd = new Array(K).fill(1.0), best = null; const history = [];
// round 11: `best` below is reassigned to whoever topped the CURRENT generation, so a search that
// drifts downhill saves a genome worse than one it already had. bestEver keeps the best generation
// leader by its own common-random-number score, alongside -- not instead of -- the final pick.
let bestEver = null;
// --init file: start the search from a previous run's winner instead of the fly's own wiring
if (INIT) { const j = JSON.parse(fs.readFileSync(INIT)); mu = j.best.values.slice(); sd = sd.map(() => SD0); }
// --resume file: stop a search early -- take its saved leader and go straight to the held-out stage
if (RESUME) { const j = JSON.parse(fs.readFileSync(RESUME)); best = { values: j.best.values, C: j.best.C }; mu = j.best.values.slice(); history.push(...(j.history || [])); }
// --continue: if OUT already holds a search's state (a restarted machine), carry on from its last generation
const FROZEN = ONLY ? new Set([...Array(K).keys()].filter(i => !ONLY.split(',').map(Number).includes(i))) : new Set();
let G0 = 0, DONE = false;
if (flag('--continue') && fs.existsSync(OUT)) { const j = JSON.parse(fs.readFileSync(OUT));
  if (j.state && !j.heldOut) { mu = j.state.mu; sd = j.state.sd; G0 = j.state.gen + 1; best = { values: j.best.values, C: j.best.C }; bestEver = j.bestEver || null; history.push(...(j.history || [])); console.log(`continuing ${OUT} from generation ${G0}`); }
  // generations and final pick already done, killed during the held-out stage: go straight back to it
  // (before 2026-12-16 this case silently started a new search that overwrote the finished one)
  else if (!j.state && j.best && !j.heldOut) { best = { values: j.best.values, C: j.best.C }; history.push(...(j.history || [])); DONE = true; console.log(`continuing ${OUT}: held-out stage only`); } }
const p = pool();
const GEND = CHUNK ? Math.min(GENS, G0 + CHUNK) : GENS;
for (let g = G0; g < (RESUME || DONE ? 0 : GEND); g++) {
  const V = [...Array(POP)].map((_, n) => n === 0 ? (best ? best.values : mu.slice()) : mu.map((m, i) => FROZEN.has(i) ? m : clampV(m + sd[i] * gauss())));
  // two seeds per candidate, averaged: the objective is noisy and selection on one seed rewards luck
  const g0 = (rnd() * 1e9) | 0, seeds = V.map(() => CRN ? g0 : (rnd() * 1e9) | 0), KS = [...Array(EVALS).keys()];
  const rs = await p.run(V.flatMap((v, n) => KS.map(k => ({ ...BASE, seed: seeds[n] + k, rewire: toRules(genes, v) }))));
  const scored = V.map((v, n) => { const c = KS.map(k => capability(rs[EVALS * n + k])); return { values: v, C: mean(c.map(x => x.C)), cap: c[0], raw: rs[EVALS * n] }; }).sort((a, b) => b.C - a.C);
  // the incumbent is candidate 0 and is re-scored on fresh seeds every generation, so a lucky draw
  // cannot hold the lead: the leader is whoever tops *this* generation
  best = scored[0];
  if (!bestEver || scored[0].C > bestEver.C) bestEver = { gen: g, C: scored[0].C, values: scored[0].values.slice() };
  const elite = scored.slice(0, Math.max(4, POP >> 2));
  mu = mu.map((_, i) => mean(elite.map(e => e.values[i])));
  sd = sd.map((_, i) => Math.max(0.15, Math.sqrt(mean(elite.map(e => (e.values[i] - mu[i]) ** 2)))));
  history.push({ gen: g, best: best.C, genBest: scored[0].C, genMean: mean(scored.map(s => s.C)) });
  console.log(`\ngen ${g} best ${best.C.toFixed(3)} gen-best ${scored[0].C.toFixed(3)} mean ${history.at(-1).genMean.toFixed(3)}  ` + genes.map(([n], i) => `${n}=${(2 ** mu[i]).toFixed(2)}`).join(' '));
  console.log('   ratios', JSON.stringify(scored[0].cap.ratio, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v), 'guard', JSON.stringify(scored[0].cap.guard, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v));
  fs.writeFileSync(OUT, JSON.stringify({ genome: NAME, genes: genes.map(([n]) => n), best: { C: best.C, values: best.values, gains: best.values.map(v => +(2 ** v).toFixed(4)), rules: toRules(genes, best.values) }, bestEver: bestEver && { ...bestEver, gains: bestEver.values.map(v => +(2 ** v).toFixed(4)), rules: toRules(genes, bestEver.values) }, history, state: { gen: g, mu, sd } }, null, 1));
}
if (CHUNK && !RESUME && !DONE && GEND < GENS) { p.close(); console.log(`\nchunk done at generation ${GEND - 1}; run again with --continue`); process.exit(0); }
// final pick between the last leader and the distribution mean, on six fresh seeds each
if (!RESUME && !DONE) { const cands = [best.values, mu.map(clampV)], sd0 = (rnd() * 1e9) | 0;
  const rs = await p.run(cands.flatMap(v => [...Array(6)].map((_, k) => ({ ...BASE, seed: sd0 + k, rewire: toRules(genes, v) }))));
  const sc = cands.map((v, n) => mean(rs.slice(6 * n, 6 * n + 6).map(r => capability(r).C)));
  console.log(`\nfinal pick: leader ${sc[0].toFixed(3)} vs mean ${sc[1].toFixed(3)}`);
  if (sc[1] > sc[0]) best = { values: cands[1], C: sc[1] }; else best = { ...best, C: sc[0] };
  fs.writeFileSync(OUT, JSON.stringify({ genome: NAME, genes: genes.map(([n]) => n), best: { C: best.C, values: best.values, gains: best.values.map(v => +(2 ** v).toFixed(4)), rules: toRules(genes, best.values) }, bestEver: bestEver && { ...bestEver, gains: bestEver.values.map(v => +(2 ** v).toFixed(4)), rules: toRules(genes, bestEver.values) }, history, finalPicked: true }, null, 1));
  if (CHUNK) { p.close(); console.log('final pick saved; run again with --continue for the held-out stage'); process.exit(0); } }
p.close();
console.log(`\nheld-out rescoring (seeds ${SEED0}-${SEED0 + HELD - 1}), with the winner's gains shuffled across pathways as controls`);
const rr = await rescore(controlsFor(genes, best.values, NAME));
const j = JSON.parse(fs.readFileSync(OUT)); fs.writeFileSync(OUT, JSON.stringify({ ...j, heldOut: rr }, null, 1));

// round 11: the 2000-2011 set has been swept against across rounds -- the neuron-addition branch
// found a +0.120 "gain" that came entirely from the half of it the design had been tuned on -- so a
// number from it is no longer a number from unseen seeds. Every search now ends on 3000-3011 too,
// and the best-ever generation leader is measured there beside the final pick, which is the one
// comparison nine rounds of saved files cannot answer: the histories kept scores, never genomes.
console.log('\nfresh-seed re-measurement (seeds 3000+), never used for selection');
{ const entries = controlsFor(genes, best.values, NAME);
  if (bestEver && JSON.stringify(bestEver.values) !== JSON.stringify(best.values))
    entries.splice(2, 0, { label: `${NAME} best-ever (gen ${bestEver.gen})`, rules: toRules(genes, bestEver.values) });
  const fr = await rescore(entries, 3000);
  const k = JSON.parse(fs.readFileSync(OUT)); fs.writeFileSync(OUT, JSON.stringify({ ...k, fresh: fr }, null, 1)); }
