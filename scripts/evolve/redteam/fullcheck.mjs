// Red team (round 8, S11): v9check.mjs plus the full raw record. Same raw()/capability() call and seed as
// v9check, so the first JSON line is v9check's output; the second is every raw number.
// usage (from repo root): CAPABILITY_V=9 node scripts/evolve/redteam/fullcheck.mjs <seed> <original|file.json>
import fs from 'node:fs';
const { raw, capability } = await import(process.cwd() + '/scripts/evolve/capability.mjs');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const [seed, f] = [+process.argv[2], process.argv[3]];
const rules = f === 'original' ? [] : JSON.parse(fs.readFileSync(f)).best.rules;
const t0 = Date.now(); const r = raw({ ...BASE, seed, rewire: rules }); const c = capability(r);
console.log(JSON.stringify({ brain: f, seed, s: (Date.now() - t0) / 1000, memRel: r.memRel, A: r.memRelA, B: r.memRelB, naiveMin: r.memNaiveMin, C: c.C, ratio: c.ratio, guard: Object.fromEntries(Object.entries(c.guard).filter(([k, v]) => v < 0.999)) }));
console.log(JSON.stringify({ brain: f, seed, raw: r, guardAll: c.guard }));
