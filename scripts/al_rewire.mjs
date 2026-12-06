// Antennal-lobe rewiring experiment (docs/55-al-rewire.md). Scores named rewirings of the connectome
// (src/rewire.js) on the full benchmark suite (scripts/calib_eval.mjs) over a fixed seed set, paired
// against the unrewired brain at the shipped parameters, with matched-count random cuts as controls.
//   node scripts/al_rewire.mjs [variant ...] [--seeds 12] [--workers 4] [--out public/data/al_rewire.json]
import fs from 'node:fs';
import { fork } from 'node:child_process';
const P = JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE = Object.fromEntries(Object.entries(P).filter(([k]) => !k.startsWith('_')));
const PN = { cls: 'ALPN' }, ORN = { cls: 'olfactory' }, ELN = { cls: 'ALLN', sign: '+' }, ILN = { cls: 'ALLN', sign: '-' };
// Each variant is a list of rewiring rules. See src/rewire.js for the rule language.
export const VARIANTS = {
  base: [],
  // eLN -> PN chemical excitation cut. In the fly this coupling is electrical (Yaksi & Wilson 2010,
  // Huang et al. 2010); its chemical counterpart is what the model runs the lobe on.
  cutELN_PN: [{ pre: ELN, post: PN, scale: 0 }],
  // the same synapses moved onto each eLN's own inhibitory-LN partners, where Huang et al. 2010 place
  // the eLNs' cholinergic output
  moveELN_iLN: [{ pre: ELN, post: PN, scale: 0, moveTo: ILN }],
  // halve rather than cut
  halfELN_PN: [{ pre: ELN, post: PN, scale: 0.5 }],
  // PN -> PN excitation kept only between sister PNs of one glomerulus
  pnSister: [{ pre: { cls: 'ALPN', sign: '+' }, post: PN, scale: 0, sameGlom: false }],
  // both
  moveELN_pnSister: [{ pre: ELN, post: PN, scale: 0, moveTo: ILN }, { pre: { cls: 'ALPN', sign: '+' }, post: PN, scale: 0, sameGlom: false }],
  // ORN -> sister-PN synapses strengthened by g on top of the cut. The model weights every synapse alike,
  // and this one is not alike: the ORN -> PN connection is unusually reliable and strong per synapse
  // (Kazama & Wilson 2008). g is set from the PN resting rate, not from the score (docs/55-al-rewire.md).
  ...Object.fromEntries([2, 3, 4, 6, 8].map(g => [`cutELN_orn${g}`, [{ pre: ELN, post: PN, scale: 0 }, { pre: ORN, post: PN, scale: g, sameGlom: true }]])),
  ...Object.fromEntries([2, 3, 4, 6, 8].map(g => [`moveELN_orn${g}`, [{ pre: ELN, post: PN, scale: 0, moveTo: ILN }, { pre: ORN, post: PN, scale: g, sameGlom: true }]])),
  // the ORN gain alone, without the rewiring, as a control for it
  ...Object.fromEntries([2, 4].map(g => [`orn${g}`, [{ pre: ORN, post: PN, scale: g, sameGlom: true }]])),
  // controls: the same number of excitatory synapses onto PNs cut at random from any excitatory source
  ctrlRand1: [{ pre: ELN, post: PN, scale: 0, shuffleSeed: 1 }],
  ctrlRand2: [{ pre: ELN, post: PN, scale: 0, shuffleSeed: 2 }],
  // control: the same synapse count cut from eLN outputs onto non-PN targets
  ctrlELN_other: [{ pre: ELN, post: { notCls: 'ALPN' }, scale: 0, shuffleSeed: 3 }],
};
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const NS = +opt('--seeds', 12), NW = +opt('--workers', 4), OUT = opt('--out', 'public/data/al_rewire.json');
const names = args.length ? args : Object.keys(VARIANTS);
// A name of the form label=path scores a whole parameter file (a calib_search result, .cfg, or a
// brain_params.json) as it stands, rewiring included, so refitted brains are rescored on the same seeds.
const cfgOf = v => { const m = /^([^=]+)=(.+)$/.exec(v); if (!m) return { label: v, cfg: { ...BASE, rewire: VARIANTS[v] } };
  const j = JSON.parse(fs.readFileSync(m[2])), c = j.cfg || j; return { label: m[1], cfg: Object.fromEntries(Object.entries(c).filter(([k]) => !k.startsWith('_') && k !== 'seed')) }; };
const specs = names.map(cfgOf); names.splice(0, names.length, ...specs.map(x => x.label)); const CFG = Object.fromEntries(specs.map(x => [x.label, x.cfg]));
const jobs = []; for (const v of names) for (let s = 0; s < NS; s++) jobs.push({ id: jobs.length, v, seed: 1000 + s, cfg: { ...CFG[v], seed: 1000 + s } });
const res = {}; let next = 0, done = 0;
await new Promise((resolve, reject) => {
  for (let w = 0; w < Math.min(NW, jobs.length); w++) {
    const cp = fork('scripts/calib_eval.mjs', [], { stdio: ['inherit', 'inherit', 'inherit', 'ipc'] });
    const send = () => { if (next < jobs.length) { const j = jobs[next++]; cp.send({ id: j.id, cfg: j.cfg }); } else cp.kill(); };
    cp.on('message', m => { if (m.error) return reject(new Error(m.error)); const j = jobs[m.id]; (res[j.v] ??= {})[j.seed] = m.out;
      if (++done === jobs.length) resolve(); process.stderr.write(`\r${done}/${jobs.length}`); send(); });
    send();
  }
});
process.stderr.write('\n');
const KEYS = ['score', 'pnHz', 'kcHz', 'baseMN9', 'dm1PN', 'pnFrac', 'kcFrac', 'kcEff', 'kcJaccard', 'sugarMN9ev', 'tarsalMN9ev', 'baseActive', 'loomGF'];
const stat = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; const sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); return { mean: +m.toFixed(4), sem: +(sd / Math.sqrt(a.length)).toFixed(4) }; };
const seeds = Object.keys(res[names[0]]);
const summary = {};
for (const v of names) {
  const r = res[v], row = { cfg: CFG[v] };
  for (const k of KEYS) row[k] = stat(seeds.map(s => r[s][k]));
  row.terms = Object.fromEntries(Object.keys(r[seeds[0]].terms).map(k => [k, stat(seeds.map(s => r[s].terms[k])).mean]));
  const ref = res.base ? 'base' : names[0]; if (v !== ref) row.pairedScore = stat(seeds.map(s => r[s].score - res[ref][s].score));
  summary[v] = row;
  console.log(v.padEnd(18), `score ${row.score.mean.toFixed(3)}±${row.score.sem.toFixed(3)}`, row.pairedScore ? `paired ${row.pairedScore.mean >= 0 ? '+' : ''}${row.pairedScore.mean.toFixed(3)}±${row.pairedScore.sem.toFixed(3)}` : ''.padEnd(19),
    `PN ${row.pnHz.mean.toFixed(1)}Hz KC ${row.kcHz.mean.toFixed(1)}Hz MN9idle ${row.baseMN9.mean.toFixed(1)} dm1PN ${row.dm1PN.mean.toFixed(1)} kcEff ${row.kcEff.mean.toFixed(3)} kcJ ${row.kcJaccard.mean.toFixed(3)} sugarEv ${row.sugarMN9ev.mean.toFixed(1)} tarsEv ${row.tarsalMN9ev.mean.toFixed(1)}`);
}
const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT)) : {};
fs.writeFileSync(OUT, JSON.stringify({ ...prev, params: 'public/data/brain_params.json', seeds: seeds.map(Number), variants: { ...(prev.variants || {}), ...summary } }, null, 1));
