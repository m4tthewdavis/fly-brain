// Side-by-side arena run: fly 0 gets the unrewired connectome, fly 1 gets a rewired variant.
// Uses the arena's own ?brains= mechanism (src/arena.js:78), so nothing about the brain
// pipeline is special-cased here -- this driver only loads the page, runs it, and records.
//
// Usage: node scripts/arena/two_brains.mjs <variantName> [env] [simSeconds] [outDir]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

// Either one variant name (fly 0 gets the original, fly 1 the variant) or a full comma-separated
// brains list, which is passed through verbatim -- that is how the swapped control is run, e.g.
// "r21_candidate,original" puts the variant in slot 0, the start the original occupied before.
const VARIANT = process.argv[2] || 'r21_candidate';
const BRAINS = VARIANT.includes(',') ? VARIANT : `original,${VARIANT}`;
const ENV = process.argv[3] || 'openfield';
const SECS = +(process.argv[4] || 60);
const OUT = process.argv[5] || '/tmp/claude-0/s/174043801452/scratchpad/arena';
const PORT = process.env.ARENA_PORT || 5174;
mkdirSync(OUT, { recursive: true });

const b = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader', '--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
  recordVideo: { dir: OUT, size: { width: 1280, height: 800 } } });
const p = await ctx.newPage();
const logs = [];
p.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
p.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));

const url = `http://127.0.0.1:${PORT}/arena.html?env=${ENV}&brains=${BRAINS}&flies=2`;
console.log('url:', url);
await p.goto(url, { waitUntil: 'load' });

// the page removes #loading once the connectome is in shared memory
for (let i = 0; i < 150; i++) {
  await p.waitForTimeout(1000);
  if (!(await p.$('#loading'))) break;
  if (i % 10 === 0) console.log(`  ${i}s`, (await p.$('#status')) ? await p.textContent('#status') : '');
}
if (await p.$('#loading')) { console.log('FAILED to finish loading'); console.log(logs.slice(-20).join('\n')); await b.close(); process.exit(1); }

console.log('isolated:', await p.evaluate(() => crossOriginIsolated));
// __arena is published after the flies are spawned, which is after #loading is removed
await p.waitForFunction(() => window.__arena?.flies?.length > 0, null, { timeout: 120000 });
console.log('flies:', await p.evaluate(() => window.__arena.flies.length));
// the fly list labels each fly with the brain it was given (arena.js:326) -- in-page proof
// that fly 0 is the unrewired connectome and fly 1 the variant, not an assumption
const labels = (await p.textContent('#flies')).replace(/\s+/g, ' ').trim();
console.log('panel:', labels);
await p.waitForTimeout(2000);
await p.screenshot({ path: `${OUT}/00_start.png` });

// Overview framing: the default camera follows the selected fly in close-up, which shows one
// brain beautifully and both flies not at all. OVERVIEW=1 turns follow off and lifts the camera
// so the whole arena -- and therefore both flies -- stays in frame for the whole run.
if (process.env.OVERVIEW === '1') {
  const f = await p.$('#follow'); if (f && await f.isChecked()) await f.uncheck();
  await p.evaluate(() => {
    const a = window.__arena; if (!a) return;
    // the scene is Z-up (arena.js:126 sets camera.up to 0,0,1) and the default pose is
    // (-1.2,-1.6,1.3): keep that angle exactly and pull back along it to frame the whole arena
    a.camera.position.set(-3.6, -4.8, 3.9); a.controls.target.set(0, 0, 0);
    a.controls.update(); a.camera.updateProjectionMatrix();
  });
  const fold = await p.$('#bpFold'); if (fold) await fold.click();      // hide the brain panel
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/00_overview.png` });
}

await p.click('#play');
if (process.env.OVERVIEW === '1') {
  const lf = await p.$('#panelFold'); if (lf) await lf.click();   // hide controls, after #play is used
  await p.waitForTimeout(400);
}
const samples = [];
const sample = async () => p.evaluate(() => (window.__arena?.flies || []).map(f => ({
  id: f.id, t: f.last?.t ?? null, pos: f.last?.pos ?? null, energy: f.last?.energy ?? null,
  health: f.last?.health ?? null, alive: f.last?.alive ?? null, flying: f.last?.flying ?? null })));

for (let i = 0; i < SECS; i += 5) {
  await p.waitForTimeout(5000);
  const s = await sample();
  samples.push({ wall: i + 5, simt: +(await p.textContent('#simt')), flies: s });
  console.log(`wall ${String(i + 5).padStart(3)}s  simt ${await p.textContent('#simt')}  ` +
    s.map(f => `[${f.id}] e=${f.energy?.toFixed?.(3) ?? '-'} h=${f.health?.toFixed?.(2) ?? '-'} alive=${f.alive}`).join('  '));
  if (process.env.OVERVIEW === '1') await p.evaluate(() => {
    const a = window.__arena; a.camera.position.set(-3.6, -4.8, 3.9); a.controls.target.set(0, 0, 0); a.controls.update(); });
  if ((i / 5) % 4 === 0) await p.screenshot({ path: `${OUT}/t${String(i + 5).padStart(3, '0')}.png` });
}

await p.screenshot({ path: `${OUT}/99_end.png` });
writeFileSync(`${OUT}/samples.json`, JSON.stringify({ url, brains: BRAINS, env: ENV, panel: labels, samples }, null, 1));
console.log('\nlogs:'); console.log(logs.filter(l => !/vite|HMR/.test(l)).slice(-12).join('\n'));
await ctx.close();  // flushes the video
await b.close();
