// Connectome rewiring: named, reversible graph surgery on selected pathways, expressed as a per-edge
// gain (the `edgeGain` argument of writeGraph). The connectome tables are never edited; a rewiring is a
// list of rules, each selecting edges by the class, type and transmitter sign of their two ends, and
// the result is an array of multipliers over the CSR edge list. An empty or missing spec returns null
// and the graph build is byte-identical to the unrewired one.
//
// A rule is { pre, post, scale, moveTo?, shuffleSeed? }:
//   pre / post  selectors: { cls, type, sc, sign, notCls, notType } (sc = superclass). `cls` and `type` are an exact name or
//               a regular-expression source (anchored); `sign` is '+' or '-' on the presynaptic graded
//               sign; `notCls`/`notType` exclude.
//   scale       multiplier on every selected edge (0 cuts it).
//   moveTo      a post selector. The synapse mass removed from each presynaptic neuron's selected edges
//               is added back onto that same neuron's existing edges to `moveTo` targets, in proportion to
//               their present weights. No edge is created: the neuron keeps its anatomical partners and
//               only the share of release each one gets changes. A neuron with no `moveTo` partner keeps
//               nothing (the mass is lost), and the returned stats say how much that was.
//   shuffleSeed for controls: select the same *number* of edges at random from the edges matching
//               `post` (any presynaptic neuron passing `pre`'s sign filter only), so the cut is matched in
//               count to the rule's own selection but not targeted.
// `sameGlom: true` restricts a rule to edges whose two ends share an antennal-lobe glomerulus (parsed
// from the type name, e.g. DM1_lPN); `sameGlom: false` to edges whose ends are in different glomeruli
// or have none, so { sameGlom: false, scale: 0 } cuts the cross-glomerular part of a pathway.
// `sameSide: true` restricts a rule to edges whose two ends are on the same side of the brain (data.side 1 = left,
// 2 = right); `sameSide: false` to edges that cross the midline. Neurons on the midline or of unknown side (0, 3)
// are in neither. Mirror-symmetric by construction: an ipsilateral rule scales left->left and right->right alike.

const anchored = s => new RegExp(`^(?:${s})$`);
const isRe = s => /[\\^$*+?()[\]{}|]/.test(s);
function matcher(sel, data, sign) {
  if (!sel) return () => true;
  const C = data.meta.classes, T = data.meta.types;
  const m = (v, s) => (isRe(s) ? anchored(s).test(v) : v === s);
  return i => {
    const c = C[data.cls[i]], t = T[i];
    if (sel.cls != null && !m(c, sel.cls)) return false;
    if (sel.type != null && !m(t, sel.type)) return false;
    if (sel.notCls != null && m(c, sel.notCls)) return false;
    if (sel.notType != null && m(t, sel.notType)) return false;
    if (sel.sc != null && !m(data.meta.superclasses[(data.superclass ?? data.sc)[i]], sel.sc)) return false;
    if (sel.sign === '+' && !(sign[i] > 0)) return false;
    if (sel.sign === '-' && !(sign[i] < 0)) return false;
    return true;
  };
}
// Glomeruli of an antennal-lobe PN or ORN type, from the type name: "DM1_lPN" -> [DM1], "ORN_DM1" ->
// [DM1], "VP1d+VP4_l2PN1" -> [VP1d, VP4]. Multiglomerular PNs ("M_...", "MZ_...") and every other cell
// return null. Two neurons share a glomerulus when their lists intersect.
export function glomeruli(type) {
  if (!type) return null;
  let m = /^ORN_([A-Za-z0-9]+)$/.exec(type); if (m) return [m[1]];
  m = /^([A-Z][A-Za-z0-9+]*)_[a-z0-9]*PN[0-9a-z_]*$/.exec(type);
  if (!m || /^MZ?$/.test(m[1])) return null;
  return m[1].split('+').filter(Boolean);
}
const shareGlom = (a, b) => !!(a && b && a.some(x => b.includes(x)));
const mulberry32 = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/**
 * @param data  { N, E, indptr, indices, weights, cls, meta }
 * @param sign  per-neuron graded presynaptic sign (the array the graph build uses)
 * @param rules rewiring rules (see above)
 * @param minSyn edges under this count are not in the model and are never selected or credited
 * @returns { gain: Float32Array|null, stats: [{ edges, synapses, moved, lost }] }
 */
export function rewireGains(data, sign, rules, minSyn = 1) {
  if (!rules || !rules.length) return { gain: null, stats: [] };
  const { N, indptr, indices, weights } = data, E = indices.length;
  const gain = new Float32Array(E).fill(1), stats = [];
  for (const r of rules) {
    const pre = matcher(r.pre, data, sign), post = matcher(r.post, data, sign), to = r.moveTo ? matcher(r.moveTo, data, sign) : null;
    const preOk = new Uint8Array(N), postOk = new Uint8Array(N), toOk = to ? new Uint8Array(N) : null;
    for (let i = 0; i < N; i++) { preOk[i] = pre(i) ? 1 : 0; postOk[i] = post(i) ? 1 : 0; if (to) toOk[i] = to(i) ? 1 : 0; }
    const glom = r.sameGlom != null ? Array.from({ length: N }, (_, i) => glomeruli(data.meta.types[i])) : null;
    const sd = data.side, lr = x => x === 1 || x === 2;
    if (r.sameSide != null && !sd) throw new Error('rewire: sameSide needs data.side');
    const pick = (j, k) => { const q = indices[k]; if (weights[k] < minSyn || !postOk[q]) return false;
      if (glom && shareGlom(glom[j], glom[q]) !== !!r.sameGlom) return false;
      if (r.sameSide != null && (!lr(sd[j]) || !lr(sd[q]) || (sd[j] === sd[q]) !== !!r.sameSide)) return false; return true; };
    let sel = [];
    for (let j = 0; j < N; j++) if (preOk[j]) for (let k = indptr[j]; k < indptr[j + 1]; k++) if (pick(j, k)) sel.push(k);
    if (r.shuffleSeed != null) {                        // matched-count random control
      const pool = [], sgn = r.pre?.sign;
      const preSignOk = j => sgn === '+' ? sign[j] > 0 : sgn === '-' ? sign[j] < 0 : true;
      for (let j = 0; j < N; j++) if (preSignOk(j)) for (let k = indptr[j]; k < indptr[j + 1]; k++) if (weights[k] >= minSyn && postOk[indices[k]]) pool.push(k);
      // match synapse count rather than edge count: draw edges until the synapse total is reached
      const target = sel.reduce((a, k) => a + weights[k], 0), rnd = mulberry32(r.shuffleSeed >>> 0);
      for (let i = pool.length - 1; i > 0; i--) { const x = (rnd() * (i + 1)) | 0; [pool[i], pool[x]] = [pool[x], pool[i]]; }
      sel = []; let s = 0; for (const k of pool) { if (s >= target) break; sel.push(k); s += weights[k]; }
    }
    const st = { edges: sel.length, synapses: 0, moved: 0, lost: 0 };
    const removedBy = to ? new Float64Array(N) : null;
    const owner = to ? new Int32Array(E) : null;
    if (to) for (let j = 0; j < N; j++) for (let k = indptr[j]; k < indptr[j + 1]; k++) owner[k] = j;
    for (const k of sel) { st.synapses += weights[k]; const before = gain[k]; gain[k] *= r.scale;
      if (to) removedBy[owner[k]] += weights[k] * (before - gain[k]); }
    if (to) {
      const selSet = new Uint8Array(E); for (const k of sel) selSet[k] = 1;
      for (let j = 0; j < N; j++) { if (!(removedBy[j] > 0)) continue; let tot = 0;
        for (let k = indptr[j]; k < indptr[j + 1]; k++) if (!selSet[k] && weights[k] >= minSyn && toOk[indices[k]]) tot += weights[k] * gain[k];
        if (tot <= 0) { st.lost += removedBy[j]; continue; }
        const f = 1 + removedBy[j] / tot;
        for (let k = indptr[j]; k < indptr[j + 1]; k++) if (!selSet[k] && weights[k] >= minSyn && toOk[indices[k]]) gain[k] *= f;
        st.moved += removedBy[j]; }
    }
    stats.push(st);
  }
  return { gain, stats };
}
