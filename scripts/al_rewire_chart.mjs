// Chart for docs/55-al-rewire.md: the re-tuned original brain, the rewired brain and the random-cut
// control on the benchmark score and the antennal-lobe measures, from public/data/al_rewire.json.
//   node scripts/al_rewire_chart.mjs            -> docs/al-rewire-chart.html (+ .png with --png)
import fs from 'node:fs';
const R = JSON.parse(fs.readFileSync('public/data/al_rewire.json')).variants;
const GROUPS = [['refit_base', 'Original wiring'], ['refit_rewired', 'Rewired lobe'], ['refit_ctrl', 'Random-cut control']];
const v = (g, k) => R[g][k] ?? { mean: R[g].terms[k], sem: 0 };
const PANELS = [
  { k: 'score', title: 'Benchmark score', unit: '', note: '17 published fly experiments, 0–1; higher is better', zoom: true, fmt: x => x.toFixed(3) },
  { k: 'pnHz', title: 'Smell-centre resting rate', unit: 'Hz', note: 'projection neurons, no odour', band: [1, 20], bandLabel: 'real flies 1–20 Hz', fmt: x => x.toFixed(1) },
  { k: 'baseMN9', title: 'Proboscis neuron at rest', unit: 'Hz', note: 'MN9, nothing applied', target: 10, targetLabel: 'should stay under 10 Hz', fmt: x => x.toFixed(1) },
  { k: 'tarsalMN9ev', title: 'Leg-sugar response', unit: 'Hz', note: 'MN9 rise to sugar on the front legs', target: 30, targetLabel: 'target 30 Hz', fmt: x => x.toFixed(1) },
  { k: 'dm1PN', title: 'Odour response in the lobe', unit: 'Hz', note: 'DM1 projection neurons to DM1 odour', target: 60, targetLabel: 'target 60 Hz', fmt: x => x.toFixed(0) },
  { k: 'kcEff', title: 'Learning-centre sparseness', unit: '', note: 'effective fraction of Kenyon cells responding', target: 0.08, targetLabel: 'real flies ≈ 0.08', fmt: x => x.toFixed(3) },
];
const data = PANELS.map(p => ({ ...p, fmt: undefined, rows: GROUPS.map(([g, label]) => ({ label, ...v(g, p.k) })) }));
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Rewiring the fly's antennal lobe</title>
<style>
.viz-root { color-scheme: light; --surface-1:#ffffff; --text-primary:#191919; --text-secondary:#666666; --grid:#e6e6e6; --band:#efefef;
  --series-1:#257de0; --series-2:#f47230; --series-3:#00b894; }
@media (prefers-color-scheme: dark) { :root:where(:not([data-theme="light"])) .viz-root { color-scheme: dark; --surface-1:#191919; --text-primary:#efefef; --text-secondary:#9c9c9c; --grid:#333333; --band:#2a2a2a;
  --series-1:#338ced; --series-2:#e76624; --series-3:#00a888; } }
:root[data-theme="dark"] .viz-root { color-scheme: dark; --surface-1:#191919; --text-primary:#efefef; --text-secondary:#9c9c9c; --grid:#333333; --band:#2a2a2a; --series-1:#338ced; --series-2:#e76624; --series-3:#00a888; }
body { margin:0; }
.viz-root { background:var(--surface-1); color:var(--text-primary); font:14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; padding:28px 32px; width:1040px; box-sizing:border-box; }
h1 { font-size:20px; margin:0 0 4px; font-weight:600; } .sub { color:var(--text-secondary); margin:0 0 14px; max-width:900px; }
.legend { display:flex; gap:20px; margin:0 0 18px; color:var(--text-secondary); } .legend span { display:inline-flex; align-items:center; gap:6px; }
.legend i { width:12px; height:12px; border-radius:3px; display:inline-block; }
.grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:26px 28px; }
.panel h2 { font-size:14px; margin:0; font-weight:600; } .panel .note { color:var(--text-secondary); font-size:12px; margin:2px 0 6px; min-height:17px; }
svg text { fill:var(--text-secondary); font-size:11px; } svg .val { fill:var(--text-primary); font-size:12px; font-variant-numeric:tabular-nums; }
.foot { color:var(--text-secondary); font-size:12px; margin-top:20px; max-width:960px; }
#tip { position:fixed; pointer-events:none; background:var(--surface-1); color:var(--text-primary); border:1px solid var(--grid); border-radius:6px; padding:6px 8px; font-size:12px; display:none; box-shadow:0 2px 8px rgba(0,0,0,.15); }
table.sr { position:absolute; left:-9999px; }
</style></head>
<body><div class="viz-root">
<h1>Rewiring the fly's antennal lobe: before and after</h1>
<p class="sub">Each brain's global settings re-tuned with the same optimiser budget, then scored on the same 12 random seeds (mean ± standard error). The rewiring moves the excitatory local neurons' synapses off the projection neurons onto their own inhibitory-neuron partners, and strengthens receptor → projection-neuron synapses 4×. The control cuts the same number of excitatory synapses onto projection neurons at random.</p>
<div class="legend">${GROUPS.map(([, l], i) => `<span><i style="background:var(--series-${i + 1})"></i>${l}</span>`).join('')}</div>
<div class="grid" id="grid"></div>
<p class="foot">Grey band or line: the real-fly value from the literature the benchmark uses (doc 20, doc 55). The score panel's axis is zoomed; every other panel starts at zero. Source: scripts/al_rewire.mjs → public/data/al_rewire.json.</p>
<div id="tip"></div>
<table class="sr" id="sr"></table>
</div>
<script>
const DATA = ${JSON.stringify(data)};
const FMT = { score: x => x.toFixed(3), kcEff: x => x.toFixed(3), dm1PN: x => x.toFixed(0) };
const fmt = (k, x) => (FMT[k] || (x => x.toFixed(1)))(x);
const W = 312, H = 150, L = 0, RPAD = 52, T = 6, BH = 22, GAP = 14;
const tip = document.getElementById('tip');
for (const p of DATA) {
  const vals = p.rows.flatMap(r => [r.mean + r.sem]); let lo = 0, hi = Math.max(...vals, p.target ?? 0, p.band ? p.band[1] : 0) * 1.08;
  if (p.zoom) { const m = p.rows.map(r => r.mean); lo = Math.floor((Math.min(...m) - 0.04) * 50) / 50; hi = Math.ceil((Math.max(...m) + 0.03) * 50) / 50; }
  const nice = r => { const e = 10 ** Math.floor(Math.log10(r)), f = r / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
  const step = p.zoom ? 0.02 : nice((hi - lo) / 4); if (!p.zoom) hi = Math.ceil(hi / step) * step; const ticks = Math.round((hi - lo) / step);
  const x = t => L + (t - lo) / (hi - lo) * (W - L - RPAD);
  let s = '<svg width="' + W + '" height="' + H + '" role="img" aria-label="' + p.title + '">';
  if (p.band) s += '<rect x="' + x(p.band[0]) + '" y="' + T + '" width="' + (x(p.band[1]) - x(p.band[0])) + '" height="' + (3 * BH + 2 * GAP) + '" fill="var(--band)"/>';
  for (let i = 0; i <= ticks; i++) { const t = lo + step * i, xx = x(t);
    s += '<line x1="' + xx + '" x2="' + xx + '" y1="' + T + '" y2="' + (T + 3 * BH + 2 * GAP) + '" stroke="var(--grid)" stroke-width="1"/>';
    s += '<text x="' + xx + '" y="' + (T + 3 * BH + 2 * GAP + 14) + '" text-anchor="' + (i === 0 ? 'start' : i === ticks ? 'end' : 'middle') + '">' + (step < 1 ? +t.toFixed(3) : Math.round(t)) + '</text>'; }
  if (p.target != null) s += '<line x1="' + x(p.target) + '" x2="' + x(p.target) + '" y1="' + (T - 4) + '" y2="' + (T + 3 * BH + 2 * GAP + 2) + '" stroke="var(--text-secondary)" stroke-width="1.5" stroke-dasharray="4 3"/>';
  const lab = p.bandLabel || p.targetLabel; if (lab) s += '<text x="' + (W - 4) + '" y="' + (H - 4) + '" text-anchor="end" style="font-style:italic">' + lab + '</text>';
  p.rows.forEach((r, i) => { const y = T + i * (BH + GAP), c = 'var(--series-' + (i + 1) + ')';
    if (p.zoom) { s += '<line x1="' + x(r.mean - r.sem) + '" x2="' + x(r.mean + r.sem) + '" y1="' + (y + BH / 2) + '" y2="' + (y + BH / 2) + '" stroke="' + c + '" stroke-width="2"/>';
      s += '<circle cx="' + x(r.mean) + '" cy="' + (y + BH / 2) + '" r="6" fill="' + c + '" stroke="var(--surface-1)" stroke-width="2"/>'; }
    else { const w = Math.max(1, x(r.mean) - x(0)), rr = Math.min(4, w / 2);
      s += '<path d="M' + x(0) + ' ' + y + 'H' + (x(0) + w - rr) + 'q' + rr + ' 0 ' + rr + ' ' + rr + 'V' + (y + BH - rr) + 'q0 ' + rr + ' -' + rr + ' ' + rr + 'H' + x(0) + 'Z" fill="' + c + '"/>';
      if (r.sem > 0) s += '<line x1="' + x(Math.max(0, r.mean - r.sem)) + '" x2="' + x(r.mean + r.sem) + '" y1="' + (y + BH / 2) + '" y2="' + (y + BH / 2) + '" stroke="var(--text-primary)" stroke-width="1.5" opacity=".55"/>'; }
    s += '<text class="val" x="' + (x(r.mean + r.sem) + 6) + '" y="' + (y + BH / 2 + 4) + '">' + fmt(p.k, r.mean) + '</text>';
    s += '<rect class="hit" data-t="' + r.label + ': ' + fmt(p.k, r.mean) + ' ± ' + fmt(p.k, r.sem) + (p.unit ? ' ' + p.unit : '') + '" x="0" y="' + (y - GAP / 2) + '" width="' + W + '" height="' + (BH + GAP) + '" fill="transparent"/>'; });
  s += '</svg>';
  const d = document.createElement('div'); d.className = 'panel';
  d.innerHTML = '<h2>' + p.title + (p.unit ? ' (' + p.unit + ')' : '') + '</h2><div class="note">' + p.note + '</div>' + s; document.getElementById('grid').appendChild(d);
}
document.querySelectorAll('.hit').forEach(h => { h.addEventListener('mousemove', e => { tip.textContent = h.dataset.t; tip.style.display = 'block'; tip.style.left = e.clientX + 12 + 'px'; tip.style.top = e.clientY + 12 + 'px'; });
  h.addEventListener('mouseleave', () => { tip.style.display = 'none'; }); });
document.getElementById('sr').innerHTML = '<tr><th>measure</th>' + DATA[0].rows.map(r => '<th>' + r.label + '</th>').join('') + '</tr>' + DATA.map(p => '<tr><td>' + p.title + '</td>' + p.rows.map(r => '<td>' + fmt(p.k, r.mean) + ' ± ' + fmt(p.k, r.sem) + '</td>').join('') + '</tr>').join('');
</script></body></html>`;
fs.writeFileSync('docs/al-rewire-chart.html', html);
console.log('wrote docs/al-rewire-chart.html');
if (process.argv.includes('--png')) {
  const { createRequire } = await import('node:module'); const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1040, height: 800 }, deviceScaleFactor: 2 });
  await pg.goto('file://' + process.cwd() + '/docs/al-rewire-chart.html'); const el = await pg.$('.viz-root');
  await el.screenshot({ path: 'docs/al-rewire-chart.png' }); await b.close(); console.log('wrote docs/al-rewire-chart.png');
}
