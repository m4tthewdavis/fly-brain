// Round 17. Round 16 ran eight generations in which no mutant ever beat the unmutated original, and
// whose generation means (0.035-0.071, against a leader near 0.71) put eleven of twelve candidates near
// 0.01 in every generation. The implication is that at sd 0.6 in log2 gain almost every random rewiring
// is a broken brain, so the elite update never has a working mutant to learn from. This measures that
// directly: the distribution of C over random genomes as a function of mutation size.
//
//   node scripts/evolve/mutation_size.mjs --sd 0.6 [--n 12] [--evals 2] [--seed0 6000] --out file.json
//
// One sd per call, appended to --out, so every call ends by itself. Common random numbers throughout:
// every genome at every sd is scored on the same seed block, so differences are the genome, not luck.
import fs from 'node:fs';
import { fork } from 'node:child_process';
import { GENOMES, LO, HI, toRules } from './genomes.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const SD = +opt('--sd', 0.6), N = +opt('--n', 12), EVALS = +opt('--evals', 2);
const S0 = +opt('--seed0', 6000), NW = +opt('--workers', 4), OUT = opt('--out', 'public/data/evolve/r17/mutation_size.json');
const NAME = 'brainsmell', genes = GENOMES[NAME];
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
// Deterministic per-sd RNG (mulberry32), so a group can be reproduced exactly from its sd alone.
const mk = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = mk(Math.round(SD * 1000));
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const clampV = v => Math.max(LO, Math.min(HI, v));

const ws = [...Array(NW)].map(() => fork('scripts/evolve/capability.mjs', ['--worker']));
const run = cfgs => new Promise((res, rej) => { const out = new Array(cfgs.length); let next = 0, done = 0;
  const give = w => { if (next >= cfgs.length) return; const id = next++;
    w.once('message', m => { if (m.error) return rej(new Error(m.error)); out[id] = m.out;
      process.stderr.write(`\r  ${++done}/${cfgs.length}   `); if (done === cfgs.length) res(out); else give(w); });
    w.send({ id, cfg: cfgs[id] }); };
  ws.forEach(give); });

const j = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT)) : { genome: NAME, seeds: [...Array(EVALS).keys()].map(k => S0 + k), evals: EVALS, n: N, groups: {} };
if (j.groups[SD]) { console.log(`sd ${SD} already measured in ${OUT}; nothing to do`); ws.forEach(w => w.kill()); process.exit(0); }

// The original is measured once, in whichever call runs first, on the same seeds.
const V = [...Array(N)].map(() => genes.map(() => clampV(SD * gauss())));
const needOrig = !j.original;
const cands = needOrig ? [genes.map(() => 0), ...V] : V;
console.log(`sd ${SD}: ${cands.length} genomes x ${EVALS} evals on seeds ${S0}-${S0 + EVALS - 1}`);
const rs = await run(cands.flatMap(v => [...Array(EVALS).keys()].map(k => ({ ...BASE, seed: S0 + k, rewire: toRules(genes, v) }))));
ws.forEach(w => w.kill());
const { capability } = await import('./capability.mjs');
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const score = n => { const c = [...Array(EVALS).keys()].map(k => capability(rs[EVALS * n + k])); return { C: mean(c.map(x => x.C)), cap: c[0] }; };
const all = cands.map((v, n) => ({ ...score(n), values: v }));
if (needOrig) j.original = { C: all[0].C, ratio: all[0].cap.ratio, guard: all[0].cap.guard };
const muts = needOrig ? all.slice(1) : all;
// Which guard zeroes a brain is the whole diagnostic, and it is already computed; persist it.
// Purely additive: the scoring, the draws and C are untouched. The sd 0.6 group predates this.
j.groups[SD] = { sd: SD, C: muts.map(m => m.C), gains: muts.map(m => m.values.map(v => +(2 ** v).toFixed(4))),
 ratio: muts.map(m => m.cap.ratio), guard: muts.map(m => m.cap.guard),
 zeroGuards: muts.map(m => Object.entries(m.cap.guard).filter(([, v]) => v === 0).map(([k]) => k)) };
fs.mkdirSync(OUT.replace(/\/[^/]+$/, ''), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(j, null, 1));

const C = muts.map(m => m.C).slice().sort((a, b) => a - b);
const med = C.length % 2 ? C[C.length >> 1] : (C[C.length / 2 - 1] + C[C.length / 2]) / 2;
const O = j.original.C;
console.log(`\n  original C ${O.toFixed(4)}`);
console.log(`  sd ${SD}: median ${med.toFixed(4)}  max ${Math.max(...C).toFixed(4)}  >half-original ${C.filter(x => x > O / 2).length}/${C.length}  exact zeros ${C.filter(x => x === 0).length}/${C.length}`);
console.log('  sorted C', C.map(x => x.toFixed(3)).join(' '));
