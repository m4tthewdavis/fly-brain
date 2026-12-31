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
// every region at once: the whole super-fly genome
GENOMES.all = [...GENOMES.olfactory, ...GENOMES.escape, ...GENOMES.feeding, ...GENOMES.global];
// round 4: the whole-brain balances and the smell circuit evolved together (round 3's best pair)
GENOMES.brainsmell = [...GENOMES.global, ...GENOMES.olfactory];
// Round 23: the STRUCTURAL half of src/rewire.js's vocabulary, which no search has ever used. Every
// genome from round 1 to round 22 -- 232 perturbed brains across rounds 18-21 alone -- set only `scale`,
// which multiplies a pathway's synapses and so changes how much a neuron releases in total. A `moveTo`
// gene instead takes the mass off one of a presynaptic neuron's target classes and redistributes it over
// that SAME neuron's existing edges to another class, in proportion to their present weights. No synapse
// is created and, wherever a moveTo partner exists, each neuron's total release is conserved: only the
// share each target gets changes. Each gene below is a documented routing split, not an arbitrary pair.
const LC4 = { type: 'LC4' }, LPLC2 = { type: 'LPLC2' }, DNSC = { sc: 'descending_neuron' };
const CBI = { sc: 'cb_intrinsic' }, NONAL = { notCls: 'ALPN|ALLN|Kenyon_Cell' };
GENOMES.reroute = [
  // antennal lobe: how ORN drive divides between projection neurons and local interneurons
  ['ORN->PN => LN', { pre: ORN, post: PN, moveTo: LN }],
  ['ORN->LN => PN', { pre: ORN, post: LN, moveTo: PN }],
  // the mushroom-body / lateral-horn split: learned pathway vs innate labelled lines
  ['PN->KC => non-AL', { pre: PN, post: KC, moveTo: NONAL }],
  ['PN->non-AL => KC', { pre: PN, post: NONAL, moveTo: KC }],
  // KC output: the APL feedback loop vs lateral KC-KC coupling
  ['KC->APL => KC', { pre: KC, post: { type: 'APL' }, moveTo: KC }],
  // the two escape modes (von Reyn et al. 2014): giant fibre vs the slower takeoff DNs
  ['LC4->GF => takeoff', { pre: LC4, post: GF, moveTo: TO }],
  ['LPLC2->GF => takeoff', { pre: LPLC2, post: GF, moveTo: TO }],
  // output routing: central processing to the descending neurons vs back into the brain
  ['central->DN => central', { pre: CBI, post: DNSC, moveTo: CBI }],
  ['visual->DN => central', { pre: { sc: 'visual_projection' }, post: DNSC, moveTo: CBI }],
  // descending drive: straight onto motor neurons vs through the cord's own interneurons
  ['DN->motor => cord', { pre: DNSC, post: { sc: 'vnc_motor' }, moveTo: { sc: 'vnc_intrinsic' } }],
];
/** reroute values -> rules. A gene is the log2 FRACTION RETAINED on the original target, so 0 is the
 * original brain, -1 diverts half the mass, and at or below CUT the whole pathway's mass is rerouted.
 * Positive values are meaningless here (rewire only moves mass when gain falls), so the sampler clamps. */
export function toMoveRules(genes, values) {
  const out = [];
  genes.forEach(([, g], k) => { const v = values[k]; if (Math.abs(v) < 1e-3) return; out.push({ ...g, scale: v <= CUT ? 0 : +(2 ** v).toFixed(4) }); });
  return out;
}
/** genome values (log2 gains) -> rewire rules; genes at 0 are omitted, so an all-zero genome is the original brain */
export function toRules(genes, values) {
  const out = [];
  genes.forEach(([, g], k) => { const v = values[k]; if (Math.abs(v) < 1e-3) return; out.push({ ...g, scale: v <= CUT ? 0 : +(2 ** v).toFixed(4) }); });
  return out;
}
