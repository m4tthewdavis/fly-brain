// Round 23. Every genome this project has searched set only `scale` -- a multiplier on a pathway's
// synapses, which changes how much a presynaptic neuron releases in total. This draws a matched random
// sample from the STRUCTURAL half of the vocabulary instead: `moveTo` genes that take mass off one of a
// neuron's target classes and redistribute it over that same neuron's other existing edges, conserving
// total release wherever a partner exists. Same step size, same paired design, same generator shape as
// round 21's scale sample, so the two samples differ only in the kind of edit.
//
//   node scripts/evolve/sample_reroute.mjs --sd 0.075 --n 40 --rngseed 23 --dir public/data/evolve/r23/cand
import fs from 'node:fs';
import { GENOMES, LO, CUT, toMoveRules } from './genomes.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const SD = +opt('--sd', 0.075), N = +opt('--n', 40), RS = +opt('--rngseed', 23), DIR = opt('--dir', 'public/data/evolve/r23/cand');
const genes = GENOMES.reroute;
const mk = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = mk(RS * 7919 + Math.round(SD * 1000));
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
// A reroute gene is the log2 fraction RETAINED on the original target. Positive values move nothing
// (rewire redistributes only mass that a falling gain frees), so the half-normal is the matched draw.
const clampV = v => Math.max(LO, Math.min(0, v));
fs.mkdirSync(DIR, { recursive: true });
const names = [];
for (let i = 0; i < N; i++) {
  const values = genes.map(() => clampV(-Math.abs(SD * gauss())));
  const label = `v${String(i).padStart(2, '0')}`;
  fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify({ genome: 'reroute', label, sd: SD, rngseed: RS, index: i,
    best: { C: null, values, retained: values.map(v => v <= CUT ? 0 : +(2 ** v).toFixed(4)), rules: toMoveRules(genes, values) } }, null, 1));
  names.push(label);
}
console.log(`wrote ${N} reroute genomes at sd ${SD} (rngseed ${RS}) to ${DIR}`);
for (let b = 0; b < 4; b++) console.log(`batch${b + 1}: ` + names.slice(b * 10, b * 10 + 10).map(l => `${DIR}/${l}.json:${l}`).join(','));
