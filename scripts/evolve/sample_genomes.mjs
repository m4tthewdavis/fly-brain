// Round 18. Round 17 showed that all four of its candidates beat the fly on mean(ratios) and lost more
// on the guard product - but those four came from the tail of a screen, so they are not a random sample
// of perturbations and cannot carry a claim about the space. This draws a fresh random sample at the one
// step size with meaningful survival (sd 0.075) and writes each genome as a --rescore input, so the whole
// sample can be measured PAIRED against the original on the same held-out seeds.
//
//   node scripts/evolve/sample_genomes.mjs --sd 0.075 --n 12 --rngseed 18 --dir public/data/evolve/r18/cand
import fs from 'node:fs';
import { GENOMES, LO, HI, toRules } from './genomes.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const SD = +opt('--sd', 0.075), N = +opt('--n', 12), RS = +opt('--rngseed', 18), DIR = opt('--dir', 'public/data/evolve/r18/cand');
const genes = GENOMES.brainsmell;
// Deterministic and distinct from round 17's generator, which seeded from sd alone.
const mk = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = mk(RS * 7919 + Math.round(SD * 1000));
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const clampV = v => Math.max(LO, Math.min(HI, v));
fs.mkdirSync(DIR, { recursive: true });
const names = [];
for (let i = 0; i < N; i++) {
  const values = genes.map(() => clampV(SD * gauss()));
  const label = `r${String(i).padStart(2, '0')}`;
  fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify({ genome: 'brainsmell', label, sd: SD, rngseed: RS, index: i,
    best: { C: null, values, gains: values.map(v => +(2 ** v).toFixed(4)), rules: toRules(genes, values) } }, null, 1));
  names.push(label);
}
console.log(`wrote ${N} genomes at sd ${SD} (rngseed ${RS}) to ${DIR}`);
console.log(names.map(l => `${DIR}/${l}.json:${l}`).join(','));
