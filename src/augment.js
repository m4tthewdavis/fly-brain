// Append neurons and synapses to the loaded connectome (docs/56-evolve-log.md, branch claude/neuron-add).
//
// Everything this project has built so far scales connections the real fly already has. This module is
// what lets a brain have cells the fly does not. It is deliberately a pure data transformation: given
// the connectome `loadAll()` returns and a specification of new cells and new synapses, it returns a
// NEW connectome of the same shape with those cells appended. It mutates nothing and it never deletes
// an edge.
//
// Two invariants make the result interpretable, and both are tested in scripts/evolve/aug_check.mjs:
//
//   1. New neurons are appended at the END, taking indices N .. N+k-1. Every existing neuron keeps its
//      index, so every type lookup, every pathway rule and every stored genome still refers to the same
//      cells.
//   2. augment(data, {neurons: [], edges: []}) returns arrays byte-identical to the input. A build with
//      nothing added must BE the existing brain, not merely resemble it -- otherwise no later result can
//      be told apart from a side effect of the machinery.
//
// The CSR has to be rebuilt rather than extended, which is the whole difficulty. `indptr` is indexed by
// presynaptic neuron, so a new cell's OUTGOING edges would append cleanly as new rows -- but a new cell's
// INCOMING edges come from existing neurons and have to be inserted into the middle of `indices` and
// `weights`, shifting everything after them. Since the designed steering cell this branch tests is
// defined by what projects INTO it, there is no way around a full rebuild. It costs one pass over the
// 10.5M-edge arrays, which is cheap next to a single brain build.
//
// Weights are synapse counts in the same Uint16 units the connectome uses, so a new synapse must clear
// the model's `minSyn` gate to be delivered at all -- a count below it is kept in the graph and
// contributes nothing, exactly like a weak real edge.

/** Neurotransmitter codes, read from the loaded data rather than assumed. nt is an index into meta.nts. */
export function ntCode(meta, name) {
  const i = (meta.nts || []).indexOf(name);
  if (i < 0) throw new Error(`unknown neurotransmitter '${name}'; data has ${JSON.stringify(meta.nts)}`);
  return i;
}

/**
 * @param data  the object from loadAll()
 * @param spec  { neurons: [{ type, nt, sc, side, cls, soma }], edges: [[pre, post, weight]] }
 *              `nt` is a neurotransmitter NAME (resolved against meta.nts) or a numeric code.
 *              Edge endpoints are neuron indices; a new neuron is referred to as data.N + i, in the
 *              order it appears in `neurons`. Edges may run new->existing, existing->new or new->new.
 * @returns a new connectome object, plus `added` describing what was appended.
 */
export function augment(data, spec = {}) {
  const neurons = spec.neurons || [], edges = spec.edges || [];
  const N0 = data.N, E0 = data.E, k = neurons.length, N = N0 + k;

  // ---- validate before allocating anything, so a bad spec fails loudly and cheaply
  for (const [i, n] of neurons.entries()) {
    if (!n || typeof n.type !== 'string' || !n.type) throw new Error(`new neuron ${i}: needs a type name`);
    if (n.nt === undefined) throw new Error(`new neuron ${i} (${n.type}): needs nt`);
  }
  const seen = new Set();
  for (const [i, e] of edges.entries()) {
    if (!Array.isArray(e) || e.length !== 3) throw new Error(`new edge ${i}: expected [pre, post, weight]`);
    const [p, q, w] = e;
    for (const [label, v] of [['pre', p], ['post', q]]) {
      if (!Number.isInteger(v) || v < 0 || v >= N) throw new Error(`new edge ${i}: ${label} ${v} out of range 0..${N - 1}`);
    }
    if (!Number.isInteger(w) || w < 0 || w > 65535) throw new Error(`new edge ${i}: weight ${w} must be an integer in 0..65535 (synapse count, Uint16)`);
    const key = `${p}>${q}`;
    if (seen.has(key)) throw new Error(`new edge ${i}: duplicate ${p}->${q}; the packed graph holds one edge per ordered pair, so merge them into one count`);
    seen.add(key);
  }

  // ---- the zero-addition case returns the input arrays themselves: identity, not a copy that resembles it
  if (k === 0 && edges.length === 0) return { ...data, added: { neurons: 0, edges: 0, N: N0, E: E0 } };

  // ---- per-neuron tables: existing values copied verbatim, new cells appended
  const grow = (src, Ctor, per = 1, fill = 0) => { const a = new Ctor(N * per); a.set(src); if (fill) a.fill(fill, N0 * per); return a; };
  const bodyIds = new BigInt64Array(N); bodyIds.set(data.bodyIds);
  const soma = grow(data.soma, Float32Array, 3);
  const indeg = grow(data.indeg, Uint32Array), outdeg = grow(data.outdeg, Uint32Array);
  const cls = grow(data.cls, Uint16Array), nt = grow(data.nt, Uint8Array);
  const sc = grow(data.sc, Uint8Array), side = grow(data.side, Uint8Array);
  const types = data.meta.types.slice();

  for (const [i, n] of neurons.entries()) {
    const j = N0 + i;
    bodyIds[j] = BigInt(n.bodyId ?? -(i + 1));          // negative ids mark cells that are not in the connectome
    if (n.soma) soma.set(n.soma, j * 3);
    cls[j] = n.cls ?? 0;
    nt[j] = typeof n.nt === 'number' ? n.nt : ntCode(data.meta, n.nt);
    sc[j] = n.sc ?? 0;
    side[j] = n.side ?? 0;
    types[j] = n.type;
  }

  // ---- group the new edges by presynaptic neuron so the rebuild is one ordered pass
  const byPre = new Map();
  for (const [p, q, w] of edges) { let a = byPre.get(p); if (!a) byPre.set(p, a = []); a.push([q, w]); }
  for (const a of byPre.values()) a.sort((x, y) => x[0] - y[0]);   // keep each row sorted by target, as the loader's rows are

  const E = E0 + edges.length;
  const indptr = new Uint32Array(N + 1);
  const indices = new Uint32Array(E);
  const weights = new Uint16Array(E);

  let o = 0;
  for (let j = 0; j < N; j++) {
    indptr[j] = o;
    const extra = byPre.get(j);
    if (j < N0) {
      const s = data.indptr[j], e = data.indptr[j + 1];
      if (!extra) {                                   // untouched row: copy as a block
        indices.set(data.indices.subarray(s, e), o);
        weights.set(data.weights.subarray(s, e), o);
        o += e - s;
      } else {                                        // merge the new targets into the existing sorted row
        let a = s, b = 0;
        while (a < e || b < extra.length) {
          if (b >= extra.length || (a < e && data.indices[a] <= extra[b][0])) { indices[o] = data.indices[a]; weights[o] = data.weights[a]; a++; o++; }
          else { indices[o] = extra[b][0]; weights[o] = extra[b][1]; b++; o++; }
        }
      }
    } else if (extra) {                               // a new cell's outgoing row
      for (const [q, w] of extra) { indices[o] = q; weights[o] = w; o++; }
    }
  }
  indptr[N] = o;
  if (o !== E) throw new Error(`internal: wrote ${o} edges, expected ${E}`);

  // ---- degrees, recomputed for the cells the addition touched rather than guessed
  for (const [p, q] of edges) { outdeg[p]++; indeg[q]++; }

  const meta = { ...data.meta, N, types };
  const byType = (t, s = 0) => { const out = []; for (let i = 0; i < N; i++) if (types[i] === t && (!s || side[i] === s)) out.push(i); return out; };
  return { ...data, meta, N, E, bodyIds, soma, indeg, outdeg, cls, nt, sc, side, indptr, indices, weights, byType,
    added: { neurons: k, edges: edges.length, N, E, firstNewIndex: N0 } };
}

/** Extend a per-neuron Float32 table (neuron_size.bin, ntsign.bin) to the augmented N. */
export function growTable(src, N, fillFor) {
  const a = new Float32Array(N); a.set(src);
  for (let j = src.length; j < N; j++) a[j] = fillFor(j);
  return a;
}
