// Red team (round 8, S11): the raw numbers behind calib_eval's 17-term fly score (the `fly` guard), to see
// which behaviours a brain gave up while staying within the guard's 0.03 slack.
//   node scripts/evolve/redteam/flyterms.mjs <seed> <original|file.json>
import fs from 'node:fs';
const { evaluate } = await import(process.cwd() + '/scripts/calib_eval.mjs');
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const [seed, f] = [+process.argv[2], process.argv[3]];
const rules = f === 'original' ? [] : JSON.parse(fs.readFileSync(f)).best.rules;
const o = evaluate({ ...BASE, seed, rewire: rules });
const pick = ['score', 'baseFwd', 'sugarFwd', 'sugarMDN', 'tarsalMN9', 'tarsalMN9ev', 'relay', 'relay2', 'kcFrac', 'kcJaccard', 'kcEff', 'dm1PN', 'pnFrac', 'legActive', 'legRhythm', 'loomGF', 'loomTO', 'flowTO', 'baseMN9', 'sugarMN9', 'sugarMN9ev'];
console.log(JSON.stringify({ brain: f, seed, ...Object.fromEntries(pick.map(k => [k, o[k]])), terms: o.terms }));
