// Contrast-defined KC sets: A-set = { KC : hz_A >= floor AND hz_A - hz_B >= margin }.
// This is the set a memory for A can live in without sharing substrate with B.
import fs from 'node:fs';
import { D, makeBrain } from '../calib_eval.mjs';
import { ODORANTS } from '../../src/sim/senses.js';
import { buildMB } from '../../src/mb/edges.js';
import { probe } from '../../src/mb/recall.js';
const args=process.argv.slice(2), opt=(k,d)=>{const i=args.indexOf(k);return i>=0?args[i+1]:d};
const NS=+opt('--seeds',3);
const PAIRS=opt('--pairs','vinegar:pheromone,vinegar:geosmin,vinegar:banana').split(',').map(s=>s.split(':'));
const GRID=opt('--grid','10:10,20:20,40:20,40:40').split(',').map(s=>s.split(':').map(Number));
const P=JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE=Object.fromEntries(Object.entries(P).filter(([k])=>!k.startsWith('_')));
const mb=buildMB({...D,superclass:D.sc}); const S=D.bodymap.sensors;
const named=n=>{const gl=new Set(Object.keys(ODORANTS[n]));return S.filter(s=>s.kind==='odor'&&gl.has(s.glomerulus)).flatMap(s=>s.idx)};
const STIM={settleMs:400,stimMs:800,rate:100}; const {pre,csr}=mb.edges;
const ODS=[...new Set(PAIRS.flat())]; const raw={};
for(let s=0;s<NS;s++){const seed=3000+s;
  for(const o of ODS){(raw[o]??=[]).push(Array.from(probe(makeBrain({...BASE,seed,rewire:[]}),mb,{fwd:[],bwd:[]},named(o),STIM).kcHz));}
  console.error('seed',seed,'done');}
const out=[];
console.log(`KCs ${mb.kc.length}  KC->MBON edges ${csr.length}  seeds ${NS}\n`);
for(const [a,b] of PAIRS) for(const [floor,margin] of GRID){
  const nA=[],eA=[],eB=[],eShare=[];
  for(let s=0;s<NS;s++){const ha=raw[a][s],hb=raw[b][s];
    const A=new Set(),B=new Set();
    for(let i=0;i<ha.length;i++){if(ha[i]>=floor&&ha[i]-hb[i]>=margin)A.add(i);if(hb[i]>=floor&&hb[i]-ha[i]>=margin)B.add(i);}
    let ea=0,eb=0,sh=0;
    for(let k=0;k<csr.length;k++){const p=pre[k];if(A.has(p))ea++;if(B.has(p))eb++;if(A.has(p)&&B.has(p))sh++;}
    nA.push(A.size);eA.push(ea);eB.push(eb);eShare.push(sh);}
  const m=x=>x.reduce((p,q)=>p+q,0)/x.length;
  const row={pair:`${a} vs ${b}`,floor,margin,kcA:+m(nA).toFixed(0),pctMB:+(100*m(nA)/mb.kc.length).toFixed(2),
    edgesA:+m(eA).toFixed(0),edgesB:+m(eB).toFixed(0),edgesShared:+m(eShare).toFixed(0)};
  out.push(row);
  console.log(`${row.pair.padEnd(22)} floor ${String(floor).padStart(3)} margin ${String(margin).padStart(3)} -> A-set ${String(row.kcA).padStart(4)} KCs (${row.pctMB}% of MB), ${row.edgesA} A-edges, ${row.edgesB} B-edges, ${row.edgesShared} shared`);
}
fs.writeFileSync('public/data/evolve/memerase/contrast_sets.json',JSON.stringify({seeds:NS,rows:out},null,1));
