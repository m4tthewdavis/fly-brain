// Worker for scripts/bench/stress.mjs: one capability evaluation under a stress, built inside the worker so
// the per-edge arrays never cross the process boundary.
//   lesion: { frac, seed }   silence the output of a random `frac` of central-brain intrinsic neurons
//   jitter: { sigma, seed }  multiply every synapse by exp(sigma * N(0,1)): wiring as sloppy as development
//   odourHz: n               only the odour task, at n Hz of receptor drive (40 is the objective's)
import { evaluateCapability, odourTask } from '../evolve/capability.mjs';
import { D } from '../calib_eval.mjs';
const rng = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CB = []; { const k = D.meta.superclasses.indexOf('cb_intrinsic'); for (let i = 0; i < D.N; i++) if (D.sc[i] === k) CB.push(i); }
function build(m) {
  const cfg = { ...m.cfg };
  if (m.lesion) { const r = rng(m.lesion.seed * 104729 + 17), a = CB.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    cfg.cutOut = a.slice(0, Math.round(m.lesion.frac * a.length)).sort((x, y) => x - y); }
  if (m.jitter) { const r = rng(m.jitter.seed * 7907 + 3), g = new Float32Array(D.E);
    for (let k = 0; k < D.E; k += 2) { const u = Math.max(1e-12, r()), v = r(), rad = Math.sqrt(-2 * Math.log(u));
      g[k] = Math.exp(m.jitter.sigma * rad * Math.cos(2 * Math.PI * v)); if (k + 1 < D.E) g[k + 1] = Math.exp(m.jitter.sigma * rad * Math.sin(2 * Math.PI * v)); }
    cfg.extraGain = g; cfg.extraGainId = `j${m.jitter.sigma}s${m.jitter.seed}`; }
  return cfg;
}
process.on('message', m => { try {
  const cfg = build(m);
  const out = m.odourHz ? odourTask(cfg, cfg.seed, 400, m.odourHz) : evaluateCapability(cfg);
  delete out.flyTerms; process.send({ id: m.id, out });
} catch (e) { process.send({ id: m.id, error: String(e.stack) }); } });
