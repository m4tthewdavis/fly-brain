# 56. Evolving a "super fly"

Can the fly's wiring be changed so that the fly does its jobs *better* than the wiring evolution
produced? This document runs that search in this model. It rewires five ways, in parallel, scores
every candidate against the original connectome on held-out seeds, and records what came out.

**Short answer.** Round 1 found large gains, and each one was a loophole. Round 2 closed the loopholes
and found one fair gain, and it was a trade. Round 3 found brains better on all four jobs, but every
winner over-drove the giant fibre. Round 4 bounded the giant fibre to the real cell's 1–3 spikes per
loom and put a floor under resting descending-neuron activity. Then it evolved the whole-brain balances
and the smell circuit **together**. The winner beats the original on all four jobs, passes all eight
guards, and beats its shuffles: **C = 1.83 ± 0.07** held-out, with odour ×2.04, escape ×1.19, taste ×2.56,
resting energy ×1.74 and physiology score 0.732 against 0.696. Its giant fibre fires 2.83 spikes per
loom, and its descending neurons idle at 97% of the original. This is the best brain the experiment has
produced. It holds for the four jobs this model scores. It is untested on anything else a fly does.

![Round 4](evolve-chart-v4.png)

Earlier rounds: [round 3 chart](evolve-chart-v3.png), [round 2 chart](evolve-chart-v2.png).

The dated research log, with every objective version and the round-4 pre-registration, is
[56-evolve-log.md](56-evolve-log.md).

## What "better" means here

[doc 55](55-al-rewire.md) used the physiology benchmark, which rewards matching a real fly, so a real
fly is its ceiling. `scripts/evolve/capability.mjs` scores four jobs where more is better. Each is a
ratio to the unrewired connectome at the shipped parameters, capped at 3:

| job | measure |
|---|---|
| odour | Kenyon-cell decoding margin across six overlapping three-glomerulus odours (trial-2 responses against trial-1 templates, different noise seeds) |
| escape | giant-fibre spikes plus takeoff-DN rate to a looming disc, minus the same to optic flow |
| feeding | sugar-evoked MN9 rise, gated by bitter suppression and by suppression of a sugar + bitter mixture |
| energy | spikes spent by the whole brain at rest, inverted |

Capability C is the mean of the four, multiplied by guards. The guards were: the 17-term physiology
score may not fall more than 0.03 below the original's, no giant-fibre false alarms to optic flow, and
activity must return to baseline. Round 2 added three more, listed below.

**What can change:** pathway gains. A gene is a (pre, post) pathway in `src/rewire.js`'s rule language.
Its value is a log2 gain on every existing synapse of the pathway, from ×1/16 to ×4, and below
×2^-3.5 the pathway is cut. No synapse is created. The global parameters stay at the shipped values.

**What counts:** cross-entropy search on fresh random seeds every generation (`scripts/evolve/evolve.mjs`).
Then a held-out rescoring on seeds 2000–2011, paired with the original on the same seeds, against
three controls that apply the winner's own gains to the wrong pathways. A winner has to beat the
original *and* the shuffles. Otherwise any change of that size would do, and the wiring is not what
helped.

## The agents

Five cloud sessions ran in parallel, each on its own machine, and this session coordinated them.
Four evolved one genome each (`scripts/evolve/genomes.mjs`):

- **olfactory**: 13 antennal-lobe and mushroom-body pathways
- **escape**: 12 pathways from T4/T5 through LC4/LPLC2 to the giant fibre and takeoff DNs
- **feeding**: 11 pathways covering the gustatory neurons, the relay and MN9's inputs
- **global**: 12 superclass-level excitation/inhibition balances, brain and cord

The fifth ran a **defect screen** (`scripts/evolve/defects.mjs`). It knocked out each of the 160 cell
types with the most synapses onto the read-out circuits, one at a time, and kept those whose removal
helps. Searches were stopped after 6–11 generations of 24 because the run was asked to go fast. This
is a short search, and a longer one could find more.

## Round 1: every gain was a loophole

Held-out, all four region winners beat the original, and three of them beat all their shuffles. Their
combination scored **C = 2.41 ± 0.09** (`public/data/evolve/combined_prelim.json`,
[round-1 chart](evolve-chart.png)). The raw numbers say how:

| | original | combined "super fly" |
|---|---|---|
| MN9 to sugar + bitter mixed | 0 Hz | **143 Hz**: it drinks poisoned sugar |
| Kenyon-cell evoked spikes per odour | 0.63 /cell | **0.24**, and 0.015 in the global winner: the odour code bought by silencing the layer |
| giant-fibre spikes per loom | 1.75 | **15.4**: the real cell fires 1–3 |

The feeding term gated by the mixture only proportionally, so a 185 Hz sugar response outweighed a
143 Hz poison response. The odour term is a correlation, so it is scale-free, and a nearly silent
Kenyon layer can decode well. The escape term was uncapped. None of this is a better fly. Some
round-1 findings do survive as findings:

- **The defect screen** found exactly one helpful knockout out of 160: **PVLP010** (+0.30 ± 0.04
  round 1, +0.15 ± 0.04 round 2). The screen agent then showed it is a **brake, not a defect**. Without
  it the takeoff DNs idle at 16.7 Hz instead of 12.0, DNp06 at 74 Hz instead of 14, and DNg40 at 14 Hz
  instead of 0. The fly escapes harder because it sits closer to takeoff all the time.
- **The olfactory winner is not just quieter.** Two one-knob controls quietened the lobe to the
  winner's resting activity, one with inhibition ×2.8 and one with excitation ×0.69. They score 0.77 and
  0.92 against the winner's 1.67, because uniform quieting also silences the Kenyon cells. The winner
  quietens the lobe and keeps the mushroom body live. But one shuffle nearly matched it, so this is a
  regime, not a specific wiring.

## Round 2: loopholes closed

Objective v2 (`CAPABILITY_V=1` restores v1) adds three changes:

1. **poison guard**: 1 − (MN9 to the sugar + bitter mixture)/10 Hz
2. **Kenyon-signal guard**: evoked Kenyon-cell spikes must stay at least half the original's
3. giant-fibre credit capped at 3 spikes per loom

Under v2 the round-1 combined brain scores 0. Results, held-out (`public/data/evolve/rescore_v2.json`):

| brain | C | odour | escape | feeding | energy | fly score | verdict |
|---|---|---|---|---|---|---|---|
| original | 1.000 | 1.00 | 1.00 | 1.00 | 1.00 | 0.696 | |
| olfactory | 1.23 ± 0.15 | 2.10 | 1.30 | 1.52 | 1.46 | 0.704 | **null**: under 2 sem, and one shuffle scores 1.29 |
| escape | 1.13 ± 0.07 | 0.99 | 1.52 | 1.23 | 0.99 | 0.716 | marginal (Δ 0.131 vs 2 sem 0.130); takeoff DNs to optic flow double |
| feeding | 1.50 ± 0.03 | 0.94 | 1.16 | 2.94 | 1.03 | 0.732 | **new loophole**: MN9 idles at **105 Hz** (original 28) |
| **global** | **1.35 ± 0.08** | **0.74** | 1.32 | 2.00 | 1.43 | 0.710 | **the one fair gain, as a trade** |
| all four regions at once (48 genes) | 1.00 | | | | | | **null**: the search never left the original wiring in 5 generations |
| combined escape + feeding + global | 1.21 ± 0.15 | 0.79 | 1.44 | 2.77 | 1.37 | 0.717 | inherits feeding's idle (MN9 111 Hz) and fails the poison guard on some seeds |

The feeding winner multiplied GNG120 → MN9 by 4 and excitation → MN9 by 2.6. Its sugar response is
real (142 Hz evoked), but its proboscis idles at 105 Hz with nothing applied. That is a tongue always
out, the same class of error [M3](20-roadmap.md) found in the original model, made worse. v2 does not
guard resting MN9, so the score credits it.

**The global winner** sets the twelve whole-brain balances to: E→I central ×1.62, central→DN ×1.38,
ascending→brain ×1.38, DN→cord ×1.38, cord I→all ×1.34, cord E→E ×1.30, sensory→central ×1.28,
visual projection→DN ×1.22, I→I ×0.93, E→E ×0.87, I→E ×0.86, visual projection→central ×0.81.
More excitation of the brain's inhibitory cells, stronger descending and ascending traffic, weaker
recurrent excitation. Held-out, against the original:

- **resting spikes** 12,050 → 8,508 (×1.43 more efficient)
- **proboscis at rest** 28.4 → **8.8 Hz**, under the 10 Hz the benchmark asks for and never reached before
- **sugar response** 27 → 48 Hz evoked
- **bitter and the mixture** both 0
- **giant fibre** 1.75 → 3.8 spikes per loom, with no false alarms to optic flow
- **physiology score** 0.696 → 0.710
- **Kenyon cells at rest** 9.0 → 3.0 Hz, with the evoked signal kept at 0.61 against 0.63
- **cost: odour decoding margin 0.207 → 0.152 (×0.74)**

It beats all three shuffles (0.00, 0.00, 0.40), so the specific assignment of gains matters.

## Round 3: resting guards, longer search

Objective v3 (`CAPABILITY_V=3`, the default; `CAPABILITY_V=2` restores v2) adds two guards, one per
round-2 lesson:

1. **resting proboscis**: MN9 at rest may rise at most 3 Hz above the original's, and the guard falls
   to 0 by 23 Hz above. This closes the feeding winner's always-out tongue.
2. **resting descending neurons**: the takeoff DNs (DNp02, DNp04) at rest may rise at most 3 Hz, and
   the mean rate of all descending neurons at rest at most 15%. This closes the removed-brake route
   that PVLP010's knockout used.

Under v3, round 2's feeding winner scores 0 and its escape winner 0.67. The round-2 global winner keeps
1.35 (`public/data/evolve/rescore_v2_under_v3.json`), so the guards catch the loopholes and leave the
fair gain alone. Five agents then searched for 20 generations of 24 each, twice round 2's
length: the four regions, plus a second whole-brain search started from the round-2 winner. Held-out,
paired (`public/data/evolve/rescore_v3.json`):

| brain | C | odour | escape | feeding | energy | fly score | shuffles | verdict |
|---|---|---|---|---|---|---|---|---|
| original | 1.000 | 1.00 | 1.00 | 1.00 | 1.00 | 0.696 | | |
| **whole brain** | **1.66 ± 0.07** | 1.32 | 1.37 | 2.50 | 1.72 | 0.694 | 0.00, 0.31, 0.03 | **better on all four jobs** |
| whole brain, started from round 2 | 1.64 ± 0.08 | 1.28 | 1.22 | 2.42 | 1.91 | 0.681 | 0.00, 0.00, 0.00 | replicates it |
| smell | 1.37 ± 0.16 | **2.29** | 1.24 | 1.22 | 1.87 | 0.702 | 0.54, 0.00, 0.08 | better on all four, just over 2 sem |
| taste | 1.32 ± 0.09 | 0.77 | 1.27 | 2.90 | 1.16 | **0.756** | 0.26, 0.46, 0.31 | a trade: odour falls |
| escape | 1.14 ± 0.09 | 1.00 | 1.66 | 1.20 | 0.99 | 0.712 | 0.33, 0.55, 0.49 | escape only; C within noise |
| **whole brain + smell** | **1.82 ± 0.14** | 1.93 | 1.35 | 2.00 | 2.72 | 0.728 | | **best: better on all four jobs** |
| whole brain + smell + escape | 1.52 ± 0.22 | 1.93 | 1.46 | 1.98 | 2.73 | 0.726 | | escape adds false alarms (guard 0.77) |
| all four combined | 0.00 | 1.78 | 0.89 | 2.85 | 3.00 | 0.686 | | **fails**: drinks the sugar + bitter mix (55 Hz), and false alarms |

Combinations were not searched. They are the region winners' rules applied together, and their
shuffle controls were not run, but each part beat its own shuffles. Two independent whole-brain searches,
one fresh and one started from round 2's winner, arrive at the same score with similar gains: excitation
onto the brain's inhibitory cells ×1.6–1.9, recurrent central excitation ×0.8–0.9 and inhibition onto
central excitatory cells ×0.8, with stronger sensory input. That is the round-2 re-balancing, found
again under stricter rules.

**The whole brain + smell fly**, held-out, against the original:

- **odour decoding** ×1.93, **escape** ×1.35, **sugar response** ×2.00, **resting spikes** ×2.72 fewer
- **proboscis at rest** 28.4 → 16.4 Hz, and bitter and the sugar + bitter mixture both at 0
- **physiology score** 0.696 → 0.728
- Kenyon cells keep 0.47 evoked spikes per odour against 0.63 (guard: at least half)
- **side effects the objective does not penalise**: the giant fibre fires **9.75 spikes per loom**
  (original 1.75, real 1–3), and resting descending-neuron activity falls to 2.4 Hz from 8.3, with the
  takeoff DNs nearly silent at rest (0.2 Hz from 5.6). One held-out seed in twelve gives a false alarm
  to optic flow.

Every round-3 winner over-drives the giant fibre (2.75–6.4 spikes per loom alone, more when combined).
The escape term caps credit at 3 spikes but does not penalise more. That is round 3's loophole, and a v4
would bound giant-fibre spikes per loom and resting DN activity from below as well as above.

A fifth search evolved all 48 pathways at once, on this machine. It was interrupted after 3
generations, and its continuation was still running when this was written (training-seed best
1.7–1.9). It is not in the table.

## Round 4: giant fibre and resting DNs bounded

Objective v4 (`CAPABILITY_V=4`, the default) adds two guards:

1. **gfReal**: giant-fibre spikes per loom at most 3, the real cell's range, falling to zero at 9
2. **dnFloor**: mean resting descending-neuron rate at least 60% of the original's, falling to zero at 30%

Under v4 the round-3 brains collapse (`public/data/evolve/rescore_v3_under_v4.json`): global + smell
from 1.82 to 0.05, smell from 1.37 to 0.48, global from 1.66 to 0.97. Only round 3's taste winner
survives, at 1.27. Five agents then ran 12 generations each, every one started from its round-3 winner.
Held-out, paired (`public/data/evolve/rescore_v4.json`, chart above):

| brain | C | odour | escape | feeding | energy | fly score | GF/loom | resting DN | shuffles | verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| original | 1.000 | 1.00 | 1.00 | 1.00 | 1.00 | 0.696 | 1.75 | 8.3 Hz | | |
| **whole brain + smell, evolved together** | **1.83 ± 0.07** | 2.04 | 1.19 | 2.56 | 1.74 | 0.732 | 2.83 | 8.0 Hz | 0.00, 0.22, 0.00 | **best: better on all four, all guards pass** |
| whole brain | 1.48 ± 0.07 | 1.59 | 1.03 | 2.65 | 1.43 | 0.690 | 2.08 | 8.2 Hz | 0.00, 0.00, 0.00 | better on three; escape flat |
| all 48 pathways | 1.37 ± 0.18 | 2.14 | 1.01 | 2.83 | 1.46 | 0.691 | 1.50 | 4.8 Hz | 0.00, 0.00, 0.00 | better on three; escape flat, wide |
| smell | 1.36 ± 0.08 | 2.26 | 1.33 | 1.52 | 1.11 | **0.747** | 2.96 | 6.3 Hz | 0.12, 0.00, 0.00 | **better on all four** |
| taste (round 3) | 1.27 ± 0.11 | 0.77 | 1.27 | 2.90 | 1.16 | 0.756 | 2.75 | 6.0 Hz | | a trade: odour falls |
| escape | 1.04 ± 0.07 | 1.01 | 1.48 | 1.08 | 1.00 | 0.706 | 2.46 | 8.4 Hz | 0.29, 0.68, 0.98 | **null** |
| whole brain + smell + taste (not searched) | 0.00 | 1.78 | 1.22 | 2.89 | 2.29 | 0.742 | 6.13 | 5.0 Hz | | **fails**: drinks the sugar + bitter mix (66 Hz) |

**The winner's wiring**, as gains on existing synapses:
- **Whole brain:** sensory → central ×2.82, central → DN ×2.51, cord inhibition ×1.59, visual
  projection → DN ×1.55, E→I central ×1.15. Lowered: DN → cord ×0.49, cord E→E ×0.67, I→I ×0.73,
  E→E ×0.75, I→E ×0.83.
- **Antennal lobe and mushroom body:** iLN → PN ×2.19, KC → KC ×1.87, exc PN → KC ×1.23, ORN → sister
  PN ×1.16. Lowered: eLN → iLN ×0.21, iLN → LN ×0.39, ORN → other PN ×0.44, inh PN → KC ×0.47.
- **What that does:** stronger sensory drive into a brain with less recurrent excitation. More of the
  brain's output reaches the descending neurons, and less of their drive reaches the cord. In the lobe,
  lateral inhibition onto PNs is stronger, cross-glomerular input is weaker, and the inhibitory PN
  input to the Kenyon cells is reduced.

Held-out, against the original:
- resting spikes 12,050 → 6,920
- proboscis at rest 28.4 → 15.0 Hz
- bitter and the sugar + bitter mixture both 0
- Kenyon-cell evoked signal 0.65 against 0.63
- takeoff DNs at rest 5.6 → 1.8 Hz

**Replication.** Two more brainsmell searches started from the original wiring, 20 generations each
([research log](56-evolve-log.md)). One replicates at **C = 1.73 ± 0.08**, better on all four jobs,
every guard passed, shuffles at 0. The other reaches the same raw gains (mean ratio 1.83) but partly
through the over-driven giant fibre, and v4 holds it to 1.11. The whole-brain re-balancing is the same
in both successful searches: sensory → central up, central → DN up, recurrent excitation down. The
smell-circuit wiring differs between them, so several wirings perform about equally.

Under objective v5, rep1 falls from 1.73 to 1.08, because its Kenyon cells fire too densely. Three more
fresh-start searches under v5 reach 1.44, 1.60 and 1.50 (daily round 1). All three beat the original
with every guard passed and shuffles at 0, but none reaches the lead. They take different routes,
and one of them leaves the lead's four key genes untouched. On 24 held-out seeds under v5, the lead
scores **1.81 ± 0.04** and beats the original on every seed.

**Objective v6 undoes it.** Classic fly-vision tests ([doc 58](58-benchmarks.md)) showed the lead had
reversed the optomotor reflex, the turn that holds a fly's course against a rotating scene. With a guard
for it (v6), the lead scores 0.17. A 20-generation search starting from the lead and trying to repair
the reflex reaches 0.20. A fresh search reaches 0.87 ± 0.16: better at the four jobs but with a weaker
reflex, a tie with the original (0.94 ± 0.04).

**Round 3 under v6 (40 generations, six searches).** Two independent fresh-start searches of the whole
brain + smell genome beat the original with the reflex kept: on 24 held-out seeds, **A 1.56 ± 0.04 and
E 1.49 ± 0.05 against 0.86 ± 0.06**, each on 24 of 24 seeds (paired t 11.1 and 7.6), optomotor guard
1.00. Both strengthen the reflex (6.6 and 6.1 Hz against 2.8) and A turns toward a dark bar like a
real fly. They take different wiring routes (gene cosine 0.27). Starting from earlier winners, all 48
genes, and noise-reduced ranking all did worse. Two caveats keep A only a provisional lead: its giant
fibre runs slightly hot (gfReal 0.948, the pre-stated bar 0.95), and neither brain steers away from a
looming object as well as the original (E turns toward it), which the objective does not measure.

Evolving the two genomes together mattered. Round 3's separately evolved pair, applied together,
over-drove the giant fibre (9.75 per loom). Evolved jointly under v4, the same pathways reach the same C
inside every bound. Adding a third, separately evolved circuit (taste) breaks the poison guard again.

**Daily round 3 under v7 (loom steering guarded).** v7 drops A to 0.30 and E to 0.21. A fresh
40-generation agent search, **G1, scores 1.245 ± 0.076 against the original's 0.78** on 24 held-out
seeds (t 4.0, 22 of 24 seeds), every guard at least 0.94, shuffles at 0. It keeps the optomotor reflex
(+4.4 Hz against +2.4) and steers away from a looming object (+5.1 Hz against +3.8). Its ratios are
odour 1.35, escape 1.31, feeding 2.10 and energy 1.14. Most of the feeding ratio is a quieter resting
proboscis (6.6 against 27 Hz); the absolute sugar response is 61 against 55 Hz. No new loophole. G1 is
the v7 lead. It is not promoted: it does no better at Pong than a still paddle, and in the arena it
turns more than the original, which no score measures.

**Daily round 4: objective v8 (memory) and its failure.** v8 added one-pairing memory as a fifth job
because G1 seemed to store it on the wrong odour. Three searches ran. The best, H3 (warm start from G1),
scores 1.52 against 0.77 on 24 held-out seeds, and its memory test reads +3.2 Hz on 8 of 8 seeds. But the
test always paired vinegar. Paired with banana instead, H3 reads −1.85 Hz and G1 +3.8 Hz: the trace in Hz
measures which odour the γ4 output answers, and the searches won the job by nearly silencing γ4's response
to banana. Counterbalanced, no brain, the original included, stores an odour-specific memory. Without the
memory term, H3 scores 1.46 against 0.78 (t 5.7), level with G1 (t 1.6), with the optomotor reflex kept,
loom steering slightly under its guard (0.89) and no Pong tracking. No brain is promoted.

**Daily round 5: no memory to evolve.** Counterbalanced and relative, the round-4 winner (+0.08), rep1 (0.01)
and 16 random rewirings (all near 0; one at +0.11 on a γ4 output firing 2 Hz, positive on 5 of 8 seeds) show no
memory to select for, so no v9 search was run. H3's gene ablation finds two essential genes, both lowering
central excitation (E→I ×0.76, E→E ×0.82), the same route as G1 and the round-4 winner, plus lower APL
inhibition that keeps its sparse Kenyon layer from going silent.

**Daily round 6: why there is no memory.** Screening 8 compartments × 1 or 5 pairings on the original (8 seeds
each way): the original's Kenyon responses to vinegar and banana correlate at 0.97, so a pairing depresses both
odours' synapses almost equally. Five pairings leave a small, consistent surplus on the paired odour (+0.02 to
+0.06), below the pre-set bar of +0.10. Memory cannot be evolved until the model's Kenyon code or learning rule
separates odours; no v9 objective was made.

**Daily round 7: H3 holds; memory becomes learnable.** Two more searches from H3 on the four jobs (v7) gained on
their training seeds and lost on 24 held-out ones (1.18 and 1.07 against H3's 1.46; A1 − H3 t −1.31, A2 − H3
t −2.01), trading escape and optomotor steering for odour. H3 stays the lead. The memory nulls came from the test
odours: banana shares four of its five glomeruli with vinegar. With vinegar and pheromone, which share none, the
original stores an odour-specific memory after 5 pairings (counterbalanced relative +0.120, 8/8 seeds). A v9
objective that scores this is defined in the log; no search has used it.

## Outside the objective: memory, which genes matter, sparseness

The [research log](56-evolve-log.md) has the tables.
- **Memory.** One odour–shock pairing (doc 42's rule). *These traces were measured with vinegar always
  paired; round 4 showed that readout measures γ4's odour tuning, not learning (see above), so treat them as
  untested.* Round 5 (2026-12-13) re-measured them both ways round: the round-4 winner reads +7.0 Hz with
  vinegar paired and −2.7 Hz with banana paired, rep1 the mirror. Averaged over both and relative to each
  odour's response, no brain, evolved, random or original, stores an odour-specific one-pairing memory.
  The vinegar-paired readings were:
  - the round-4 winner +7.0 ± 0.4 Hz, on 8 of 8 seeds;
  - the original model −0.2 ± 0.3 Hz;
  - rep1, which scores 1.73 on the four jobs, −2.7 Hz.

  No brain shows a reliable behavioural shift at this readout.
- **Ablation.** Four of the winner's 25 genes carry it: sensory → central up, recurrent E→E down,
  central → DN up, and iLN → PN up. These are exactly the genes the independent replicate also
  changed the same way.
- **Ablation of G1.** Two of its 25 genes are essential, and they are a pair: I→E central ×1.17 (C 0.00
  without it) and E→I central ×0.81 (C 0.03, optomotor reverses). Like the round-4 winner it needs an
  excitation/inhibition re-balance, reached by a different route; iLN→PN is the one key gene they share.
  visual proj→central ×1.79 carries G1's escape gain, not its optomotor turn.
- **Reward learning in the behaving fly ("FlyTok").** With sugar-driven dopamine plasticity on
  (`src/mb/online.js`), flies spend more time near real food and none gets hooked on a random-reward
  "feed", but all three brains eat slightly less (8 seeds, not significant alone; [doc 58](58-benchmarks.md)).
- **Sparseness.**
  - The original model's Kenyon cells answer each odour at 20.7%, the fly at about 5–10%.
  - The winner answers at 12.4%; rep1 at 25.7%.
  - Objective v5 adds `kcSparse`. The winner passes it in full.

## What it says

- **Evolution's wiring can be beaten on these four jobs at once, in this model, with the optomotor
  reflex kept.** Under v5 the lead beat it 1.81× but reversed the reflex; under v6, which guards it,
  two independent 40-generation searches beat it 1.8× and 1.7× (24/24 seeds), at the cost of weaker
  loom steering, which v7 will guard. Round 4's whole brain + smell brain scored 1.83× under v4, and its shuffles do not.
  Round 3's gains survived round 4's guards once the search could re-tune inside them, which was the
  log's pre-registered expectation 2.
- **What it is not:** a better fly. Learning, faint odours, walking, courtship and anything else the
  four jobs do not measure are untested. Every round so far has found a new side effect the previous
  objective missed, and there is no reason to think round 4 found the last.
- **The objective is the experiment.** Each round's winners found what it failed to penalise: poison,
  silence and over-triggering in round 1, a hot proboscis and a removed brake in round 2, an
  over-driven giant fibre and quiet descending neurons in round 3. Round 4's winner shows none of these.
- **Combining is not free.** Whole brain + smell adds up. Adding the escape and taste circuits breaks
  guards that each passed alone. Evolved circuits interact, and a whole fly would have to be evolved
  as one.
- **Not tested:** learning and memory ([doc 42](42-engram.md)'s engram harness), faint odours, closed-
  loop behaviour in the arena beyond FlyTok. "Smarter" in any broader sense is untested. None of these brains is
  promoted.

## Reproduce

```sh
node scripts/evolve/evolve.mjs --reference                       # original on seeds 1000-1011
node scripts/evolve/evolve.mjs global --gens 10 --pop 24         # one region (olfactory|escape|feeding|global|all)
node scripts/evolve/defects.mjs --n 160 --confirm 15             # knockout screen
node scripts/evolve/evolve.mjs --rescore a.json,b.json --combine --out public/data/evolve/rescore_v2.json
node scripts/evolve/chart.mjs public/data/evolve/rescore_v4.json --png    # v1-v4 picked from the file name
```

The agents' branches are `claude/evolve-{olfactory,escape,feeding,global,defects}` (round 1),
`claude/evolve-v2-*` (round 2), `claude/evolve-v3-*` (round 3) and `claude/evolve-v4-*` (round 4). Their result files are copied into `public/data/evolve/`.
