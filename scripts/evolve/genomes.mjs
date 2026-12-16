// Genomes for in-silico evolution of the connectome (docs/56-evolve.md). A gene is a pathway -- a
// (pre, post) selector pair in src/rewire.js's rule language -- and its value is a log2 gain on every
// existing synapse of that pathway, in [LO, HI]; at or below CUT the pathway is removed. No synapse is
// created: evolution here re-weights and deletes the wiring the fly has.
export const LO = -4, HI = 2, CUT = -3.5;
const E = { sign: '+' }, I = { sign: '-' };
const KC = { cls: 'Kenyon_Cell' }, PN = { cls: 'ALPN' }, LN = { cls: 'ALLN' }, ORN = { cls: 'olfactory' };
const T45 = { type: 'T4[a-d]|T5[a-d]' }, GF = { type: 'DNp01' }, TO = { type: 'DNp02|DNp04|DNp11' };
export const GENOMES = {
  // antennal lobe and mushroom body
  olfactory: [
    ['ORN->sister PN', { pre: ORN, post: PN, sameGlom: true }],
    ['ORN->other PN', { pre: ORN, post: PN, sameGlom: false }],
    ['eLN->PN', { pre: { ...LN, ...E }, post: PN }],
    ['iLN->PN', { pre: { ...LN, ...I }, post: PN }],
    ['PN->PN', { pre: PN, post: PN }],
    ['PN->LN', { pre: PN, post: LN }],
    ['eLN->iLN', { pre: { ...LN, ...E }, post: { ...LN, ...I } }],
    ['iLN->LN', { pre: { ...LN, ...I }, post: LN }],
    ['exc PN->KC', { pre: { ...PN, ...E }, post: KC }],
    ['inh PN->KC', { pre: { ...PN, ...I }, post: KC }],
    ['APL->KC', { pre: { type: 'APL' }, post: KC }],
    ['KC->APL', { pre: KC, post: { type: 'APL' } }],
    ['KC->KC', { pre: KC, post: KC }],
  ],
  // looming escape: motion detectors -> loom detectors -> giant fibre and takeoff DNs
  escape: [
    ['T4/T5->LPLC2', { pre: T45, post: { type: 'LPLC2' } }],
    ['T4/T5->LC4', { pre: T45, post: { type: 'LC4' } }],
    ['LC4->GF', { pre: { type: 'LC4' }, post: GF }],
    ['LPLC2->GF', { pre: { type: 'LPLC2' }, post: GF }],
    ['LC4->takeoff DNs', { pre: { type: 'LC4' }, post: TO }],
    ['LPLC2->takeoff DNs', { pre: { type: 'LPLC2' }, post: TO }],
    ['inh->GF', { pre: I, post: GF }],
    ['inh->takeoff DNs', { pre: I, post: TO }],
    ['inh->LPLC2', { pre: I, post: { type: 'LPLC2' } }],
    ['inh->LC4', { pre: I, post: { type: 'LC4' } }],
    ['other exc->GF', { pre: { ...E, notType: 'LC4|LPLC2' }, post: GF }],
    ['LPLC2->LPLC2', { pre: { type: 'LPLC2' }, post: { type: 'LPLC2' } }],
  ],
  // taste and the proboscis
  feeding: [
    ['sugar GRN->all', { pre: { type: 'LB3b|LB3c' }, post: {} }],
    ['bitter GRN->all', { pre: { type: 'LB1[a-d]' }, post: {} }],
    ['leg sugar GRN->all', { pre: { type: 'LgLG3|LgLG4|LgAG2' }, post: {} }],
    ['relay->all', { pre: { type: 'GNG232|DNge080' }, post: {} }],
    ['exc->MN9', { pre: { ...E, notType: 'GNG120' }, post: { type: 'MN9' } }],
    ['inh->MN9', { pre: I, post: { type: 'MN9' } }],
    ['GNG120->MN9', { pre: { type: 'GNG120' }, post: { type: 'MN9' } }],
    ['GNG494->GNG120', { pre: { type: 'GNG494' }, post: { type: 'GNG120' } }],
    ['exc->relay', { pre: E, post: { type: 'GNG232|DNge080' } }],
    ['inh->relay', { pre: I, post: { type: 'GNG232|DNge080' } }],
    ['ALPN->non-AL', { pre: PN, post: { notCls: 'ALPN|ALLN|Kenyon_Cell' } }],
  ],
  // whole brain at the level of superclasses: excitation/inhibition balance and how much it costs
  global: [
    ['E->E central', { pre: { ...E, sc: 'cb_intrinsic' }, post: { sc: 'cb_intrinsic' } }],
    ['I->E central', { pre: { ...I, sc: 'cb_intrinsic' }, post: { sc: 'cb_intrinsic', sign: '+' } }],
    ['I->I central', { pre: { ...I, sc: 'cb_intrinsic' }, post: { sc: 'cb_intrinsic', sign: '-' } }],
    ['E->I central', { pre: { ...E, sc: 'cb_intrinsic' }, post: { sc: 'cb_intrinsic', sign: '-' } }],
    ['sensory->central', { pre: { sc: 'cb_sensory|ol_sensory' }, post: { notCls: 'Kenyon_Cell' } }],
    ['visual proj->central', { pre: { sc: 'visual_projection' }, post: { sc: 'cb_intrinsic' } }],
    ['visual proj->DN', { pre: { sc: 'visual_projection' }, post: { sc: 'descending_neuron' } }],
    ['central->DN', { pre: { sc: 'cb_intrinsic' }, post: { sc: 'descending_neuron' } }],
    ['ascending->brain', { pre: { sc: 'ascending_neuron' }, post: { sc: 'cb_intrinsic|descending_neuron' } }],
    ['DN->cord', { pre: { sc: 'descending_neuron' }, post: { sc: 'vnc_intrinsic|vnc_motor' } }],
    ['cord E->E', { pre: { ...E, sc: 'vnc_intrinsic' }, post: { sc: 'vnc_intrinsic' } }],
    ['cord I->all', { pre: { ...I, sc: 'vnc_intrinsic' }, post: { sc: 'vnc_intrinsic|vnc_motor' } }],
  ],
};
// Pong split (2026-12-16): the same 25 genes plus 8 that act separately on same-side (ipsilateral) and
// crossing (contralateral) edges of the visual -> steering path. Whole-pathway genes cannot make "ball on the
// left -> turn left"; a difference between ipsi- and contralateral gain can. Each split is mirror-symmetric.
const STEER = { type: 'DNa01|DNa02|DNp09' }, VPN = { sc: 'visual_projection' }, CB = { sc: 'cb_intrinsic' };
GENOMES.split = [
  ['VPN->DN ipsi', { pre: VPN, post: { sc: 'descending_neuron' }, sameSide: true }],
  ['VPN->DN contra', { pre: VPN, post: { sc: 'descending_neuron' }, sameSide: false }],
  ['VPN->central ipsi', { pre: VPN, post: CB, sameSide: true }],
  ['VPN->central contra', { pre: VPN, post: CB, sameSide: false }],
  ['exc central->steer DN ipsi', { pre: { ...E, ...CB }, post: STEER, sameSide: true }],
  ['exc central->steer DN contra', { pre: { ...E, ...CB }, post: STEER, sameSide: false }],
  ['inh->steer DN ipsi', { pre: I, post: STEER, sameSide: true }],
  ['inh->steer DN contra', { pre: I, post: STEER, sameSide: false }],
];
// every region at once: the whole super-fly genome
GENOMES.all = [...GENOMES.olfactory, ...GENOMES.escape, ...GENOMES.feeding, ...GENOMES.global];
// round 4: the whole-brain balances and the smell circuit evolved together (round 3's best pair)
GENOMES.brainsmell = [...GENOMES.global, ...GENOMES.olfactory];
// brainsmell (genes 0-24) + split (genes 25-32), for the Pong split swarm
GENOMES.pongsplit = [...GENOMES.brainsmell, ...GENOMES.split];
/** genome values (log2 gains) -> rewire rules; genes at 0 are omitted, so an all-zero genome is the original brain */
export function toRules(genes, values) {
  const out = [];
  genes.forEach(([, g], k) => { const v = values[k]; if (Math.abs(v) < 1e-3) return; out.push({ ...g, scale: v <= CUT ? 0 : +(2 ** v).toFixed(4) }); });
  return out;
}
