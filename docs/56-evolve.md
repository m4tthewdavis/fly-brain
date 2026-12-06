# 56. Evolving a "super fly"

Can the fly's wiring be changed so that the fly does its jobs *better* than the wiring evolution
produced? This document runs that search in this model. It rewires five ways, in parallel, scores
every candidate against the original connectome on held-out seeds, and records what came out.

**Short answer.** Round 1 found large gains, and each one was a loophole. Round 2 closed the loopholes
and found one rewiring that is a fair gain, and it is a trade rather than an upgrade: a whole-brain
re-balancing that makes the fly better at taste, escape and resting energy, and worse at telling odours
apart. Nothing beat the original on every job at once.

![Round 2](evolve-chart-v2.png)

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

## What it says

- **Evolution's wiring was hard to beat on everything at once.** Within this search, every gain was a
  trade, a loophole or a removed brake. That fits a wiring already tuned for trade-offs the objective
  only partly sees.
- **The objective is the experiment.** Each round's winners found what it failed to penalise: poison,
  silence and over-triggering in round 1, a hot proboscis in round 2. A v3 would guard resting MN9 and
  resting descending-neuron rates (the PVLP010 lesson).
- **The searches were short** (6–11 generations, stopped early on request). The 48-gene search never
  moved, which is what a short search in a large space should do.
- **Not tested:** learning and memory ([doc 42](42-engram.md)'s engram harness), faint odours, closed-
  loop behaviour in the arena. "Smarter" in any broader sense is untested. None of these brains is
  promoted.

## Reproduce

```sh
node scripts/evolve/evolve.mjs --reference                       # original on seeds 1000-1011
node scripts/evolve/evolve.mjs global --gens 10 --pop 24         # one region (olfactory|escape|feeding|global|all)
node scripts/evolve/defects.mjs --n 160 --confirm 15             # knockout screen
node scripts/evolve/evolve.mjs --rescore a.json,b.json --combine --out public/data/evolve/rescore_v2.json
node scripts/evolve/chart.mjs public/data/evolve/rescore_v2.json --png
```

The agents' branches are `claude/evolve-{olfactory,escape,feeding,global,defects}` (round 1) and
`claude/evolve-v2-*` (round 2). Their result files are copied into `public/data/evolve/`.
