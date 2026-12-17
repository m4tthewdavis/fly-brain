// Is the dense odour code an artifact of the probe's stimulus strength? Sweep the ORN drive rate
// and measure, at each level, the response-set size and the overlap between odours with no
// glomerulus in common. If density is a stimulus artifact it should vanish at low drive.
import fs from 'node:fs';
import { D, makeBrain } from '../calib_eval.mjs';
import { ODORANTS } from '../../src/sim/senses.js';
import { buildMB } from '../../src/mb/edges.js';
import { probe } from '../../src/mb/recall.js';
const args=process.argv.slice(2), opt=(k,d)=>{const i=args.indexOf(k);return i>=0?args[i+1]:d};
const NS=+opt('--seeds',3), RATES=opt('--rates','10,25,50,100,150').split(',').map(Number);
const THR=+opt('--thr',1);
const P=JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE=Object.fromEntries(Object.entries(P).filter(([k])=>!k.startsWith('_')));
const mb=buildMB({...D,superclass:D.sc}); const S=D.bodymap.sensors;
const named=n=>{const gl=new Set(Object.keys(ODORANTS[n]));return S.filter(s=>s.kind==='odor'&&gl.has(s.glomerulus)).flatMap(s=>s.idx)};
const ODS=['vinegar','pheromone','geosmin'];   // vinegar shares no glomerulus with either of the others
const rows=[];
for(const rate of RATES){
  const acc={};
  for(let s=0;s<NS;s++){
    const seed=3000+s, set={}, mhz={};
    for(const o of ODS){const p=probe(makeBrain({...BASE,seed,rewire:[]}),mb,{fwd:[],bwd:[]},named(o),{settleMs:400,stimMs:800,rate});
      const t=new Set(); for(let i=0;i<p.kcHz.length;i++) if(p.kcHz[i]>=THR) t.add(i); set[o]=t;
      mhz[o]=p.kcHz.reduce((a,b)=>a+b,0)/p.kcHz.length;}
    const ov=(a,b)=>set[a].size?100*[...set[a]].filter(x=>set[b].has(x)).length/set[a].size:NaN;
    (acc.v??=[]).push(set.vinegar.size); (acc.p??=[]).push(set.pheromone.size); (acc.g??=[]).push(set.geosmin.size);
    (acc.vp??=[]).push(ov('vinegar','pheromone')); (acc.vg??=[]).push(ov('vinegar','geosmin'));
    (acc.hz??=[]).push(mhz.vinegar);
  }
  const m=k=>acc[k].reduce((a,b)=>a+b,0)/acc[k].length;
  const row={rate, kcVinegar:+m('v').toFixed(0), pctMB:+(100*m('v')/mb.kc.length).toFixed(1),
    kcPheromone:+m('p').toFixed(0), kcGeosmin:+m('g').toFixed(0),
    overlapVinegarPheromone:+m('vp').toFixed(0), overlapVinegarGeosmin:+m('vg').toFixed(0), meanKCHz:+m('hz').toFixed(2)};
  rows.push(row);
  console.log(`ORN ${String(rate).padStart(4)} Hz -> vinegar ${String(row.kcVinegar).padStart(4)} KCs (${row.pctMB}% of MB), mean KC ${row.meanKCHz} Hz;  overlap with pheromone ${row.overlapVinegarPheromone}%, with geosmin ${row.overlapVinegarGeosmin}%  (no shared glomeruli)`);
  fs.writeFileSync('public/data/evolve/memerase/density_sweep.json',JSON.stringify({thr:THR,seeds:NS,rows},null,1));
}
