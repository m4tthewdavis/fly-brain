# 55. Rewiring the antennal lobe

The antennal lobe is the model's best-documented physiological error ([M3](20-roadmap.md),
[Limitations](19-limitations.md)): at the shipped parameters its projection neurons (PNs) idle at
about 79 Hz, against a few to twenty in recordings, and the overflow reaches the proboscis motor
neuron MN9. This document finds what drives the idle, rewires that pathway, and asks whether the
rewired brain scores better on the benchmark suite than the original once both are re-tuned on equal
terms. **It does not.** The rewiring fixes the lobe and starves the mushroom body downstream of it.

![Original, rewired and control brains on the benchmark and the lobe's measures](al-rewire-chart.png)

## What drives the idle

Signed drive onto the 686 ALPNs at rest (synapses × presynaptic rate × sign, shipped parameters,
ORNs at 6 Hz):

| presynaptic population | signed drive | synapses |
|---|---|---|
| excitatory local neurons (ALLN, ACh) | **+36.0 M** | 206,999 |
| inhibitory local neurons | −23.9 M | 190,989 |
| other PNs (excitatory) | +11.3 M | 101,822 |
| olfactory receptor neurons | **+2.7 M** | 463,335 |

The lobe is run by its own excitatory local neurons (eLNs), with lLN1_bc alone at +15.4 M. Receptor
input is 7% of the excitation the PNs receive. In the fly, the eLN → PN coupling is mainly electrical
and the eLNs' cholinergic chemical output goes mostly to inhibitory LNs (Yaksi & Wilson 2010;
Huang et al. 2010). A chemical-only model counting every annotated synapse alike turns that coupling
into a strong unidirectional excitation that sustains the lobe on its own.

## The rewiring

`src/rewire.js` compiles named rules into the per-edge gain `writeGraph` already takes. The
connectome tables are not touched, and with no rules the graph build is unchanged. The rewired brain
(`scripts/al_rewire.mjs`, variant `moveELN_orn4`) is two rules:

1. **eLN → PN moved to eLN → iLN.** The 10,639 edges (206,033 synapses) from the 152 excitatory
   ALLNs onto PNs are set to zero. Each eLN's removed synapse mass goes back onto its *existing*
   edges to inhibitory ALLNs, in proportion to their weights. No edge is created. 111 synapses
   belong to eLNs with no inhibitory partner and are lost.
2. **ORN → sister PN × 4.** 10,900 edges (396,942 synapses, 86% of ORN → PN) between an ORN and a PN
   of the same glomerulus. The ORN → PN synapse is unusually strong and reliable per synapse
   (Kazama & Wilson 2008). The factor was chosen from the PN resting rate, not the score: ×2 gives
   1.3 Hz, ×4 gives 5.7 Hz, ×8 gives 30.6 Hz (2 seeds each).

Controls: `ctrlRand1` cuts the same number of synapses, at random, from any excitatory input onto PNs.
`orn4` is rule 2 alone.

## At the shipped parameters

12 seeds (1000–1011), paired against the unrewired brain:

| brain | score | PN rest | KC rest | MN9 idle | DM1 PN evoked | KC eff. fraction |
|---|---|---|---|---|---|---|
| shipped | 0.696 ± 0.009 | 79.2 Hz | 9.1 Hz | 26.6 Hz | 48 Hz | 0.119 |
| rewired | 0.661 ± 0.015 (paired −0.035 ± 0.021) | **5.6 Hz** | 0.0 Hz | 2.8 Hz | 200 Hz | 0.018 |
| random cut | 0.670 ± 0.009 (−0.027 ± 0.012) | 46.1 Hz | 1.5 Hz | 23.3 Hz | 78 Hz | 0.030 |
| ORN × 4 only | 0.568 ± 0.009 (−0.129 ± 0.008) | 95.8 Hz | 17.6 Hz | 37.0 Hz | 30 Hz | 0.177 |

The rewiring does what it was aimed at. The lobe drops to a physiological resting rate, the
proboscis falls quiet, and the odour response stands four times higher above a quiet baseline. The
random cut of equal size does far less to the lobe, so the effect belongs to the pathway and not to
the synapse count. But the Kenyon cells go silent: their threshold (7.3) was fitted against a lobe
running at 79 Hz.

## Re-tuned on equal terms

Each brain's nine global parameters were re-tuned by `scripts/calib_search.mjs` from the shipped
point, with the same budget: 12 generations × 24, cross-entropy. Each was then rescored on the same
12 seeds:

| brain (re-tuned) | score | PN rest | KC rest | MN9 idle | tarsal evoked | DM1 PN evoked | KC eff. fraction |
|---|---|---|---|---|---|---|---|
| original wiring | **0.721 ± 0.011** | 53.2 Hz | 7.9 Hz | 2.1 Hz | 0.3 Hz | 59 Hz | 0.106 |
| rewired lobe | 0.685 ± 0.010 | **4.5 Hz** | 0.1 Hz | 2.7 Hz | 0.4 Hz | 204 Hz | 0.025 |
| random-cut control | 0.710 ± 0.008 | 65.6 Hz | 5.7 Hz | 1.7 Hz | 0.3 Hz | 150 Hz | 0.066 |

**The rewired brain scores 0.036 below the re-tuned original and below the control.** The search
lowered the Kenyon-cell threshold (7.3 → 2.5) but could not revive the mushroom body. Kenyon cells
need coincident input from several PNs, and a lobe at 4.5 Hz rarely supplies it with the uniform
per-synapse PN → KC weight. `kcSparse` falls with them. The re-tuned original reaches a quiet
proboscis by another route (MN9 idle 2.1 Hz), with its lobe still at 53 Hz. The leg-sugar response
that appeared in the rewired brain at shipped parameters (11.9 Hz on 2 seeds) did not survive
re-tuning in any brain.

## What it says

- **The idle is an eLN artefact, and that diagnosis stands.** Moving one pathway, about 206 k synapses
  out of 10.5 M connections, takes the lobe from 79 Hz to 5 Hz with no gain change. That is the
  first manipulation in this repository to put the lobe in its measured range. `preInh` reached 53 Hz
  in the limit ([M3](20-roadmap.md)).
- **The rest of the model was fitted around the artefact.** The Kenyon-cell threshold, and through it
  the odour terms, expect a hot lobe. Fixing the lobe alone is a net loss on the composite. The next
  step is the PN → KC side, a per-synapse PN → KC strength or the KC threshold fitted against a
  physiological lobe. Re-tuning nine global parameters is not enough.
- **A bigger search could change the ranking**, as could rewiring and a PN → KC term fitted together.
  This run supports "not better at equal budget", not "cannot be better".

## Reproduce

```sh
node scripts/al_rewire.mjs base moveELN_orn4 ctrlRand1 orn4 --seeds 12
CALIB_START=public/data/brain_params.json CALIB_OUT=/tmp/refit_rw.json CALIB_LOG=/tmp/refit_rw.jsonl NW=4 \
  node scripts/calib_search.mjs '{"coba":true,"neuromod":true,"scaffolds":{},"rewire":[...]}' 12 24
node scripts/al_rewire.mjs refit_base=/tmp/refit_base.json refit_rewired=/tmp/refit_rw.json refit_ctrl=/tmp/refit_ctrl.json --seeds 12
node scripts/al_rewire_chart.mjs --png
```

The three re-tuned parameter sets, rewiring rules included, are in `public/data/al_rewire.json`
under `variants.*.cfg`. None is promoted to `brain_params.json`.
