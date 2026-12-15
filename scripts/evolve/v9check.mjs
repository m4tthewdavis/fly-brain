// One brain, one seed, full capability record (used for the v9 pre-launch check, public/data/evolve/r8_v9check.txt).
// usage (from repo root): CAPABILITY_V=9 node scripts/evolve/v9check.mjs <seed> <original|file.json>
import fs from 'node:fs';
const { raw, capability } = await import(process.cwd() + '/scripts/evolve/capability.mjs');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const [seed, f] = [+process.argv[2], process.argv[3]];
const rules = f === 'original' ? [] : JSON.parse(fs.readFileSync(f)).best.rules;
const t0 = Date.now(); const r = raw({ ...BASE, seed, rewire: rules }); const c = capability(r);
console.log(JSON.stringify({ brain: f, seed, s: (Date.now() - t0) / 1000, memRel: r.memRel, A: r.memRelA, B: r.memRelB, naiveMin: r.memNaiveMin, C: c.C, ratio: c.ratio, guard: Object.fromEntries(Object.entries(c.guard).filter(([k, v]) => v < 0.999)) }));
