// Measure KC response sets per odour on the naive brain across activity thresholds:
// set size, pairwise overlap, and the KC->MBON edge count each set owns. Pre-registration input
// for the memory-erasure experiment: a memory can only be selectively erased if the odour that
// stores it owns KC->MBON edges the other odour does not.
import fs from 'node:fs';
import { D, makeBrain } from '../calib_eval.mjs';
import { ODORANTS } from '../../src/sim/senses.js';
import { buildMB } from '../../src/mb/edges.js';
import { probe } from '../../src/mb/recall.js';

const args=process.argv.slice(2), opt=(k,d)=>{const i=args.indexOf(k);return i>=0?args[i+1]:d};
const NS=+opt('--seeds',3), BRAIN=opt('--brain','original');
const ODS=opt('--odours','vinegar,banana,pheromone,geosmin,co2').split(',');
const THRS=opt('--thrs','1,5,10,20,40,80').split(',').map(Number);
const P=JSON.parse(fs.readFileSync('public/data/brain_params.json'));
const BASE=Object.fromEntries(Object.entries(P).filter(([k])=>!k.startsWith('_')));
const rules = BRAIN==='original'?[]:JSON.parse(fs.readFileSync(BRAIN)).best.rules;
const mb=buildMB({...D, superclass:D.sc});
const S=D.bodymap.sensors;
const named=n=>{const gl=new Set(Object.keys(ODORANTS[n]));return S.filter(s=>s.kind==='odor'&&gl.has(s.glomerulus)).flatMap(s=>s.idx)};
const STIM={settleMs:400,stimMs:800,rate:100};
const {pre,csr}=mb.edges;
// edges owned by a KC set, and edges owned by A but NOT by B (the erasable-without-collateral set)
const edgesOf=set=>{let n=0;for(let k=0;k<csr.length;k++) if(set.has(pre[k])) n++; return n};
const edgesOnly=(a,b)=>{let n=0;for(let k=0;k<csr.length;k++) if(a.has(pre[k])&&!b.has(pre[k])) n++; return n};
const acc={};
for(let s=0;s<NS;s++){
  const seed=3000+s;
  const hz={};
  for(const o of ODS) hz[o]=probe(makeBrain({...BASE,seed,rewire:rules}),mb,{fwd:[],bwd:[]},named(o),STIM).kcHz;
  for(const thr of THRS){
    const set={}; for(const o of ODS){const t=new Set();for(let i=0;i<hz[o].length;i++) if(hz[o][i]>=thr) t.add(i); set[o]=t;}
    for(const o of ODS){const key=`${thr}|${o}`;(acc[key]??=[]).push({n:set[o].size,e:edgesOf(set[o])});}
    for(let i=0;i<ODS.length;i++)for(let j=i+1;j<ODS.length;j++){
      const [a,b]=[ODS[i],ODS[j]];const key=`${thr}|${a}^${b}`;
      (acc[key]??=[]).push({ov:[...set[a]].filter(x=>set[b].has(x)).length, eOnly:edgesOnly(set[a],set[b])});
    }
  }
  console.error('seed',seed,'done');
}
const avg=(key,f)=>acc[key]?acc[key].reduce((x,r)=>x+f(r),0)/acc[key].length:NaN;
const NKC=mb.kc.length, NE=csr.length;
console.log(`KCs ${NKC}  KC->MBON edges ${NE}  seeds ${NS}`);
for(const thr of THRS){
  console.log(`\n-- threshold ${thr} Hz`);
  for(const o of ODS) console.log(`   ${o.padEnd(10)} ${avg(`${thr}|${o}`,r=>r.n).toFixed(0).padStart(5)} KCs (${(100*avg(`${thr}|${o}`,r=>r.n)/NKC).toFixed(1)}% of MB), ${avg(`${thr}|${o}`,r=>r.e).toFixed(0)} edges`);
  for(let i=0;i<ODS.length;i++)for(let j=i+1;j<ODS.length;j++){
    const [a,b]=[ODS[i],ODS[j]], nA=avg(`${thr}|${a}`,r=>r.n), ov=avg(`${thr}|${a}^${b}`,r=>r.ov);
    console.log(`   ${a}^${b}`.padEnd(26)+`overlap ${ov.toFixed(0)} = ${nA>0?(100*ov/nA).toFixed(0):'--'}% of ${a};  edges only-${a} ${avg(`${thr}|${a}^${b}`,r=>r.eOnly).toFixed(0)}`);
  }
}
fs.writeFileSync(opt('--out','public/data/evolve/memerase/kcsets.json'),JSON.stringify({nKC:NKC,nEdge:NE,seeds:NS,thrs:THRS,odours:ODS,acc},null,1));
