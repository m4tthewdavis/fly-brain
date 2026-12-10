// Online reward learning in the running animal: the teaching rule of teach.js, applied while the fly
// behaves instead of in a separate pairing protocol.
//
//   US        sugar on the labellum (FlyAgent._sugar, 0..1). While the fly tastes sugar the appetitive
//             dopamine neurons (every PAM cell) are driven at danRate x sugar, so the network sees the
//             reward event, as in teach.js.
//   dan_c     1 for KC->MBON edges in a compartment a PAM cell tiles, 0 elsewhere (PPL1 punishment
//             compartments are left alone: nothing in FlyTok is aversive).
//   tr_i      KC eligibility: spikes low-pass filtered with tauMs (causal; teach.js centres it on US onset)
//   el_j      the same over MBON spikes (postsynaptic tag)
//   dm_ij     = -eta * (dtMs / usMs) * sugar * tr_i/maxTr * el_j/maxEl, m clamped to [0, mMax]
//
// With eta 0.7 and usMs 400, 400 ms of full sugar depresses the most-tagged synapse by 0.7, the same
// size of step one teach() pairing takes. PAM pairing depresses KC->MBON (Aso & Rubin 2016; Cognigni
// et al. 2018). m multiplies the weight the kernel already reads, so the change acts on the next step.
import { buildMB } from './edges.js';

export class OnlineMB {
  constructor(brain, data, { tauMs = 1500, eta = 0.7, usMs = 400, mMax = 4, danRate = 120, dtMs = 20, mb = null } = {}) {
    this.brain = brain; this.mb = mb || buildMB(data);
    Object.assign(this, { tauMs, eta, usMs, mMax, danRate, dtMs });
    const { mb: M } = this, types = data.meta.types;
    this.pam = M.dan.filter(d => /^PAM/.test(types[d]));
    // compartments tiled by PAM cells -> the edges they can depress
    const comps = new Set();
    for (const d of this.pam) for (const t of M.danComp.get(d) || []) for (const [c, i] of M.cIx) if (c === t || c.startsWith(t) || t.startsWith(c)) comps.add(i);
    const on = new Uint8Array(M.edges.csr.length);
    for (const c of comps) for (const k of M.compEdges.get(c) || []) on[k] = 1;
    this.plastic = Int32Array.from([...on.keys()].filter(k => on[k]));
    this.nComps = comps.size;
    this.m = new Float32Array(M.edges.csr.length).fill(1);
    this.tr = new Float32Array(M.kc.length); this.el = new Float32Array(M.mbon.length);
    this.prevKC = new Uint32Array(M.kc.length); this.prevMB = new Uint32Array(M.mbon.length);
    this.decay = Math.exp(-dtMs / tauMs); this.w0 = null; this.driving = 0; this.E = data.E;
    this.usMs_total = 0; this.updates = 0;
  }
  /** call every dtMs of sim time with the current sugar taste (0..1) */
  tick(sugar) {
    const M = this.mb, sc = this.brain.spikeCount, { tr, el } = this;
    if (!this.w0) { const w = new Float32Array(this.brain.mem.buffer, this.brain.graph.weights, this.E);
      this.w0 = Float32Array.from(this.plastic, k => w[M.edges.csr[k]]); }
    for (let k = 0; k < M.kc.length; k++) { const n = sc[M.kc[k]], d = n - this.prevKC[k]; this.prevKC[k] = n; tr[k] = tr[k] * this.decay + (d > 0 ? d : 0); }
    for (let k = 0; k < M.mbon.length; k++) { const n = sc[M.mbon[k]], d = n - this.prevMB[k]; this.prevMB[k] = n; el[k] = el[k] * this.decay + (d > 0 ? d : 0); }
    const s = Math.max(0, Math.min(1, sugar || 0));
    const want = s > 0.05 ? this.danRate * s : 0;   // the US: PAM cells driven while sugar is tasted
    if (want !== this.driving) { this.brain.setDrive(this.pam, want); this.driving = want; }
    if (!want) return;
    this.usMs_total += this.dtMs; this.updates++;
    let maxTr = 0, maxEl = 0;
    for (const x of tr) if (x > maxTr) maxTr = x;
    for (const x of el) if (x > maxEl) maxEl = x;
    if (!maxTr || !maxEl) return;
    const step = this.eta * (this.dtMs / this.usMs) * s / (maxTr * maxEl), { pre, post, csr } = M.edges, m = this.m;
    const w = new Float32Array(this.brain.mem.buffer, this.brain.graph.weights, this.E);
    for (let q = 0; q < this.plastic.length; q++) {
      const k = this.plastic[q], dm = step * tr[pre[k]] * el[post[k]];
      if (dm <= 0) continue;
      const v = Math.min(this.mMax, Math.max(0, m[k] - dm)); m[k] = v; w[csr[k]] = this.w0[q] * v;
    }
  }
  summary() {
    let n = 0, sum = 0, min = 1;
    for (const k of this.plastic) { const v = this.m[k]; if (v < 0.999) n++; sum += 1 - v; if (v < min) min = v; }
    return { plasticEdges: this.plastic.length, compartments: this.nComps, pam: this.pam.length, usMs: this.usMs_total, changed: n, meanDepression: sum / this.plastic.length, minM: min };
  }
}
