// Equivalence check for the neuron-addition build path (docs/56-evolve-log.md, claude/neuron-add,
// expectation 1). Scores the ORIGINAL brain and writes the per-seed capability values.
//
//   CAPABILITY_V=10 node scripts/evolve/aug_equiv.mjs --seeds 2000-2011 --out a.json
//   CAPABILITY_V=10 NEURON_ADD=spec.json node scripts/evolve/aug_equiv.mjs --seeds 2000-2011 --out b.json
//   node scripts/evolve/aug_equiv.mjs --compare a.json b.json
//
// The point: with a spec that adds nothing, the second run must reproduce the first EXACTLY -- not
// closely. Any difference means the augmented build path is not a superset of the normal one, and no
// result from this branch could then be distinguished from a side effect of the machinery. The
// comparison is on raw doubles, with no tolerance.
import fs from 'node:fs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

if (args.includes('--compare')) {
  const i = args.indexOf('--compare');
  const A = JSON.parse(fs.readFileSync(args[i + 1])), B = JSON.parse(fs.readFileSync(args[i + 2]));
  let diffs = 0;
  const keys = [...new Set([...Object.keys(A.perSeed), ...Object.keys(B.perSeed)])].sort();
  console.log(`A: ${args[i + 1]}  N ${A.N} E ${A.E} augment ${JSON.stringify(A.augment)}  objective v${A.capabilityVersion}`);
  console.log(`B: ${args[i + 2]}  N ${B.N} E ${B.E} augment ${JSON.stringify(B.augment)}  objective v${B.capabilityVersion}`);
  if (A.capabilityVersion !== B.capabilityVersion) { console.log(`FAIL: different objective versions (${A.capabilityVersion} vs ${B.capabilityVersion}) -- the comparison is meaningless`); process.exit(1); }
  console.log('\n seed        A                      B                      identical');
  for (const s of keys) {
    const a = A.perSeed[s], b = B.perSeed[s];
    const same = JSON.stringify(a) === JSON.stringify(b);
    if (!same) diffs++;
    console.log(` ${s}  C ${String(a?.C ?? '--').padEnd(20)} C ${String(b?.C ?? '--').padEnd(20)} ${same ? 'yes' : 'NO'}`);
    if (!same && a && b) for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) console.log(`     ${k}: ${JSON.stringify(a[k])} vs ${JSON.stringify(b[k])}`);
    }
  }
  console.log(diffs ? `\nFAIL: ${diffs} of ${keys.length} seeds differ. The augmented build path is NOT equivalent; stop here.`
                    : `\nPASS: all ${keys.length} seeds bit-identical. The augmented path with nothing added is the unaugmented brain.`);
  process.exit(diffs ? 1 : 0);
}

// --- scoring mode
const { D, AUG } = await import('../calib_eval.mjs');
const { evaluateCapability, VERSION } = await import('./capability.mjs');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const [lo, hi] = opt('--seeds', '2000-2011').split('-').map(Number);
const OUT = opt('--out', null);
const perSeed = {};
for (let s = lo; s <= hi; s++) {
  const r = evaluateCapability({ ...BASE, seed: s, rewire: [] });
  perSeed[s] = { C: r.C, ratio: r.ratio, guard: r.guard };
  console.log(`seed ${s}  C ${r.C}`);
}
const out = { capabilityVersion: VERSION, N: D.N, E: D.E, augment: AUG, spec: process.env.NEURON_ADD || null, seeds: [lo, hi], perSeed };
if (OUT) { fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('wrote', OUT); }
