// Which of a winner's genes reverse the optomotor reflex? Reset each gene to the original (gain 1) one
// at a time and measure the optomotor index (capability.mjs optomotorTask) on a few seeds.
//   node scripts/evolve/optomotor_ablation.mjs <winner.json> <genome> --genes 0-24 --seeds 60001-60004
// Prints one JSON line per gene: {gene, name, values:[per seed]}. Gene -1 is the winner unchanged.
import fs from 'node:fs';
import { GENOMES, toRules } from './genomes.mjs';
import { optomotorTask } from './capability.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const W = JSON.parse(fs.readFileSync(args[0])), genes = GENOMES[args[1]];
const [g0, g1] = opt('--genes', `-1-${genes.length - 1}`).split(/(?<=\d)-/).map(Number), [s0, s1] = opt('--seeds', '60001-60004').split('-').map(Number);
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json')), BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
for (let g = g0; g <= g1; g++) {
  const v = W.best.values.slice(); if (g >= 0) v[g] = 0;
  const vals = []; for (let s = s0; s <= s1; s++) vals.push(+optomotorTask({ ...BASE, rewire: toRules(genes, v) }, s).toFixed(3));
  console.log(JSON.stringify({ gene: g, name: g >= 0 ? genes[g][0] : 'winner', values: vals, mean: +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(3) }));
}
