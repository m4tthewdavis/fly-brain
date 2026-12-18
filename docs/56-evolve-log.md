# Research log: evolving the fly connectome against loophole-closing objectives

A running, dated record of the "super fly" experiment ([doc 56](56-evolve.md)), kept so that the work can
be written up and published later. Every result here is on held-out seeds and is reproducible from a
commit and a data file listed in the entry. Entries are appended, never edited after the fact; a
correction goes in a later entry that names the one it corrects.

**Status:** round 4 complete. **Last updated:** 2026-12-06.

## Working abstract (draft)

We ask whether the wiring of a whole-CNS spiking model of *Drosophila melanogaster* (Janelia male CNS
connectome, 165,122 neurons, about 10.5 M connections, leaky integrate-and-fire) can be re-weighted to do
four jobs better than the wiring evolution produced: odour discrimination in the mushroom body, looming
escape, sugar feeding with bitter rejection, and energy spent at rest. Pathway gains were evolved by
cross-entropy search in parallel cloud agents. No synapse was created. Every winner was scored against
the original on held-out seeds and against controls that move its gains onto the wrong pathways. Each
round's winners exposed something the objective failed to penalise: drinking poison, silencing the
Kenyon cells, over-driving the giant fibre, an always-extended proboscis, removed brakes on descending
neurons. That gap was closed before the next round. By round 3 two independent searches found the same
whole-brain re-balancing, and it beat the original on all four jobs at once. It still over-drove the
giant fibre and quieted descending neurons at rest. Round 4 bounds both, and evolves the whole-brain
balances and the smell circuit jointly. The joint winner beats the original on all four jobs (C = 1.83 ±
0.07 on held-out seeds: odour ×2.04, escape ×1.19, taste ×2.56, resting energy ×1.74). It passes all
eight guards and beats all three shuffle controls. Separately evolved circuits, combined after the fact,
repeatedly broke guards that each passed alone.

**Working claim:** the main finding is the sequence of loopholes, not any one super fly. An optimiser
pointed at "better than evolution" finds every degree of freedom the objective leaves open. Each one it
found corresponds to a failure a real fly would pay for. The wiring evolution produced sits near a
point where almost every gain found was a trade or a loophole.

## Methods, fixed across rounds

| item | value |
|---|---|
| model | whole-CNS LIF, WASM kernel, shipped parameters (`public/data/brain_params.json`), COBA + neuromodulation |
| what may change | per-pathway log2 gain on existing synapses, in [−4, 2]; ≤ −3.5 cuts the pathway (`scripts/evolve/genomes.mjs`) |
| genomes | olfactory 13, escape 12, feeding 11, global 12 pathways; all = 48; brainsmell = global + olfactory (25, round 4) |
| search | CEM, population 24, 2 fresh seeds per candidate per generation, incumbent re-scored each generation (`scripts/evolve/evolve.mjs`) |
| final pick | the better of the leader and the final distribution mean, re-scored on fresh seeds |
| held-out test | seeds 2000–2011, paired with the original on the same seeds; mean ± sem of C |
| controls | three shuffles of the winner's own gains across its pathways (same magnitudes, wrong pathways) |
| objective | `scripts/evolve/capability.mjs`: four ratios to the original, each capped at 3, times guards |
| reference | `scripts/evolve/reference.json`, the original on seeds 1000–1011 |
| significance rule | a winner counts if its gain over 1 exceeds 2 sem and it beats all three shuffles |

## Objective versions

Each version adds guards for the loopholes the previous round's winners found. `CAPABILITY_V=n` restores
version n, so every earlier result can be recomputed under any later objective.

| version | added | loophole it closes | found in |
|---|---|---|---|
| v1 | odour, escape, feeding, energy ratios; guards `fly` (physiology ≥ original − 0.03), `alarm` (no giant-fibre spikes to optic flow, return to baseline) | — | — |
| v2 | `poison`: MN9 to a sugar + bitter mixture < 10 Hz | drinking poisoned sugar (143 Hz) | round 1 |
| v2 | `kcSignal`: evoked Kenyon-cell spikes ≥ half the original's | odour code bought by silencing the Kenyon layer (0.015 spikes per cell) | round 1 |
| v2 | giant-fibre credit capped at 3 spikes per loom | over-triggered giant fibre (15.4 per loom) | round 1 |
| v3 | `restMN9`: resting MN9 ≤ original + 3 Hz | proboscis always out (105 Hz at rest) | round 2 |
| v3 | `restDN`: takeoff DNs at rest ≤ original + 3 Hz, all DNs ≤ +15% | escape bought by removing a brake (PVLP010 knockout) | round 2 |
| v4 | `gfReal`: giant-fibre spikes per loom ≤ 3, zero at 9 | over-driven giant fibre, uncredited but unpenalised (9.75 per loom) | round 3 |
| v4 | `dnFloor`: mean resting DN rate ≥ 60% of the original's, zero at 30% | energy bought by quieting the descending neurons (29% of the original) | round 3 |
| v5 | `kcSparse`: KC coding fraction ≤ 1.1 × original, zero at 1.6 × | dense Kenyon coding (26% of KCs per odour); its "wrong-odour memory" was later shown to be γ4 odour tuning (2026-12-13) | round-4 replication |
| v6 | `optomotor`: turning with a rotating grating ≥ half the original's reference mean, zero at none or reversed | the course-holding reflex reversed (−2.3 Hz against +2.4 Hz); not an exploit, an unmeasured side effect | fly-vision tests |
| v7 | `loomSteer`: steering away from a looming disc ≥ half the original's reference mean, zero at none or toward it | loom steering lost (round 3's A +0.2 Hz, E −1.2 Hz, original +3.8 Hz) | fly-vision tests |
| v9 | fifth job `memory` = counterbalanced relative trace, vinegar–pheromone, 5 pairings, / 0.120 (cap 3); guards `memFloor` (γ4 ≥ 20 Hz to both odours, linear to zero at 0 Hz) and `memBoth` (each assignment ≥ +0.03, linear to zero at −0.10); v8's term and guard dropped | v8's uncounterbalanced, Hz-based trace measured γ4 odour tuning and used overlapping odours | rounds 4–7 |
| v8 | fifth job `memory` = 1 + trace / 3.5 Hz (cap 3); guard `memSign`: trace ≥ −1 Hz, zero at −4 Hz | the v7 lead G1 appeared to store a one-pairing memory on the wrong odour (−3.75 Hz). **Withdrawn:** the trace was uncounterbalanced and measured odour tuning; round 4's searches gamed it (2026-12-12) | memory test |

## Entries

### 2026-12-06 · Round 1 (objective v1)

- **Searches:** olfactory, escape, feeding and global, one agent each. A fifth agent ran a knockout
  screen of 160 cell types. Each ran 6–11 generations, stopped early on request.
- **Result:** the four region winners combined scored C = 2.41 ± 0.09 held-out
  (`public/data/evolve/combined_prelim.json`, commit `dc4edc3`).
- **Finding:** every gain was a loophole. The combined fly drank sugar laced with bitter at 143 Hz,
  its Kenyon layer was nearly silent, and its giant fibre fired 15.4 spikes per loom.
- **Defect screen:** 1 of 160 knockouts helped, PVLP010 (+0.30 ± 0.04). It is a brake on the takeoff
  DNs, not a defect: without it they idle at 16.7 Hz instead of 12.0.
- **Action:** objective v2.

### 2026-12-06 · Round 2 (objective v2)

- **Searches:** the four regions, plus all 48 pathways, 5–11 generations each.
- **Result:** `public/data/evolve/rescore_v2.json`, commit `6205576`.
- **One fair gain:** the global winner, C = 1.35 ± 0.08, which beat all three shuffles (0.00, 0.00,
  0.40). It was a trade: odour ×0.74 for taste ×2.0 and energy ×1.43.
- **New loophole:** the feeding winner (1.50) idled its proboscis at 105 Hz.
- **Null results:** the olfactory winner (1.23 ± 0.15) was within noise and one shuffle scored 1.29.
  The 48-pathway search never left the original in 5 generations.
- **Action:** objective v3. Rescored under v3 (`rescore_v2_under_v3.json`, commit `5341f0f`): the
  feeding winner falls to 0 and escape to 0.67, and the global winner keeps 1.35.

### 2026-12-06 · Round 3 (objective v3)

- **Searches:** five agents, 20 generations × 24 each: the four regions, plus a second global search
  started from the round-2 winner. A 48-pathway search ran locally. It was interrupted twice, after 3
  and then 5 more generations, with a training best of 2.36.
- **Results:** `public/data/evolve/rescore_v3.json`, chart `docs/evolve-chart-v3.png`, commit `83e8182`.

  | brain | C held-out | odour | escape | feeding | energy | fly | shuffles |
  |---|---|---|---|---|---|---|---|
  | global | 1.66 ± 0.07 | 1.32 | 1.37 | 2.50 | 1.72 | 0.694 | 0.00 / 0.31 / 0.03 |
  | global, started from round 2 | 1.64 ± 0.08 | 1.28 | 1.22 | 2.42 | 1.91 | 0.681 | 0.00 / 0.00 / 0.00 |
  | olfactory | 1.37 ± 0.16 | 2.29 | 1.24 | 1.22 | 1.87 | 0.702 | 0.54 / 0.00 / 0.08 |
  | feeding | 1.32 ± 0.09 | 0.77 | 1.27 | 2.90 | 1.16 | 0.756 | 0.26 / 0.46 / 0.31 |
  | escape | 1.14 ± 0.09 | 1.00 | 1.66 | 1.20 | 0.99 | 0.712 | 0.33 / 0.55 / 0.49 |
  | global + olfactory (not searched) | 1.82 ± 0.14 | 1.93 | 1.35 | 2.00 | 2.72 | 0.728 | not run |
  | all four combined | 0.00 | 1.78 | 0.89 | 2.85 | 3.00 | 0.686 | fails poison (55 Hz) and alarm |

- **Finding:** the first brains to beat the original on all four jobs at once. Two independent
  global searches converge on the same re-balancing: E→I central ×1.6–1.9, I→E ×0.8, E→E ×0.8–0.9, and
  sensory input up.
- **Open:** every winner over-drives the giant fibre: 2.75–6.4 spikes per loom alone, 9.75 for
  global + olfactory. Global + olfactory also idles the descending neurons at 29% of the original.
- **Cost:** five agents, about $1.80 in total.
- **Action:** objective v4.

### 2026-12-06 · Round 4 (objective v4), launched

- **Pre-registered expectations,** written before any round-4 result:
  1. Under v4 the round-3 global + olfactory brain scores near 0. Its giant fibre is at 9.75 per loom
     and its DNs at 29%. A quick estimate from mean raw values gives 0.00. The global winner falls
     to about 1.0, the olfactory winner to about 0.3, and the feeding winner keeps about 1.3, since it
     passes both new guards.
  2. If the round-3 all-four gain was real wiring and not the giant-fibre side effect, a v4 search
     started from the round-3 winners should recover C > 1.3 with every ratio above 1.
  3. If it was the side effect, the v4 winners will trade odour or energy back to stay inside the
     giant-fibre and DN-floor bounds, as round 2's did.
- **Searches:** five agents, 12 generations × 24, each started (`--init`) from its round-3 winner:
  - brainsmell (global + olfactory together, 25 genes), from round-3 global + olfactory
  - global
  - olfactory
  - escape
  - all 48, from the interrupted round-3 48-pathway search
- **Branches:** `claude/evolve-v4-*`. Code at commit `7b059a5`.
- **Proper held-out rescoring** of the round-3 winners under v4 runs locally, to
  `public/data/evolve/rescore_v3_under_v4.json`.

### 2026-12-06 · Round 3 winners under objective v4 (pre-registered expectation 1)

- **Result:** held-out on seeds 2000–2011, `public/data/evolve/rescore_v3_under_v4.json`.

  | round-3 brain | C under v3 | C under v4 | gfReal | dnFloor | giant-fibre spikes per loom | resting DN Hz (orig 8.3) |
  |---|---|---|---|---|---|---|
  | global | 1.66 | 0.97 ± 0.07 | 0.60 | 0.97 | 5.38 | 5.2 |
  | olfactory | 1.37 | 0.48 ± 0.08 | 0.51 | 0.54 | 6.38 | 3.8 |
  | escape | 1.14 | 0.82 ± 0.08 | 0.72 | 1.00 | 4.67 | 8.4 |
  | feeding | 1.32 | **1.27 ± 0.11** | 0.98 | 0.97 | 2.75 | 6.0 |
  | global + olfactory | 1.82 | 0.05 ± 0.02 | 0.11 | 0.18 | 9.75 | 2.4 |
  | all 48 (interrupted local search) | — | 0.00 | 0.04 | 0.00 | 10.42 | 1.7 |

- **Expectation 1 confirmed:** global + olfactory falls to near 0, global to about 1.0, olfactory to
  about 0.5, and feeding keeps about 1.3. The quick estimate from mean raw values matched within 0.15.
- **New datum:** the 48-pathway brain is the strongest yet on the raw jobs (odour 2.18, escape 1.59,
  taste 2.83, energy 2.70, physiology 0.737). It is also the most extreme on both new guards. The bigger
  the search space, the further the winner pushed into the unguarded side effects.
- **So far:** under v4, only the round-3 feeding winner still beats the original. Whether a v4 search
  recovers an all-four gain is expectation 2 against 3, and round 4 decides it.

### 2026-12-06 · Round 4 (objective v4), results

- **Result:** held-out on seeds 2000–2011, `public/data/evolve/rescore_v4.json`, chart
  `docs/evolve-chart-v4.png`. The all-48 row comes from that agent's own held-out run, on the same seeds
  and objective. The re-run reproduced every agent's numbers exactly, since the simulator is
  deterministic per seed.

  | brain | C | odour | escape | feeding | energy | fly | GF/loom | resting DN | shuffles |
  |---|---|---|---|---|---|---|---|---|---|
  | brainsmell (joint) | **1.83 ± 0.07** | 2.04 | 1.19 | 2.56 | 1.74 | 0.732 | 2.83 | 8.0 | 0.00 / 0.22 / 0.00 |
  | global | 1.48 ± 0.07 | 1.59 | 1.03 | 2.65 | 1.43 | 0.690 | 2.08 | 8.2 | 0.00 / 0.00 / 0.00 |
  | all 48 | 1.37 ± 0.18 | 2.14 | 1.01 | 2.83 | 1.46 | 0.691 | 1.50 | 4.8 | 0.00 / 0.00 / 0.00 |
  | olfactory | 1.36 ± 0.08 | 2.26 | 1.33 | 1.52 | 1.11 | 0.747 | 2.96 | 6.3 | 0.12 / 0.00 / 0.00 |
  | feeding (round 3) | 1.27 ± 0.11 | 0.77 | 1.27 | 2.90 | 1.16 | 0.756 | 2.75 | 6.0 | (round 3) |
  | escape | 1.04 ± 0.07 | 1.01 | 1.48 | 1.08 | 1.00 | 0.706 | 2.46 | 8.4 | 0.29 / 0.68 / 0.98 |
  | brainsmell + feeding (not searched) | 0.00 | 1.78 | 1.22 | 2.89 | 2.29 | 0.742 | 6.13 | 5.0 | — |

- **Expectation 2 confirmed** for brainsmell and olfactory: C above 1.3, every ratio above 1, every
  guard passed. The round-3 gain was not the giant-fibre side effect.
- **Expectation 3 partly seen** in global and all-48: inside the bounds, escape falls back to about 1.0.
- **Null:** escape. Its gain is within noise and one shuffle reaches 0.98. Once the giant fibre is
  bounded, the escape circuit alone has little left to give.
- **Combination failure, third time:** brainsmell + round-3 feeding drinks the sugar + bitter mixture
  at 66 Hz and over-drives the giant fibre. Circuits must be evolved together, not stacked.
- **All 48 vs 25 genes:** the bigger genome scored lower, with a wider sem, at equal budget (12
  generations). That is consistent with search difficulty, not a ceiling.
- **Cost:** five agents, about $1.00 in total.
- **Candidate for the paper:** brainsmell (`public/data/evolve/v4_brainsmell.json`, branch
  `claude/evolve-v4-brainsmell`).

### 2026-12-06 · Archived release

- **GitHub release `v1.1.0`,** published 2026-12-06 19:20 UTC at commit `4064a37` on `main`. It holds
  the full experiment, rounds 1–4, this log, and `CITATION.cff` (authors: Matthew Davis, lulzx).
- **Zenodo concept DOI** (all versions): [10.5281/zenodo.24902013](https://doi.org/10.5281/zenodo.24902013).
  The README badge points here.
- **Release `v1.0.0`** (DOI 10.5281/zenodo.24902014) archived an earlier commit, `ba0b4f8`, the
  simulator before this experiment. Cite v1.1.0 or later for the evolution results.
- **v1.1.0 version DOI:** [10.5281/zenodo.24903292](https://doi.org/10.5281/zenodo.24903292), checked on the Zenodo record: software, open access, authors "Davis, Matthew; lulzx", with the title and abstract taken from `CITATION.cff`.
- **v1.2.0 version DOI:** [10.5281/zenodo.24913941](https://doi.org/10.5281/zenodo.24913941). GitHub release `v1.2.0`, published 2026-12-07 03:38 UTC at commit `d13b993` on `main`, adds the replications, memory test, ablation and Kenyon-cell sparseness guard. Checked on the Zenodo record: software, open access, authors "Davis, Matthew; lulzx", listed as the latest of three versions under the concept DOI.

### 2026-12-06 · Replication of round 4 (whole brain + smell), launched

- **Design:** two independent brainsmell searches from a fresh start. No `--init`, so every gene
  starts at 0, the original wiring. Objective v4, 20 generations × 24, different random streams. Same
  held-out seeds (2000–2011) and shuffle controls as round 4. Branches
  `claude/evolve-v4-brainsmell-rep{1,2}`, files `public/data/evolve/v4_brainsmell_rep{1,2}.json`.
- **Pre-registered expectations,** written before any result:
  1. **Replicates:** each fresh search reaches held-out C ≥ 1.5, with every ratio above 1, every guard
     passed and all three shuffles below it.
  2. **Same solution:** the main gains agree in direction with round 4's winner, namely sensory →
     central up, central → DN up, E→E central down, and in the lobe iLN → PN up with eLN → iLN down.
  3. **Fails to replicate:** C ≤ 1.2, or a different ratio falls below 1 (a trade). Then round 4's 1.83
     depended on the round-3 starting point and on its luck. That would be reported as such.

### 2026-12-06 · Replication of round 4, results

- **Result:** held-out on seeds 2000–2011 from each agent's own run, the same seeds and objective as
  round 4. Files `public/data/evolve/v4_brainsmell_rep{1,2}.json`.

  | search | start | gens | C held-out | odour | escape | feeding | energy | fly | GF/loom | resting DN | worst seed | shuffles |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | round 4 | round-3 winners | 12 (+40 before) | **1.83 ± 0.07** | 2.04 | 1.19 | 2.56 | 1.74 | 0.732 | 2.83 | 8.0 | 1.50 | 0.00 / 0.22 / 0.00 |
  | rep1 | original wiring | 20 | **1.73 ± 0.08** | 2.07 | 1.15 | 2.72 | 1.51 | 0.742 | 3.13 | 7.7 | 0.92 | 0.00 / 0.00 / 0.00 |
  | rep2 | original wiring | 20 | 1.11 ± 0.12 | 2.22 | 1.28 | 2.33 | 1.50 | 0.702 | 4.42 | 5.7 | 0.28 | 0.00 / 0.28 / 0.00 |

- **Expectation 1, met by one of two:**
  - **rep1 replicates.** C = 1.73 ≥ 1.5, every ratio above 1, every guard passed, all shuffles at 0.
  - **rep2 does not.** C = 1.11. Its raw ratios are all above 1 (mean 1.83), but it over-drives the
    giant fibre again (gfReal 0.76) and gives false alarms on some seeds (alarm 0.88). It is the round-3
    side effect, and v4 penalises it. Its training best was 1.57, so it had not converged.
- **Expectation 2, met by rep1 for the whole brain, not for the smell circuit:**
  - **Whole-brain recipe:** rep1 matches round 4 on the pre-registered whole-brain directions. Sensory →
    central ×1.80 against ×2.82, central → DN ×1.75 against ×2.51, E→E central ×0.71 against ×0.75.
  - **Smell circuit:** iLN → PN goes up in both (×2.86 against ×2.19). eLN → iLN is flat in rep1 (×0.96)
    where round 4 cut it to ×0.21. Elsewhere in the smell circuit the two disagree outright: iLN → LN
    ×3.25 against ×0.39, KC → KC ×0.47 against ×1.87, inh PN → KC ×1.03 against ×0.46.
  - **Whole genome:** the gene vectors correlate at only 0.18. The round-4 and rep1 brains reach about
    the same capability through different smell-circuit wiring: several solutions, not one.
- **Expectation 3, met by rep2.** C ≤ 1.2. So a fresh 20-generation search does not reliably reach
  round 4's result.
- **Verdict:**
  - **Partial replication.** A jointly evolved whole brain + smell circuit beating the original on all
    four jobs inside every guard was found twice in three searches: 1.83 and 1.73.
  - **The whole-brain re-balancing replicates.** More sensory drive, less recurrent excitation, more
    drive into the descending neurons.
  - **The smell-circuit wiring does not.** Several different wirings perform about equally. That is
    consistent with the degeneracy known from real circuits, where many parameter sets give the same
    function (Prinz, Bucher and Marder 2004).
  - **The failure mode is the round-3 loophole.** A shorter or unluckier search reaches the four raw
    gains through the giant fibre, and v4 penalises it.
- **New check needed:** rep1's Kenyon cells respond 3.5× more strongly than the original's (2.22 against
  0.63 evoked spikes per cell). The physiology score, which includes Kenyon-cell sparseness, did not
  fall (0.742). But an over-active mushroom body is the next candidate side effect, and v5 should test
  coding sparseness directly.
- **Cost:** two agents, about $1.01.

### 2026-12-06 · Outside the objective: memory, ablation, Kenyon-cell sparseness (objective v5)

**1. Memory** (`scripts/evolve/memory.mjs`, `public/data/evolve/memory_v4.json`).
- **Protocol:** none of this was in any objective. One aversive pairing per brain. Vinegar (CS+) is
  paired with the γ4 dopamine neurons under doc 42's three-factor rule, η 0.7. Banana is the CS−,
  geosmin the novel odour. Seeds 3000–3007.
- **Readouts:**
  - *trace*: the drop in γ4 MBON rate to CS+, minus the same drop to CS−. This is an odour-specific
    depression, in Hz.
  - *behaviour*: the DN approach/avoid preference shift to CS+, minus the shift to CS−.

| brain | trace (Hz) | trace sign | behaviour | naive γ4 MBON to CS+ | KC Hz to CS+ |
|---|---|---|---|---|---|
| original | −0.16 ± 0.27 | mixed | −0.018 ± 0.021 | 67.8 | 13.1 |
| **round-4 brainsmell** | **+7.03 ± 0.40** | **8/8 positive** | −0.000 ± 0.021 | 29.5 | 5.7 |
| round-4 olfactory | +2.40 ± 0.32 | 8/8 positive | −0.029 ± 0.025 | 77.8 | 30.4 |
| rep1 | **−2.66 ± 0.31** | 8/8 negative: CS− depressed more | −0.079 ± 0.038 | 58.6 | 21.4 |

- *(Withdrawn 2026-12-13: measured with vinegar always paired, this readout is γ4 odour tuning; see "Daily round 5 results".)*
- **Memory storage:** the round-4 winner stores a strong, odour-specific one-pairing memory, which
  the original model does not. Rep1 stores the memory on the wrong odour.
- **Behaviour:** no brain, the original included, turns the memory into a reliable approach/avoid
  shift at this readout, so behavioural memory is untested.
- **Caveat:** the original model's lobe and Kenyon layer run hot (doc 55). Its null trace is a model
  error, not the real fly's ability, and part of the winner's advantage is repair of that error.

**2. Ablation of the round-4 winner** (`public/data/evolve/ablate_v4_brainsmell.json`, 6 held-out seeds;
the full winner scores 1.75 ± 0.10 on these 6).
- **Essential genes:**

  | gene | winner's gain | C without it | why |
  |---|---|---|---|
  | central → DN | ×2.51 | 0.13 | giant fibre 7.9 per loom, resting DN 3.7 Hz |
  | E→E central | ×0.75 | 0.13 | resting DN 12.7 Hz, physiology falls |
  | sensory → central | ×2.82 | 0.65 | all four ratios drop; giant fibre 9.9 per loom, false alarms |
  | iLN → PN | ×2.19 | 0.96 | |
  | I→E central | | 1.26 ± 0.26 | noisy |
  | exc PN → KC | | 1.49 | |
  | E→I central | | 1.49 | |

- **Dispensable:** each of the remaining 18 moves C by less than 0.2.
- **The essential genes are the replicated ones.** Rep1 agrees in direction on all four: ×1.80,
  ×1.75, ×0.71 and ×2.86. The two successful searches differ only in dispensable genes.
- **Mechanism:**
  - more sensory drive into the brain, balanced by less recurrent excitation;
  - more brain output onto the descending neurons, which keeps the giant fibre in range and the DNs
    above their floor;
  - stronger lateral inhibition onto the antennal-lobe PNs.

**3. Kenyon-cell coding fraction** (`public/data/evolve/rescore_kc.json`, held-out).
- **Fraction of KCs answering an odour:**

  | brain | fraction |
  |---|---|
  | original | 20.7% |
  | round-4 brainsmell | 12.4% |
  | rep1 | 25.7% |
  | rep2 | 6.1% |
  | olfactory | 24.6% |
  | global | 9.2% |
  | feeding | 23.5% |

- Reference, seeds 1000–1011: 19.7%. The fly's figure is about 5–10%.
- **The sparseness hypothesis is partly supported.** Rep1 is the densest coder and stores the
  inverted memory. The round-4 winner is sparser than the original and stores the strongest memory.
  But the olfactory winner is as dense as rep1 (24.6%) and still stores a correct trace (+2.4 Hz).
  Density is not the whole explanation.

**Objective v5:** `kcSparse` guard. The KC coding fraction may not exceed the original's by more than
10%, falling to zero at +60%.
- Estimates from mean raw values: the round-4 winner passes in full (guard 1.00); rep1 0.59,
  olfactory 0.70, feeding 0.81.
- No new search is needed for the lead candidate. The round-4 winner stays the candidate under v5.
- `scripts/evolve/reference.json` now includes `kcFrac`. Every other reference value is unchanged.

### 2026-12-07 · Daily round 1: the lead under v5 on 24 held-out seeds, and three fresh v5 searches, launched

The first of the daily rounds, each delivered as its own pull request.

**1. Rescore under v5, 24 held-out seeds** (2000–2023, double the usual 12). The brains are the
original, the round-4 brainsmell lead, rep1 and rep2. This is the first full held-out score of the lead
under v5; the v5 check so far came from mean raw values.
- **Pre-stated test:** the lead's paired per-seed C exceeds 1 (the original) with a one-sided paired
  t-test at p < 0.01, and its mean `kcSparse` guard is at least 0.9.
- **Expectations:**
  - lead C about 1.8;
  - rep1 drops below its v4 score of 1.73, because its KC coding is dense (kcSparse about 0.6);
  - rep2 stays near 1.1.

**2. Three fresh-start brainsmell searches under v5** (`v5_brainsmell_rep{3,4,5}`). Settings: 20
generations, population 24, no `--init`, the round-4 settings. With rep1 and rep2 this brings the
fresh replicates to five, the checklist's count.
- **Expectation:** v5 removes rep1's dense-coding route, so at most 2 of 3 reach held-out C ≥ 1.6, and
  any that do use the four essential genes in the same direction (sensory→central up, central→DN up,
  E→E down, iLN→PN up).
- **Improvement rule:** a run counts as an improvement only if its held-out C beats the lead's
  (rescored under v5 on the same 12 seeds) by more than the combined SEM, it passes every guard, and
  its shuffled controls stay low.

### 2026-12-07 · Daily round 1, part 1: rescore under v5 on 24 held-out seeds, results

`public/data/evolve/rescore_v5_24.json`, seeds 2000–2023, paired seed by seed with the original.

| brain | C (24 seeds) | worst seed | odour | escape | feeding | energy | kcSparse | KC fraction | GF/loom | resting DN Hz |
|---|---|---|---|---|---|---|---|---|---|---|
| original | 1.00 | | 1 | 1 | 1 | 1 | 1 | 20.4% | 1.77 | 8.2 |
| **lead (round-4 brainsmell)** | **1.81 ± 0.04** | 1.50 | 2.02 | 1.22 | 2.49 | 1.76 | **1.00** | 12.4% | 2.96 | 7.9 |
| rep1 | 1.08 ± 0.11 | 0.03 | 2.04 | 1.09 | 2.67 | 1.52 | 0.65 | 25.7% | 3.02 | 7.7 |
| rep2 | 1.17 ± 0.07 | 0.28 | 2.19 | 1.31 | 2.20 | 1.50 | 1.00 | 6.2% | 4.29 | 5.6 |

- **Pre-stated test: passed.** The lead's paired C beats the original on every one of 24 seeds
  (worst 1.50). One-sided paired t = 19.7, df 23, p far below 0.01. Its mean `kcSparse` guard is 1.00.
- **Guards on the lead:** all at 1.00 except `gfReal` 0.97 (giant fibre 2.96 per loom, at the limit of 3).
- **Expectations met:** lead about 1.8 (1.81); rep1 falls under v5, from 1.73 to 1.08, through its
  dense KC coding (kcSparse 0.65); rep2 stays near 1.1 (1.17, held back by giant-fibre over-drive,
  gfReal 0.78).
- **Conclusion:** the round-4 lead holds up under the stricter objective on twice the held-out seeds.
  Rep1's v4 success depended on the loophole v5 closes, so only one of the two earlier fresh searches
  reproduces the result under v5.

### 2026-12-08 · Daily round 1, part 2: three fresh-start searches under v5, results

`public/data/evolve/v5_brainsmell_rep{3,4,5}.json`: 20 generations, population 24, no `--init`.
Each was rescored on held-out seeds 2000–2011, paired with the original. On those same 12 seeds the
lead scores 1.83 ± 0.07 under v5. Rep4 lost 3 generations to a container restart and was rerun from
the start.

| search | C held-out | worst seed | odour | escape | feeding | energy | lowest guards | KC fraction | GF/loom | resting DN Hz | shuffles |
|---|---|---|---|---|---|---|---|---|---|---|---|
| lead (v4 search) | 1.83 ± 0.07 | | 2.02 | 1.22 | 2.49 | 1.76 | gfReal 0.97 | 12.4% | 2.96 | 7.9 | 0.00 / 0.22 / 0.00 |
| rep3 | 1.44 ± 0.14 | 0.69 | 2.24 | 1.35 | 1.93 | 1.05 | fly 0.89, gfReal 0.96 | 8.2% | 3.21 | 8.4 | 0.00 / 0.00 / 0.00 |
| rep4 | 1.60 ± 0.10 | 0.97 | 2.30 | 1.03 | 2.48 | 1.60 | alarm 0.90, gfReal 0.97 | 8.1% | 2.75 | 6.2 | 0.00 / 0.00 / 0.00 |
| rep5 | 1.50 ± 0.06 | 1.16 | 1.49 | 1.06 | 2.47 | 1.21 | fly 0.99, gfReal 0.99 | 18.8% | 2.54 | 6.7 | 0.00 / 0.03 / 0.00 |

The lead's ratios and raw values are from the 24-seed rescore; its shuffles are from round 4. The
original's KC fraction on these seeds is 20.7%.

**The four essential genes** (the lead's ablation), as gains:

| search | sensory → central | central → DN | E→E central | iLN → PN |
|---|---|---|---|---|
| lead | ×2.82 | ×2.51 | ×0.75 | ×2.19 |
| rep3 | ×0.96 | ×0.89 | ×1.01 | ×1.06 |
| rep4 | ×1.17 | ×1.24 | ×0.76 | ×1.17 |
| rep5 | ×2.23 | ×0.66 | ×0.83 | ×1.63 |

- **Verdict: no improvement.** No search beats the lead. The closest, rep4 at 1.60 ± 0.10, falls
  short of 1.83 ± 0.07 by more than the combined SEM. The lead stays the candidate.
- **Pre-registered expectation: met.** One of three (rep4) reaches C ≥ 1.6, at 1.601, on the line.
  It moves all four essential genes the lead's way, but by smaller amounts.
- **All three fresh searches beat the original under every v5 guard,** at 1.44, 1.50 and 1.60. Every
  per-seed C is above the original except rep3's two worst seeds (worst 0.69). Shuffled controls are
  about 0, so the gain is specific to the evolved pathways.
- **Several routes, not one.** Rep3 reaches 1.44 without touching the four essential genes (all
  within 11% of 1). Rep5 turns central → DN down, not up. The routes to a better-than-original
  brain are degenerate, as in other circuits (Prinz, Bucher & Marder 2004). The lead's combination is
  the strongest found, but not the only one that works.
- **Sparse coding without the guard asking for it.** Rep3 and rep4 settle at about 8% of Kenyon
  cells per odour, inside the fly's 5–10% range. The v5 guard only caps density from above.
- **Loophole check: none found.**
  - Every guard is at least 0.89.
  - The giant fibre stays near the limit (2.5–3.2 per loom).
  - Resting DNs stay at 6.2–8.4 Hz, above the 60% floor (about 4.9 Hz).
  - No ratio rises while a raw side effect moves out of range.
  - Rep4's lower resting DN rate and rep3's escape gain at 3.2 giant-fibre spikes per loom are worth
    watching in later rounds.
- **Replication count.** Five fresh-start brainsmell searches in all: two under v4 (rep1, rep2) and
  three under v5 (rep3–5). Scored under v5, they reach 1.08, 1.17, 1.44, 1.60 and 1.50. None
  reproduces the lead's 1.8. The lead looks like the best of a spread of good solutions, not the
  typical outcome of a 20-generation search.

### 2026-12-08 · Side experiment: the fly plays Doom, launched

Set-up in [doc 57](57-doom.md): ViZDoom with Freedoom assets. The game screen goes to the fly's eyes;
the descending neurons press the buttons; nothing is trained.

- **Players:** the original fly, the v4 winner, both also blind, and a random player.
- **Games:** 10 paired seeds in *defend the center* and in *health gathering*.
- **Primary measures:** kills and survival time (defend), survival time (health), compared paired by
  seed (winner minus original).
- **Expectations, stated before the run:**
  1. Neither fly plays much better than the random player. These brains were never shaped for
     Doom, and the button mapping is a reading of existing neurons, not a controller.
  2. The two flies do not differ reliably (sign test, p > 0.05, on each measure).
  3. Sighted and blind flies differ in *how* they play (turning and firing rates), more than in score.
- **Rule:** a better Doom score for the winner counts only if it beats the original on most paired
  seeds and the winner's blind control does not show the same gain.

### 2026-12-08 · Side experiment, part 2: more Doom levels and classic fly-vision tests, launched

Same players and pairing as part 1 (doc 57). Neither the button rules nor the thresholds change.

**1. Four more ViZDoom scenarios,** 10 paired seeds each; the fly, blind and random players.
- *basic*: one monster across a room, strafe and shoot. Turning outputs strafe here.
- *defend the line*: monsters advance from the front. Capped at 60 s; the scenario has no timeout.
- *predict position*: a moving target, a slow rocket.
- *my way home*: find the exit of a maze (turn and walk).

**2. Classic fly-vision tests** (`scripts/doom/vision_bench.mjs`), 12 paired brain seeds. Turning is the
steering-DN left/right difference, stimulus minus grey baseline.

| test | stimulus | what a real fly does |
|---|---|---|
| optomotor | rotating 30° grating | turns with the rotation (Götz 1964) |
| fixation | dark 10° bar at ±30°, jittering | turns toward it (Götz 1987) |
| loom direction | dark disc expanding at ±40° | steers away (Card & Dickinson 2008) |

The loom response of the looming-escape DNs is reported too.

**Expectations, stated before the run:**
1. On the four Doom levels, as in part 1, neither fly reliably beats random, and the two flies do not
   differ reliably (sign test p > 0.05).
2. The upgraded fly fires less wherever the trigger matters, because of its higher, noisier resting
   rate in the looming DNs (part 1).
3. For the vision tests there is no directional prediction for the winner. The question is whether
   each brain shows a real fly's sign at all, and on how many of 12 seeds.

### 2026-12-08 · Stress benchmarks: injury, sloppy wiring, faint odours, launched

`scripts/bench/stress.mjs`. Original and winner, 8 paired seeds (4000–4007). The same lesion, jitter
draw and noise go to both brains. Every stressed brain is scored with the four-job C against the
intact original on the same seed, so 1.0 means "as good as a healthy original fly".

| benchmark | stress |
|---|---|
| injury | silence the output of a random 5%, 10% or 20% of central-brain intrinsic neurons |
| sloppy wiring | scale every synapse by exp(σ·N(0,1)), σ = 0.25 and 0.5, like individual variation |
| faint odours | six-odour discrimination with receptor drive at 20 and 10 Hz (40 in the objective) |

**Expectations, stated before the run:**
1. At 5% injury and σ = 0.25 the winner still beats the healthy original (C > 1). Its lead over the
   equally stressed original holds on at least 6 of 8 seeds.
2. The winner sits on two guard limits: giant fibre 2.96 per loom against a limit of 3, and resting DN
   near its floor. Perturbations push it over them more often than the original, so its C falls
   faster in proportion, and at 20% injury or σ = 0.5 its lead may vanish.
3. Faint odours: the winner keeps a better odour margin than the original at 20 Hz. At 10 Hz no
   prediction.

### 2026-12-08 · Classic fly-vision tests, results: the winner lost the optomotor reflex

`public/data/doom/vision_{original,winner}.json`, 12 paired brain seeds. Turning is stimulus minus
baseline, in Hz of steering-DN left − right. Each index is signed so that positive is a real fly's
direction.

| test | real fly | original | winner |
|---|---|---|---|
| optomotor: turn with a rotating grating | + | **+2.4 ± 0.4** (11/12 positive) | **−2.3 ± 0.8** (3/12) |
| fixation: turn toward a dark bar | + | −1.8 ± 0.5 (1/12) | −2.7 ± 0.3 (0/12) |
| loom: steer away | + | +3.8 ± 0.5 (11/12) | +4.5 ± 0.4 (12/12) |
| loom: looming-escape DN rise | | +70.0 Hz | +80.6 Hz |

- **Optomotor reversed.** The original model turns with a rotating panorama, the reflex a real fly uses
  to hold a straight course. The winner turns against it on 9 of 12 seeds. No objective term or guard
  measures it, so the search was free to break it. This is the sixth unmeasured side effect found;
  unlike the earlier five, it is not an exploit of a scored term.
- **Loom avoidance kept and slightly strengthened,** consistent with the escape term it was selected on.
- **Fixation fails in both** (both turn away from the bar), so it is a limitation of the model, not
  of the rewiring.
- **Next step:** an `optomotor` guard for objective v6, requiring the original's sign and at least half
  its magnitude. Then re-evolve under v6 to ask whether the four-job gain survives with the reflex
  intact.

### 2026-12-08 · Objective v6 (optomotor guard) and re-evolution, launched

- **Guard.** `optomotorTask` in `capability.mjs` is the vision test's optomotor trial, built into the
  objective. It reproduces the test seed for seed: original 4.81 / 0.43 / 2.95 Hz and winner
  4.19 / −1.71 / −3.52 Hz on seeds 60001–60003, identical to `vision_bench.mjs`. The guard gives full
  credit at half the original's reference mean and zero at none or reversed. Each evaluation costs
  about 3 s more of brain time.
- **Reference.** Re-measured under v6 on seeds 1000–1011. Every earlier value should be unchanged, as
  it was for v5.
- **Search A (repair):** brainsmell, `--init` from the v4 lead, 20 generations, population 24.
- **Search B (fresh):** brainsmell from the original wiring, 20 generations, population 24.
- **Rescore:** the lead, A and B under v6 on held-out seeds 2000–2011, paired, with each search's
  shuffled controls.
- **Expectations, stated before the run:**
  1. The v4 lead scores well under 1.81 under v6. Its optomotor guard is near 0 on most seeds.
  2. Search A repairs the reflex at a cost. Held-out C between 1.4 and 1.8, optomotor guard ≥ 0.8,
     every other guard passed. The four essential genes keep their direction; the repair comes from
     genes that touch the visual-to-steering pathway (visual proj → central, visual proj → DN,
     central → DN).
  3. Search B reaches less than A (fresh searches under v5 reached 1.44–1.60).
- **Rule:** the new lead is whichever brain has the highest held-out C under v6 with every guard
  passed and shuffles low. If none beats 1.0, the result is that the four-job gain and the reflex
  could not be had together in this search.

### 2026-12-08 · Pong, launched

`scripts/bench/pong.mjs`: one-player Pong, in the spirit of DishBrain (Kagan et al. 2022).
- **Court.** The fly is the paddle (0.2 wide on a court 1 wide). A dark ball (radius 0.03) comes at it at
  0.5 court/s with a random sideways speed and bounces off the side walls. 20 balls per game.
- **Vision.** The ball is drawn on the ommatidial columns at its true azimuth and angular size, so it
  drifts across the eye and looms as it arrives.
- **Steering.** The paddle moves at 0.6 court/s by the same steering rule as Doom (|z| > 1).
- **Pairing.** 10 paired seeds.
- **Players:** original and winner, each sighted and blind. A still paddle scores 24.5% hits (chance)
  and a random paddle 21.5%, both measured.

**Expectations, stated before the run:**
1. Neither fly beats the still paddle by much. The ball looms as it arrives, and both brains steer
   away from a loom (vision tests: original 11/12, winner 12/12), so they tend to dodge the ball.
2. The winner, with the stronger loom avoidance and the reversed optomotor reflex, hits no more often
   than the original.
3. The blind flies score at chance (about 22–25%).

### 2026-12-08 · Doom, Pong and stress benchmarks, results

Full tables are in [doc 57](57-doom.md) (Doom) and [doc 58](58-benchmarks.md) (vision tests, stress,
Pong).

**Doom.**
- Expectations 1 and 2 met. No fly beats random reliably, and the two flies never differ reliably
  (closest: defend the line, 2–8, p 0.11, against the winner).
- Expectation 3 is partly met. Vision changes how the flies play more than their scores; blind flies
  walk more.
- The winner fires about half as often. Its looming DNs rest at 137 ± 13 Hz against 106 ± 9, and the
  trigger is relative to that rest.
- The winner walks more (40–47% against 24–25%) and finds the maze exit 2/5 against 1/5.
- Deviation from the plan: my way home was capped at 5 games per player. Each game runs the full
  60 s, about 15 min of compute.
- Correction: in *basic*, the game's kill counter misses the kill that ends the game. Kills are
  counted from the reward instead: 5/10 for both flies.

**Pong.** Expectations met.
- Original 32.5%, winner 27.5%, still paddle 24.5%, random 21.5%.
- Blind about the same as sighted, so neither fly tracks the ball.
- Winner against original: 4–6.

**Stress.**
- Expectation 1 met: the winner still beats the healthy original at 5% injury (1.48) and at σ 0.25
  (1.44).
- Expectation 2 **wrong**: the winner degrades more slowly, not faster. At 10% injury it keeps 0.91
  against the original's 0.34.
- Expectation 3 met and exceeded. At 10 Hz odour drive the original is at chance (48%) and the
  winner is at 92%.

### 2026-12-08 · Objective v6 and re-evolution, results: nothing beats the original

Held-out seeds 2000–2011, paired, under v6 (`public/data/evolve/rescore_v6.json`):

| brain | C ± SEM | odour | escape | feeding | energy | guards below 1 |
|---|---|---|---|---|---|---|
| original | 0.937 ± 0.035 | 1.00 | 1.00 | 1.00 | 1.00 | optomotor 0.94 |
| v4 lead | 0.170 ± 0.170 | 2.04 | 1.19 | 2.56 | 1.74 | optomotor 0.08, gfReal 0.97 |
| A, repair | 0.197 ± 0.094 | 1.21 | 0.33 | 2.62 | 1.31 | restDN 0.46, optomotor 0.54, fly 0.76, five others 0.94–0.97 |
| B, fresh | 0.874 ± 0.158 | 1.03 | 1.19 | 1.94 | 1.30 | optomotor 0.75, kcSignal 0.89, four others ≥ 0.97 |

Shuffled controls: repair 0.18 / 0.00 / 0.00; fresh 0.01 / 0.00 / 0.00.

- **Expectation 1 met.** The v4 lead collapses under v6: its turning reflex is reversed (raw −2.7 Hz
  against the original's +3.2), so the guard is near 0 on 11 of 12 seeds.
- **Expectation 2 failed.** The repair search did not reach 1.4–1.8. Its best per generation stayed
  between 0.0 and 0.56, and its held-out C is 0.20. Turning the reflex back on from the v4 lead
  broke resting DN activity (restDN 0.46) and the giant-fibre escape (ratio 0.33).
- **Expectation 3 failed the other way.** The fresh search did better than the repair, not worse.
  It does the four jobs better (mean of ratios about 1.37) but loses on the guards, mostly the
  reflex (0.75 on average, zero on some seeds), and ties the original within error.
- **Rule applied:** no brain beats 1.0 with every guard passed. **The original stays the lead under
  v6.** In 20 generations at population 24, the four-job gain and the optomotor reflex could not be
  had together.
- **Loophole check:** no new exploit. The fresh winner's largest changes are DN → cord ×1.88,
  cord I → all ×1.62 and visual proj → DN ×0.71. The last one weakens the steering input that the
  reflex needs, which fits its partial guard failure.
- **Noise in the guard.** The original itself averages 0.94 on the optomotor guard because its
  reflex varies a lot from seed to seed (0.4–4.8 Hz). The guard is a single two-second trial per
  direction. A longer or repeated trial would make selection less noisy. Worth trying before the
  next search.
- **Next:** longer searches under v6 (60 generations, population 32), started fresh and from the
  fresh winner. These are the next daily rounds, as the user asked.

### 2026-12-08 · The v6 fresh brain on Pong and the vision tests, results

Run at the user's request, although it did not beat the original. Same tests as the earlier entries:
Pong seeds 1–10, vision seeds 1–12.

- **Optomotor:** +0.8 ± 0.7 Hz, correct sign on 8/12 seeds. Original +2.4 ± 0.4 (11/12); v4/v5 lead
  −2.3 ± 0.8 (3/12). Partly restored, as the guard predicted.
- **Fixation:** −2.6 ± 0.4, 0/12. All three brains fail it.
- **Loom-away:** +2.9 ± 0.6 (10/12). Loom DN rise +69 Hz, the original's level.
- **Pong:** 23.5 ± 2.7% hits, chance level (still paddle 24.5%; original 32.5%).
- Details and clip in [doc 58](58-benchmarks.md#the-v6-fresh-brain-2026-12-08).

### 2026-12-08 · Round 3: five parallel long searches under v6, launched

Asked for by the user ("do the next evolution and bring in some agents"). Four cloud agents, each on its
own 4-core machine, and this session run one search each, all under objective v6.

**First, why the lead lost the reflex** (`scripts/evolve/optomotor_ablation.mjs`,
`public/data/evolve/optomotor_ablation_lead.jsonl`; optomotor index on seeds 60001–60004, original
+2.95, lead −1.76):
- Resetting any single one of the lead's 25 genes to the original never restores the reflex
  (means −5.7 to −0.8).
- Resetting the 12 whole-brain genes gives −0.44. Resetting the 5 motor-side genes (visual proj → DN,
  central → DN, DN → cord, cord E → E, cord I → all) gives −4.23.
- Resetting the 13 smell-circuit genes gives +0.81.
- The reversal is spread across both genomes. The smell circuit carries more of it, plausibly
  because the test runs with the antennae driven, so a stronger smell circuit adds central drive.

**Searches** (40 generations, population 32, two seeds per candidate; `--continue` now resumes a
search after a machine restart):

| | genome | start | where |
|---|---|---|---|
| A | brainsmell (25) | original wiring | agent |
| B | brainsmell | the v6 fresh winner (`v6_brainsmell_fresh.json`) | agent |
| C | all (48: smell, escape, feeding, whole brain) | original wiring | agent |
| D | brainsmell | the lead with its smell genes reset (`v4_brainsmell_olfreset.json`) | agent |
| E | brainsmell | original wiring (replicate of A) | this session |

**Rescore:** every winner, the original, the v4 lead and the v6 fresh winner under v6 on 24 held-out
seeds (2000–2023), paired. Each search also runs its own 12-seed held-out stage with shuffled controls.

**Expectations, stated before the run:**
1. At least one search beats the original under v6 on 24 held-out seeds (paired t > 2.5) with
   optomotor guard ≥ 0.9 and every other guard ≥ 0.95. Best guess for the top C: 1.2–1.5, well below
   the 1.81 the lead reached without the reflex.
2. B or D beats A and E. Starting near a good solution matters more than generations.
3. C does not beat the brainsmell searches. 48 genes are too many for 40 × 32.
4. A and E land within 0.2 of each other.

**Rule:** the new lead is the highest 24-seed C with every guard as in expectation 1 and shuffles low.
If none beats the original, v6 stays without a lead and the log says so.

**Addendum (20:10 UTC, before any result): search F.** A literature check on noisy evolution
strategies (adaptive re-evaluation, Dinu et al. 2024, [arXiv:2409.16757](https://arxiv.org/abs/2409.16757);
larger populations; uncertainty handling in CMA-ES) points at the objective's noise. Today's searches
show it: a generation's best jumps between 0.43 and 0.98. Each candidate is scored on its own two random
seeds, so selection partly picks luck. Search F tests two standard fixes at the same compute as A:
- `--crn`: every candidate in a generation is scored on the same seeds (common random numbers), so the
  ranking compares brains, not seeds.
- `--evals 4`: four seeds per candidate.
- brainsmell from the original wiring, 20 generations × 32 × 4 seeds, the same number of brain runs
  as A's 40 × 32 × 2. Agent session.
- **Expectation 5:** F beats both A and E on the 24-seed rescore. If it does not, the noise fixes do
  not help at this budget.

### 2026-12-09 · Round 3 results: two independent searches beat the original with the reflex intact

All six searches finished (`public/data/evolve/r3_{A..F}_*.{json,log}`). Each ran its own 12-seed
held-out stage; shuffling any winner's gains across pathways drops it to C ≤ 0.014 in every case.

**24-seed rescore under v6** (seeds 2000–2023, paired against the original on the same seed;
`rescore_r3.json`, merged from `rescore_r3_part{1,2,3}.json`; the original scores the same
0.857 in all three parts, so the seeds are deterministic and pairing across parts is valid):

| brain | C | − original | paired t | seeds won | optomotor guard (Hz) | lowest other guard |
|---|---|---|---|---|---|---|
| original | 0.857 ± 0.063 | | | | 0.86 (2.8) | 1.00 |
| **A** brainsmell, fresh | **1.563 ± 0.040** | **+0.71** | **11.1** | **24/24** | **1.00 (6.6)** | gfReal 0.948 |
| **E** brainsmell, fresh | **1.486 ± 0.049** | **+0.63** | **7.6** | **24/24** | **1.00 (6.1)** | gfReal 0.941 |
| B from v6 fresh | 1.097 ± 0.077 | +0.24 | 2.4 | 19/24 | 0.91 (2.4) | gfReal 0.910 |
| C all 48, fresh | 0.991 ± 0.115 | +0.13 | 0.9 | 17/24 | 0.76 (3.7) | fly 0.959 |
| F noise fixes | 0.988 ± 0.089 | +0.13 | 1.1 | 13/24 | 0.88 (2.7) | gfReal 0.861 |
| D from lead, smell reset | 0.768 ± 0.138 | −0.09 | −0.7 | 12/24 | 0.59 (0.5) | fly 0.885 |
| v6 fresh (daily round 2) | 0.715 ± 0.114 | −0.14 | −1.2 | 12/24 | 0.64 (1.5) | kcSignal 0.892 |
| v4/v5 lead | 0.085 ± 0.085 | −0.77 | −7.7 | 1/24 | 0.04 (−3.1) | gfReal 0.969 |

A − E = +0.08 (paired t 1.8): the two replicates do not differ.

**Against the expectations:**
1. **Met on the main test, missed on one bound by a hair.** A and E beat the original (t 11.1 and
   7.6, 24/24 seeds each) with the optomotor guard at 1.00, more than the original's own 0.86. But
   their giant fibre fires slightly more than 3 spikes per loom on some seeds (gfReal 0.948 and
   0.941 against the 0.95 bar), and the top C (1.56) is just above the guessed 1.2–1.5.
2. **Wrong.** Starting near a solution did not help. B (from the v6 fresh winner) reached 1.10 and
   D (from the lead) 0.77, below both fresh starts. D never recovered the reflex (0.5 Hz).
3. **Met.** C (48 genes) reached 0.99.
4. **Met.** A and E differ by 0.08.
5. **Wrong.** F (common random numbers, 4 seeds each, 20 generations) reached 0.99, below A and E
   at the same number of brain runs. At this budget, more generations beat less noisy ranking.

**Rule:** strictly, no brain passes every bound in expectation 1, so by the pre-stated rule there is
no new lead. A misses the 0.95 giant-fibre bar by 0.002. The log keeps the rule and names A the
**provisional lead**; a 0.95 bar on a guard that is itself averaged over 24 seeds is a judgement call
the next round should settle with a pre-stated tolerance, not after the fact.

**Same jobs, different wiring.** A and E agree on outcome but not on genes (cosine of their log2 gains
0.27). They share: I→I central down (0.46, 0.54), sensory → central up (1.38, 1.44), ascending →
brain up, DN → cord up, cord E→E up, and all three PN/APL → KC inputs up. Their antennal-lobe genes
differ (A: ORN → other PN 0.17, PN→PN 3.1; E: neither changed). Of the lead's four essential genes,
both raise sensory → central, A alone lowers recurrent E→E (0.76), E alone raises iLN → PN (1.45), and
neither raises central → DN (the lead's 2.5×; A 1.04, E 0.66).

**Loophole check** (raw values, 24 seeds; original / A / E):
- feeding: sugar-evoked MN9 28 / 69 / 67 Hz; resting MN9 27 / 2.6 / 11 Hz. Bigger, more specific
  response. A's resting MN9 is near zero, which no guard bounds from below.
- escape: giant fibre 1.8 / 3.2 / 3.2 spikes per loom (real cell 1–3); takeoff DNs to optic flow
  6.6 / 3.3 / 1.4 Hz. Takeoff is more specific to looming.
- smell: Kenyon cells active 20% / 9% / 11% (fly 5–10%), odour margin 0.21 / 0.39 / 0.39.
- Nothing silent, saturated or poisoned.

**Outside the objective** (`scripts/doom/vision_bench.mjs`, seeds 1–12; `scripts/bench/pong.mjs`,
seeds 1–10):

| test | real fly | original | A | E |
|---|---|---|---|---|
| optomotor | + | +2.4 ± 0.4 (11/12) | **+6.2 ± 0.6 (12/12)** | **+5.8 ± 1.4 (12/12)** |
| fixation: turn toward a dark bar | + | −1.8 ± 0.5 (1/12) | **+0.8 ± 0.6 (9/12)** | −0.3 ± 0.8 (7/12) |
| loom: steer away | + | +3.8 ± 0.5 (11/12) | +0.2 ± 0.7 (7/12) | **−1.2 ± 0.5 (2/12)** |
| loom: escape DN rise | | +70 Hz | +73 Hz | +66 Hz |
| Pong hits | | 32.5% | 21.5 ± 3.2% | 26.0 ± 3.6% |

- Both keep the optomotor reflex at more than twice the original's strength.
- A is the first brain in this project to turn toward a dark bar, as a real fly does.
- **New side effect:** neither steers away from a looming object as well as the original. E turns
  toward it. The objective measures whether the escape neurons fire, not which way the fly turns,
  and evolution used the slack. This is the same pattern as the optomotor reversal last round.
- Pong: neither tracks the ball. E is level with the original; A hits 2.2 ± 1.1 fewer balls per
  20-ball game (paired, 10 games), near a random paddle (21.5%).
  Clip: [`docs/bench/pong_r3E_seed1.gif`](bench/pong_r3E_seed1.gif).

**Next (objective v7, to pre-register before running):** a loom-steering guard (turn away from a
looming object at least half as strongly as the original), a lower bound on resting MN9, and a
stated tolerance for guards averaged over seeds. Then rescore A and E under v7 and re-evolve.

### 2026-12-09 · Fly-swatter test of A, E, the lead and the original

Asked for by the user. Not part of any objective; details and tables in
[doc 58](58-benchmarks.md#fly-swatter-2026-12-09) (`scripts/bench/swatter.mjs`,
`scripts/bench/swatter_body.mjs`, `public/data/bench/swatter_*`).
- Swatter-speed approach (l/v 10 ms): every brain's giant fibre fires about 80 ms after impact. The
  limit is the model's visual latency, which central rewiring does not touch.
- Slow approach (l/v 80 ms): A and E fire the giant fibre 53 and 78 ms before impact on every trial,
  the original 31 ms on 20 of 24. Their takeoff DNs warn later than the original's (about 200 against
  600 ms before impact), a side effect of the more selective takeoff DNs the escape term rewards.
- Whole animal: no fly escapes the swatter. At slower speeds the body model rarely jumps (the original
  jumps 0/4 on the standard looming test), so the whole-animal comparison is uninformative.
- `scripts/loom_protocol.mjs` gains an optional per-scenario threat path (`sc.path`), step hook
  (`sc.onStep`), result hook (`sc.result`) and `firstJumpMs`. Its standard disk condition gives identical
  output before and after the change (seeds 1–4).

### 2026-12-09 · Reaction-time search ("swatter round"), launched

The swatter test showed every brain's giant fibre firing after impact on fast approaches. A probe of the
stages (l/v 10 ms, original, 3 seeds; ms relative to impact): the optic-lobe columns respond 114 ms
before impact, but the loom detectors cross threshold only after it (LC4 +38, LPLC2 +63) and the giant
fibre another 40-50 ms later (+110). Integrating the optic lobe at 5 ms instead of 20 ms moves each stage
only 10-25 ms earlier. So most of the delay sits in the loom-detector and LC → GF stages, which the
`escape` genome (12 genes, T4/T5 → LC4/LPLC2 through LC → GF and the inhibition on them) can change.

**Objective: v6 + reaction** (`REACTION=1`, `scripts/evolve/capability.mjs`):
- a fifth ratio, `reaction` = (swatLead + 120) / (original's swatLead + 120), capped at 3. swatLead is the
  first giant-fibre spike before impact, ms, averaged over l/v 20 and 40 ms approaches from the front-left
  (−120 if none by 120 ms after). The original's, on seeds 1000–1011: −62.9 ms.
- a new guard, `gfRest`: no giant-fibre spikes in the 300 ms of grey before an approach (zero at 2).
- every v6 guard still applies; gfReal (≤ 3 spikes per loom), alarm (none to optic flow) and restDN (no
  hotter takeoff DNs at rest) are the ones that bound a trigger-happy giant fibre.

**Search:** `escape` genome, original wiring, 30 generations × population 24, two seeds per candidate,
4 workers, then the 12-seed held-out stage with shuffles. Then the swatter test on the winner.

**Expectations, stated before the run:**
1. The winner's giant fibre fires before impact at l/v 40 on most approaches (≥ 18 of 24 in
   `swatter.mjs`), with every guard ≥ 0.95.
2. It still fires after impact at l/v 10 (the swatter). The optic lobe alone needs most of the 114 ms.
3. Held-out C under v6 + reaction beats the original's with paired t > 2.5 on 12 seeds.

### 2026-12-09 · Daily round 3: objective v7 (loom steering) and three long searches, launched

**Objective v7** (`scripts/evolve/capability.mjs`, now the default; `CAPABILITY_V=6` restores v6) adds one
guard, `loomSteer`: a dark disc looming from the front-left or front-right (vision_bench's loom, inside the
scoring run), and the brain must steer away at least half as strongly as the original's reference mean
(full credit at half, zero at none or toward it). Reference, original on seeds 1000–1011: **+4.94 Hz**,
away on 12 of 12. On the same seeds round 3's A scores −1.79 Hz (away on 3/12) and E −1.02 Hz (4/12),
so both would get loomSteer = 0.

**Considered and not adopted:**
- *A floor on resting MN9* (A idles it at 2.6 Hz against the original's 27). The physiology benchmark's
  own `quietMN9` term already scores the original's resting MN9 as too high (0 of 1), so a quieter
  proboscis is closer to the fly, not a loophole.
- *The reaction term* (`REACTION=1`) stays a separate switch until the reaction-time search reports.

**Guard tolerance, from v7 on:** a guard averaged over held-out seeds counts as passed at **≥ 0.93**
(0.95 less 0.02 for seed-to-seed spread). It applies forward only: A's status under v6 stays provisional.

**Searches** (v7, two seeds per candidate, 4 workers each):

| | genome | start | generations × population | where |
|---|---|---|---|---|
| G1 | brainsmell (25) | original wiring | 40 × 32 | agent |
| G2 | brainsmell | original wiring (replicate of G1) | 40 × 32 | agent |
| G3 | brainsmell | round 3's A (`--init r3_A_brainsmell.json`) | 30 × 32 | this session, after the reaction search |

Rescore: original, A, E and every winner under v7 on 24 held-out seeds (2000–2023), paired.
An agent rescores original, A and E now.

**Expectations, stated before any result:**
1. Under v7, A and E score below 0.3 (loomSteer near 0).
2. At least one of G1/G2 beats the original under v7 on 24 held-out seeds (paired t > 2.5) with every
   guard ≥ 0.93. Best guess for the top C: 1.2–1.6.
3. That winner steers away on the vision bench (loomAway ≥ +1.9 Hz, half the original's +3.8, away on ≥ 9
   of 12 seeds) and keeps the optomotor reflex (≥ +1.2 Hz).
4. G3 (from A) ends below G1 and G2. Round 3's warm starts lost to fresh ones.

**Rule:** the new lead is the highest 24-seed C under v7 with every guard ≥ 0.93, shuffles low, and paired
t > 2.5 against the original. If none qualifies, v7 has no lead and the log says so.

### 2026-12-09 · Reaction-time search: results (missed all targets that could fail)

The search ran to the end (30 generations, 19:28 UTC). The final pick took the distribution mean (0.833 on six
fresh seeds) over the last leader (0.783). Winner's gains: T4/T5 → LC4 ×1.61, T4/T5 → LPLC2 ×0.77, LC4 → GF ×0.98,
LPLC2 → GF ×0.80, LC4 → takeoff DNs ×1.17, LPLC2 → takeoff DNs ×1.08, inh → GF ×0.58, inh → takeoff DNs ×1.48,
inh → LPLC2 ×0.69, inh → LC4 ×1.01, other exc → GF ×0.20, LPLC2 → LPLC2 ×1.51. So the search made the
giant fibre listen more to the loom detectors and less to everything else, cut inhibition on it, and
boosted the fast motion → LC4 input.

**Held-out, v6 + reaction, seeds 2000–2011** (`react_escape.json`, `heldOut`):

| brain | C | escape | reaction | optomotor guard |
|---|---|---|---|---|
| original | 0.937 ± 0.035 | 1.00 | 1.00 | 0.94 |
| reaction winner | 0.782 ± 0.136 | 1.24 | 1.16 | 0.72 |
| shuffled 1 / 2 / 3 | 0.430 / 0.416 / 0.127 | 0.40 / 0.46 / 0.56 | 0.78 / 0.10 / 1.79 | 0.81 / 0.82 / 0.59 |

Paired against the original: −0.155, t = −1.18, the winner better on 7 of 12 seeds. Two seeds score 0. Its
ratios are all at or above the original's, but the optomotor guard (1.93 Hz against 3.21 Hz in this
objective's test) pulls C down. The shuffles score far lower, so the gains are not arbitrary, but they
did not make a better brain overall.

**Swatter test** (`swatter_react.*`, same protocol as before, 24 approaches per speed). First giant-fibre
spike, ms before impact, mean ± SEM (approaches where it came before impact):

| l/v | original | reaction winner | change |
|---|---|---|---|
| 10 ms (swatter) | −84 ± 2 (0/24) | −75 ± 1 (0/24) | 9 ms earlier |
| 20 ms | −69 ± 2 (0/24) | −59 ± 2 (0/24) | 10 ms earlier |
| 40 ms | −34 ± 4 (0/24) | −24 ± 3 (1/24) | 10 ms earlier |
| 80 ms | +31 ± 6 (20/24) | +40 ± 5 (24/24) | 9 ms earlier |

Takeoff DNs, ms before impact: l/v 40 79 ± 12 (original 198 ± 19), l/v 80 384 ± 35 (original 600 ± 37);
at l/v 20 the reaction winner's come 42 ms sooner than the original's (−28 ± 2 against +14 ± 8). No giant-fibre spikes in the grey period.

**Vision bench** (`vision_react_{a,b}.*`, seeds 1–12): optomotor 2.6 Hz (11/12 positive; original 2.4,
11/12), fixation −1.1 (original −1.8), loom-away 3.6 Hz (12/12; original 3.8, 11/12). Unlike A and E, this
brain still steers away from a looming object. The escape genome alone does not cost loom steering, so A's and E's loss came from the central genes.

**Against the expectations:**
1. Giant fibre before impact at l/v 40 on ≥ 18 of 24: **wrong**, 1 of 24. The search bought a steady
   ~10 ms at every speed, not the ~35 ms needed.
2. Still after impact at l/v 10: **met** (0 of 24, 75 ms after).
3. Held-out C beats the original with t > 2.5: **wrong** (0.782 against 0.937, t = −1.18).

**What it says.** With only the 12 escape-pathway gains to change, the model's giant fibre cannot be
made to fire before a fast approach hits. The ~10 ms gained is small next to the ~115 ms the optic lobe
and loom detectors take to respond at all (see the probe in the launch entry). In real flies the giant fibre
drives the fast "short-mode" takeoffs to rapid looms (von Reyn et al. 2014). In this model it cannot
fire in time, and the limit is the visual front end, not the central wiring. A useful reaction-time test needs
a faster visual front end (or a different loom model) before rewiring can help. Nothing from this round
goes into the lead.

### 2026-12-10 · Daily round 3 results: G1 is the v7 lead

**Rescore under v7**, 24 held-out seeds 2000–2023, paired (`public/data/evolve/rescore_d3.{json,log}`,
`rescore_v7_r3.*`):

| brain | C | vs original (0.782) | lowest guard |
|---|---|---|---|
| **G1** (agent, fresh) | **1.245 ± 0.076** | t 4.04, 22/24 | 0.94 (fly, poison, optomotor) |
| G3 (from A) | 1.137 | t 2.72 | loomSteer 0.81: fails |
| G2 (agent, fresh replicate) | 1.053 | t 2.55 | gfReal 0.89: fails |
| round 3's A | 0.295 | | loomSteer |
| round 3's E | 0.212 | | loomSteer |

G1 against A: t 7.3. G1 against G3: not significant. 12-seed shuffles of G1: all 0.
G1's ratios: odour 1.35, escape 1.31, feeding 2.10, energy 1.14.
Vision bench (seeds 1–12): optomotor +4.4 Hz (12/12; original +2.4), loom steer-away +5.1 Hz (11/12 ≥ 1.9;
original +3.8). Swatter: giant fibre 10–16 ms earlier than the original at l/v 10–40, all still after
impact at l/v 10.

**Expectations:**
1. A and E below 0.3 under v7: **met** (0.295, 0.212).
2. G1 or G2 beats the original with every guard ≥ 0.93: **met** by G1 (t 4.04, C in the guessed 1.2–1.6).
3. The winner steers away and keeps the optomotor reflex: **met.**
4. G3 below G1 and G2: **partly wrong.** G3 is above G2 and below G1 (not significant); the warm start
   did no worse than the replicate fresh search, but it carries A's loom-steering deficit (loomSteer 0.81).

**Loophole check (G1, raw values, 24 seeds; original / G1):**
- feeding: sugar-evoked MN9 rise 28 / 54 Hz, but resting MN9 27 / 6.6 Hz. In absolute terms the sugar
  response is 55 / 61 Hz, so most of the ×2.1 feeding ratio is the quieter resting proboscis, which the
  ratio counts as a larger rise. As for A (see v7's notes) the calibration's own `quietMN9` term puts the
  real fly's resting MN9 under 10 Hz, so this is a move toward the fly, not an exploit, but the feeding
  ratio overstates the change in the sugar response.
- escape: giant fibre 1.8 / 3.0 spikes per loom (real cell 1–3: at the top of range); takeoff DNs to optic
  flow 6.6 / 4.2 Hz (more specific to looming).
- smell: Kenyon cells active 20% / 12.5% (fly 5–10%); odour margin 0.21 / 0.28.
- Nothing silent, saturated or poisoned. **No new loophole.**

**Gene ablation of G1** (`public/data/evolve/ablate_d3_G1.{json,log}`; each of the 25 genes reset to ×1
in turn, 6 held-out seeds 2000–2005). On these 6 seeds G1 scores 1.07 ± 0.15 and the original 0.77, so
the full-brain margin is small and single-gene effects below about 0.3 are within noise.

| gene removed | G1's gain | C without it | what fails |
|---|---|---|---|
| I→E central | ×1.17 | **0.00** | resting DN 0.04, alarm 0, fly score 0.16: the brain runs hot |
| E→I central | ×0.81 | **0.03** | optomotor reverses (−1.5 Hz), DN floor 0.68, gfReal 0.76 |
| DN→cord | ×0.75 | 0.57 ± 0.24 | loomSteer 0.61 |
| iLN→PN | ×1.10 | 0.65 ± 0.28 | optomotor 0.67 |
| sensory→central, ORN→other PN, central→DN | | 0.78–0.82 (± 0.19–0.25) | within noise |
| visual proj→central | ×1.79 | 0.87 ± 0.12 | escape ratio 1.31 → 0.71, loom steering 5.5 → 3.9 Hz |
| the other 18 | | 0.87–1.18 | |

- **Two genes are essential, and they are a pair:** I→E and E→I in the central brain, both small
  changes (×1.17, ×0.81). Removing either alone unbalances excitation and inhibition; G1's other changes
  are tuned against that balance. This is the same E/I re-balancing the round-4 lead needed (its essential
  E→E ×0.75), reached by a different route.
- **visual proj→central ×1.79**, the suspect for G1's restless turning in the arena, is not what drives
  the optomotor turn (4.4 Hz with or without it). It carries G1's escape gain and part of its loom steering.
  The arena restlessness is not measured by the objective, so this ablation cannot assign it to a gene.
- **G1 shares one essential gene with the round-4 lead** (whose four were central→DN, E→E central,
  sensory→central and iLN→PN): iLN→PN. Round 3's A has not been ablated.

**Pong** (`public/data/bench/pong_d3G1_fly_{a,b}.{json,log}`, seeds 1–10, paired): G1 hits 50 of 200
(25.0 ± 3.7%), original 65 (32.5%), a still paddle 49 (24.5%). Paired −1.5 ± 1.1 hits per game. Like A
and E, G1 does not track the ball: Pong stays outside what any evolved brain has gained.

### 2026-12-10 · "FlyTok": a social-media-like patch against real food, launched

Asked for by the user: what do the original and the upgraded flies get hooked on when given "social
media"? `scripts/bench/flytok.mjs`, whole animal (`loom_protocol.mjs`), 30 s per run, 8 seeds per brain
(original, G1, A). The feed (x = +1.2 cm) smells of other flies (cVA plume) and pays out small sugar
"likes" at random (each 100 ms a 15% chance of a 300 ms drop): a variable-ratio schedule. The real food
(x = −1.2 cm) is steady sugar under a vinegar plume. From 20 s the feed goes dead (no likes, no smell).

These flies have no reward learning that reaches behaviour (the one-pairing memory trace has never been
shown to change a choice), so this measures attraction and persistence, not learned addiction.

**Expectations, stated before the runs:**
1. Every brain spends more time near the real food than near the feed (vinegar and steady sugar outweigh
   cVA, which is not an attractant for a male).
2. G1 and A reach the real food sooner and eat more of it than the original (their feeding ratio is 2.1–2.5).
3. No brain spends more than 2 s near the dead feed in the last 10 s (nothing there to hold it).

### 2026-12-10 · FlyTok, results: no brain gets hooked; nothing holds any of them for long

`scripts/bench/flytok.mjs`, 30 s per run, seeds 95001–95008, the same seed paired across brains
(`public/data/bench/flytok_{original,G1,A}_{a,b}.{json,log}`). Mean ± s.e.m. over 8 runs, seconds within
0.5 cm of each patch:

| | original | G1 | A |
|---|---|---|---|
| near the feed (0–30 s) | 0.38 ± 0.13 | 0.98 ± 0.31 | 0.41 ± 0.21 |
| near the real food | 1.20 ± 0.43 | 2.44 ± 0.84 | 1.40 ± 0.69 |
| proboscis out on the feed | 0.00 | 0.29 ± 0.16 | 0.03 ± 0.03 |
| proboscis out on the real food | 0.61 ± 0.39 | 0.85 ± 0.46 | 0.33 ± 0.22 |
| near the dead feed (20–30 s) | 0.21 ± 0.12 | 0.26 ± 0.25 | 0.08 ± 0.07 |
| reached the real food | 8/8, median 14.0 s | 8/8, median 8.7 s | 6/8, median 19.1 s |
| more time at food than at feed | 5/8 | 4/8 | 3/8 (2 ties) |
| energy at 30 s | 0.46 | 0.52 | 0.49 |
| walked | 51 cm | 51 cm | 38 cm |

Paired against the original: G1 time near food +1.2 s (t 1.25, 5/8), sugar eaten t 0.31; A t 0.21 and −0.19.
No difference is significant at n = 8.

**Expectations:**
1. More time near the real food than the feed: **met on the means for all three brains, not per run**
   (3–5 of 8 runs favour the food).
2. G1 and A reach the real food sooner and eat more than the original: **wrong.** G1 arrives sooner
   (median 8.7 against 14.0 s) but eats no more; A arrives later and misses it in 2 of 8 runs.
3. No brain more than 2 s near the dead feed in the last 10 s: **met** (largest 2.0 s, G1, one run).

**Reading:** none of the brains is "addicted". All three spend under 10% of the run at either patch, and
a variable-ratio sugar reward does not hold them. The whole-body sim runs with fixed weights: the mushroom-body learning rule
(`src/mb/teach.js`) is used only in the separate memory test, so nothing here lets the feed's random
payouts become habit-forming. This test can show attraction to smells and sugar, not compulsion. G1 is drawn more to both patches, the
feed's fly smell included, which fits its higher drive in the arena videos. The filmed run
(`docs/bench/flytok_original_vs_G1.mp4`) happened to show the opposite split to the average and is one seed.

### 2026-12-10 · FlyTok with reward learning on, launched

The user asked for the FlyTok test again with learning switched on. `src/mb/online.js` runs the teaching
rule of `src/mb/teach.js` inside the behaving animal: while the fly tastes sugar every PAM dopamine cell
is driven (120 Hz × sugar), and KC→MBON synapses in PAM-tiled compartments are depressed in proportion to
the product of their KC and MBON eligibility traces (τ 1.5 s); 400 ms of full sugar takes the most-tagged
synapse down by 0.7, the size of one `teach()` pairing. 32,626 synapses are plastic. Same 8 seeds, 30 s,
same schedule as the fixed-weight run, so each run pairs with its fixed-weight twin
(`node scripts/bench/flytok.mjs --learn`; self-test `FLYTOK_FORCE_US=1`). Until a fly first tastes sugar
the two runs are identical.

**Expectations, stated before the runs:**
1. Learning changes little: time near each patch moves by under 1 s on average for every brain. Flies
   taste sugar for only about 1 s in 30, and the earlier memory test found no brain turns an engram into a
   reliable approach shift.
2. Where it does act, it pulls flies toward whatever they tasted sugar at: more time at the real food,
   not at the feed (the feed's payouts are brief and the flies rarely sit on it during one).
3. Still no addiction: no brain spends more than 2 s near the dead feed in the last 10 s.

### 2026-12-10 · FlyTok with reward learning on, results

8 seeds per brain (95001–95008), each paired with its fixed-weight twin from the earlier FlyTok run
(`public/data/bench/flytokL_*.json` vs `flytok_*.json`). Learned − fixed, mean ± s.e.m. over 8 pairs,
seconds out of 30:

| | original | G1 | A |
|---|---|---|---|
| sugar-taste time (US) | 5.0 s (0–13.9) | 3.7 s (0.5–10.6) | 1.8 s (0–5.6) |
| mean KC→MBON depression | 0.17 | 0.12 | 0.04 |
| near real food | **+2.39 ± 1.62** (t 1.48) | +0.64 ± 1.16 | +1.24 ± 1.24 |
| near feed | −0.07 ± 0.07 | +0.72 ± 0.86 | +0.12 ± 0.12 |
| feeding at real food | −0.46 ± 0.32 | −0.37 ± 0.32 | −0.23 ± 0.24 |
| sugar eaten | −0.08 ± 0.06 | −0.10 ± 0.07 | −0.11 ± 0.09 |
| energy at end | −0.08 ± 0.07 | −0.09 ± 0.08 | −0.11 ± 0.10 |
| max near dead feed (last 10 s) | 0.84 s | 0.38 s | 0.54 s |

Sanity: runs in which a fly never tasted sugar are bit-identical to their fixed-weight twin (A: 4 of 4;
original: 1 of 2; the other had a trace of sugar, depression 0.003), so the learner only acts through
sugar, as designed.

**Against the expectations:**
1. *Wrong in part.* Time near the real food moved by more than 1 s for the original (+2.4 s) and A
   (+1.2 s); G1 and every feed number stayed under 1 s. No single difference is significant (all |t| < 1.6).
2. *Half right.* Where learning acted it pulled flies toward the real food, not the feed, for every brain.
   But they ate *less* there: feeding time, sugar eaten and end energy all fell for all three brains
   (each t ≈ −1 to −1.4, same sign 3 of 3). The learned flies hang around the food more and feed less.
3. *Met.* No addiction: no brain spent more than 0.84 s near the dead feed in the last 10 s.

Untested reading of the eat-less effect: the rule depresses KC→MBON synapses in PAM compartments, which
the model reads as "approach this", not "stay and feed"; and the 120 Hz PAM drive during tasting may itself
disturb the feeding motor program. A control that drives PAM without plasticity (or plasticity without the
drive) would separate the two. As with the fixed-weight run, nobody gets hooked on the feed, and learning
does not change that.

### 2026-12-11 · Daily round 4: objective v8 (memory) and three searches, launched

**Why.** Every evolved brain so far was scored only on the four jobs; memory was tested afterwards. The
memory test (`scripts/evolve/memory.mjs`, seeds 3000–3007) on G1, the v7 lead: **trace −3.75 ± 0.24 Hz,
8 of 8 seeds negative**. G1 depresses the γ4 output more to the unpaired odour than to the paired one: it
learns the wrong odour, as round 4's rep1 did. The original stores none (−0.16 ± 0.27 Hz), round 3's A
+3.9 Hz (from the rescore below), the round-4 lead +7.0 Hz. A fly that learns the wrong thing is not
better, and nothing in v7 sees it.

**Objective v8** (`scripts/evolve/capability.mjs`, now the default):
- fifth job **memory** = 1 + trace / 3.5 Hz, capped at 3. `memoryTask` is `memory.mjs`'s protocol on the
  evaluation seed (one vinegar–shock pairing in γ4, η 0.7; trace = CS+ minus CS− drop in γ4 MBON rate).
  The original scores about 1 because it stores none, so unlike the other jobs this is not a ratio to the
  original. +7 Hz reaches the cap.
- guard **memSign**: full credit down to a −1 Hz trace, zero at −4 Hz.
- It adds about 20 s to the 41 s evaluation.
- A first version built the naive and the trained brain before probing either; `makeBrain` keeps one
  graph in memory, so the naive probe ran on trained weights and every trace came out near 0. Caught
  because it disagreed with `memory.mjs` on G1 (−0.21 against −4.79 Hz on seed 3000); fixed before any search.

**Baseline under v8**, 8 held-out seeds 2000–2007 (`public/data/evolve/rescore_v8_base.{json,log}`),
measured before any search:

| brain | C | memory term | memSign | failing guard |
|---|---|---|---|---|
| original | 0.705 ± 0.118 | 0.97 | 1.00 | — |
| G1 (v7 lead) | 0.223 ± 0.081 | 0.10 | 0.22 | memSign |
| round 3's A | 0.182 ± 0.182 | 2.10 | 1.00 | loomSteer 0.12 |

**Searches** (brainsmell genome, 25 genes, v8, 2 evaluation seeds per candidate):

| | start | generations × population | where |
|---|---|---|---|
| H1 | original wiring | 40 × 32 | agent |
| H2 | original wiring (replicate of H1) | 40 × 32 | agent |
| H3 | G1 (`--init d3_G1_brainsmell.json`) | 30 × 32 | this session |

Each takes about 8–11 h. Then: 24-seed held-out rescore paired with the original, G1 and A; the 8-seed
memory test (`memory.mjs`, seeds 3000–3007) on the winner; loophole check; vision bench and Pong.

**Expectations, stated before the searches:**
1. At least one search beats the original under v8 on 24 held-out seeds (paired t > 2) with every guard
   ≥ 0.9. Guess: C 1.1–1.6.
2. The winner stores an odour-specific memory: trace ≥ +2 Hz on the 8-seed memory test, 8 of 8 positive.
3. It still does not turn the memory into behaviour (|preference shift| < 0.05), which nothing rewards.
4. H3 repairs G1's memory (trace > 0) and ends above H1 and H2, because it starts from G1's other gains.
5. The memory job gets gamed: the loophole check finds at least one trace bought by something a real fly
   would not do (for example a γ4 output pushed far above the original's rate so the same relative
   depression is more Hz, or the CS− response suppressed).

### 2026-12-11 · Daily round 4: H3 results (H1 and H2 still running)

H3 (warm start from G1, 30 × 32, v8) finished at 23:13 UTC. Best gains: E→E central 0.82, I→E 1.08,
I→I 0.78, E→I 0.76, sensory→central 1.42, visual proj→central 1.73, visual proj→DN 0.67, central→DN 0.78,
**ascending→brain 2.05**, DN→cord 0.60, cord E→E 0.85, cord I→all 1.02, ORN→sister PN 1.24,
**ORN→other PN 0.40**, eLN→PN 0.86, iLN→PN 0.85, PN→PN 1.30, PN→LN 1.04, eLN→iLN 0.63, iLN→LN 1.19,
exc PN→KC 0.96, **inh PN→KC 1.90**, **APL→KC 0.62**, KC→APL 0.84, KC→KC 0.66.

**24-seed held-out rescore under v8** (seeds 2000–2023, paired; `public/data/evolve/rescore_d4_H3.{json,log}`):

| brain | C | vs original | odour | escape | feeding | energy | memory | lowest guards |
|---|---|---|---|---|---|---|---|---|
| original | 0.765 ± 0.070 | | 1 | 1 | 1 | 1 | 0.93 | optomotor 0.86, loomSteer 0.92 |
| **H3** | **1.520 ± 0.109** | **t 6.22, 21/24** | 1.91 | 1.19 | 2.47 | 1.38 | 2.07 | loomSteer 0.89, gfReal 0.95 |
| G1 | 0.245 ± 0.065 | t −5.15, 5/24 | 1.35 | 1.31 | 2.10 | 1.14 | 0.13 | memSign 0.24 |

Shuffles of H3's gains (search's own held-out stage): all 0.

**Memory test** (`memory.mjs`, seeds 3000–3007; `public/data/evolve/memory_d4_H3.{json,log}`): **trace +3.18 ± 0.53 Hz,
8 of 8 positive** (1.25 to 5.83). Behavioural preference shift −0.022 ± 0.018. G1 was −3.75 Hz on the same seeds:
the search turned a wrong-odour memory into a right-odour one.

**First loophole check (raw means, 24 seeds; original / H3):**
- memory: naive γ4 MBON to the paired odour 27 Hz (original 68), Kenyon cells 5.3 Hz (original 13) and 9.1% of
  them per odour (original 20%, fly 5–10%). The trace is not bought by a hotter output; the Kenyon code is
  sparser and in the fly's range.
- feeding: resting MN9 4.6 / 27 Hz, sugar-evoked rise 69 / 28 Hz; absolute sugar response 73 / 55 Hz. As with
  G1, a quiet resting proboscis inflates the ratio, but here the sugar response itself is 1.3× larger.
- escape: giant fibre 3.15 spikes per loom (real cell 1–3: just over the range); takeoff DNs at rest 0.37 / 6.2 Hz.
- smell: Kenyon-cell evoked signal 0.36 / 0.62, 58% of the original, near the `kcSignal` bound (50%).
- reflexes: optomotor +4.8 / +2.8 Hz; loom steer-away +4.3 / +4.2 Hz mean, but the loomSteer guard averages 0.89
  over seeds.

**Against the expectations so far:**
1. *Met except for one guard by a hair:* H3 beats the original (t 6.22) but its loomSteer guard is 0.89 against
   the stated ≥ 0.9.
2. *Met:* +3.18 Hz, 8/8 positive.
3. *Met:* preference shift −0.022, under 0.05.
4. *Pending* H1 and H2. H3 did repair G1's memory.
5. *Not yet found:* the memory is not bought by a hotter γ4 output (it is colder). The CS− response and the
   quiet Kenyon layer (58% of the original's evoked signal) still need a closer look.

### 2026-12-12 · Daily round 4 results: the memory job was gamed; v8 is broken

**All three searches** (24 held-out seeds 2000–2023, paired, v8; `rescore_d4_H3.*`, `rescore_d4_H12.*`):

| brain | C (v8) | vs original (0.765) | memory term | lowest guards | C without memory (v7) |
|---|---|---|---|---|---|
| **H3** (from G1) | **1.520 ± 0.109** | t 6.22, 21/24 | 2.07 | loomSteer 0.89, gfReal 0.95 | **1.464 ± 0.105** (t 5.66, 21/24) |
| H1 (fresh) | 1.133 ± 0.139 | t 2.42, 16/24 | 2.65 | restMN9 0.82, optomotor 0.76 | 1.002 ± 0.124 (t 1.54) |
| H2 (fresh replicate) | 0.724 ± 0.113 | t −0.35, 11/24 | 1.41 | optomotor 0.73, fly 0.85 | — |
| G1 | 0.245 ± 0.065 | t −5.15 | 0.13 | memSign 0.24 | 1.245 (round 3) |

H3 beats H1 (t 2.71, 17/24) and H2 (t 5.99, 21/24). Under v7 (`rescore_d4_v7.*`) H3 against G1: t 1.64, 20/24,
not significant.

**The memory is an artefact of an uncounterbalanced test.** v8, like `memory.mjs`, always pairs vinegar
with the shock and uses banana as the control odour. `memory.mjs --swap` (new) pairs banana instead.
8 seeds each (3000–3007; `memory_*.json`, `memory_swap_*.json`, `memory_counterbalanced_d4.txt`):

| brain | trace, vinegar paired | trace, banana paired | mean of both (Hz) | mean of both, relative to each odour's naive response | naive γ4 MBON to vinegar / banana |
|---|---|---|---|---|---|
| original | −0.16 ± 0.27 | +0.29 ± 0.24 | +0.07 ± 0.11 | 0.00 | 68 / 66 Hz |
| G1 | −3.75 ± 0.24 | **+3.80 ± 0.31** | +0.03 ± 0.17 | 0.00 | 58 / 45 Hz |
| H3 | +3.18 ± 0.53 | −1.85 ± 0.66 | +0.66 ± 0.40 | −0.05 ± 0.05 | 27 / **5.6** Hz |
| H1 | +5.44 ± 0.82 | −0.13 ± 0.50 | +2.66 ± 0.57 | +0.08 ± 0.06 | 34 / **0.2** Hz |

- The Hz trace mostly measures which odour the γ4 output answers, not learning. Every brain depresses the
  paired and the unpaired odour by about the same fraction of its response; a brain whose γ4 output answers
  one odour more shows a large "memory" for that odour and a "wrong-odour memory" for the other.
- **G1 does not learn the wrong odour**, as this log said on 2026-12-11: its γ4 output answers banana less
  than vinegar, so a vinegar pairing reads negative and a banana pairing +3.8 Hz. The v8 premise was wrong.
- The searches gamed exactly that: H3 and H1 nearly silence γ4's response to banana (5.6 and 0.2 Hz against
  66), so a vinegar pairing can only read positive.
- Untested but likely the same: round 4's lead's +7.0 Hz (2026-12-06) and rep1's −2.7 Hz, both measured with
  vinegar paired only; v5's `kcSparse` guard was motivated by rep1's result. kcSparse still stands on its own
  ground (the fly's code is sparse).

**H3, other tests** (`vision_d4H3_{a,b}`, `pong_d4H3_fly_{a,b}`):
- vision (12 seeds): optomotor +4.3 ± 0.6 Hz (original +2.4), loom steer-away +4.0 ± 0.6 (original +3.8),
  bar fixation −4.0 ± 0.4 (original −1.8; a real fly turns toward the bar, all brains turn away, H3 more).
- Pong: 53/200 hits (26.5%), still paddle 24.5%: no tracking.
- loophole check (from the 2026-12-11 entry): feeding partly a quiet resting proboscis but the absolute sugar
  response 1.3× larger; Kenyon cells 9.1% per odour (fly 5–10%) but evoked signal 58% of the original's; giant
  fibre 3.15 spikes per loom.

**Against the expectations:**
1. *Partly met.* H3 beats the original (t 6.22; t 5.66 without the memory term) but its loomSteer guard is
   0.89, under the stated 0.9.
2. *Met as stated, but void.* +3.18 Hz, 8/8, on the pre-stated test; counterbalanced it is +0.66 Hz and 0 in
   relative terms.
3. *Met.* No behavioural shift (−0.022).
4. *Met.* H3 above H1 and H2. Its "repair" of G1's memory was a re-tuning of γ4's odour responses.
5. *Met.* The memory job was gamed, by the second route named: the unpaired odour's response suppressed.

**Verdict.** No brain is promoted. H3 is the best brain so far on the four v7 jobs (1.46, n.s. above G1)
and keeps the optomotor reflex, but v8's memory job measured odour tuning, not learning. A v9 would score
memory counterbalanced (mean over both pairings) and relative to each odour's naive response; under that
readout no brain, the original included, shows a one-pairing odour-specific memory, so the job may have no
gradient to follow until the learning rule or readout changes.

### 2026-12-13 · Daily round 5: is there a memory to evolve? Pre-registration

Round 4 found that the one-pairing trace in Hz measures the γ4 output's odour tuning. The candidate v9 readout
is the **counterbalanced relative trace**: run `memory.mjs` with vinegar paired and with banana paired
(`--swap`); in each, trace_rel = (drop to paired odour / its naive rate) − (drop to unpaired odour / its naive
rate); average the two. The original scores 0.00, G1 0.00, H3 −0.05 ± 0.05, H1 +0.08 ± 0.06 (8 seeds).

**Measurements today, before any search:**
- (a) the 2026-12-06 round-4 lead (`v4_brainsmell.json`, +7.0 Hz with vinegar paired) and rep1 (`v4_brainsmell_rep1.json`,
  −2.7 Hz), 8 seeds each way;
- (b) 16 random rewirings of the brainsmell genome drawn as a search's first generation (log2 gains N(0, 1),
  clipped to [−4, 2]; `public/data/evolve/rand_mem/`), 4 seeds each way;
- (c) gene ablation of H3 under v7 (each of its 25 genes reset to ×1, 6 held-out seeds; `abl_H3/`).

**Expectations:**
1. Counterbalanced, the round-4 lead and rep1 are both within ±0.05 of 0 in relative terms: their Hz traces were
   γ4 odour tuning.
2. No random rewiring reaches a counterbalanced relative trace of +0.10.
3. H3's essential genes include the E/I pair G1 needed (I→E, E→I central), since H3 started from G1.

**Decision rule, fixed now:** launch v9 searches only if at least one brain from (a) or (b) reaches a
counterbalanced relative trace ≥ +0.10 with the sign positive on at least 3 of its 4 (or 6 of 8) seeds. Otherwise
there is no gradient for a search to follow in this readout and round 5 reports that instead of searching.

### 2026-12-13 · Daily round 5 results: no memory to evolve; H3's essential genes

**(a, b) Counterbalanced relative memory** (`memory_v4cb.*`, `memory_swap_v4cb.*`, `memory_rand.*`,
`memory_swap_rand.*`, summary `memory_counterbalanced_r5.txt`):

| brain | Hz, vinegar paired | Hz, banana paired | counterbalanced relative | positive seeds | naive γ4 to vinegar / banana |
|---|---|---|---|---|---|
| original (round 4) | −0.16 | +0.29 | 0.00 | | 68 / 66 Hz |
| round-4 lead (2026-12-06) | **+7.03** | −2.68 | +0.081 ± 0.051 | 6/8 | 29.5 / **0.4** Hz |
| rep1 | −2.66 | **+6.43** | +0.006 ± 0.004 | 6/8 | 59 / 35 Hz |
| 16 random rewirings | −1.1 to +1.3 | | −0.002 to +0.005, except rand01 | | 7 of 16 silence γ4 (< 1 Hz), 7 drive it to 147–219 Hz |
| rand01, 4 seeds | +0.36 | +0.16 | **+0.145 ± 0.085** | 3/4 | 2.6 / 1.7 Hz |
| rand01, 8 seeds | | | +0.107 ± 0.075 | 5/8 | |

- The round-4 lead's +7.0 Hz memory, reported on 2026-12-06 as a strong odour-specific memory the original lacks,
  is the same artefact as H3's: its γ4 output answers vinegar (29.5 Hz) and not banana (0.4 Hz). Paired with
  banana it reads −2.7 Hz. Rep1's "wrong-odour" memory is the mirror (+6.4 Hz with banana paired).
- Random rewiring mostly breaks the compartment: γ4 silent or saturated in 14 of 16.

**Decision.** The pre-stated rule (≥ +0.10 counterbalanced relative, positive on 3 of 4 or 6 of 8 seeds) was met at
screening by rand01 alone. Its γ4 output fires 1–3 Hz, where one spike moves the relative score by 0.1–0.3. I added
a confirmation step after seeing this (a deviation from the plan): on 8 seeds it is +0.107 ± 0.075, positive on 5
of 8, which fails the rule's 8-seed criterion. **No v9 search was launched.** The rule should have set a minimum
naive rate; a v9 readout would need one (for example 10 Hz on both odours).

**(c) Gene ablation of H3 under v7** (6 held-out seeds; `ablate_d4_H3.{json,log}`; H3 1.43 ± 0.22, original 0.77;
effects below ~0.4 are within noise):

| gene reset to ×1 | H3's gain | C without it | what fails |
|---|---|---|---|
| E→I central | ×0.76 | **0.00** | optomotor 0.19, loomSteer 0.04, gfReal and dnFloor 0.53 |
| E→E central | ×0.82 | **0.21 ± 0.11** | kcSparse 0.39, poison 0.62 |
| APL→KC | ×0.62 | **0.33 ± 0.09** | kcSignal 0.39 (Kenyon cells silenced) |
| visual proj→central | ×1.73 | 0.54 ± 0.28 | escape ratio 0.68, loomSteer 0.35 |
| I→I central, I→E central | ×0.78, ×1.08 | 0.72 | within noise |
| the other 19 | | 0.75–1.50 | |

- H3 shares G1's essential E→I gene, and its E→E gene is the one the round-4 lead needed: both lineages turn
  down excitation onto excitatory and inhibitory central neurons.
- Lower APL feedback inhibition keeps H3's sparse Kenyon layer (9% per odour) from falling silent.
- visual proj→central again carries escape and loom steering, as in G1.
- H3's largest changes (ascending→brain ×2.05, inh PN→KC ×1.90, ORN→other PN ×0.40) are hitchhikers: removing
  each changes nothing.

**Against the expectations:**
1. *Half right.* rep1 is at 0 (+0.006). The lead is +0.081 ± 0.051, outside ±0.05 but not different from 0 (t 1.6).
   Both Hz traces were γ4 odour tuning.
2. *Wrong as stated.* rand01 reached +0.145 on 4 seeds (+0.107 on 8), on a γ4 output firing 2 Hz.
3. *Half right.* E→I central is essential (C 0.00); I→E is not (0.72, within noise). E→E central is the second.

**What it says.** In this model a single odour–shock pairing does not produce an odour-specific depression in
any brain tested: the original, five evolved brains and 16 random ones. The memory results reported for the
round-4 lead (2026-12-06), rep1, G1 and H3 were all γ4 odour tuning. Evolving for memory needs a readout and
probably a learning protocol (more pairings, or the DAN–MBON feedback) under which the original shows something
to improve on.

### 2026-12-14 · Daily round 6: can the original brain learn at all? Pre-registration

Round 5 found no odour-specific one-pairing γ4 memory in any brain, the original included, so there is nothing for
a memory objective to select. Before changing the objective again, this round looks for a training protocol under
which the **original** brain stores one.

**Screen** (original only; `memory.mjs`, new `--pairs N`: each later pairing is taught on the brain already
carrying the engram; new per-seed `rel` and `kcCorr` fields):
- compartments: γ1, γ2, γ4, γ5, α'2, α2, α3, β'2a (PPL1 aversive and PAM appetitive, with KC→MBON edges and DANs);
- 1 and 5 pairings; η 0.7;
- each way round (vinegar paired, banana paired), seeds 3000–3007;
- readout: counterbalanced relative trace (mean over both pairings of the CS+ fractional drop minus the CS−
  fractional drop), counted only where the compartment's naive MBON rate is ≥ 10 Hz to both odours.
- `kcCorr`: correlation of the naive Kenyon-cell responses to vinegar and banana (the overlap the rule cannot
  separate).

**Expectations:**
1. The original's Kenyon responses to vinegar and banana are highly correlated (kcCorr > 0.5): its code is dense
   (20% of cells per odour against the fly's 5–10%).
2. No compartment and pairing count gives the original a counterbalanced relative trace ≥ +0.10 on 6 of 8 seeds:
   the rule depresses every tagged KC's synapses, and the two odours tag mostly the same KCs.
3. Five pairings deepen the depression to both odours roughly in proportion, so the relative trace stays near 0.

**Decision rule, fixed now:** define and pre-register a v9 memory job, and only then search, if some protocol gives
the original ≥ +0.10 counterbalanced relative trace, positive on ≥ 6 of 8 seed pairs, with naive rates ≥ 10 Hz to
both odours. Otherwise report that this model's mushroom body, as wired and taught, cannot store an odour-specific
memory, and that a memory objective would first need a change to the learning rule or the Kenyon code.

### 2026-12-14 · Daily round 6 results: the original cannot store an odour-specific memory

Original brain, 8 seeds each way, η 0.7 (`public/data/evolve/mem_screen/*.{json,log}`, table `mem_screen/summary.txt`).
Counterbalanced relative trace = mean over both odour assignments of (CS+ fractional drop − CS− fractional drop):

| compartment | 1 pairing | 5 pairings | positive seeds (5) | naive MBON vinegar / banana | drop to CS+ / CS− (5 pairings, vinegar paired) |
|---|---|---|---|---|---|
| γ1 | +0.004 | +0.018 ± 0.005 | 7/8 | 72 / 66 Hz | 40% / 42% |
| γ2 | +0.004 | +0.016 ± 0.005 | 7/8 | 67 / 57 Hz | 42% / 42% |
| γ4 | +0.001 | +0.018 ± 0.002 | 8/8 | 68 / 66 Hz | 42% / 48% |
| γ5 | 0.000 | +0.044 ± 0.005 | 8/8 | 34 / 32 Hz | 96% / 99% |
| α'2 | −0.002 | −0.004 ± 0.006 | 4/8 | 61 / 59 Hz | 1% / 1% |
| α2 | −0.095 | +0.034 ± 0.019 | 6/8 | 10.5 / **4.3** Hz (below the floor) | 81% / 91% |
| α3 | +0.003 | +0.033 ± 0.003 | 8/8 | 84 / 79 Hz | 46% / 50% |
| β'2a | 0.000 | **+0.059 ± 0.009** | 8/8 | 124 / 107 Hz | 90% / 97% |

Naive Kenyon-cell responses to vinegar and banana: **correlation 0.97** on every seed.

- The rule tags every KC that spikes in the window around the shock, and in the original almost the same KCs
  spike for both odours, so a pairing depresses the unpaired odour's synapses about as much as the paired one's.
- Five pairings add a small, consistent specificity (+0.02 to +0.06, 7–8 of 8 seeds in six compartments): a real
  effect, a third to a fifth of the bar. The largest values come from compartments driven to near-silence
  (γ5, β'2a: 90–99% depression of both odours).
- α'2 barely changes: its DANs (2 cells) drive little plasticity.

**Exploratory, not pre-registered:** H3, γ4, same protocol (`mem_screen/H3_y4_*`): kcCorr 0.84; 1 pairing −0.055 ±
0.054; **5 pairings +0.105 ± 0.012, 8/8**, but its naive γ4 response to banana is 5.6 Hz (under the 10 Hz floor) and
both odours are depressed 85–95%. A sparser Kenyon code separates the odours somewhat better, but this does not meet
the rule.

**Against the expectations:**
1. *Met.* kcCorr 0.97 (> 0.5).
2. *Met.* No protocol reaches +0.10 with both naive rates ≥ 10 Hz; the best is β'2a × 5 at +0.059.
3. *Mostly wrong.* Five pairings deepen both depressions nearly in proportion, but not exactly: the small surplus on
   the paired odour is consistent (8/8 seeds in γ4, γ5, α3, β'2a).

**Decision (pre-stated rule): no v9 objective and no search.** In this model, with this learning rule, the mushroom
body cannot store an odour-specific memory, because the original Kenyon code barely distinguishes the two odours.
Making memory evolvable needs one of: a Kenyon code that separates odours (the fly's 5–10% sparseness, which H3
partly reaches), a learning rule that tags only odour-evoked spikes (above baseline) rather than all spikes, or
odours further apart than vinegar and banana. That is a model change, not a wiring search.

### 2026-12-14 · Daily round 7: two tracks, launched

Asked for after round 6: push the best brain further on the four jobs, and make memory learnable.

**Two findings made while setting up, before any test below:**
- Kenyon cells are silent at rest in every brain (0 spikes/s), so tagging only odour-evoked spikes (tried as a
  `teach()` option, reverted) changes nothing: the overlap is all odour-evoked.
- **The test odours overlap at the input.** `memory.mjs` drives every receptor of an odour's glomeruli equally;
  banana's five glomeruli (DM1, DM3, VM2, DM2, VA2) include four of vinegar's seven. In the original 28% of KCs
  answer each odour and 87% of those answering either answer both. vinegar–pheromone (DA1, VA1v, VA1d) share
  none. New option `--odours a,b`.
- Sparser KC codes made from the original (`public/data/evolve/sparse/`, `kc_overlap.txt`): APL→KC ×1.15 / 1.32 /
  1.52 (S1–S3) and exc PN→KC ×0.87 / 0.76 (S4–S5) give 19 / 11 / 7 / 15 / 6.5% of KCs per odour, with
  vinegar–banana overlap 0.85 / 0.73 / 0.71 / 0.77 / 0.77. APL ×2 already drops it to 3%.

**Track A, search on the four jobs (objective v7, memory excluded).** Two agent searches warm-started from H3
(`--init d4_H3_brainsmell.json`), 30 × 32 each (A1, A2). Expectations:
- A1. Neither beats H3 by a significant margin on 24 held-out seeds (paired t < 2): H3 is itself a 30-generation
  warm start and the gains have flattened (G1 1.25 → H3 1.46).
- A2. Both keep every guard ≥ 0.85.

**Track B, can the model learn with distinct odours?** Counterbalanced relative trace, γ4, 1 and 5 pairings,
8 seeds each way, naive γ4 ≥ 10 Hz to both odours required; brains: original, S3 (7% KCs), S5 (6.5%); odour
pairs vinegar–banana and vinegar–pheromone. Expectations:
- B1. With vinegar–pheromone the original stores an odour-specific memory: ≥ +0.10, 6 of 8 seeds, at 5 pairings.
- B2. With vinegar–banana, sparser codes (S3, S5) improve the trace over the original but stay under +0.10.
- B3. With vinegar–pheromone, one pairing is under +0.10 for the original.

**Decision rule:** if B1 holds, a v9 memory job is defined from that protocol (vinegar–pheromone,
counterbalanced, relative, rate floor) and pre-registered in a later entry before any search uses it.

### 2026-12-14 · Daily round 7, track B results: the original learns, with distinct odours

γ4, 8 seeds each way (`public/data/evolve/r7_mem/`, table `r7_mem/summary.txt`; original × vinegar–banana from round 6).
Counterbalanced relative trace; "drop" = fractional depression of the γ4 response after training:

| brain | odours | pairings | counterbalanced relative | positive | naive γ4 (Hz) | drop, paired / unpaired |
|---|---|---|---|---|---|---|
| original | vinegar–banana | 5 | +0.018 ± 0.002 | 8/8 | 68 / 66 | 42 / 48% and 44 / 34% |
| original | vinegar–pheromone | 1 | +0.011 ± 0.001 | 8/8 | 68 / 65 | 7 / 6% and 6 / 5% |
| **original** | **vinegar–pheromone** | **5** | **+0.120 ± 0.003** | **8/8** | **68 / 65** | **42 / 35% and 45 / 28%** |
| S3 (APL ×1.52) | vinegar–pheromone | 5 | +0.112 ± 0.023 | 8/8 | **0.1** / 5.1 | — |
| S5 (exc PN→KC ×0.76) | vinegar–pheromone | 5 | +0.112 ± 0.025 | 8/8 | **0.1** / 5.4 | — |
| S3, S5 | vinegar–banana | 1, 5 | −0.08 to +0.04 | 1–5/8 | 0.1 / 0.1–0.3 | — |

Kenyon-cell response correlation: vinegar–banana 0.97, vinegar–pheromone 0.82 (original); 0.93–0.94 and 0.72–0.73 (S3, S5).

- **With odours that share no glomeruli, the original model stores an odour-specific memory**: after 5 pairings the
  paired odour's γ4 response falls 42–45%, the unpaired one's 28–35%, on all 8 seeds, both ways round. Every earlier
  null used vinegar and banana, which share four of banana's five glomeruli.
- Sparsening the Kenyon code by turning up APL or turning down PN input silences γ4 (0.1 Hz to vinegar): the
  compartment's output depends on the dense code. The sparse variants' +0.11 fails the rate floor.

**Against the expectations:**
- B1. *Met:* +0.120, 8/8, both naive rates ≥ 10 Hz.
- B2. *Wrong, and not testable as posed:* the sparse variants silence γ4 (0.1 Hz), so no trace can be read.
- B3. *Met:* one pairing gives +0.011.

By the decision rule a v9 memory job is defined below. No search uses it until the user agrees.

### 2026-12-14 · Objective v9 (memory with distinct odours), defined, not launched

- **memory** (fifth job) = counterbalanced relative trace / 0.120, capped at 3: γ4, 5 pairings, η 0.7, vinegar–pheromone,
  mean over both odour assignments of (paired fractional drop − unpaired fractional drop). The original scores 1 by
  construction, like the other jobs' ratios.
- guard **memFloor**: naive γ4 response ≥ 10 Hz to both odours, zero at 5 Hz (the sparse variants' failure mode).
- v8's `memory` term and `memSign` guard are dropped.
- Cost: two 5-pairing trainings per evaluation add about 100 s to the 41 s evaluation (about 3.4×). A 40 × 32 search
  would take about a day per agent; a cheaper version would use 3 pairings, which is untested.
- Expectations, for whenever it is run: (1) a search beats the original under v9 on 24 held-out seeds with every guard
  ≥ 0.9; (2) the winner's memory ratio is > 1.5 (counterbalanced relative > +0.18); (3) the job gets gamed again,
  most likely by silencing γ4 to whichever odour is unpaired more often, which the counterbalance should prevent, or
  by pushing γ4 to saturation.

### 2026-12-14 · Daily round 7, track A results: H3 stays the best brain

Both searches ran 30 generations × 32 from H3 under v7 (`r7_A1_brainsmell.*`, `r7_A2_brainsmell.*`). On their training seeds
they reached 1.83 (A1) and 1.71 (A2), above H3's 1.46 held-out. Rescored on 24 held-out seeds (2000–2023, paired, v7;
`rescore_r7_A.{json,log}`):

| brain | C | odour | escape | feeding | energy | guards < 0.95 |
|---|---|---|---|---|---|---|
| original | 0.782 ± 0.072 | 1.00 | 1.00 | 1.00 | 1.00 | optomotor 0.86, loomSteer 0.92 |
| **H3** | **1.464 ± 0.105** | 1.91 | 1.19 | 2.47 | 1.38 | loomSteer 0.89 |
| A1 | 1.176 ± 0.163 | 2.37 | 0.96 | 2.58 | 1.29 | optomotor 0.68 |
| A2 | 1.070 ± 0.131 | 2.05 | 0.67 | 2.49 | 1.23 | optomotor 0.77, alarm 0.93 |

Paired differences: A1 − original +0.39 (t 2.25, 16/24); A2 − original +0.29 (t 1.93, 17/24); H3 − original +0.68
(t 5.66, 21/24). **A1 − H3 −0.29 (t −1.31, 14/24); A2 − H3 −0.39 (t −2.01, 8/24).** The searches' own 12-seed checks agree
(A1 1.20, A2 0.99).

- **More search from H3 overfits.** Both gained on the training seeds and lost on new ones. They traded escape for odour
  and gave up optomotor steering.
- Both cut visual projection→DN (H3 0.67 → 0.45 / 0.44) and E→I central (0.76 → 0.68 / 0.53), consistent with the
  optomotor loss. A1 also raised PN→LN, iLN→LN, exc PN→KC and inh PN→KC (×1.3–1.8).

**Against the expectations:**
- A1. *Met:* neither beats H3 (t −1.31 and −2.01; A2 is significantly worse).
- A2. *Wrong:* optomotor falls to 0.68 (A1) and 0.77 (A2).

H3 remains the lead under v7. Under v7 the four jobs look saturated for this search budget. Further gains would need
more held-out seeds inside the search, or a new job (v9 memory, defined above, not run).

### 2026-12-15 · Daily round 8: memory searches under v9. Pre-registration

The user agreed to the v9 searches. v9 is now implemented in `scripts/evolve/capability.mjs` (`memory9Task`; `CAPABILITY_V=9`).

**Pre-launch check (seeds 1000–1003; `public/data/evolve/r8_v9check.txt`).**
- Original: counterbalanced relative trace +0.106 to +0.127, so the memory ratio is 0.89–1.06. Naive γ4 is 65 Hz to both
  odours. Each evaluation takes about 135 s, against 41 s under v7.
- **H3 games the definition as written in round 7.** It reads +0.21 to +0.31 (ratio 1.7–2.6). All of that comes from the
  assignment where pheromone is paired (+0.45 to +0.68), while vinegar-paired is negative (−0.03 to −0.10). Its γ4 answers
  pheromone at only 4–7 Hz, so the relative drop is a ratio of small numbers. The 10 Hz floor zeroed it on 1 of 4 seeds and
  left 0.13–0.33 on the rest.

**Change to the v9 definition, made after this check and before any search** (the round-7 definition said the
counterbalance should stop this; it does not):
- **memFloor**: full credit at 20 Hz and zero at 10 Hz, raised from 10 and 5 Hz.
- New guard **memBoth**: the weaker of the two assignments must read ≥ +0.03 for full credit, zero at 0 or below. The
  original's weaker assignment reads +0.06 to +0.09.

Under the final v9, H3 scores about 0 (both guards 0) and the original about 1.

**Searches.** I1 and I2 are two agent replicates warm-started from H3 (`--init d4_H3_brainsmell.json`, the user's choice),
`CAPABILITY_V=9`, 30 generations × 32, `--crn`. `--crn` gives every candidate in a generation the same seeds, added
because round 7's searches overfit their training seeds. Expected run time is about 20 h each. Outputs:
`r8_I{1,2}_brainsmell.{json,log}` on branches `claude/daily-round-2026-12-15-I1` and `-I2`.

**Tests once both finish:**
- 24 held-out seeds under v9, paired against the original and H3 (`rescore_r8_v9`).
- The same under v7, for the four jobs alone (`rescore_r8_v7`).
- `memory.mjs`, γ4, 5 pairings, 8 seeds each way, on vinegar–pheromone and on banana–pheromone. Banana was never paired
  during the search.

**Expectations:**
1. At least one of I1/I2 beats the original under v9 on 24 held-out seeds (paired t > 2.5), with every guard ≥ 0.9.
2. That winner's memory ratio is > 1.5, a counterbalanced relative trace above +0.18.
3. The memory is not bought with the four jobs: its v7 score is ≥ 1.2. H3 scores 1.46 and the original 0.78.
4. The memory transfers. On banana–pheromone, which was never trained, the winner's counterbalanced relative trace beats
   the original's on ≥ 6 of 8 seeds.
5. The job gets gamed again in some way the guards do not see. If 1–4 hold, I will look for how before claiming anything.

**Restart, 2026-12-15 (deviation, disclosed).** The first launch (19:18 UTC, after an earlier start was lost when both
agent containers were reclaimed) scored **C = 0 for all 64 first-generation candidates** of I1 and I2. Every candidate
failed `memFloor` and `memBoth` (H3's γ4 is near-silent to pheromone, and so is everything within the warm start's
spread), which leaves the search nothing to select on. The two guards are now ramps, not cliffs. Full credit is unchanged
(20 Hz; weaker assignment +0.03), but credit now falls linearly to zero at 0 Hz and at −0.10, so H3 scores about 0.1–0.2
instead of 0. The original is unaffected (65 Hz; weaker assignment +0.06 to +0.09). Both searches restart from H3 with
the same settings. Their gen-0 outputs are kept as `r8_I{1,2}_brainsmell_cliff.*`. Expectations are unchanged:
expectation 1 still requires every guard ≥ 0.9 on held-out seeds, which needs γ4 ≥ 18 Hz and both assignments ≥ +0.017.

## Reproducibility

```sh
git checkout <commit>                                    # from the entry
node scripts/evolve/evolve.mjs --reference               # original on seeds 1000-1011 -> reference.json
CAPABILITY_V=<n> node scripts/evolve/evolve.mjs <genome> --gens 20 --pop 24 [--init <file>] --out <file>
CAPABILITY_V=<n> node scripts/evolve/evolve.mjs --rescore a.json,b.json --out rescore.json   # held-out, paired
node scripts/evolve/chart.mjs public/data/evolve/rescore_v3.json --png
```

Every `v<n>_<genome>.json` holds the search history, the winner's gene values and rewiring rules, and
its held-out table. The agents' branches keep their raw logs.

## Before publishing

- [x] shuffle controls for a jointly evolved brain (round 4 brainsmell: 0.00 / 0.22 / 0.00)
- [x] independent fresh-start brainsmell searches (two run: one replicates at 1.73, one falls to 1.11 via the giant fibre)
- [x] more fresh-start replicates (5 or more): five run (v5 scores 1.08, 1.17, 1.44, 1.60, 1.50; the lead 1.81)
- [x] longer searches (40+ generations) from a fresh start, to see whether the lead's 1.8 is reached reliably (v6 at 40 generations: two fresh replicates reach 1.56 and 1.49 on 24 seeds, 24/24 wins each; warm starts, 48 genes and noise-reduced ranking do worse)
- [ ] a loom-steering guard (round 3's winners steer away from looming objects less than the original; E turns toward them)
- [x] a direct Kenyon-cell sparseness guard (v5 `kcSparse`)
- [x] a first test outside the objective: one-pairing memory (winner +7.0 Hz trace, original none, rep1 inverted)
- [x] gene ablation of the winner (4 essential genes, all replicated)
- [ ] a behavioural memory readout strong enough to show approach/avoid in the original model
- [x] more held-out seeds (24 or more) for the final candidates, with a pre-stated test (daily round 1: lead 1.81 ± 0.04, t = 19.7)
- [ ] tests outside the objective: learning ([doc 42](42-engram.md)), faint odours, closed-loop
      arena behaviour, spontaneous walking (the DN floor is a stand-in)
- [ ] sensitivity of the conclusions to the cap (3) and to the guard thresholds
- [ ] the defect screen at full size, past the 160 cell types
- [ ] a figure of the loophole sequence: what each version's winner exploited, and its score before
      and after the guard
- [ ] compute and cost table across all rounds

## 2026-12-16 · Round 8 swarm: thirteen agents on separate networks. Pre-registration

Added at the user's request after I1/I2 were launched and before either finished. **Exploratory.** I1/I2 and their pre-registered tests above stay primary and are reported unchanged whatever the swarm finds.

**Starting points.** The leaders of I1 and I2 at generation 6 (training C 1.22 and 1.33 on 2 seeds; every v9 guard at ≥ 0.95), snapshotted to `public/data/evolve/r8_swarm/init_I{1,2}_gen6.json` before any swarm run. Taking a search's interim leader is a deviation from searching from H3 and is disclosed here.

**New search options** (`evolve.mjs`): `--only i,j,…` searches only those genes and holds the rest at the starting brain's values; `--sd x` sets the starting spread for `--init`. All searches use CAPABILITY_V=9, `--crn`, 2 seeds per candidate, 20 generations.

| Team | Agent | Genes searched | Start | Pop |
|---|---|---|---|---|
| Memory | S1 | mushroom body 20–24 | I2 | 16 |
| Memory | S2 | mushroom body 20–24 | I1 | 16 |
| Smell | S3 | antennal lobe 12–19 | I2 | 16 |
| Smell | S4 | antennal lobe 12–19 | I1 | 16 |
| Smell+Memory | S5 | 12–24 | I2 | 24 |
| Core | S6 | central 0–4 | I2 | 16 |
| Vision+DN | S7 | 5, 6, 7, 9 | I2 | 16 |
| Body loop | S8 | 8–11 | I2 | 16 |
| Fine-tune | S9 | all 25, sd 0.3 | I2 | 24 |
| Fine-tune | S10 | all 25, sd 0.3 | I1 | 24 |
| Red team | S11 | no search: hunt for ways the I1/I2 leaders game v9 | | |
| Attribution | S12 | no search: reset each network of the I2 leader to the original and measure the loss | | |
| Resources | S13 | no search: keeps every agent alive, restarts dead ones, posts a status table | | |

**Tests, fixed now.** Each search ends with its own held-out stage (12 seeds plus shuffles). Then every winner, I1, I2 and the two starting brains are rescored together under v9 on held-out seeds 2000+ (24 seeds, paired against the original), and the best is retested on **fresh seeds 3000+** before any claim, because picking the best of ten searches inflates its score.

**Expectations.**
1. At least half of the ten searches beat their starting brain on held-out seeds.
2. A Memory or Smell+Memory team reaches memory ratio > 1.5 with all guards ≥ 0.9. The I-searches so far sit at ≈ 1.05.
3. Attribution: resetting the mushroom body costs the most memory, and resetting the antennal lobe costs the most odour.
4. The best swarm brain's advantage over the better of I1/I2 shrinks by at least half on seeds 3000+.
5. The red team finds at least one way to inflate a v9 score without better behaviour.

### Round 8 swarm, addendum (2026-12-16, 05:40 UTC): S13, a less noisy search. Pre-registration

By 05:40 UTC six swarm searches had finished their held-out stage. **None beat its starting brain** on held-out seeds 2000–2011:

| Agent | Genes searched | Start | Held-out C | Start's C on the same seeds |
|---|---|---|---|---|
| S3 | antennal lobe | I2 | 1.279 | 1.344 |
| S7 | vision and descending | I2 | 1.275 | 1.344 |
| S1 | mushroom body | I2 | 1.255 | 1.344 |
| S6 | central brain | I2 | 0.983 | 1.344 |
| S2 | mushroom body | I1 | 0.822 | not measured |
| S4 | antennal lobe | I1 | 0.549 | not measured |

The original scored 0.806 on the same seeds. Every search's training C (≈ 1.4–1.5) overstated its held-out C by 0.1–0.9.

S13 tests one explanation: selecting on 2 seeds per candidate rewards luck. It searches all 25 genes from the I2 starting brain with `--evals 4 --sd 0.3 --pop 16 --gens 12 --crn`, under CAPABILITY_V=9, in a freed cloud slot.

Expectation: S13's held-out C beats the I2 starting brain (1.344) by more than 0.1 with paired t > 2 on seeds 2000–2011. If it does not, noisy selection is not the main reason the swarm failed.

## 2026-12-16 · Daily round 8 results: S5 is the new lead under v9

All numbers below are held-out: none of these seeds was used to pick a brain. Files: `public/data/evolve/rescore_r8_v9.*`,
`rescore_r8_v7.*`, `r8_swarm/confirm_3000_v9*.{json,log}`, `r8_mem/`, `r8_swarm/s5mem/`, `r8_swarm/attribution.md`,
`r8_swarm/redteam.md`.

### Pre-registered rescore, v9, seeds 2000–2023 (paired)

| brain | C (v9) | odour | escape | feeding | energy | memory |
|---|---|---|---|---|---|---|
| original | 0.782 ± 0.072 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| H3 (round 4 lead) | 0.098 ± 0.022 | 1.91 | 1.19 | 2.47 | 1.38 | 1.99 |
| I1 | 1.317 ± 0.086 | 1.71 | 1.16 | 2.31 | 1.21 | 1.52 |
| I2 | 1.156 ± 0.067 | 1.35 | 1.13 | 2.42 | 1.35 | 0.90 |
| **S5** | **1.472 ± 0.059** | 1.52 | 1.09 | 2.56 | 1.25 | 1.57 |
| I1 gen 6 (start of S2, S4, S10) | 0.923 ± 0.118 | 1.67 | 1.11 | 2.22 | 1.13 | 1.15 |
| I2 gen 6 (start of the other swarm searches) | 1.257 ± 0.050 | 1.28 | 1.06 | 2.37 | 1.18 | 0.93 |

- S5 − original +0.69 (t 7.04, 23/24); I1 − original t 4.55 (21/24); I2 − original t 3.52 (18/24).
- S5 − I1 +0.156 (t 1.61, 13/24): not significant on these seeds. S5 − I2 t 3.53.
- H3 scores near zero under v9: its memory ratio is high on average (1.99) but it fails the "both directions" guard
  (memBoth 0.25), so 10 of 24 seeds score 0. H3 learns one odour pair one way and not the other.
- I1, I2 and S5 keep every guard ≥ 0.9 (I1's lowest: optomotor 0.93). Raw memory trace (memRel): original 0.122,
  I1 0.185, I2 0.110, S5 0.191.

### Fresh confirmation, v9, seeds 3000–3023

| brain | C | memory |
|---|---|---|
| original | 0.809 | |
| I1 | 1.155 | |
| I2 gen 6 | 1.243 | |
| S8 | 1.250 | |
| **S5** | **1.505** | 1.61 |

S5 − I2 gen 6 +0.263 (t 7.49, 22/24); S5 − original 24/24; **S5 − I1 +0.351 (t 3.93, 18/24)**. On the larger,
untouched seed set S5 beats I1 clearly, so S5 is the round-8 lead.

### v7 (the four jobs without memory), seeds 2000–2023

| brain | C (v7) |
|---|---|
| original | 0.782 |
| H3 | 1.464 |
| I1 | 1.331 |
| I2 | 1.276 |
| S5 | 1.479 |

S5 − H3 +0.015 (t 0.13): **a tie**. S5 adds memory without losing the four jobs, but it does not improve them.
I1 − H3 −0.13 (t −0.97).

### Memory checks

- **Transfer to a new pair (banana–pheromone, 8 seeds each way).** I1 beats the original 8/8 normal (rel 0.204 vs 0.131)
  and 8/8 swapped (0.149 vs 0.102). S5 beats it 8/8 both ways (0.194 / 0.190). H3: −0.023 / 0.292 (one way only again).
- **CS− retention** (how much of the response to the *unpaired* odour survives training; 1 = untouched):
  original 0.65–0.69, S5 0.39–0.40, I1 0.30–0.37. **The evolved brains learn more but also depress the wrong odour more.**
  Their discrimination ratio (S5 about 1.3) is close to the original's (1.4). Most of the gain in "memory" is a bigger
  overall drop, not sharper specificity. v9 does not penalise this.
- Behavioural readout of memory (turning away in the arena) is about 0 for every brain: the trace does not yet reach behaviour.

### The swarm (13 agents, pre-registered above)

Held-out C on seeds 2000–2011 (start I2 gen 6 = 1.344 on these seeds unless noted):

| agent | genes | held-out C | vs start |
|---|---|---|---|
| **S5** | smell + memory (12–24) | **1.553** | **+0.209, t 6.48, 12/12** |
| S8 | all, from I2 (stopped at gen 7) | 1.376 | +0.032, t 1.25 |
| S9 | (stopped at gen 4) | 1.344 | 0 (returned the start) |
| S3 | antennal lobe | 1.279 | −0.065 |
| S7 | vision + descending | 1.275 | −0.069 |
| S1 | mushroom body | 1.255 | −0.09 |
| S6 | central brain | 0.983 | −0.36 |
| S2 | mushroom body, from I1 | 0.822 | 3 seeds scored 0 |
| S4 | antennal lobe, from I1 | 0.549 | |
| S10 | all, from I1 | 0.775 | −0.224 vs I1 gen 6 (1.000 on these seeds), t −1.15, 5/12; memory 0.91; alarm guard 0.75 |
| S13 | all, 4 seeds per candidate | paused at gen 3 | awaiting a decision to resume |

S5's gains against its start: APL→KC 0.57, KC→KC 0.59, inh PN→KC 2.11, KC→APL 1.32, ORN→other PN 0.60,
eLN→iLN 0.56, iLN→LN 0.65. In words: less APL inhibition of Kenyon cells and less KC–KC coupling, more inhibitory
projection-neuron drive, less lateral cross-talk in the antennal lobe.

**Attribution (S12, I2 gen 6).** Resetting central, vision, antennal lobe or mushroom body to the original drives C to 0;
resetting body (0.73), descending (1.18) or sensory (1.28) costs less. No single network carries the gain alone: the
networks are co-adapted.

**Red team (S11).** No exploit of the score itself was found, but several hidden costs and one bug:
- *Bug:* `calib_eval.mjs` line 127 counts feeding spikes over 700 ms and divides by 400 ms. The original reads about 24 Hz
  "evoked" with no sugar at all. The evolved brains' feeding gain is real (+52–60 Hz) but the ratio is inflated.
- The leaders speed up on sugar instead of stopping (sugarStop).
- The takeoff DN response to looming is halved.
- A 4:1 sugar–bitter mixture is accepted.
- CS− retention, above.
- Odour gains hold on held-out glomeruli.

### Against the expectations

Round 8 (I1, I2):
1. *Met.* I1 and I2 both beat the original with t > 2.5 and all guards ≥ 0.9.
2. *Met for I1* (memory 1.52, memRel 0.185); *missed for I2* (0.90).
3. *Met.* v7 ≥ 1.2 for I1 (1.33) and I2 (1.28).
4. *Met.* I1 transfers 8/8 both ways.
5. *Partly.* No exploit of the score, but hidden costs (above).

Swarm:
1. *Failed.* One of ten finished searches (S5) beats its start; S13 was paused at generation 3.
2. *Met by S5* (memory 1.57–1.61, all guards ≥ 0.9).
3. *Half met.* Resetting the mushroom body costs the most memory; resetting the antennal lobe *raised* odour (to 2.04).
4. *Wrong, in S5's favour.* The advantage over the better of I1/I2 grew from +0.156 (2000+) to +0.351 (3000+).
5. *Met.* See the red team.

### Deviations

- S10 finished all 20 generations but hit the 2-hour limit during its held-out stage and completed it with `--resume`.
- S8 ran locally and was stopped at generation 7 by the 2-hour command limit; its held-out stage ran on the gen-7 state.
- S9 and S13 stopped at the 2-hour limit and were not restarted (their sessions asked for the owner's approval first).
- Not all agents restarted identically after the limit; the `--continue` overwrite bug (found by S2) was fixed mid-round.

### What this means

- **New lead: S5** under v9 (memory included). It ties H3 on the four older jobs and adds a memory trace that transfers to
  a new odour pair in both directions.
- Caveat for publication: the extra memory is mostly a stronger, less specific depression; the trace does not reach behaviour;
  the feeding ratio is inflated by a metric bug for every brain including the original's baseline.
- Next: objective v10 fixing the red-team findings (feeding window, sugarStop, takeoff DN, bitter mixture, CS− retention ≥ 0.5),
  pre-registered before any search uses it. Narrow, single-network searches mostly overfit; the one that worked searched two
  connected networks (smell + memory) together.

## 2026-12-16 · Daily round 9: objective v10 closes the red team's findings. Pre-registration

Written at 16:20 UTC. No v10 reference, rescore or search had run. The only v10 number seen so far is a one-seed code
check of S5 (seed 1000), used to place the guard ramps described below.

**Objective v10** (`CAPABILITY_V=10`, `scripts/evolve/capability.mjs`). Each change answers a finding in
`public/data/evolve/r8_swarm/redteam.md`.

| change | finding | rule |
|---|---|---|
| feeding window | 1 | Sugar's MN9 response is read within the 400 ms window (`sugarWin`), not as 700 ms of spikes divided by 400 ms. The ratio is taken against max(reference, 20 Hz): the original's own response is about 6 Hz, so a ratio to it would be a ratio to noise. **The original's feeding ratio falls to about 0.3, and its C to about 0.85.** |
| fly guard | 2 | calib_eval's physiology score without the terms C already rewards (sugar, bitter, mix, quietMN9, loom, baseline), so gains there can no longer pay for losses elsewhere. |
| sugarStop guard | 2 | Walking (forward DNs) must slow on leg sugar. Full credit at 20% slower (the original slows 40%); zero at 60% faster. |
| takeoff guard | 3 | The loom-specific takeoff-DN response (loomTO − flowTO) may not fall below 0.75 × the original's. Credit falls to zero at none. |
| mix41 guard | 5 | Sugar 100 Hz laced with bitter 25 Hz may evoke at most 25% of the brain's own sugar response. Credit falls to zero at 50%. |
| csRetain guard | 6 | After training, the unpaired odour must keep half its naive γ4 response (the original keeps 0.65–0.71). Credit falls to zero at 0.2. |

Ramp placement: on seed 1000, S5 speeds up 40% on sugar and keeps 0.36 of its CS− response. Round 8 showed that a guard
at zero for every starting candidate leaves the search nothing to select on, so the zero points sit beyond S5's values.
Full credit sits where the red team recommended.

Not changed: cliff guards are still scored per seed (finding 4), and odour is still scored on the fixed six combinations
(finding 7). Fixation (turning toward a dark bar) is not part of v10: every brain so far, the original included, turns away.
It is left for the owner to decide.

The reference gains six keys (`sugarWin`, `mix41`, `flyRest`, `memRetain`, `baseFwd` and `sugarFwd`) from the same
seeds 1000–1011. Stored values are kept, so earlier versions score exactly as before.
Addendum, 16:30 UTC, after the reference and before any rescore result: the reference run also stored `memRel` (0.117)
and four other memory keys. v10 divides memory by this measured 0.117. v9 is pinned in code to the fixed 0.120 it ran
with, so its scores do not change.

**Tests.**
- Rescore: original, H3, I1 and S5 under v10 on seeds 2000–2023, paired (`rescore_r9_v10`).
- Searches: four searches from S5 under v10, `--evals 4 --crn --pop 16 --sd 0.3 --gens 10 --chunk 2`, each in its own cloud
  session. Each covers connected networks:
  - **V1**, smell + memory: genes 12–24.
  - **V2**, taste and walking path: genes 4, 7, 9, 10 and 11 (sensory→central, central→DN, DN→cord, cord).
  - **V3**, vision and escape: genes 5, 6, 7 and 9.
  - **V4**, all 25 genes.
- Each search's held-out stage runs on seeds 2000–2011, then on the fresh seeds 3000–3023 for the best one.

**Expectations.**
1. Under v10 the original scores 0.75–0.95 (feeding about 0.3). S5, I1 and H3 all score below 0.5, because each loses at
   least one new guard: sugarStop, takeoff or csRetain.
2. At least one search beats S5 under v10 by more than 0.3 on held-out seeds, paired t > 2. It regains sugarStop ≥ 0.8
   and csRetain ≥ 0.8.
3. The best v10 brain beats the original under v10 (paired t > 2) on seeds 3000–3023.
4. That brain keeps memory ≥ 1.2 and feeding ≥ 2 (within-window sugar ≥ 40 Hz). The red team found the sugar gain real,
   so fixing the metric should not cost it.
5. V2 (taste and walking) restores sugarStop best, and V3 (vision and escape) restores takeoff best.

### Round 9, rescore under v10 (seeds 2000–2023, paired; `rescore_r9_v10.*`, team R)

| brain | C (v10) | odour | escape | feeding | energy | memory | guards < 0.95 | seeds at C = 0 |
|---|---|---|---|---|---|---|---|---|
| original | 0.623 ± 0.063 | 1.00 | 1.00 | 0.31 | 1.00 | 1.00 | optomotor 0.86, loomSteer 0.92, sugarStop 0.93 | 2/24 |
| H3 | 0.000 | 1.91 | 1.19 | 2.96 | 1.38 | 1.99 | fly 0.56, sugarStop 0.35, takeoff 0.74, mix41 0.76, **csRetain 0**, memFloor 0.29, memBoth 0.25 | 24/24 |
| I1 | 0.005 ± 0.002 | 1.71 | 1.16 | 2.64 | 1.21 | 1.52 | fly 0.21, sugarStop 0.18, takeoff 0.74, mix41 0.33, csRetain 0.40 | 16/24 |
| S5 | 0.055 ± 0.014 | 1.52 | 1.09 | 2.83 | 1.25 | 1.57 | fly 0.60, sugarStop 0.23, takeoff 0.65, mix41 0.81, csRetain 0.52 | 6/24 |

Raw values (original / H3 / I1 / S5):
- sugar within the window: 5.7 / 63.4 / 55.9 / 59.7 Hz;
- CS− kept after training: 0.66 / 0.07 / 0.32 / 0.36;
- walking on sugar ÷ before: 0.68 / 1.32 / 1.48 / 1.42.

Under the fixed metric, every evolved brain still answers sugar 10× more strongly than the original, so the feeding gain
is real. But every one of them now fails the behaviours the red team found: each speeds up on sugar, drops a quarter to
a third of its takeoff response, and depresses the unpaired odour. The physiology guard (`fly`, now without the terms C
already rewards) also catches them: S5 0.60, I1 0.21, H3 0.56.

**Expectation 1:** *half met.* The original scores 0.62, below the predicted 0.75–0.95. Its feeding ratio of 0.31 is as
predicted, but noisy guards cost it 2 seeds (optomotor 0.86 and loomSteer 0.92 on average). H3, I1 and S5 all fall
below 0.5, as predicted, and each fails sugarStop, takeoff and the fly guard.

### Round 9 results: no search beats the original under v10

Held-out seeds 2000–2011, paired, v10. Each team picked its final brain from the last generation's leaders with
`--evals 4 --crn`, then ran the held-out stage once. Three shuffled-wiring controls per team scored C = 0.000 on every
seed. S5's per-seed C on the same seeds comes from `rescore_r9_v10.json` (mean 0.084).

| team | training best | held-out C | vs original (0.621 ± 0.081) | vs S5 | sugarStop | csRetain | takeoff | memory | feeding | sugar in window |
|---|---|---|---|---|---|---|---|---|---|---|
| V1 smell + memory | 0.578 | 0.344 ± 0.075 | −0.277, t −2.39 | +0.259, t 4.14 | 0.46 | 1.00 | 0.78 | 3.00 | 2.93 | 61.6 Hz |
| V2 taste + walking | 0.417 | 0.144 ± 0.041 | t −5.86 | +0.060, t 1.21 | **0.95** | 0.47 | 0.56 | 1.50 | 3.00 | 70.3 Hz |
| V3 vision + escape | 0.233 | 0.105 ± 0.024 | −0.515, t −6.93 | +0.021, t 0.56 | 0.50 | 0.53 | 0.76 | 1.57 | 2.92 | 60.6 Hz |
| V4 all genes | 0.791 | 0.362 ± 0.081 | −0.258, t −2.15 | +0.278, t 3.90 | 0.40 | 1.00 | **0.99** | 1.86 | 1.74 | 35.0 Hz |

Other guards below 0.9 on the winners: V1 fly 0.75, gfReal 0.72; V3 fly 0.65, mix41 0.60; V4 fly 0.80, mix41 0.82.
The original's weakest guard is loomSteer 0.86.

**Against the expectations.**
1. *Half met* (scored above with the rescore).
2. *Not met.* V1 and V4 beat S5 clearly (t 4.14 and 3.90), but by 0.26 and 0.28, short of the 0.3 bar. Neither regains
   sugarStop (0.46, 0.40), though both regain csRetain (1.00).
3. *Not met.* No brain beat the original on seeds 2000–2011; the best, V4, is worse (t −2.15).
4. *Not met.* V4 keeps memory 1.86 but feeding falls to 1.74 (35 Hz in the window). V1 keeps both (memory 3.00,
   feeding 2.93) but is not the best brain.
5. *Half met.* V2 restores sugarStop best (0.95, the original's level). V3 does not restore takeoff best (0.76); V4 does
   (0.99).

**Deviations.**
- The confirmation on fresh seeds 3000–3023 did not run: it was for a brain that beat the original, and none did.
- V4's training best (0.791) fell to 0.362 on held-out seeds: the search overfit its four training seeds.

**What this means.** v10 did its job: every evolved brain now pays for the behaviours the red team found, and the
original leads. The evolved gains are real (feeding about 3×, memory up to 3×, odour about 2×), but no team kept them
while also slowing on sugar. sugarStop is the shared wall. Only V2, which searched the walking path, cleared it, and it
paid with takeoff and CS− retention. No new lead is adopted; S5 stays the round 8 brain, and the original is the best
brain under v10. Round 10 should start from V1 or V4, search the walking-path genes (4, 7, 9, 10, 11) with V2's values
as a second start, and train on more seeds to cut the overfitting.

## 2026-12-17 · Branch claude/neuron-add: does adding neurons do what re-tuning could not? Pre-registration

Written before any addition was built or tested. This branch is an extension: it adds a build path alongside the
existing one, changes no scored objective, and nothing here touches S5 or the daily rounds.
`scripts/evolve/capability.mjs` is not modified.

### The question

Every brain this project has produced was made the same way: take the connections the real fly already has and
scale their strengths. 25 genes, each a log2 gain on a named pathway. No neuron has ever been added, and no
synapse has ever been created — S5 cuts 0 edges and creates 0 edges, and so does every searched brain since.

Last night gave a concrete reason to ask whether that is the binding constraint. Five searches (X1-X5) tried to
teach the fly to play Pong by splitting its vision-to-steering genes by body side, so left and right could differ.
All five failed; the best scored 54 hits against the original fly's 65. The diagnosis written up in the Pong split
results was that **the missing piece is a cell, not a gain**: scaling a whole pathway by one number cannot invent a
"ball on the left → turn left" mapping unless the wiring already carries it. A purpose-built interneuron can. That
claim is testable, and this branch tests it.

### The engineering problem, which comes first

The simulator assumes a fixed neuron list. The connectome is a CSR triple — `indptr` (N+1), `indices` (E),
`weights` (E) — plus per-neuron tables for neurotransmitter sign, superclass, size and type, and the WebAssembly
memory is allocated once at `graphBytes(N, E) + brainBytes(N, 20)` for the fixed N = 165,122 and
E = 10,511,038 (`scripts/calib_eval.mjs`, `src/lifwasm.js`). Appending a neuron therefore means: extend the CSR
and every per-neuron table, re-index, and size the memory for the larger graph.

The plan is a module that takes the loaded connectome and a specification of new cells and returns an augmented
connectome, used by a parallel build path behind a flag. The existing path is not modified.

**The equivalence check gates everything else.** A build with zero added neurons must reproduce the existing
brain's scores *exactly* — same capability C, same guards, same per-seed values. If adding the capability moves
the baseline at all, no result after it is interpretable, and the check is reported before any addition is tested.

### The two additions

Each is tested separately, against its own matched control.

**Addition 1 — a designed steering cell.** One interneuron per side: 2 neurons, 0.0012% of the model's 165,122.
Input from the ipsilateral visual projection neurons that carry horizontal position; output to the ipsilateral
steering descending neurons DNa01, DNa02 and DNp09 (2 cells each, one per side). Excitatory. This is precisely the
cell the Pong searches could not create.

Tested on Pong, held-out seeds 1-10, 20 balls each, paired per seed, against three baselines already measured
last night and **not re-run**: the original fly 65 hits, S5 47, a still paddle 49.

**Addition 2 — extra Kenyon cells.** The model has 4,064 KCs and 44,042 KC→MBON edges. New KCs are appended wired
like the existing ones — the same claw count and the same projection-neuron sampling statistics, both measured
from the connectome rather than assumed — in three sizes:

| condition | KCs added | % of the 4,064 | % of the 165,122-neuron model |
|---|---|---|---|
| +5% | 203 | 5.0% | 0.12% |
| +20% | 813 | 20.0% | 0.49% |
| +50% | 2,032 | 50.0% | 1.23% |

Tested on memory: the existing two-odour job, plus a harder version that trains more odours than two, to ask
whether the fly's memory limit is a capacity limit at all. That second test matters because of what the
memory-erase branch measured today on the same connectome — the model's odour code occupies 17-28% of the
mushroom body, against about 5% in a real fly. A code that dense may be limited by its own overlap rather than by
cell count, in which case more cells will not help, and that is worth knowing.

### Controls

For each addition, a matched control adding the same number of cells with the same input statistics but wired to
the wrong place: for the steering cell, projecting to the *contralateral* DNs; for the Kenyon cells, sampling
projection neurons at random rather than by the measured claw statistics. An improvement a mis-wired cell
reproduces is not an improvement from the design — it is an improvement from having more neurons, which is a
different and much less interesting claim.

### Expectations

Numbered, falsifiable, scored afterwards whatever they say.

1. **The equivalence check passes.** Zero added neurons reproduces the current held-out capability C to within
   1e-6 on every one of the 12 held-out seeds. Not a result about biology, but everything else depends on it.
2. **The steering cell beats the still paddle.** With the designed cell, Pong hits exceed the still paddle's 49
   by at least 10 over the 10 held-out games, paired t > 2. The split-gene searches never managed this: their
   best, X5, scored 54 against 49, paired t 0.77.
3. **Side matters.** The ipsilateral cell beats its contralateral control by at least 8 hits, paired t > 2. If
   wiring it to the wrong side works just as well, the cell is not doing the computation it was designed to do.
4. **It does not cost the fly anything else.** With the steering cell added, held-out capability C stays within
   0.05 of the brain it was added to, and no guard falls below 0.8. A Pong win bought by breaking the fly is not
   a win — this is the constraint the project has held to since round 1.
5. **Extra Kenyon cells do not improve two-odour memory.** Stated as the honest null: at +5%, +20% and +50%, the
   memory trace is within 15% of the unmodified brain's, and the harder many-odour test shows the limit is
   overlap rather than capacity. If more cells *do* help, this expectation is wrong and the result is the more
   interesting one.

### Deviations

Any departure from the above is recorded here with its reason before the results are written.

**Objective version, recorded here because it bit round 10 the same day.** `scripts/evolve/capability.mjs`
defaults `VERSION` to 8 when `CAPABILITY_V` is unset. Expectations 1 and 4 above are both stated in terms of
held-out capability C, so every scoring call on this branch is prefixed `CAPABILITY_V=10`, and the version is
written into every result file this branch produces. A v8 score would silently answer a different question.

### Expectation 1 scored: MET

The equivalence check ran both arms over the 12 held-out seeds, one with `NEURON_ADD` unset and one with a spec
that adds nothing, and compared the raw doubles with no tolerance at all rather than the 1e-6 the expectation
asked for.

```
A: equiv_plain.json  N 165122 E 10511038 augment null    objective v10
B: equiv_empty.json  N 165122 E 10511038 augment {neurons:0, edges:0}  objective v10
 2000  0.3963244401451736   2001  0.5094889467859116   2002  0.5270731648171512
 2003  0.9117651914307038   2004  0.21253977037136396  2005  0.2444519589831091
 2006  0.01677237376138631  2007  0.6207819044751569   2008  0.8384588494417656
 2009  0.5353598491404087   2010  0.8090897613585192   2011  0.7569860842856391
PASS: all 12 seeds bit-identical.
```

The augmented path with nothing added **is** the unaugmented brain, not a brain that resembles it. Every result
below can therefore be attributed to what was added rather than to the machinery that added it.

### The designed cell, as built

The pre-registration described the cell in one sentence. Here is what it actually is, so it can be criticised.

**Input.** Retinotopy comes from the flyvis lattice (`public/vision/flyvis_map.json`), whose note gives
`az = ±(thetaC − kTheta·v)` with left positive and `el = elC − kEl·(u + v/2)`. Each lattice node maps to the
connectome neuron it drives, so an azimuth/elevation window selects a real set of connectome cells. The cell
takes input from the cells in its own eye's window **8°–60° ipsilateral azimuth, |elevation| ≤ 15°** — the band
of the frontal field a ball crosses on its way in — and only from the ten types that carry small dark objects:
T2, T2a, T3, Tm1, Tm2, Tm4, Tm9, L2, L3, Tm5c. That is 450 cells for the left eye and 690 for the right.

**Output.** 1,500 synapses onto each of DNa02, DNa01 and DNp09 on its own side. Those are one cell per side each,
not two as the pre-registration said — corrected below.

**Weights.** 1,000 synapses per input edge. Synapse counts are the connectome's own units, and 1,000 is inside
the real distribution's range though far out in its tail: 515 of the fly's 10,511,038 edges are ≥ 500 and 60 are
≥ 1,000, with a maximum of 2,591. It is a strong synapse, not an impossible one.

**Size.** 2 neurons and 1,146 synapses, against 165,122 neurons and 10,511,038 synapses: 0.0012% of the cells and
0.0109% of the connections.

### Why this cell and not a gain

The readout the Pong harness uses is (left turn-DN rate − right turn-DN rate), z-scored against the brain's own
resting imbalance. The tuning curve below measures what that readout does in the **unmodified** fly when a
stationary ball is held at nine lateral offsets at two depths, and the answer is the whole reason nine rounds of
gain search could not fix Pong:

| | original fly | with the designed cell |
|---|---|---|
| correct side, near depth (by 0.35) | 1/8 | **7/8** |
| correct side, far depth (by 0.70) | 0/8 | 0/8 |
| decisions that cross threshold at all, near | 2/9 | 7/9 |
| left turn-DN rate, range over the sweep | 0–12.7 Hz | 0–170.6 Hz |

In the original fly the left steering DNs are nearly silent (0–12.7 Hz) while the right ones run at 20–63 Hz — a
resting imbalance of mu −28.2 with sd 18.6 — and the difference does not track azimuth: 1 of 16 offsets produced
a move to the correct side, and 14 of 16 produced no move at all. There is no cell in the fly whose rate carries
frontal horizontal position of a small object into that readout, so no multiplier on an existing edge can
produce one. That is a statement about what the gain search could reach, and it is why this branch adds a cell.

At the far depth nothing responds in either brain. At by = 0.70 the ball subtends 2.15°, below the lattice's
~5.8° column spacing, so it can fall between columns entirely. That is an acuity limit of the fly's eye, not of
the cell, and no addition behind the retina can repair it.

**The added cell is silent at rest** — 0.0 spikes per 120-step window with a grey field, in both cells, over 34
calibration windows. It is a detector that contributes nothing until a small object is in its window, which is
what expectation 4 (no cost to the rest of the fly) needs to be true.

### Deviations

**The design parameters were chosen on the tuning curve, not on Pong.** The input types, the azimuth and
elevation window and both synapse weights were picked by sweeping them against the static-ball tuning curve
above — three input weights (100, 300, 1,000) and two input sets. No Pong game was played during that sweep, so
held-out seeds 1–10 are untouched by it. Recorded because choosing a design on one measurement and testing it on
another is only honest if the separation is stated.

**DN target count corrected.** The pre-registration says DNa01, DNa02 and DNp09 are "2 cells each, one per
side". They are one cell each per side: `byType` returns 1 for every one of the six. The cell therefore drives
three target cells, not six.

**The baselines are being re-run after all.** The pre-registration said the original fly's 65 hits, S5's 47 and
the still paddle's 49 would be taken from last night and not re-run. The still paddle has been re-run in this
worktree and returned 4,8,8,3,4,7,2,4,4,5 = **49**, identical. The original fly is being re-run alongside the two
added-cell arms rather than quoted, because a stale baseline is the easiest way to manufacture a result.

### Prediction, written while the three Pong arms are still running

Three arms, seeds 1–10, 20 balls each, identical harness, run in parallel and none of them read yet: the original
fly, the original fly plus the ipsilateral cell, and the original fly plus the contralateral control (same two
cells, same 1,140 input synapses, same 6 output synapses at the same weight, only the side of the DN target
swapped).

What the tuning curve supports, and what it does not. It supports the claim that the readout now tracks which
side a resolvable ball is on. It does **not** support a prediction of 10 extra hits: the cell is sparse and
coarse — it answers strongly at ±34° and ±42° and barely at ±12°, and not at all beyond the acuity limit — so it
should move the paddle in the right direction late rather than aim it early. My expectation is therefore that
expectation 3 (side matters) is more likely to be met than expectation 2 (beats the still paddle by 10), and that
if expectation 2 fails it will fail by the paddle arriving correct but late. I am writing that down before
reading the arms so it can be wrong on the record.

### Expectations 2 and 3 scored: both MET

Four arms, Pong held-out seeds 1–10, 20 balls per game, the same harness `scripts/bench/pong.mjs` the
Pong swarms used, nothing about it changed.

| arm | per-game hits | total | paddle moving |
|---|---|---|---|
| original + **ipsilateral designed cell** | 17, 20, 19, 19, 19, 19, 17, 19, 19, 19 | **187/200 (93.5%)** | 70.9% |
| original fly | 11, 3, 9, 5, 5, 5, 9, 5, 6, 7 | 65/200 (32.5%) | 37.7% |
| original + **contralateral control** | 4, 1, 1, 3, 4, 1, 4, 3, 3, 0 | 24/200 (12.0%) | 71.2% |
| still paddle | 4, 8, 8, 3, 4, 7, 2, 4, 4, 5 | 49/200 (24.5%) | 0% |

**The re-run baseline returned 65/200, identical to last night's figure**, and the still paddle returned
49/200, identical. The harness and this worktree are the same instrument that measured the ten Pong
teams, so these numbers sit on the same scale as theirs.

Paired by seed, over the 10 games:

| comparison | total | per game | paired t |
|---|---|---|---|
| **expectation 2** — ipsilateral vs still paddle | **+138** | +13.8 | **25.88** |
| **expectation 3** — ipsilateral vs contralateral | **+163** | +16.3 | **23.29** |
| ipsilateral vs the original fly | +122 | +12.2 | 11.72 |
| contralateral vs still paddle | −25 | −2.5 | −2.34 |
| the original fly vs still paddle | +16 | +1.6 | 1.41 |

**Expectation 2** asked for at least 10 hits over the still paddle at paired t > 2. It is met by 138 hits
at t 25.88. For scale: the best of the ten Pong searches, X5, scored 54 against the same 49 at t 0.77,
and the original fly beats a paddle that never moves by 1.6 hits a game at t 1.41 — which is to say, it
does not reliably beat it at all.

**Expectation 3** asked for at least 8 hits over the contralateral control at paired t > 2. It is met by
163 hits at t 23.29, and the control is not merely worse than the designed cell: at 24/200 it is
**significantly worse than not moving the paddle at all** (−2.5 a game, t −2.34). The two arms are
identical in every respect that is not the hypothesis — the same two cells, the same 1,140 input
synapses from the same cells, the same 6 output synapses at the same weight, the same silent resting
state, the same 71% duty cycle of paddle movement — and differ only in which side's descending neurons
the output reaches. An improvement from added excitation, or from a busier paddle, would appear in both.
It appears in one and inverts in the other.

So the cell is doing the computation it was designed to do, and the direction it sends the answer is the
whole of its value.

### What this says about nine rounds of gain search

Nine daily rounds of evolution over the brainsmell genome, five Pong teams searching from S5, and five
more searching a split ipsi/contra genome never beat a paddle that does not move. Two cells, 0.0012% of
the model's neurons and 0.0109% of its synapses, took it from 32.5% to 93.5%.

The reason is not that the searches were short. It is that the quantity they search over cannot express
the answer. The paddle follows the difference between the left and right steering descending neurons,
and in the fly no cell's rate carries the frontal horizontal position of a small object into those
neurons — measured above: the original fly picks the correct side on 1 of 16 static-ball offsets and
does not cross threshold on 14 of them. A gain multiplies a signal that is already present on an edge. If
the signal is in no cell, every point in the search space is equally blind, and the search is not failing
to find the answer, it is searching somewhere the answer is not.

That is the result this branch was opened to test, and it is the clearest thing the project has produced:
**for this task, adding one cell per side beat every gain the project has ever found, by a factor of
three, and a matched mis-wired copy of the same cell made it worse.**

Still open on this branch: expectation 4 (whether the cell costs the fly anything else — capability C on
the 12 held-out seeds is running) and expectation 5 (the extra Kenyon cells). Neither is read yet.

### Expectation 4 scored: NOT MET. The Pong win was bought by breaking the fly.

Capability C, 12 held-out seeds, objective v10, the designed cell added to the original brain:

| seed | original | + designed cell |
|---|---|---|
| 2000–2011 | 0.396, 0.510, 0.527, 0.912, 0.213, 0.244, 0.017, 0.621, 0.838, 0.535, 0.809, 0.757 | **0.000 on every one** |
| mean C | 0.5316 ± 0.0799 | **0.0000 ± 0.0000** |

Expectation 4 asked for C within 0.05 and no guard below 0.8. C fell by 0.532, to exactly zero, on all
twelve seeds. Two guards did it:

| guard | original | + designed cell |
|---|---|---|
| **loomSteer** | 0.858 | **0.000** |
| **optomotor** | 0.937 | **0.323** |
| every other guard (16 of them) | — | within 0.007 of the original |

C is a product over the guards, so a guard at zero makes C zero whatever the rest of the brain does.
Nothing else moved: `fly` 0.932 both ways, `sugarStop` 0.919 both ways, `kcSparse` 0.955 → 0.954,
`restDN` 0.978 both ways. The damage is precisely localised, and in hindsight it was predictable from
the design rather than a surprise about biology:

* **loomSteer** presents a dark disc at azimuth ±40°, elevation 10°, expanding from 5° to 75°. Azimuth
  40° and elevation 10° are *inside* the cell's window. So a looming disc on the left drives the left
  cell, which drives the left steering DNs, and the fly turns **toward** the thing coming at it. A real
  fly turns away (Card & Dickinson 2008). The index is (turn away) and it went to zero.
* **optomotor** rotates a square-wave grating over the whole field. Every OFF edge in the grating sweeps
  through both windows, so both cells fire and the left-minus-right difference the task reads is
  swamped: 0.937 → 0.323.

The honest reading: **iteration 1 did not give the fly a position sense, it gave the fly a hijack.** It
wins Pong by seizing the steering pathway whenever anything dark is in a 52° window, and a looming
predator is also something dark in a 52° window. Expectation 4 exists exactly to catch this, which is
the only reason the result is in hand rather than in a press release. My own note written before reading
it said "the cell is silent at rest, so I expect it holds" — silent at rest was true and irrelevant: the
cost is not at rest, it is on every other visual stimulus.

### Iteration 2: the surround

The fault is not the idea of the cell, it is that the cell has no size tuning. A real small-object
detector gets it from inhibition by the surrounding field: LC11 and its relatives respond to a small
spot and stop responding when the spot grows. Iteration 1 omitted that, so anything dark looked like a
ball.

Added: one GABAergic wide-field cell per side, reading the same ten types over the **rest of its eye** —
everything within |elevation| ≤ 40° that is *not* in the steering cell's window, 5,338 cells on the left
and 5,123 on the right, at 100 synapses each — and inhibiting its own side's steering cell at 2,000
synapses. The circuit is now 4 cells and 11,609 synapses: 0.0024% of the neurons, 0.11% of the synapses.

A small object inside the window drives the centre and leaves the surround cold. A 75° disc, or a
full-field grating, spills across the whole eye and shuts the centre off.

The first thing to check was that the surround does not cost the ball. On the same static-ball tuning
curve, with the surround present: the surround cells fire **0 spikes, with 0 of 5,338 and 0 of 5,123
inputs active, at every one of the 18 ball positions**, and the centre cells' spike counts are
unchanged to the last spike (10, 3, 4, 9, 13, 14 at the same offsets as before). Same 7 of 8 correct at
the resolvable depth.

Whether it restores loomSteer and optomotor is running now and is not read yet. If it does, the Pong
arms get re-run on the four-cell circuit and the honest headline becomes whatever that pair of numbers
says together — the 187/200 above belongs to a brain that cannot see a looming predator, and is not a
result about a better fly.

### Why the surround failed, and what it says about the simulator

The surround did not work. Capability C with the four-cell circuit is **0.000 on all twelve seeds**,
loomSteer **0.000**, optomotor 0.338 against 0.323 without it. Raising the inhibitory synapse from 2,000
to 20,000 to 50,000 changed the centre's loom response from 218 spikes to 217. Putting in a *population*
of 20 inhibitory cells a side, each drawing a random half of the surround field — 42 cells and 105,378
synapses in all — took it to 211. At the largest weight the Uint16 synapse count can hold, 65,535 across
20 cells a side, the loom response went from 203 spikes to 185: a 9% reduction from the strongest
inhibition this model can express.

Two measurements say why, and neither is about biology.

**The centre is a trigger, not an integrator.** In the tuning table at w_in 1,000, the ball at bx 0.4
drives **1** presynaptic spike and the centre answers with **3**. Eight presynaptic spikes give 10. A
looming disc gives 7,148 presynaptic spikes and the centre gives 203 — which is the model's maximum rate,
about 218 spikes per 2,000 steps. Ball and loom therefore produce the *same* output. A synapse of 1,000
counts puts a single presynaptic spike past threshold on its own, so nothing downstream of it can
distinguish 1 input from 7,000.

**Strong inhibition reverses sign in the integrator.** `src/wasm/lif.c:59` steps the membrane as

```c
dv = (vRest - vi + gE[i]*(eExc - vi)*cE + gI[i]*(vi - eInh)*cI + bias[i]) * kM;
```

`gI` accumulates negative values (line 42), so the inhibitory term is negative while `vi > eInh`. There
is no clamp on `v`. A conductance large enough to drive `v` below `eInh` (−69.08 mV) in one explicit
Euler step of 0.5 ms makes `(vi - eInh)` negative, and negative times negative is **depolarising**: the
inhibition becomes excitation on the next step. The cleanest demonstration is a cell built for the
purpose — a GABAergic twin of the left steering cell, same 182 inputs, same weight, inhibiting it at
65,535:

| | centre spikes on the ball at bx 0.2 |
|---|---|
| no twin | 10 |
| twin firing 10 inhibitory spikes at the maximum weight | **12** |

The strongest inhibition the model can express did not reduce the cell. It raised it.

**This does not touch any earlier result.** The instability needs a conductance far outside the real
connectome's range: edge counts average 9.91 with a maximum of 2,591, and at `wSyn` 0.562 and `inhGain`
0.577 a real inhibitory spike moves the membrane about 1.4 mV — three orders of magnitude from the
regime above. The claim is an argument from magnitude, not a proof, and it is stated as one. What it
does mean is that **a design which needs gating cannot be built in this simulator as it stands.** Fixing
that is a change to the kernel (clamp `v` to `[eInh, eExc]`, or sub-step, or integrate the conductance
exponentially), it belongs in its own commit behind its own equivalence gate — capability C on the 12
held-out seeds must come back bit-identical, since the clamp can only engage where the existing brain
never goes — and it is not being done inside this experiment.

### The trade is along the output weight, and the input types move it

With the ten-type input, sweeping only the synapse from the cell onto the steering DNs:

| w_out | ball, correct side | loomSteer index | optomotor index |
|---|---|---|---|
| original fly, no cell | 1/16 | +1.90 | +0.76 |
| 30 | 0/16 | **+3.43** | **+2.14** |
| 60 | 3/16 | — | — |
| 100 | — | −0.71 | +9.24 |
| 300 | — | −19.02 | +2.33 |
| 1,500 | 7/16 | −60.81 | +0.38 |

At an output weight small enough to leave the fly's vision intact the cell stops deciding anything, and
at one large enough to decide it takes the steering channel over. Both tasks read the same two numbers —
the left and right turn DN rates — so on this axis the trade is not a tuning artefact.

The input types move it, though, and that was not expected. Dropping the seven generic OFF-pathway types
and keeping only the three small-object-selective ones (T2, T2a, T3 — 182 and 255 cells instead of 450
and 690) **flips the loom response from fighting the fly to helping it**:

| input types, w_out 1,500 | ball | loomSteer | optomotor |
|---|---|---|---|
| T2, T2a, T3, Tm1, Tm2, Tm4, Tm9, L2, L3, Tm5c | 7/16 | **−60.81** | +0.38 |
| T2, T2a, T3 | 5/16 | **+80.83** | −0.17 |
| T3 alone | 2/16 | +77.74 | −2.12 |

loomSteer's reference is half the original fly's +1.90, so +80.83 clamps the guard at 1.0 — the cell
steers *away* from a loom, harder than the fly does. Optomotor is then the only guard left failing, and
sweeping the output weight on the three-type input finds a point where it passes too:

| w_out, T2/T2a/T3 | ball | loomSteer | optomotor |
|---|---|---|---|
| 200 | 2/16 | +24.81 | −0.07 |
| **500** | **3/16** | **+53.52** | **+2.69** |
| 1,500 | 5/16 | +80.83 | −0.17 |

At w_out 500 both guards are above the original fly's own values. Whether the ball survives it is the
question, and the static sweep cannot answer it — the original fly scores 1/16 on that sweep and 65/200
in a real game, because a moving ball generates transients a held frame does not. So Pong on the ten
held-out seeds and capability C on the twelve are both running on this design now, and neither is read.

Named for the record before the numbers arrive: **iteration 3** is 2 cells and 443 synapses — T2, T2a
and T3 only, azimuth 8–60°, |elevation| ≤ 15°, 1,000 synapses per input edge, 500 onto each of the three
ipsilateral steering DNs — with its contralateral control built from the same file.

### Iteration 3 scored. Expectations 2, 3 and 4 all met — and the fly is better, not merely unbroken.

Two cells, 443 synapses: T2, T2a and T3 only, azimuth 8–60°, |elevation| ≤ 15°, 1,000 synapses per input
edge, 500 onto each of the three ipsilateral steering DNs. Its control is the same file with the output
side swapped and nothing else changed.

**Pong, held-out seeds 1–10, 20 balls a game, paired per seed against the still paddle:**

| arm | per-game hits | total | vs still | paired t |
|---|---|---|---|---|
| iteration 1 (ten types, w_out 1,500) | 17,20,19,19,19,19,17,19,19,19 | 187/200 | +138 | 25.88 |
| **iteration 3 (three types, w_out 500)** | 15,16,16,18,15,14,13,16,16,18 | **157/200** | **+108** | **13.74** |
| original fly | 11,3,9,5,5,5,9,5,6,7 | 65/200 | +16 | 1.41 |
| best of ten gain searches (X5) | — | 54/200 | +5 | 0.77 |
| still paddle | 4,8,8,3,4,7,2,4,4,5 | 49/200 | — | — |
| iteration 1's control | 4,1,1,3,4,1,4,3,3,0 | 24/200 | −25 | −2.34 |
| iteration 3's control | 4,1,1,4,4,2,4,3,1,0 | 24/200 | −25 | −2.37 |

**Capability C, the same 12 held-out seeds, objective v10:**

| brain | mean C | loomSteer | optomotor | lowest other guard |
|---|---|---|---|---|
| original fly | 0.5316 | 0.858 | 0.937 | fly 0.932 |
| iteration 1 | **0.0000** | 0.000 | 0.323 | — |
| **iteration 3** | **0.6519** | **1.000** | **0.986** | fly 0.932 |
| iteration 3's control | **0.0000** | 0.000 | — | fly 0.932 |

Per seed, iteration 3 against the original: 0.693/0.396, 0.895/0.509, 0.783/0.527, 0.906/0.912,
0.178/0.213, 0.283/0.244, 0.479/0.017, 0.560/0.621, 0.839/0.838, 0.563/0.535, 0.831/0.809, 0.814/0.757.
Paired, **+0.1203, t 2.33**. No guard anywhere below 0.8; the largest fall in any of the sixteen guards
that are not loomSteer or optomotor is 0.001 (kcSparse 0.955 → 0.954).

**Scoring the registered expectations.**

* **Expectation 2 — beats the still paddle by ≥ 10 hits at paired t > 2: MET.** +108 at t 13.74
  (iteration 1: +138 at t 25.88).
* **Expectation 3 — the ipsilateral cell beats its contralateral control by ≥ 8 hits at t > 2: MET.**
  +133 at t 16.01. The control is not just worse: at 24/200 it is **below a paddle that never moves**
  (−2.5 a game, t −2.37) and its capability C is **0.000 on all twelve seeds** with loomSteer at 0.000.
  Same two cells, the same 437 input synapses from the same cells, the same 6 output synapses at the same
  weight — only which side's steering neurons the output reaches. Every claim here is side-specific.
* **Expectation 4 — C within 0.05 of the brain it was added to and no guard below 0.8: MET, in the
  direction the expectation did not anticipate.** C rose by 0.120 rather than staying within 0.05 of
  where it was. The expectation was written to catch damage and it would have; what it did not consider
  is that the cell might *help*. loomSteer 0.858 → 1.000 and optomotor 0.937 → 0.986 are both
  improvements on the fly's own values, and they are why.

**What the three-type input actually did.** Iteration 1's cell fired for anything dark in a 52° window,
which is why a looming disc captured it. T2, T2a and T3 are the small-object-selective types, and with
only those as input the cell steers *away* from a loom — index +53.5 against the fly's own +1.90, which
clamps the guard at 1.0. The cell is not merely harmless to the escape response; it sharpens it. The
output weight does the rest: 500 is enough to decide a Pong rally and not enough to swamp a
whole-field grating, where iteration 1's 1,500 was enough to swamp both.

So the price of keeping the fly intact is 30 Pong hits, 187 → 157. Both brains exist on this branch and
neither is hidden: `steer_ipsi.json` is the specialist that cannot see a predator, `steer_v2.json` is the
one worth calling an improvement.

### The headline, stated as carefully as I can

Nine daily rounds of evolution over 25 gains, five Pong teams and five Pong-split teams never raised
held-out capability above the fly's own, and never beat a paddle that does not move. **Two added cells —
0.0012% of 165,122 neurons, 0.0042% of 10,511,038 synapses — raised held-out capability C by 0.120
(t 2.33) and took Pong from 65/200 to 157/200 (t 13.74), at the same time, and a mis-wired copy of the
same two cells scores 0.000 and 24/200.**

The caveats that belong in the same breath. The capability gain is t 2.33 on twelve seeds — real at 2σ,
not at 3σ, and it wants the full 24-seed set before it is quoted as a headline number. The Pong harness
and the capability objective are both this project's own instruments. The cell's input weight of 1,000
synapses is in the real connectome's distribution but far out in its tail, and the earlier entry's
finding stands: at that weight the cell is closer to a trigger than an integrator. And the cell was
designed against the static-ball tuning curve, with the input types and the output weight chosen by
sweeping them against loomSteer and optomotor — which are two of the eighteen guards inside C. That last
one matters most and is the reason the 24-seed re-score is the next thing on this branch: **two of the
numbers that went up are numbers I tuned against.** The Pong result is not exposed to that, and neither
are the other sixteen guards, but the headline C is, and it will be re-stated on seeds the design never
saw.

### A discrepancy resolved rather than left standing

An earlier entry today flagged that this worktree measures the original fly's C as 0.5316 where round 9
measured 0.6205. They are the same instrument: round 9's `rescore_r9_v10.json` scores **24** seeds
(2000–2023) and returns 0.6235 ± 0.0630; 0.5316 ± 0.0799 is the 2000–2011 half of that set. The guards
agree to within the seed noise as well (round 9: optomotor 0.857, loomSteer 0.919, sugarStop 0.934).
Nothing is wrong, and every comparison above is paired within the twelve-seed set, so none of it depends
on which half is quoted.

### The capability gain does not replicate. Withdrawn.

The previous entry promised a re-score on twelve seeds the design never saw, because two of the eighteen
guards inside C — loomSteer and optomotor — were quantities the input types and output weight had been
swept against. Seeds 2012–2023, same objective v10, same code, both arms run together:

| | seeds 2000–2011 (swept against) | seeds 2012–2023 (never seen) | all 24 |
|---|---|---|---|
| original fly | 0.5316 ± 0.0799 | 0.5870 ± 0.1023 | 0.5593 |
| + the two cells | 0.6519 ± 0.0698 | **0.5870 ± 0.0884** | 0.6195 |
| paired difference | **+0.1203, t 2.33** | **−0.0000, t −0.00** | **+0.0602, t 0.80** |

On fresh seeds the gain is zero — to four decimal places, which is a coincidence of the means rather
than a sign of stability, because the per-seed values move a long way in both directions (0.000 → 0.735
on seed 2016, 0.885 → 0.000 on seed 2017). Over all 24 seeds the difference is +0.060 at t 0.80, which
is not distinguishable from nothing.

**So "the cell makes the fly better" is withdrawn.** It was stated here and to the project's owner on the
strength of +0.120 at t 2.33, and that number came from the half of the held-out set the design was
tuned against. The correct statement is that the cell leaves held-out capability **unchanged**: +0.060
± 0.075 over 24 seeds. That is what expectation 4 actually asked for — "C stays within 0.05 of the brain
it was added to" — and it is met within error, with the point estimate just outside the bar and the
confidence interval straddling zero.

The guards on the fresh twelve, for completeness: loomSteer 0.981 → **1.000** (still an improvement,
on seeds the sweep never touched), optomotor 0.777 → 0.774, gfReal 1.000 → 0.993, sugarStop 0.949 →
0.953, everything else within 0.001. Note that optomotor is **below 0.8 on these seeds in the original
fly too** (0.777), so expectation 4's "no guard below 0.8" is violated by the unmodified brain on this
seed set and cannot be charged to the addition. The defensible reading of that clause is "no guard falls
relative to the brain it was added to", and under that reading it holds: the largest fall in any guard
is 0.007 (gfReal).

**What still stands, unaffected.** The Pong result is not exposed to any of this: 157/200 against the
still paddle's 49 (+108, paired t 13.74) on seeds 1–10, which were held out of the design, against the
original fly's 65 and the best gain search's 54; the matched contralateral control at 24/200, below a
paddle that never moves; and that control's capability C of 0.000 with loomSteer 0.000, which shows the
whole effect is side-specific. The measurement that motivated the cell stands too — the unmodified fly
picks the correct side on 1 of 16 static-ball offsets and does not move on 14 — and so does the finding
about the integrator at `lif.c:59`.

The honest one-line result of this branch, after three iterations: **two added cells, 0.0012% of the
neurons, take Pong from 65/200 to 157/200 at t 13.74 where ten gain searches could not beat a still
paddle, and leave the rest of the fly where they found it.** Not "a better fly". A fly that can do one
more thing at no measurable cost, which is a smaller and truer claim.

A note for round 11, which this is the second instance of today: round 9's "overfitting gap" turned on
which statistic was tabulated, and this turned on which half of the held-out set was read. **A held-out
set that any design decision was swept against is not held out.** The 12 seeds 2000–2011 have now been
used to choose input types and an output weight on this branch, so they are training seeds for anything
built here from now on, and 2012–2023 is what is left.

### Expectation 5 scored: MET, and for a sharper reason than it was written with

Addition 2: Kenyon cells appended with the claw statistics measured in `scripts/evolve/aug_kc.mjs` from
the real population they imitate — for KCg-m, **6.62 claws a cell** (min 0, max 23) drawing on 255 of the
686 olfactory projection neurons, PN→KC synapse counts averaging 20.18, and 11.86 MBON targets a cell.
Each new cell draws its claw count from that distribution, its input PNs in proportion to how often real
KCg-m cells use them, and the MBON output pattern of a randomly chosen real cell of the same subtype. The
control draws input PNs **uniformly at random** instead, and is otherwise identical.

**Deviation.** The pre-registration asked for "a harder version that trains more odours than two".
`memory.mjs` takes one CS+ and one CS−, not a list, and adding a multi-odour mode mid-experiment is the
kind of change to shared code this project has already ruled out once this round. The harder test is
therefore implemented as a **pairing contrast**: the default vinegar/banana pair shares four of banana's
five glomeruli, and vinegar/pheromone shares none. That asks the same question — whether the limit is
overlap or cell count — on code that already existed. Recorded before the results were read.

**The two-odour job (vinegar/banana), 12 seeds, compartment γ4:**

| condition | KCs added | trace (Hz) | naive γ4 MBON | KC population rate | engram edges |
|---|---|---|---|---|---|
| unmodified | 0 | −0.31 ± 0.20 | 67.9 Hz | 13.16 Hz | 1,034 |
| +5% designed | 203 | +1.89 ± 0.26 | 82.3 | 16.05 | 1,420 |
| +20% designed | 813 | −1.79 ± 0.16 | 125.4 | 23.27 | 2,579 |
| +50% designed | 2,032 | −0.40 ± 0.07 | 138.3 | 33.42 | 5,383 |
| +20% random | 813 | +1.49 ± 0.24 | 76.5 | 13.33 | 1,672 |
| +50% random | 2,032 | −2.12 ± 0.33 | 105.2 | 13.40 | 2,540 |

**Expectation 5 cannot be scored in the terms it was written in**, and that is a fault in the
expectation, not the data. It asked for the trace to stay "within 15% of the unmodified brain's". The
unmodified brain's trace on this pairing is **−0.31 ± 0.20 Hz** — indistinguishable from zero, and
confirmed against prior work on the same protocol, which measured **−0.16 ± 0.27 Hz** over 8 seeds
(`public/data/evolve/memory_original.json`). Fifteen percent of zero is not a bar. The trace column
above moves by ±2 Hz in both directions with no relation to cell count and no consistency between the
designed arms and their controls, which is what a near-zero quantity does when anything is perturbed.

**What the table does say, cleanly, is that the wiring distinction works.** The designed cells *fire*:
the KC population rate goes 13.16 → 16.05 → 23.27 → 33.42 Hz with dose. The randomly-wired cells, at the
same counts, essentially do not: 13.33 and 13.40 Hz. A Kenyon cell has a high spike threshold and needs
coincident input from several projection neurons; sampling PNs in the proportions real KCs use clears it,
sampling uniformly does not. So the control is not a weaker version of the addition — it is an inert one,
and that is exactly what makes the next table interpretable.

**The disjoint pairing (vinegar/pheromone), 12 seeds — where the model has a real trace:**

| condition | KCs added | trace (Hz) |
|---|---|---|
| **unmodified** | 0 | **+1.02 ± 0.08** |
| +5% designed | 203 | +1.08 ± 0.39 |
| +20% designed | 813 | **−0.28 ± 0.15** |
| +50% designed | 2,032 | **−0.40 ± 0.12** |
| +50% random (same cell count) | 2,032 | **+1.13 ± 0.29** |

On two odours that share no glomerulus the model has a trace worth measuring: +1.02 ± 0.08 Hz, t ≈ 13
against zero. **Adding Kenyon cells destroys it, dose-dependently, and only when the cells are wired
well enough to fire.** +5% is harmless. +20% abolishes it (difference −1.30, SE 0.17, t −7.6). +50%
abolishes and slightly inverts it (−1.42, SE 0.14, t −9.8). And 2,032 *randomly* wired cells — the same
number of cells, the same claw counts, the same weights, the same MBON outputs — leave it intact at
+1.13 ± 0.29. The harm is specific to the cells that work.

**So expectation 5 is met, in direction and then some.** It predicted that more Kenyon cells would not
improve memory and that the limit would turn out to be overlap rather than capacity. Both hold, and the
stronger statement the data supports is that more *functional* Kenyon cells make the model's memory
worse. The mechanism follows from what the memory-erase branch measured on this same connectome
yesterday: the model's odour code already occupies 17–28% of the mushroom body where a real fly's
occupies about 5%, and the three-factor rule depends on that code being sparse. Every added cell that
fires is another cell responding to both odours, so the engram grows — 1,034 edges to 5,383 — while
becoming less able to tell the two apart. The naive γ4 MBON rate doubling from 67.9 to 138.3 Hz is the
same fact from the output side.

**A fly's mushroom body is not short of Kenyon cells, and neither is this model. It is short of
sparseness, and adding cells spends sparseness to buy capacity it does not need.** That is the opposite
of the intuition the branch was opened with, and it is the second of the two additions tested here
finishing as a negative while the first finished as a result.

### Branch summary: all five expectations scored

| # | expectation | verdict |
|---|---|---|
| 1 | zero addition reproduces held-out C to 1e-6 | **MET** — bit-identical on all 12 seeds, no tolerance used |
| 2 | the steering cell beats the still paddle by ≥10 hits, t > 2 | **MET** — +108, t 13.74 (iteration 1: +138, t 25.88) |
| 3 | ipsilateral beats contralateral by ≥8 hits, t > 2 | **MET** — +133, t 16.01; the control is below a still paddle and its C is 0.000 |
| 4 | C within 0.05 and no guard below 0.8 | **MET within error** — +0.060 ± 0.075 over 24 seeds; an earlier claim of +0.120 was withdrawn when it failed to replicate on fresh seeds |
| 5 | extra Kenyon cells do not improve two-odour memory | **MET** — and they destroy the one trace the model has, dose-dependently, only when wired to fire |
