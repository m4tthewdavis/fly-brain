// Chart for docs/56-evolve.md: the original connectome, each region's evolved wiring and the combined
// "super fly" on the capability objective, from a held-out rescoring file (evolve.mjs --rescore --combine).
//   node scripts/evolve/chart.mjs <rescore.json> [--png]   -> docs/evolve-chart.html (+ .png)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const file = process.argv[2] || 'public/data/evolve/rescore.json';
const ROUND = /v4/.test(file) ? 4 : /v3/.test(file) ? 3 : /v2/.test(file) ? 2 : 1, OUTN = ['evolve-chart', 'evolve-chart-v2', 'evolve-chart-v3', 'evolve-chart-v4'][ROUND - 1];
const R = JSON.parse(fs.readFileSync(file)).results;
const NAMES = { original: 'Original fly', olfactory: 'Smell circuit evolved', escape: 'Escape circuit evolved', feeding: ROUND === 4 ? 'Taste circuit (round 3)' : 'Taste circuit evolved', global: 'Whole brain evolved', defects: 'Defect knockouts', 'super fly (all combined)': 'Super fly (all combined)', 'whole brain + smell': 'Whole brain + smell', 'whole brain + smell + escape': '… + escape', 'super fly (all four combined)': 'All four combined', brainsmell: 'Whole brain + smell', 'all 48 pathways': 'All 48 pathways evolved', 'whole brain + smell + taste': '… + taste' };
const rows = Object.entries(R).map(([k, v]) => ({ key: k, label: NAMES[k] || k, group: k === 'original' ? 0 : /super|\+|brainsmell|all 48/.test(k) ? 2 : 1, v }));
const PANELS = [
  { title: 'Overall capability', note: 'mean of the four jobs, with safety guards; 1 = original fly', get: v => v.C, ref: 1, zoomFrom0: true },
  { title: 'Telling odours apart', note: '6 odours decoded from learning-centre neurons', get: v => v.ratio.odour, ref: 1 },
  { title: 'Escape from a looming object', note: 'giant fibre + takeoff neurons, minus false alarms', get: v => v.ratio.escape, ref: 1 },
  { title: 'Taste response', note: 'sugar response, gated by bitter rejection', get: v => v.ratio.feeding, ref: 1 },
  { title: 'Energy efficiency at rest', note: 'fewer spikes spent doing nothing', get: v => v.ratio.energy, ref: 1 },
  ...(ROUND >= 3 ? [] : [{ title: '⚠ Eats bitter-laced sugar', note: 'MN9 Hz to sugar + bitter mixed; a real fly: ~0. Lower is safer', get: v => ({ mean: v.raw.mixMN9ev, sem: 0 }), ref: R.original.raw.mixMN9ev, refLabel: 'original' }]),
  ...(ROUND === 1 ? [{ title: '⚠ Learning-centre signal per odour', note: 'evoked spikes per Kenyon cell; far below original = fragile code', get: v => ({ mean: v.raw.odourEvoked, sem: 0 }), ref: R.original.raw.odourEvoked, refLabel: 'original' }]
    : [{ title: '⚠ Proboscis firing at rest', note: 'MN9 Hz with nothing applied; should stay under 10', get: v => ({ mean: v.raw.baseMN9, sem: 0 }), ref: 10, refLabel: '10 Hz' }, ...(ROUND === 4 ? [{ title: '⚠ Brain-to-body neurons at rest', note: 'mean descending-neuron Hz; v4 floor: at least 60% of the original', get: v => ({ mean: v.raw.baseDN, sem: 0 }), ref: R.original.raw.baseDN * 0.6, refLabel: '60% floor' }] : ROUND === 3 ? [{ title: '⚠ Takeoff neurons at rest', note: 'DNp02/DNp04 Hz with no threat; high = jumpy, a removed brake', get: v => ({ mean: v.raw.restTO, sem: 0 }), ref: R.original.raw.restTO, refLabel: 'original' }] : [])]),
  { title: '⚠ Giant-fibre spikes per loom', note: 'real giant fibre: 1–3 spikes; many more = over-triggered', get: v => ({ mean: v.raw.loomGF, sem: 0 }), ref: ROUND === 4 ? 3 : R.original.raw.loomGF, refLabel: ROUND === 4 ? 'v4 limit: 3' : 'original' },
  { title: 'Still behaves like a fly', note: '17-test physiology score (guard: may drop ≤ 0.03)', get: v => ({ mean: v.raw.flyScore, sem: 0 }), ref: R.original.raw.flyScore, refLabel: 'original' },
];
const data = PANELS.map(p => ({ title: p.title, note: p.note, ref: p.ref, refLabel: p.refLabel || '1 = original fly', rows: rows.map(r => ({ label: r.label, group: r.group, ...p.get(r.v) })) }));
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Evolving a super fly</title>
<style>
.viz-root { color-scheme: light; --surface-1:#ffffff; --text-primary:#191919; --text-secondary:#666666; --grid:#e6e6e6; --g0:#9c9c9c; --g1:#257de0; --g2:#f47230; }
@media (prefers-color-scheme: dark) { :root:where(:not([data-theme="light"])) .viz-root { color-scheme: dark; --surface-1:#191919; --text-primary:#efefef; --text-secondary:#9c9c9c; --grid:#333333; --g0:#6b6b6b; --g1:#338ced; --g2:#e76624; } }
:root[data-theme="dark"] .viz-root { color-scheme: dark; --surface-1:#191919; --text-primary:#efefef; --text-secondary:#9c9c9c; --grid:#333333; --g0:#6b6b6b; --g1:#338ced; --g2:#e76624; }
body { margin:0; }
.viz-root { background:var(--surface-1); color:var(--text-primary); font:14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; padding:28px 32px; width:1180px; box-sizing:border-box; }
h1 { font-size:20px; margin:0 0 4px; font-weight:600; } .sub { color:var(--text-secondary); margin:0 0 14px; max-width:1060px; }
.legend { display:flex; gap:20px; margin:0 0 18px; color:var(--text-secondary); } .legend span { display:inline-flex; align-items:center; gap:6px; } .legend i { width:12px; height:12px; border-radius:3px; display:inline-block; }
.grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:26px 30px; }
.panel h2 { font-size:14px; margin:0; font-weight:600; } .panel .note { color:var(--text-secondary); font-size:12px; margin:2px 0 6px; }
svg text { fill:var(--text-secondary); font-size:11px; } svg .val { fill:var(--text-primary); font-size:11.5px; font-variant-numeric:tabular-nums; } svg .lab { fill:var(--text-primary); font-size:11.5px; }
.foot { color:var(--text-secondary); font-size:12px; margin-top:18px; max-width:1100px; }
#tip { position:fixed; pointer-events:none; background:var(--surface-1); color:var(--text-primary); border:1px solid var(--grid); border-radius:6px; padding:6px 8px; font-size:12px; display:none; box-shadow:0 2px 8px rgba(0,0,0,.15); }
table.sr { position:absolute; left:-9999px; }
</style></head>
<body><div class="viz-root">
<h1>Evolving a "super fly", ${['round 1', 'round 2 (loopholes closed)', 'round 3 (all loopholes closed, longer search)', 'round 4 (giant fibre and resting DNs bounded)'][ROUND - 1]}: rewired brains vs the fly evolution made</h1>
<p class="sub">Each region's wiring was evolved by a separate agent (pathway strengths re-weighted or deleted; no new connections), then every brain was scored on 12 random seeds none of them trained on, paired with the original fly on the same seeds (mean ± standard error). Above 1 on a job means better at it than the original wiring, in this model.</p>
<div class="legend"><span><i style="background:var(--g0)"></i>Original fly</span><span><i style="background:var(--g1)"></i>One circuit evolved</span><span><i style="background:var(--g2)"></i>${ROUND === 4 ? "Several circuits evolved together" : "Circuits combined"}</span></div>
<div class="grid" id="grid"></div>
<p class="foot">${ROUND === 4 ? "⚠ panels are side effects earlier rounds' winners exploited; round 4 penalises each of them." : "⚠ panels are the side effects the capability score under-penalised: they are why this is not yet a strictly better fly."} Dashed line: the original fly${ROUND === 4 ? " (on the giant-fibre and brain-to-body panels: the round-4 limit)" : ""}. Capability ratios are capped at 3 per job. Source: scripts/evolve/evolve.mjs --rescore --combine → ${file.replace(/^.*public\//, 'public/')}; objective in scripts/evolve/capability.mjs; write-up in docs/56-evolve.md.</p>
<div id="tip"></div><table class="sr" id="sr"></table>
</div>
<script>
const DATA = ${JSON.stringify(data)};
const W = 350, LW = 158, RP = 44, BH = 16, GAP = 7, T = 4;
const tip = document.getElementById('tip');
for (const p of DATA) {
  const n = p.rows.length, H = T + n * (BH + GAP) + 22;
  const hi0 = Math.max(...p.rows.map(r => r.mean + r.sem), p.ref) * 1.1;
  const nice = r => { const e = 10 ** Math.floor(Math.log10(r)), f = r / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
  const step = nice(hi0 / 4), hi = Math.ceil(hi0 / step) * step, ticks = Math.round(hi / step);
  const x = t => LW + t / hi * (W - LW - RP);
  let s = '<svg width="' + W + '" height="' + H + '" role="img" aria-label="' + p.title + '">';
  for (let i = 0; i <= ticks; i++) { const t = step * i, xx = x(t);
    s += '<line x1="' + xx + '" x2="' + xx + '" y1="' + T + '" y2="' + (T + n * (BH + GAP)) + '" stroke="var(--grid)"/>';
    s += '<text x="' + xx + '" y="' + (H - 6) + '" text-anchor="middle">' + (+t.toFixed(3)) + '</text>'; }
  p.rows.forEach((r, i) => { const y = T + i * (BH + GAP), c = 'var(--g' + r.group + ')', w = Math.max(1, x(r.mean) - x(0)), rr = Math.min(4, w / 2);
    s += '<text class="lab" x="' + (LW - 8) + '" y="' + (y + BH / 2 + 4) + '" text-anchor="end">' + r.label + '</text>';
    s += '<path d="M' + x(0) + ' ' + y + 'H' + (x(0) + w - rr) + 'q' + rr + ' 0 ' + rr + ' ' + rr + 'V' + (y + BH - rr) + 'q0 ' + rr + ' -' + rr + ' ' + rr + 'H' + x(0) + 'Z" fill="' + c + '"/>';
    if (r.sem > 0) s += '<line x1="' + x(Math.max(0, r.mean - r.sem)) + '" x2="' + x(r.mean + r.sem) + '" y1="' + (y + BH / 2) + '" y2="' + (y + BH / 2) + '" stroke="var(--text-primary)" stroke-width="1.5" opacity=".55"/>';
    s += '<text class="val" x="' + (x(r.mean + r.sem) + 5) + '" y="' + (y + BH / 2 + 4) + '">' + r.mean.toFixed(2) + '</text>';
    s += '<rect class="hit" data-t="' + r.label + ': ' + r.mean.toFixed(3) + (r.sem ? ' ± ' + r.sem.toFixed(3) : '') + '" x="0" y="' + (y - GAP / 2) + '" width="' + W + '" height="' + (BH + GAP) + '" fill="transparent"/>'; });
  s += '<line x1="' + x(p.ref) + '" x2="' + x(p.ref) + '" y1="' + (T - 3) + '" y2="' + (T + n * (BH + GAP)) + '" stroke="var(--text-primary)" stroke-width="1.5" stroke-dasharray="4 3" opacity=".7"/>';
  s += '</svg>';
  const d = document.createElement('div'); d.className = 'panel'; d.innerHTML = '<h2>' + p.title + '</h2><div class="note">' + p.note + '</div>' + s; document.getElementById('grid').appendChild(d);
}
document.querySelectorAll('.hit').forEach(h => { h.addEventListener('mousemove', e => { tip.textContent = h.dataset.t; tip.style.display = 'block'; tip.style.left = e.clientX + 12 + 'px'; tip.style.top = e.clientY + 12 + 'px'; }); h.addEventListener('mouseleave', () => { tip.style.display = 'none'; }); });
document.getElementById('sr').innerHTML = '<tr><th>brain</th>' + DATA.map(p => '<th>' + p.title + '</th>').join('') + '</tr>' + DATA[0].rows.map((r, i) => '<tr><td>' + r.label + '</td>' + DATA.map(p => '<td>' + p.rows[i].mean.toFixed(3) + ' ± ' + p.rows[i].sem.toFixed(3) + '</td>').join('') + '</tr>').join('');
</script></body></html>`;
fs.writeFileSync(`docs/${OUTN}.html`, html); console.log(`wrote docs/${OUTN}.html`);
if (process.argv.includes('--png')) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2 });
  await pg.goto('file://' + process.cwd() + `/docs/${OUTN}.html`); await (await pg.$('.viz-root')).screenshot({ path: `docs/${OUTN}.png` }); await b.close(); console.log(`wrote docs/${OUTN}.png`);
}
