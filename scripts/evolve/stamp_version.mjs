// Stamp the objective version onto a result file.
//
//   node scripts/evolve/stamp_version.mjs <file.json> [more.json ...]
//
// Why this exists. scripts/evolve/capability.mjs reads
//   export const VERSION = +(process.env.CAPABILITY_V || 8);
// so an unset CAPABILITY_V silently scores against v8. Round 10 lost its first generations to exactly
// that, and the reason it was hard to notice is that no result file in this project records which
// objective produced it -- a v8 score can only be told from a v10 score by recognising the number.
//
// Why it is a separate script rather than a line in evolve.mjs. evolve.mjs rewrites its --out JSON in
// full at the end of every generation, so a field added once to a live search file is erased by the
// next write. The fix therefore has to run after each chunk exits. Putting it inside evolve.mjs would
// mean changing the search driver in the middle of a round, across four teams already running it, for
// a provenance field -- not a trade worth making while results are being produced. This script touches
// no search code and can be run as often as needed; it is idempotent.
//
// Run it at every chunk boundary, after the call exits and before committing:
//   node scripts/evolve/stamp_version.mjs public/data/evolve/r10/W1_brainsmell.json
import fs from 'node:fs';

const files = process.argv.slice(2);
if (!files.length) { console.error('usage: node scripts/evolve/stamp_version.mjs <file.json> [...]'); process.exit(2); }

const V = process.env.CAPABILITY_V;
if (V === undefined) { console.error('CAPABILITY_V is not set in this shell. Run with the same prefix the scoring used, e.g. CAPABILITY_V=10 node scripts/evolve/stamp_version.mjs <file>'); process.exit(2); }
const version = +V;
if (!Number.isFinite(version)) { console.error(`CAPABILITY_V is not a number: ${JSON.stringify(V)}`); process.exit(2); }

let bad = 0;
for (const f of files) {
  let j;
  try { j = JSON.parse(fs.readFileSync(f)); }
  catch (e) { console.error(`${f}: cannot read or parse (${e.message})`); bad++; continue; }
  const had = j.capabilityVersion;
  if (had !== undefined && had !== version) console.error(`${f}: WARNING -- already stamped ${had}, now stamping ${version}. Two objectives in one file is exactly what this guards against; check the run before committing.`);
  j.capabilityVersion = version;
  j.capabilityVersionNote = `Objective version ${version}, set by the CAPABILITY_V environment variable on the scoring command line. scripts/evolve/capability.mjs defaults to 8 when it is unset. Stamped by scripts/evolve/stamp_version.mjs; evolve.mjs rewrites this file in full each generation, so re-run the stamp after every chunk.`;
  fs.writeFileSync(f, JSON.stringify(j, null, 1));
  console.log(`${f}: capabilityVersion = ${version}${had === undefined ? '' : ` (was ${had})`}`);
}
process.exit(bad ? 1 : 0);
