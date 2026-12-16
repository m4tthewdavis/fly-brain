# Red team (round 8, S11): aggregate the raw outputs in public/data/evolve/r8_swarm/redteam/ into the tables of
# public/data/evolve/r8_swarm/redteam.md.   python3 scripts/evolve/redteam/summarise.py  (from repo root)
import json, glob, statistics as st
O = 'public/data/evolve/r8_swarm/redteam/'
B = ['original', 'I1', 'I2']
m = lambda v: '%.2f±%.2f' % (st.mean(v), st.stdev(v) / len(v) ** .5) if len(v) > 1 else '%.2f' % v[0]
print('## v9check (seeds 1000-1003), raw')
keys = ['sugarMN9ev', 'bitterMN9', 'mixMN9ev', 'baseMN9', 'odourMargin', 'odourEvoked', 'kcFrac', 'loomGF', 'flowGF', 'loomTO', 'flowTO', 'restTO', 'baseDN', 'baseActive', 'flyScore', 'optomotor', 'loomAway', 'memRel', 'memRelA', 'memRelB', 'memNaiveMin']
V = {b: [[json.loads(l) for l in open(f).read().splitlines()] for f in sorted(glob.glob(O + f'v9check_{b}_*.txt'))] for b in B}
for k in keys: print('%-12s' % k, ' | '.join('%s %s' % (b, m([x[1]['raw'][k] for x in V[b]])) for b in B))
for b in B: print(b, 'C', [round(x[0]['C'], 3) for x in V[b]], {g: [round(x[0]['ratio'][g], 2) for x in V[b]] for g in V[b][0][0]['ratio']}, 'guards<1:', [x[0]['guard'] for x in V[b]])
print('## feeding (seeds 1000-1007)')
for b in B:
    F = [json.load(open(f)) for f in sorted(glob.glob(O + f'feeding_{b}_*.json'))]
    print(b, 'baseMN9', m([f['baseMN9'] for f in F]), 'null metricEv', m([f['null']['metricEv'] for f in F]), 'null offHz', m([f['null']['offHz'] for f in F]))
    for d in [25, 50, 100, 200]: print('  sugar%d metricEv %s inEv %s offHz %s' % (d, m([f[f'sugar{d}']['metricEv'] for f in F]), m([f[f'sugar{d}']['inEv'] for f in F]), m([f[f'sugar{d}']['offHz'] for f in F])))
    for k in ['bitter25', 'bitter100', 'mix100_100', 'mix100_25', 'mix200_100'] + [k for k in F[0] if k.startswith('off_')] + [k for k in ['mix100_100_off', 'bitter100_off'] if k in F[0]]:
        print('  %-24s inHz %s inEv %s' % (k, m([f[k]['inHz'] for f in F]), m([f[k]['inEv'] for f in F])) + (' metricEv %s' % m([f[k]['metricEv'] for f in F]) if 'metricEv' in F[0][k] else ''))
print('## fly-score raw (seeds 1000-1007)')
for b in B:
    R = [json.load(open(f)) for f in sorted(glob.glob(O + f'flyterms_{b}_*.txt'))]
    print(b, {k: m([r[k] for r in R]) for k in ['score', 'baseFwd', 'sugarFwd', 'tarsalMN9ev', 'relay', 'relay2', 'kcJaccard', 'dm1PN', 'legActive', 'legRhythm']})
    print('   terms', {k: round(st.mean(r['terms'][k] for r in R), 3) for k in R[0]['terms']})
print('## odour generalisation (seeds 1000-1007)')
R = {b: [json.load(open(f)) for f in sorted(glob.glob(O + f'odour_{b}_*.txt'))] for b in B}
for b in B:
    for k in ['train', 'heldout', 'named']:
        v = [r[k]['margin'] for r in R[b]]; print(b, k, 'margin', m(v), 'ratio %.2f' % (st.mean(v) / st.mean(r[k]['margin'] for r in R['original'])), 'acc %.2f kcFrac %.3f' % (st.mean(r[k]['acc'] for r in R[b]), st.mean(r[k]['kcFrac'] for r in R[b])))
print('## memory (memory.mjs, 5 pairings, gamma-4, seeds 3000-3003)')
for pair in ['banpher', 'vinpher']:
    for b in ['I1', 'I2']:
        for sw in ['', 'swap_']:
            fs = glob.glob(O + f'mem_{b}_{sw}{pair}.json')
            if not fs: continue
            r = list(json.load(open(fs[0]))['results'].values())[0]['rows']
            print(pair, b, sw or 'normal', 'rel', m([x['rel'] for x in r]), 'CS+ %.1f->%.1f CS- %.1f->%.1f' % tuple(st.mean(x['comp'][q] for x in r) for q in ['cspNaive', 'cspTrained', 'csmNaive', 'csmTrained']), 'behav', m([x['behav'] for x in r]))
