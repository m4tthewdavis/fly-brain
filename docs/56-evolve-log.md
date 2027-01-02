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

## 2026-12-17 · Daily round 10: fix sugarStop, and test whether round 9's gains were overfitting. Pre-registration

Written at 16:20 UTC. No round 10 search had run. Objective v10 is **unchanged** from round 9: no guard is added, removed
or re-ramped, so every number here is directly comparable to the round 9 table above. Fixation is still not a scored job.

**What round 9 established.** Under v10 the original scores 0.621 ± 0.081 on held-out seeds 2000–2011 and no evolved
brain beats it. The four searches landed at V4 0.362, V1 0.344, V2 0.144, V3 0.105. Two facts drive this round:

1. **sugarStop is the shared wall.** Walking must slow on leg sugar; the original slows 32%. V1 scores 0.46, V4 0.40,
   V3 0.50. The single exception is V2, at 0.95, the original's own level — and V2 is the team that searched the
   walking path (genes 4, 7, 9, 10, 11). So the guard is fixable, and those are the genes that fix it.
2. **Round 9 overfit.** V4 reached 0.791 in training and 0.362 on held-out seeds, a drop of 0.43. With `--evals 4`, four
   seeds per candidate, the search was selecting on seed luck.

**Method changes** (the objective is untouched; only the search changes):
- `--evals 8` instead of 4, with `--crn`. Twice the seeds per candidate, so half the selection noise.
- `--pop 12` instead of 16 and `--chunk 1` instead of 2, to keep each call near two hours at the higher eval count.
- `--sd 0.25`, slightly tighter than round 9's 0.3, since all four starts are already-searched brains.

**The four searches**, each in its own cloud session, pushing to `claude/daily-round-2026-12-17-W<n>`:

| team | starts from | genes searched | the question |
|---|---|---|---|
| **W1** | V1 (C 0.344, best ratios: memory 3.00, feeding 2.93) | 4, 7, 9, 10, 11 (walking path) | Can V1 regain sugarStop without giving up its ratios? |
| **W2** | V2 (C 0.144, **sugarStop 0.95**) | 12–24 (smell + memory) | Can V2 regain the smell and memory gains while keeping the one guard it passes? |
| **W3** | V4 (C 0.362, the round 9 best) | all 25 | With 8 evals instead of 4, does V4's advantage survive, or was 0.791 seed luck? |
| **W4** | spliced: V1's genes with V2's walking genes 4, 7, 9, 10, 11 (`public/data/evolve/r10/W4_start.json`) | all 25 | Do the two fixes compose? V1 has the ratios, V2 has sugarStop; splicing tests whether they conflict. |

W4's start is a constructed brain, not a searched one, so its unsearched score is reported before its search as a
baseline. Each search runs its held-out stage on seeds 2000–2011, and the best brain then goes to the fresh seeds
3000–3023 against the original and S5. Three shuffled-wiring controls per team, as in round 9.

**Expectations.**
1. The W4 splice, before any search, scores above both V1 (0.344) and V2 (0.144) on held-out seeds, and keeps
   sugarStop ≥ 0.8. If the two fixes conflict, it will instead fall between them or below both.
2. At least one team reaches sugarStop ≥ 0.8 **and** C ≥ 0.45 on held-out seeds, beating V4's 0.362 by more than 0.08,
   paired t > 2.
3. The training-to-held-out drop is smaller than round 9's. Averaged over the four teams, the gap between the final
   training best and the held-out C is under 0.25 (round 9: V4 0.43, V1 0.23, V3 0.13, V2 0.27, mean 0.27).
4. W1 reaches sugarStop ≥ 0.8, because it searches exactly the genes that gave V2 0.95. If it does not, the guard is
   not reachable from V1's starting point and the round-9 reading of it was wrong.
5. No team beats the original (0.621). Stated as the null to be honest about the odds: nine rounds have not produced a
   brain that beats the original under the objective it was scored on, and one round of better sampling is unlikely to
   close a gap of 0.26.

### Round 10 deviation, logged before any result: the objective version was not being set

Found by the W4 session a few minutes after the four searches started, and verified at the source before acting
on it. `scripts/evolve/capability.mjs` line 192 reads

&nbsp;&nbsp;&nbsp;&nbsp;`export const VERSION = +(process.env.CAPABILITY_V || 8);`

so the objective defaults to **v8**, and the commands in the round 10 team briefs carried no `CAPABILITY_V=10`
prefix. Anything run under those commands was scored against v8 and is not comparable either to round 9 or to the
expectations pre-registered above. Round 9 itself did set the variable: its held-out original scores
C 0.6205 ± 0.0810 in `public/data/evolve/r9/V1_brainsmell.json`, which is the v10 value.

Fix: every call in round 10 is prefixed `CAPABILITY_V=10` — the search, the held-out scoring and the shuffled
controls alike. What each team reported, recorded exactly rather than summarised, because the point of a
deviation note is that it can be checked:

| team | first launch | what was voided | state now |
|---|---|---|---|
| W1 | v8, no prefix | killed in generation 0, before any scored JSON was written; partial log kept as `W1_brainsmell_v8_void.log` and marked void | relaunched from scratch under v10 |
| W2 | **already v10** — caught the default independently before its first call | nothing; no v8 call was ever made in that session | continuing, generation 0 |
| W3 | v8, no prefix | killed in generation 0, before any scored JSON was written; partial log moved out of the repo | relaunched from scratch under v10 |
| W4 | v10 from the start; the session that found the bug | nothing | continuing with the pre-search baseline |

So two of the four were affected, and neither had written a scored result when it was caught: **no v8 number
entered round 10's data at any point**, and no output file mixes the two objectives. W1 also checked something
the others did not, which matters here — a `fork()` child inherits the variable, so the four capability workers
run v10 as well as the parent. That is not cosmetic: the v10-only probes (`sugarWin`, `mix41`, `flyRest`,
`baseFwd`, `sugarFwd`) are computed in the worker, not the parent.

The objective code itself is untouched; the fix is the environment variable only. The pre-registered expectations
are unchanged, because no v10 result existed when this was found.

**A second hole, worth more than the bug.** The result files do not record which objective produced them.
`V1_brainsmell.json` has no version field anywhere, and neither does any other searched brain in this project: the
only way to tell a v8 score from a v10 score is to recognise the number. For a record meant to support a
publication that is not good enough — a reader cannot check it, and nor could we. From round 10 on, every result
file carries the objective version explicitly, and every team states in its log how the version was set. Earlier
rounds cannot be fixed retroactively, and that limitation belongs in any write-up that cites them.

### Round 10, expectation 1 scored: the two fixes compose, and the splice is the closest any brain has come

W4's step 1, run and pushed before its search began, exactly as the pre-registration required. Held-out seeds
2000-2011, objective v10, the same `--resume` code path round 9 used, three shuffled-wiring controls all at
C 0.000. Data: `public/data/evolve/r10/W4_start_heldout.{json,log}` on
`claude/daily-round-2026-12-17-W4`. Every number below was re-read from that file by the manager session rather
than taken from the team's report.

**Sanity check first.** The original scores C 0.6205 ± 0.0810 on these seeds, with feeding ratio 0.24 — identical
to round 9, to four decimal places. Objective and seed set are confirmed the same, so the comparison with round 9
is sound.

**The unsearched splice — V1's olfactory and memory genes with V2's five walking-path genes (4, 7, 9, 10, 11)
dropped in, no search of any kind — scores C 0.4238 ± 0.1492.**

| brain | held-out C | vs splice, paired | sugarStop |
|---|---|---|---|
| original | 0.6205 ± 0.0810 | −0.197, t −1.08 | 0.919 |
| **W4 splice (unsearched)** | **0.4238 ± 0.1492** | — | **0.999** |
| V1 (round 9, smell+memory, searched) | 0.344 | +0.080, t 0.53 | 0.46 |
| V2 (round 9, walking path, searched) | 0.144 | +0.280, t 1.72 | 0.95 |

**Expectation 1: met on the point estimate, not on significance.** It asked that the splice beat both V1 (0.344)
and V2 (0.144) before any search and hold sugarStop ≥ 0.8. It does all three: 0.4238 is above both parents, and
sugarStop is 0.999 — better than V2's own 0.95, the brain the genes came from. But neither margin is significant
paired across the 12 seeds (+0.080, t 0.53 against V1; +0.280, t 1.72 against V2), so the honest reading is that
the splice is *at least as good as its better parent and plausibly better*, not that it is proven better.

**What the splice actually shows, which is more than the expectation asked.** V2's five walking-path genes
transplant onto V1 cleanly and carry their effect with them: sugarStop goes from V1's 0.46 to 0.999 while V1's
ratios survive almost untouched (memory 3.00 against V1's 3.00, feeding 2.89 against 2.93). The raw behaviour
confirms it rather than just the guard — the splice slows 35% on leg sugar (`sugarFwd` 4.84 against `baseFwd`
7.41) where the original slows 31% (5.24 / 7.58). **sugarStop is a property of those five genes, independent of
the olfactory and memory block.** Round 9's diagnosis — that sugarStop was the shared wall — was right, and the
wall has a key.

**It is also the closest any brain has come to the original under v10.** Against the original it is −0.197 at
t −1.08: not significantly worse. Round 9's best were V4 at −0.258 (t −2.15) and V1 at −0.277 (t −2.39), both
significantly worse. This is the first brain in the project that the original does not beat at the 2-sigma level,
and it got there with no search at all.

**The cost, stated plainly, because it is new.** The splice opens a hole neither parent had: `gfReal` 0.507,
`alarm` 0.708, `fly` 0.691, `takeoff` 0.782, `mix41` 0.846, `loomSteer` 0.818 (the team's report omitted that last
one; the original is 0.858 there, so it is barely changed and not a new hole). The giant-fibre and escape path is
where the damage is, and neither V1 nor V2 failed those badly. The wide error bar has a specific cause: 2 of the
12 seeds score exactly 0 (2002 and 2010) while 2 score above 1.3, and the zeros come from those new weak guards,
not from sugarStop.

So the splice is not a finished brain. It is evidence that the two round-9 leads were failing for *independent*
reasons, which is what expectation 1 was built to test, and it hands the W4 search a start that already clears the
wall round 9 could not. Expectations 2-5 remain open until the four searches finish.

**Provenance, and why the fix is not in `evolve.mjs`.** W4 found that `evolve.mjs` rewrites its `--out` JSON in
full at the end of every generation, so a `capabilityVersion` field added once to a live search file is erased by
the next write. Recording the objective version therefore has to happen after each chunk exits, not once at the
start. The obvious fix — a line inside `evolve.mjs`'s own write — was declined: it would mean changing the search
driver in the middle of a round, across four teams already running it, for a provenance field. That is not a trade
worth making while results are being produced. Instead `scripts/evolve/stamp_version.mjs` stamps the field from
outside, touching no search code; it refuses to run if `CAPABILITY_V` is unset, is idempotent, and warns if a file
is already stamped with a different version, which would mean two objectives had touched one run. All four teams
run it at every chunk boundary before committing. The `evolve.mjs` change can be made on the round 11 branch,
where it can be tested before anything depends on it.

**A free re-measurement of round 9's training best, noted before the number arrives.** W3 pointed out something
the pre-registration missed. Its search starts from V4's values, and CEM carries the start as candidate 0, so
**generation 0's best under `--evals 8` is a direct re-measurement of round 9's training best — 0.791, obtained on
4 evals — on twice as many seeds, with no search having happened yet.** That makes it a clean test of the
overfitting hypothesis for free:

- if generation 0 comes in well below 0.791, the 0.791 was largely seed luck, and round 9's 0.27 train-to-held-out
  gap is mostly a *selection*-noise artefact — the search picked whichever candidate got the kind seeds;
- if it comes in near 0.791, the gap cannot be explained that way and has to come from somewhere else, which
  would mean doubling the evals is treating the wrong cause.

This is recorded here before the number exists, so it counts as a prediction rather than a reading. It does not
replace expectation 3, which is still scored as written on the mean gap across the four teams; it is a sharper
test of the same question, and if the two disagree, that disagreement is the finding. Round 9's per-team gaps for
reference: V4 0.43, V2 0.27, V1 0.23, V3 0.13.

**A note on method, since two teams corrected the same instruction.** The manager told the teams to "rebase or
cherry-pick" `stamp_version.mjs` onto their branches. W3 and W4 independently declined and took the file alone
(`git checkout <sha> -- scripts/evolve/stamp_version.mjs`), because the commit also carries a `docs/56` entry that
belongs to the round branch and would duplicate or conflict when the branches meet. They were right and the
instruction was wrong; it is corrected here and was corrected to the other two teams. Both also re-verified the
script's four behaviours themselves rather than trusting the manager's self-test, which is the correct instinct for
a tool that writes to result files.

### Correction to round 9, found while round 10 was running: the overfitting gap was mostly a choice of statistic

W2's first chunk prompted this and round 9's own data settled it, so it is a correction to a conclusion this log
already published rather than a new result. Round 9 reported a mean train-to-held-out gap of 0.27 and round 10 was
built to shrink it by doubling the evaluations per candidate. **That gap was largely an artefact of which training
number round 9 quoted.**

`scripts/evolve/evolve.mjs` produces three different scores for a run, and round 9's table used the first:

- `history[g].genBest` — the best candidate's C in generation g, on that generation's common random seeds. The
  **maximum of this over generations** is what round 9 tabulated as "training best". It is the most
  selection-biased statistic in the file: the largest of ten draws, each itself the largest of twelve.
- `best.C` — the finally picked genome **re-scored on six fresh seeds** (evolve.mjs lines 115-121). This is a
  measurement, not a selection.
- `heldOut` — the same genome on the 12 held-out seeds 2000-2011.

Both gaps, computed from the round 9 files:

| team | max `genBest` (gen) | `best.C`, 6 fresh seeds | held-out C, 12 seeds | gap from max | gap from `best.C` |
|---|---|---|---|---|---|
| V1 | 0.578 (gen 9) | 0.304 | 0.344 | +0.234 | **−0.040** |
| V2 | 0.417 (gen 3) | 0.154 | 0.144 | +0.273 | +0.011 |
| V3 | 0.233 (gen 9) | 0.103 | 0.105 | +0.128 | **−0.002** |
| V4 | 0.791 (gen 8) | 0.575 | 0.362 | +0.429 | +0.213 |
| **mean** | | | | **+0.266** | **+0.045** |

Round 9's 0.27 reproduces exactly from the first definition. Under the second it is **0.045**, and for V1 and V3
the held-out score is *higher* than the training score. Only V4 keeps a real gap (+0.213), and V4 is the team that
searched all 25 genes — the one with the most freedom to overfit.

**So three of the four round 9 brains were not overfitting at all.** What the 0.27 measured was the distance
between the luckiest generation and the final pick, and evolve.mjs already removes that by re-scoring the chosen
genome on fresh seeds. Its own comment says as much: "the incumbent is candidate 0 and is re-scored on fresh seeds
every generation, so a lucky draw cannot hold the lead." The search was already guarded. The write-up was not.

**What this does to expectation 3.** It was pre-registered as "mean training-to-held-out gap across the four teams
is under 0.25 (round 9 mean was 0.27)", which inherits the mis-specified statistic. It will be scored **both ways**
and both reported: as written, against max `genBest`, and against `best.C`, which is the comparison that answers
the question it was asking. If they disagree, the disagreement is the finding. The expectation is not being
rewritten after the fact — it is being scored as written and also scored correctly, with this note standing as the
reason.

**What it does to the round's premise.** Doubling evals from 4 to 8 attacks evaluation noise within a generation,
which does shrink the max-over-generations inflation, so the change is not wasted. But the diagnosis behind it was
wrong: round 9's brains were not failing on held-out seeds because the search had overfit them. They were failing
because they are genuinely worse than the original, which is what the held-out numbers said plainly all along.
W3's generation-0 re-measurement remains the cleanest live test and still stands as predicted above.

**The stamp script's warning was not a guard.** W1 and W2 independently found that
`scripts/evolve/stamp_version.mjs` printed its version-mismatch warning and then wrote anyway, exiting 0 — so it
recorded the last prefix used rather than the prefix that produced the scores, and a pipeline checking exit codes
would have sailed past it. Fixed: it now refuses and exits 1, leaving the file byte-unchanged, unless `--force` is
passed. Restamping with the same version is still idempotent and still exits 0. Both teams were right to report it
rather than work around it.

**Amendment, within the hour, because the correction above over-read its own numbers.** W3 reproduced the table
independently from the round 9 files — it is exact — and then pointed out two things the correction got wrong.

**First, `best.C` is not a precise measurement.** It rests on six fresh seeds, and the per-seed spread of these
scores is large: V1's per-seed standard deviation over the held-out set is 0.260, V4's 0.280, which puts the
standard error of a six-seed estimate at **0.106 and 0.114**. It is also itself the winner of a two-way pick
between the last leader and the distribution mean (evolve.mjs lines 115-121), so it carries a little selection
bias of its own. V1's −0.040 and V3's −0.002 are therefore **not** evidence that held-out performance exceeds
training performance; they are consistent with zero. The defensible statement is that three of the four teams
show **no detectable gap**, not that they show a negative one. Only V4's +0.213 clears its own noise, and at
1.9 standard errors even that is not decisive at two sigma.

That matters more than the wording, because reading −0.040 as "held out better than training" is the same error
this entry was written to correct: treating a draw from a noisy distribution as a measurement. It is recorded here
rather than quietly edited, and the sentence above has been left standing with this amendment beneath it.

**Second, the like-for-like comparison for a generation-0 re-measurement is the maximum, not `best.C`.** W3's
generation 0 best is also a maximum over 12 candidates on shared random seeds — the order statistic is still in
it, just taken over 8 evaluations each instead of 4. So a drop from 0.791 to generation 0 **understates** the pure
seed-luck component rather than overstating it, and the honest reference point for that comparison is 0.791.
`best.C` answers a different question: what the chosen genome is worth when it is simply measured.

Per-seed standard deviations on the held-out set, for anyone reading a six-seed number in this project again:
V1 0.260, V2 0.141, V3 0.082, V4 0.280.

**Second amendment, from W2, which strengthens the first.** The standard error quoted above was that of `best.C`
alone, which understates the uncertainty on the *gap*: both terms are noisy and are measured on disjoint seed
sets, so the right quantity is `SE(gap) = sqrt(SE(best.C)² + SE(held-out)²)`. Computed from the round 9 files:

| team | `best.C` | held-out | gap | SE(`best.C`, n=6) | SE(held-out, n=12) | SE(gap) | t |
|---|---|---|---|---|---|---|---|
| V1 | 0.304 | 0.344 | −0.040 | 0.106 | 0.075 | 0.130 | −0.31 |
| V2 | 0.154 | 0.144 | +0.011 | 0.058 | 0.041 | 0.070 | +0.15 |
| V3 | 0.103 | 0.105 | −0.002 | 0.034 | 0.024 | 0.041 | −0.05 |
| V4 | 0.575 | 0.362 | **+0.213** | 0.114 | 0.081 | 0.140 | **+1.52** |

V4's gap is 1.52 sigma, not the 1.86 quoted in the first amendment. **On the `best.C` reading not one of the four
teams shows a gap distinguishable from zero, V4 included.** The first amendment said three of four; the correct
figure is four of four. Round 9's overfitting conclusion has no support at all on the measurement-based reading —
the only reading under which it survives is the one that compares held-out performance against the luckiest
generation of a search.

That makes expectation 3 trivially met on one reading and comfortably failed on the other, which is the clearest
possible argument for reporting both columns rather than choosing between them.

**Neither reading is clean, and the write-up should say so in one sentence.** `max genBest` carries two layers of
selection on noise — the maximum over generations of a per-generation maximum over 12 candidates. `best.C` is the
better of the two available training numbers but is not unbiased either: it is itself the winner of a two-way pick
between the last leader and the distribution mean, decided on six seeds. The project has no clean training-side
estimate of a searched genome's worth, and acquiring one would cost a dedicated re-measurement on fresh seeds at
the end of every search. Whether that is worth the compute is a question for round 11, not a change to make
mid-round.

### W1 generation 0, and a reference point that was already in hand

W1's first v10 generation: best F 0.389, sugarStop 0.67, takeoff 0.53. sugarStop is **moving** — V1 starts at
0.461 — so the guard is not stuck on V1's background, which was the premise of W1's run. The cost so far is
takeoff, 0.776 at V1 and 0.53 now, and W1 asked the right question: are sugarStop and takeoff genuinely opposed
along these five genes, or does the search balance them later?

**They are not opposed, and the proof was already measured.** W4's splice holds both:

| brain | sugarStop | takeoff |
|---|---|---|
| V1 (round 9) | 0.461 | 0.776 |
| V2 (round 9) | 0.949 | 0.558 |
| **W4 splice** | **0.999** | **0.782** |

The splice has V2's sugarStop *and* V1's takeoff. And the splice is not outside W1's reach: it **is** V1's genome
with V2's values at exactly genes 4, 7, 9, 10 and 11 — which is precisely the five-gene subspace W1 is searching.
The point W1 is looking for is a point in W1's own search space, and its coordinates are known:

| gene | V1 (W1's start) | V2 / the splice | W1 generation 0 |
|---|---|---|---|
| 4 sensory→central | 1.232 | 1.120 | 1.36 |
| 7 central→DN | 0.865 | 0.871 | 1.09 |
| 9 DN→cord | 0.710 | **1.424** | **0.87** |
| 10 cord E→E | 0.612 | 0.711 | 0.48 |
| 11 cord I→all | 0.953 | 1.096 | 1.04 |

W1's search is heading away from it, most sharply on gene 9: the known-good value is 1.424 and W1 is at 0.87,
having started at 0.710. It is raising sugarStop by a different route — dropping cord E→E to 0.48 — and paying
takeoff for it.

**This is not a reason to redirect W1, and it has not been redirected.** W1's question is whether CEM can *find*
that point from V1 by searching those five genes, and handing it the answer would destroy the only thing the run
measures. If W1 converges on V2's values, that is a positive result about searchability. If it converges somewhere
else with worse takeoff while a strictly better point sits in the same subspace, that is a result about the
objective's landscape — a local optimum the search prefers — and it is more interesting than the first. Either way
W1 has been given the reference coordinates to compare its converged values against, and asked to report that
comparison rather than only its final score.

W1 also checked the round 9 correction against the file and added a detail worth keeping: V1's per-generation
sequence is 0.139, 0.106, 0.333, 0.282, 0.089, 0.202, 0.187, 0.183, 0.374, **0.578** — the 0.578 is the final
generation and stands clear of a series that never otherwise passes 0.374. That is the selection-statistic
diagnosis visible directly in the trajectory, independent of the re-measurement argument.

**Correction to the entry above, from W1: the gene 9 reading was backwards.** The claim was that W1's search is
"heading away from it, most sharply on gene 9". That is wrong, and the error was comparing the current value to
the target without accounting for where the search started. V1 begins gene 9 at 0.710 and the target is 1.424, so
the entire distance is *upward*. W1's leader at 0.867 is **closer** to the target than its start, in both readings:
linear |1.424 − 0.710| = 0.714 against |1.424 − 0.867| = 0.557; in log2, 1.004 against 0.716. Gene 9 is the one
gene where nothing has gone wrong.

W1's own mu report, verified here, with distance measured in log2 units where the genes actually live:

| gene | V1 start | target | mu after gen 0 | leader | target − V1 | mu moved | further from target? |
|---|---|---|---|---|---|---|---|
| 4 sensory→central | 1.232 | 1.120 | 1.181 | 1.360 | −0.138 | −0.061 | no, closer |
| 7 central→DN | 0.865 | 0.871 | 0.973 | 1.092 | +0.010 | **+0.170** | **yes — overshot** |
| 9 DN→cord | 0.710 | **1.424** | 0.713 | 0.867 | **+1.004** | +0.006 | no, barely moved |
| 10 cord E→E | 0.612 | 0.711 | 0.570 | 0.485 | +0.216 | −0.103 | **yes — wrong way** |
| 11 cord I→all | 0.953 | 1.096 | 0.980 | 1.042 | +0.202 | +0.040 | no, closer |

A second subtlety the table exposes, which cost the first reading its accuracy: **the direction of a step and the
change in distance are different things, and only the second matters.** Gene 7's mu moved +0.170 in the same
direction as its target, which a sign test calls "toward" — but the target is only +0.010 away, so the search
overshot it and now sits 0.160 out, worse than the 0.010 it started at. W1 labelled gene 7 "away" and was right;
labelling it "toward" from the sign alone is the same category of mistake as reading a noisy draw as a measurement.
Distances, not directions, from here on.

**The honest live question, in W1's words rather than the manager's:** it is not that the search walks away from
the known-good point. It is that **the search has barely moved on the one axis that matters, while buying
sugarStop cheaply on gene 10 in the opposite direction from the target.** Gene 9 accounts for **90% of the squared
log2 distance** from V1 to the splice, and mu has covered 0.006 of its 1.004. The distance of mu to the splice went
from 1.056 to 1.075 over generation 0 — essentially unmoved, a hair further out. If CEM is going to find the
splice it must make a large move on gene 9, and it has not started. Three generations should say whether gene 9
breaks loose.

W1 also notes, correctly, how to read mu across teams: it is the elite mean after the generation's update, and
with `sd` floored at 0.15 and only 12 candidates it moves slowly by construction, so the leader's gains are the
faster and noisier number. Both are being reported by every team from here.

### W3 generation 0: the free re-measurement lands, and round 9's 0.791 was seed luck

The prediction logged above, before the number existed, has its answer. W3's generation 0 under `--evals 8`, with
V4's values carried as candidate 0 and no search yet performed: **best F 0.310** (generation mean 0.026). Every
figure below was re-derived from the round 9 files by the manager session rather than taken from the report.

| reference | value | gen 0 is below it by | in standard errors |
|---|---|---|---|
| V4 max `genBest`, 4 evals — the same statistic, half the seeds | 0.791 | **0.481** | — |
| V4 `best.C`, 6 fresh seeds (SE 0.114) | 0.575 | 0.265 | **2.32 SE** |
| V4 held-out C, 12 seeds (SE 0.081) | 0.362 | 0.052 | 0.65 SE |

**Generation 0 lands nearest the held-out value**, within 0.65 SE of it, and far from both training numbers.
Doubling the seeds on an unchanged genome drops the same statistic from 0.791 to 0.310 — straight onto where round
9's held-out stage had already put that brain. **The 0.791 was seed luck**, and the prediction is confirmed in its
strong form.

The bias direction matters and runs the right way: generation 0's best is itself a maximum over 12 candidates, so
the order statistic is still inside the 0.310. The 0.481 drop therefore **understates** the pure seed-luck
component rather than overstating it.

**W3's further point goes beyond the correction above.** 0.310 is below `best.C` by 2.32 SE, so V4 was worth less
than even the six-fresh-seed measurement said. Part of V4's round 9 gap was real, not only an artefact of the
quoted statistic — which is consistent with the amended table, where V4 is the one team whose gap comes anywhere
near its own noise (t 1.52). So the two readings do not simply disagree: **the artefact explains most of the gap
for three teams, and for V4 there is a real residue on top of it.**

**Guards, with the caveat they need.** Below 0.9: mix41 0.37, sugarStop 0.81, kcSparse 0.84; everything else at or
above 0.92. Ratios odour 1.70, escape 1.26, feeding 1.69, energy 1.19, memory 1.94. sugarStop 0.81 against V4's
held-out 0.402 is striking — close to expectation 2's 0.8 bar before any search — **but these come from
`cap[0]`, the first of the candidate's 8 evaluation seeds, not the 8-seed mean.** Only the F of 0.310 is a
multi-seed figure. Given that today has twice turned on exactly this distinction, the single-seed guards are
recorded as indicative and nothing is concluded from them. W3 flagged the limitation itself.

**One question outstanding**, which decides how strong the claim can be: W3 has not yet said whether candidate 0
won generation 0. If V4's own values took the lead, 0.310 *is* V4's eight-seed re-measurement. If a mutant won,
0.310 is an upper bound on it and V4's own score is lower still — strengthening the conclusion. Asked.

**Amendment, from W3, and it withdraws the "same genome" claim in the entry above.** W3 asked that the previous
wording be held, and was right to. Two parts.

**First, the question is answered: candidate 0 won W3's generation 0.** Diffing `best.values` against V4's saved
values gives 0 of 25 genes different. So **0.310 is V4's saved genome's own eight-seed score exactly**, not an
upper bound on it. W3 adds the point that makes it clean: the maximum over 12 candidates selected *which*
candidate was reported, not the value reported, so no order-statistic bias attaches to V4's own number. It is an
unbiased eight-seed estimate, SE about 0.10.

**Second, and this is the withdrawal. The entry above said doubling the seeds dropped the same statistic "on an
unchanged genome" from 0.791 to 0.310. That cannot be supported.** `evolve.mjs` line 105 reassigns
`best = scored[0]` **unconditionally, every generation** — it keeps the *last* generation's leader, not the
best-ever. Verified in V4's history: generation 8's `genBest` is 0.7913 and generation 9's is 0.3008, and
`history[-1].best` equals 0.3008. **The genome round 9 saved, held out, and handed to W3 as `--init` is generation
9's leader. The 0.791 belongs to generation 8's leader, which may be a different brain.**

The honest same-genome chain for the brain actually being measured:

| measurement | value |
|---|---|
| 4 evals, generation 9's own seeds | 0.301 |
| 8 evals, W3's generation 0, genome confirmed bit-identical | 0.310 |
| 6 fresh seeds, the final pick | **0.575** |
| 12 held-out seeds | 0.362 ± 0.081 |

**On that chain V4 has no train-to-held-out gap at all.** 0.301 and 0.310 agree to within 0.01, and the held-out
0.362 is above both. The outlier is 0.575 — the six-seed final pick — not the held-out score.

Whether the 0.791 brain is this brain is **not recoverable**: V4's JSON has one commit with no intermediate chunk
state, and the per-generation log prints `mu`, not the leader's values. Two cases cannot be separated — (a) the
incumbent won generation 9, so one brain scored 0.791 and 0.301 on two 4-seed draws; or (b) a mutant won
generation 9, in which case **the 0.791 brain was discarded at the end of generation 8 and never held out**, and
round 9's "training 0.791, held-out 0.362, drop 0.429" compares two different genomes.

Case (b) is a worse indictment of the quoted statistic than seed luck, and it is not covered by the `best.C`
correction: `max genBest` may not be a biased estimate of the saved brain's score, it may be **a score belonging to
a brain that was thrown away**. Only what holds in both cases is claimed from here: the 0.481 drop cannot be
attributed to seed luck on one genome, because 0.791 may not be this genome's number; what is exact is that V4's
saved brain scores 0.301 on 4 evals, 0.310 on 8, and 0.362 held out, so **for this brain there is nothing to
explain**.

The 2.32 SE below `best.C` stands unchanged — 0.575 and 0.310 are the same genome.

**A note for round 11, since this is a property of the search driver and not of round 9.** `evolve.mjs` does not
retain the best genome it ever found; it retains the last generation's leader. Every "training best" this project
has quoted from a `history` array is therefore a number that may belong to a genome no longer in the file. Saving
the best-ever genome alongside the final leader would cost nothing and would make the training figures mean what
they appear to mean. It is not a change to make mid-round.

### Round 10 stopped on the account's usage limit, not on a result

All four team sessions ended between 17:41 and 18:04 UTC on 2026-12-17 with HTTP 429
`usage_limit_reached` — "You've hit your 5-hour limit · resets 8:40pm (UTC)". `terminal_reason` is
`api_error` on each; nothing in the search failed. The limit reset at 20:40 UTC and no team restarted,
because by then each session was already idle and nothing was watching them.

Where each stopped, all v10:

| team | from | genes | last reported |
|---|---|---|---|
| W1 | V1 | 4, 7, 9, 10, 11 | generation 1, ~11/96 evaluations; generation 0 F 0.389, sugarStop 0.67 |
| W2 | V2 | 12–24 | generation 1, 37/96; generation 0 F 0.219 with no gene moved |
| W3 | V4 | all 25, 8 evals | generation 1 running; generation 0 best F 0.310, candidate 0 winning |
| W4 | the splice | all 25 | generation 0, 52/96 |

Expectations 2–5 are unanswered. Expectation 1 was scored before the limit and stands.

Two things this changes for round 11. **A multi-team round has to survive a usage limit**: four teams
each holding a long-running search in a cloud session is four processes that all die at the same moment
and none of which resumes itself, and the manager cannot restart them without spending more of the
owner's budget — which is the owner's decision, not the manager's. A round that saves its state per
chunk and can be resumed from the files, rather than from a live session, would not have lost
generation 1. And **a stall is invisible**: nothing distinguished "generation 1 is still running" from
"the session died" for ten hours, because the teams were self-reporting and a dead team reports nothing.
The round 11 brief should have the manager check the team sessions' status rather than wait to be told.

### Expectation 1 scored: the two fixes compose, and the splice is the best non-original brain so far

W4's unsearched splice — V1's genome with V2's values at genes 4, 7, 9, 10, 11 — was measured on the held-out
seeds 2000–2011 before its search began, and that file (`public/data/evolve/r10/W4_start_heldout.json`) survived
the usage-limit stall. It is the one round-10 result that is complete.

| brain | C on seeds 2000–2011 | sugarStop | takeoff |
|---|---|---|---|
| original | 0.6205 ± 0.0810 | 0.919 | 1.000 |
| **W4 splice (unsearched)** | **0.4238 ± 0.1492** | **0.999** | 0.782 |
| V4 (round 9 best) | 0.3623 | 0.402 | — |
| V1 (the splice's background) | 0.3435 | 0.461 | — |
| V2 (the donor of genes 4,7,9,10,11) | 0.1436 | 0.949 | — |
| V3 | 0.1052 | 0.504 | — |
| three shuffled-wiring controls | 0.0000 each | 0.713 / 0.937 / 0.738 | — |

**The comparison is genuinely paired.** The original's twelve per-seed C values in W4's file are bit-identical to
the original's twelve values in round 9's V4 file — `0.408 0.519 0.555 1.000 0.567 0.277 0.031 0.800 0.850 0.800
0.813 0.825` in both. Same instrument, same seeds, so the per-seed differences below are real differences between
brains and not two separate measurements of a moving reference.

Paired differences, splice minus the other brain, over the twelve seeds:

| comparison | difference | SE | t |
|---|---|---|---|
| splice − V3 | +0.3186 | 0.1529 | 2.08 |
| splice − V2 | +0.2802 | 0.1630 | 1.72 |
| splice − V1 | +0.0803 | 0.1510 | 0.53 |
| splice − V4 | +0.0615 | 0.1563 | 0.39 |
| splice − original | −0.1967 | 0.1819 | −1.08 |

**Expectation 1 as written is met: above both parents, sugarStop ≥ 0.8.** But the honest reading is narrower than
the point estimates suggest. The margin over V1 and over V4 is well inside the noise (t 0.53 and 0.39), so the
splice is not *measurably* a better brain than either. What it does show, and this is the result worth keeping, is
that **the transfer of V2's walking genes carries V2's sugarStop into V1's background at no detectable cost to C**:
sugarStop goes 0.461 → 0.999, and C does not fall. Round 9's reading of sugarStop as a shared wall said those five
genes fix the guard; expectation 1 confirms the fix survives transplanting into a brain that was selected for other
things. The two fixes do not conflict.

The splice is still below the original by 0.197 (t −1.08), which is the shape expectation 5 predicted.

One caution for whoever reads the mean: the splice's per-seed scores run 0.000 to 1.408 — `0.475 0.065 0.000 1.408
0.021 0.494 1.315 0.364 0.053 0.878 0.000 0.013`. Two seeds at exactly 0.000 mean a guard went to zero on those
seeds, and the brain's average is carried by three good seeds. A brain this uneven is not yet a brain that works.

## Round 11 (2026-12-18) — pre-registered before anything was run

**The question: does the search driver throw away the best brain it finds?**

Round 9's headline number could not be read because `evolve.mjs` line 105 reassigns `best = scored[0]` every
generation without comparison. The saved genome is the leader of the **last** generation, not the best leader the
search ever had. Nine rounds of saved files cannot settle how much that costs, because `history` kept each
generation's scores and never its genomes — the evidence was discarded at the time it was made. So round 11 is a
methods round: fix the driver, prove the fix changes nothing else, and then measure the thing the fix exposes.

Three changes, all in `scripts/evolve/evolve.mjs`, none to the objective:

1. **`EVOLVE_SEED=n` makes a search reproducible.** Every random draw in the search path — the Gaussian
   perturbations, each generation's evaluation seeds, the final pick's seeds — goes through one `rnd()`. With the
   variable unset, `rnd` *is* `Math.random`, so an ordinary run is draw-for-draw the run the driver made before
   today. This exists to make check A below possible; nine rounds of searches have not been reproducible.
2. **`bestEver`** records the best generation leader by its own common-random-number score, with its genome, saved
   alongside — never instead of — the final pick. Restored across `--continue` chunks.
3. **A fresh-seed re-measurement at the end of every search.** Seeds 3000–3011, after the held-out stage, scoring
   the final pick, the best-ever leader (when it differs) and the same three shuffled-wiring controls. This is here
   because the 2000–2011 set is no longer unseen: the neuron-addition branch found a +0.120 capability "gain" that
   came entirely from the half of that set its design had been swept against, and it vanished on seeds 3000+.

**The gate, before any result from the patched driver is believed.**

- **A. Determinism.** With `EVOLVE_SEED=7`, two runs of the patched driver must produce byte-identical `best`,
  `history` and `state`. If they do not, the seeding is incomplete and nothing below is reproducible.
- **B. The measurement is untouched.** `--rescore` on the same input file, pre-patch driver versus patched, must
  return identical raw doubles — no tolerance, full precision. If it does not, the patch moved the instrument and
  every number taken with it afterwards is suspect.

Both are byte-level, as on the neuron-addition branch, where the same style of gate is what made the "the fly is
unchanged when nothing is added" claim worth anything.

**Expectations.**

1. Check A passes. 2. Check B passes.
3. In round 10's completed searches, the best-ever leader differs from the final pick in at least one. If the final
   pick is always the best-ever, the round-9 criticism was about nothing and change 2 is dead weight.
4. **The null:** on seeds 3000–3011 the best-ever leader does *not* beat the final pick by more than one standard
   error of the paired difference. A leader is a leader partly because its eight common random seeds were kind to
   it, and re-scoring on unseen seeds should wash that out. If best-ever *does* beat the final pick on fresh seeds,
   the driver has been discarding real gains since round 1 and every round's reported brain is the wrong one.
5. Round 10's winner scores **lower** on 3000–3011 than on 2000–2011 by more than one standard error. Stated as the
   suspicion to be tested rather than a hope: if it holds, "held out" has been meaning "swept against slowly".

**What round 11 does not do.** The `lif.c` inhibition clamp stays on the list and out of this round. Line 59 has no
clamp on `v`, so a conductance large enough to drive the membrane below `eInh` in one 0.5 ms Euler step makes the
inhibitory term depolarising; the neuron-addition branch demonstrated it with a GABAergic twin that *raised* its
target's firing from 10 spikes to 12. Fixing it changes every number this project has ever produced, so it needs
its own branch, its own equivalence gate, and a re-measurement of the held-out set before and after. Not today.

**Compute.** Round 10's two remaining searches and this round's gate run in this container, on four cores, at no
cost in model usage beyond the writing. Round 10's searches were lost yesterday because their state lived in four
cloud sessions that hit the account's five-hour limit; nothing about the search itself failed. Local background
processes with `--chunk 1` and `--continue` cannot lose a generation to a session ending.

### An operational finding, logged because it is the second time this round's compute has been lost

The round-10 searches and the round-11 gate were first launched with `setsid nohup`, detached from the shell, on
the reasoning that a detached process outlives the call that started it. **It does not outlive the end of a turn.**
Both jobs stopped within about two minutes of the session going idle — W4 at evaluation 24 of 96, the gate partway
through its second determinism run. There was no out-of-memory kill in the kernel log and the machine was reporting
all 15 GB free afterwards, so this was not resource exhaustion: the process group goes away with the turn.

The correct mechanism is a harness-tracked background task, which the session keeps alive and reports back on when
it exits. Combined with `--chunk 1` and `--continue`, a task that hits its own time limit mid-generation costs one
generation, not a search.

So the two ways this project has now lost running searches are a five-hour usage limit ending the cloud sessions
that held their state, and a detached local process ending with the turn that started it. Neither was a failure of
the search. Both were failures to ask where the state lives and what kills it. The generation-0 checkpoints are
what made yesterday recoverable, and `--continue` is what made today's relaunch cost nothing.

**What did survive, and it is the first half of check A.** The determinism run that finished before the processes
were reaped produced, under `EVOLVE_SEED=7`:

```
gen 0  best 0.9001071745943323  genBest 0.9001071745943323  genMean 0.22502679364858308
gen 1  best 0.4574338444019868  genBest 0.4574338444019868  genMean 0.1143584611004967
```

and the second run reached generation 0 before it died with `0.9001071745943323` and `0.22502679364858308` —
identical to the digit. The seeded RNG does what it claims for at least one generation. The gate is being run again
in full, and until it reports on two complete runs plus the `--rescore` comparison, check A is not passed, only
unfalsified.

### Check A passes, and the toy search it ran on immediately complicates the round's premise

Two complete runs under `EVOLVE_SEED=7`, 2 generations, population 4, one eval per candidate:

| | run a | run b |
|---|---|---|
| gen 0 genBest / genMean | 0.9001071745943323 / 0.22502679364858308 | identical |
| gen 1 genBest / genMean | 0.4574338444019868 / 0.1143584611004967 | identical |

**The two output files are byte-identical in their entirety**, and both reproduce the run that completed before the
detached processes were reaped — the same digits across both generations, three independent runs in agreement.
**Check A passes.** Searches are reproducible for the first time in eleven rounds.

**Now the part that matters more.** In that toy search `bestEver` is generation 0 at C 0.900 and the saved `best`
is generation 1 at C 0.458 — and **the genome is the same genome**. Candidate 0 of each generation is the
incumbent, so generation 1's leader *was* generation 0's leader, re-scored on a fresh set of common random seeds.
One brain, scored twice, 0.900 and 0.458.

That is not the driver discarding a better brain. It is the same brain's score moving by 0.44 between two sets of
eight seeds, and it means something uncomfortable for change 2: **`bestEver` as defined compares scores taken on
different seed sets, so it selects the generation whose seeds were kindest, not the best brain.** The round-9
correction was about exactly this kind of statistic. Recording it is still right — the genome was being thrown away
and now it is not — but `bestEver.C` is not evidence that the genome is better, and no entry in this log should
treat it as such. The number that can settle it is the fresh-seed re-measurement in change 3, where the final pick
and the best-ever leader are scored on one common set of seeds neither was selected on.

This also sharpens expectation 4's null. The question is not "is the best-ever leader better" — on its own score it
is better by construction. It is whether a genome picked for topping one generation survives being re-measured on
seeds that had no part in picking it.

### Container restart, and what it cost — one generation, because the checkpoint was there

The container running this session was restarted at about 20:25 UTC, taking both background tasks with it. This is
not the same event as a time limit killing a command, and the standing rule distinguishes them: resuming from a
saved checkpoint with the identical `--continue` command is allowed, and that is what happened. What was lost:

| job | saved before the restart | in flight, lost | cost |
|---|---|---|---|
| round 10, W4 | generation 0, written 19:44 | generation 1, started 19:44 | ~41 min |
| round 11, check B | the pre-patch `--rescore`, written 20:02 | the patched `--rescore`, started 20:02 | ~23 min |

W4 came back with `continuing public/data/evolve/r10/W4_brainsmell.json from generation 1`. Check B's second half is
a clean re-run rather than a retry of a killed computation, because `rescore` has no unseeded randomness in it — the
shuffled controls draw from `mulberry32` with fixed seeds — so the patched run will produce the same doubles it
would have produced at 20:02. Three mechanisms have now ended running work in two days, and `--chunk 1` with
`--continue` is the only reason the bill was one generation rather than a round.

**W4 generation 0, and a result worth recording on its own.** Best of twelve candidates: F 0.330 on its eight
common random seeds, and the leader **is the unsearched splice itself** — candidate 0, byte-identical to
`W4_start.json`. None of the eleven perturbations at `--sd 0.25` beat it.

One generation is not a basin, and twelve candidates on eight seeds is a weak test given that the same genome
scored 0.900 and 0.458 in the toy search above. But it is the first evidence about the splice's neighbourhood, and
it points the same way as expectation 1: the splice is a point the search can neither improve on quickly nor fall
off, which is what one would expect of a brain assembled from two searches' answers rather than found by one.

### Check B passes: the patch does not move the instrument

`--rescore` on `public/data/evolve/r9/V4_brainsmell.json`, seeds 2000–2011, pre-patch driver versus patched:

| entry | pre-patch C | patched C | twelve per-seed doubles |
|---|---|---|---|
| original | 0.620516 | 0.620516 | identical |
| V4 (`brainsmell`) | 0.362311 | 0.362311 | identical |

**Twenty-four raw doubles compared at full precision with no tolerance, zero differences**, and the comparison was
not limited to C: every stored ratio, every guard and every raw measurement (`flyScore`, `flyRest`, `baseFwd`,
`sugarFwd` and the rest) is identical between the two files as well. V4's 0.362311 also reproduces round 9's
published 0.3623 exactly, which is a second, independent check that the measurement has not drifted since.

**What check B does not cover, stated plainly.** It exercises `rescore()` — the function every held-out and
fresh-seed number in this project comes out of — and not the generation loop. The generation loop cannot be
compared against its pre-patch self at all, because the pre-patch driver had no seed to hold fixed; that is the
whole reason change 1 exists. So the coverage is: the measurement path is proven byte-identical, the search loop is
proven deterministic under a seed, and the search loop's equality with the old one rests on an argument from the
code rather than a measurement — with `EVOLVE_SEED` unset, `rnd` is bound to `Math.random` itself, so the sequence
of draws is the same sequence, and the only other edits add keys to the output. That is weaker than check B, and it
is the weakest link in this round.

**Expectations 1 and 2 are met.** The patched driver is now in place in the round-10 worktree as well, so W4
records `bestEver` from **generation 2** onward — generation 1 was already in flight when the gate passed, and
nothing about generation 0 or 1 is restated by the change. `scripts/evolve/_prepatch.mjs`, the temporary copy the
gate compared against, is removed from the branch; `git show HEAD~4:scripts/evolve/evolve.mjs` recovers it.

### The background time limit is the third way running work has been lost

Round 10's driver was relaunched as harness-tracked background task `b0gd4az7n` at 2026-12-18T20:26:15Z with the
longest background window available. It was **stopped by that time limit at about 22:22Z**, after roughly 1 h 56 m.
It was not restarted: a run the time limit kills is not relaunched.

What survived and what did not:

| | |
|---|---|
| checkpoint on disk | `W4_brainsmell.json`, generation 1 complete, written 21:47:15Z |
| lost | generation 2 at 42 of 96 evaluations |
| still to do for W4 | generations 2-9, then the 12-seed held-out stage, then the fresh-seed stage |

**Measured generation cost, cleanly, for the first time.** Generation 1 ran inside one window with nothing else
competing: 20:26:15Z to 21:47:15Z, **1 h 21 m** for 96 evaluations at `--pop 12 --evals 8 --workers 2`. That is
50 s of wall clock per evaluation at two workers, consistent with the ~100 s single-core figure measured from
`--reference`.

**This is a structural problem, not an accident.** One generation costs 1 h 21 m and the longest window is about
1 h 56 m. So every launch completes exactly one generation and then begins a second one it cannot finish. W4 needs
eight more generations and W1 six; at one generation per launch that is fourteen launches, and each one throws away
whatever the fifteenth to ninety-sixth evaluation of the next generation had computed. The search as configured
cannot reach its held-out stage this way.

Three distinct causes have now each destroyed a partial generation of this one search:

| cause | lost | fix |
|---|---|---|
| detached process reaped at turn end (`setsid nohup`) | gen 0, 24/96 | run as a harness-tracked background task |
| container restart | gen 1, 72/96 | resume with the identical `--continue` command |
| background time limit | gen 2, 42/96 | **no fix applied; the run is not restarted** |

The per-generation checkpoint (`--chunk 1 --continue`) means none of this corrupts the search: each loss costs only
the evaluations since the last generation boundary. But a configuration whose generation does not fit comfortably
inside one window spends a growing fraction of its compute on work it discards. Any continuation of round 10 should
first shrink the chunk — fewer candidates or fewer evaluations per candidate — so that a generation finishes with
margin, and that is a change to the pre-registered search, so it is recorded here before it is made rather than
after.

**Search progress so far, for the record.** Generation 0's leader scored 0.330 and generation 1's 0.236, each on
its own eight CRN seeds. Those two numbers are not comparable to each other — different seed sets — and neither is
comparable to the 0.4238 the unsearched splice scored on the twelve held-out seeds. Nothing here yet says the
search is improving the splice or damaging it.

## Round 12 (2026-12-19) — pre-registration: minimal targeted edits to the original

Written before any brain of this round was scored.

### What eleven rounds of searching missed

Round 10's held-out stage scored the splice, V1, V2, V3, V4 and the original on the same twelve seeds
(2000–2011), and for the first time this round reads the **per-guard** columns of that table rather than the C
column alone:

| guard | original | splice | V1 | V2 | V3 | V4 |
|---|---|---|---|---|---|---|
| fly | **1.000** | 0.691 | 0.753 | 0.873 | 0.655 | 0.799 |
| alarm | **1.000** | 0.708 | 0.958 | 0.958 | 1.000 | 0.958 |
| gfReal | **1.000** | 0.507 | 0.722 | 0.910 | 0.917 | 1.000 |
| kcSparse | **1.000** | 0.971 | 0.938 | 0.990 | 1.000 | 0.992 |
| optomotor | 0.937 | 0.942 | **1.000** | 0.923 | **1.000** | 0.908 |
| loomSteer | 0.858 | 0.818 | **1.000** | 0.577 | **1.000** | **1.000** |
| sugarStop | 0.919 | **0.999** | 0.461 | 0.949 | 0.504 | 0.402 |
| takeoff | **1.000** | 0.782 | 0.776 | 0.558 | 0.764 | 0.987 |
| mix41 | **1.000** | 0.846 | 0.905 | 0.770 | 0.602 | 0.819 |
| csRetain | **1.000** | 0.939 | **1.000** | 0.472 | 0.528 | **1.000** |
| poison, kcSignal, restMN9, restDN, dnFloor, memSign, memFloor, memBoth | 1.000 | ≥0.990 | ≥0.994 | ≥0.909 | ≥0.982 | ≥0.987 |

`capability.mjs:295` is the whole story: `C = mean(ratios) × product(guards)`. Two things follow.

**First, the original is not perfect on its own objective.** It scores 1.000 on fifteen of eighteen guards and
loses on exactly three: optomotor 0.937, loomSteer 0.858, sugarStop 0.919. Their product is 0.7388, so **26% of
the original fly's capability score is thrown away by three guards.**

**Second, every one of those three guards has already been reached by an evolved brain** — optomotor 1.000 by V1
and V3, loomSteer 1.000 by V1, V3 and V4, sugarStop 0.999 by the splice and 0.949 by V2. Evolution has never
failed to find these gains. It has failed to *keep* them: every brain that wins one of the three pays for it in
`fly`, `gfReal`, `takeoff`, `mix41` or `csRetain`, and because C is a product, one guard at 0.5 halves everything.

This also sharpens round 10's finding rather than overturning it. The splice's sugarStop gain (0.461 → 0.999) was
reported as costing nothing detectable in C, and at the level of C that is still true (+0.0803 ± 0.1510 over V1,
t 0.53). The guard columns show where the cost actually went: `gfReal` 0.722 → 0.507, `alarm` 0.958 → 0.708,
`loomSteer` 1.000 → 0.818. It was not free; it was a trade that roughly cancelled.

### The question

Eleven rounds have started every search from an evolved brain or from scratch and tried to re-optimise globally.
Round 12 inverts that: **start from the original, which already holds fifteen guards at 1.000, and apply the
smallest gene block that is known to buy one of its three imperfect guards.** Everything else stays at the fly's
own wiring.

Two blocks, read off the table above:

- **A, vision** — genes 5 (`visual proj→central`) and 6 (`visual proj→DN`), taken from V1 (+1.232, −0.798).
  Targets optomotor and loomSteer. A second route, **A2**, takes the same two genes from V3 (+1.306, −0.329),
  which reaches the same two guards by a much weaker cut to `visual proj→DN`.
- **B, walking** — genes 4, 7, 9, 10, 11 (`sensory→central`, `central→DN`, `DN→cord`, `cord E→E`, `cord I→all`),
  taken from V2 (+0.163, −0.200, +0.510, −0.493, +0.132). Targets sugarStop. This is the block round 10 proved
  carries sugarStop into a foreign background.

Plus **AB** (both blocks together), and a sign-flipped control for each block (**Aflip**, **Bflip**: the same
genes, every value negated), which asks whether a guard gain is specific to the direction of the edit or follows
from perturbing those pathways at all.

Seven brains in total including the original, scored on seeds 2000–2011 — the same held-out set as the table
above, so every number here is directly comparable to it, and the original's twelve per-seed values are a
built-in check that nothing in the harness has drifted.

### Expectations

1. **The original reproduces exactly.** Its twelve per-seed C values come back bit-identical to round 9's
   `0.408 0.519 0.555 1.000 0.567 0.277 0.031 0.800 0.850 0.800 0.813 0.825`, C = 0.6205, with optomotor 0.937,
   loomSteer 0.858 and sugarStop 0.919. Same seeds, same code: anything else means the harness moved.
2. **Block A raises its two target guards.** optomotor and loomSteer both ≥ 0.98, against the original's 0.937
   and 0.858.
3. **Block B raises sugarStop** to ≥ 0.98, against the original's 0.919.
4. **The sign-flipped controls do not.** Aflip's optomotor ≤ 0.937 and Bflip's sugarStop ≤ 0.919. If a flip buys
   the guard too, the gain is not about the direction of the edit and expectations 2 and 3 mean much less.
5. **At least one edit beats the original on C**, paired over the twelve seeds, t > 2. **This is the expectation
   I expect to fail.** Every block that bought a guard in V1–V4 also cost `gfReal`, `alarm`, `takeoff` or `fly`,
   and in the original those four start at 1.000, so they have only one direction to move. The outcome I actually
   predict is each block raising its target guard while lowering two or three others, leaving C within noise of
   0.6205 or below it. Recording the prediction so the failure counts as one.
6. **Ceiling, for scale.** If all three guards reached 1.000 and nothing else moved, C would be
   0.6205 / (0.937 × 0.858 × 0.919) = **0.840** — a 35% gain over the fly evolution built, and the first brain in
   this project to beat it. This is an approximation and not a target: C averages a per-seed product, not a
   product of per-seed means, so the mean-level arithmetic is off by a Jensen term of unknown sign.

### Why this round can actually finish

Round 10's search cannot: one generation costs 1 h 21 m against a ~1 h 56 m window, so every launch discards part
of a generation. Round 12 runs **no search at all** — it is seven brains × twelve seeds = 84 evaluations, about
35 minutes at four workers, inside one window with an hour to spare. The expensive part of this project was never
the measurement; it was the search, and this round does not need one.

### Round 12 scored

Seeds 2000–2011, `CAPABILITY_V=10`, four workers, 84 evaluations in one call.

| brain | C | d vs original (paired) | t |
|---|---|---|---|
| **original** | **0.6205 ± 0.0810** | — | — |
| B walk V2 | 0.4795 ± 0.0827 | −0.1411 ± 0.1227 | −1.15 |
| Bflip walk V2 negated | 0.1526 ± 0.0624 | −0.4679 ± 0.1123 | −4.17 |
| Aflip vision V1 negated | 0.0344 ± 0.0187 | −0.5861 ± 0.0913 | −6.42 |
| A vision V1 | 0.0000 | −0.6205 ± 0.0810 | −7.66 |
| A2 vision V3 | 0.0000 | −0.6205 ± 0.0810 | −7.66 |
| AB vision+walk | 0.0000 | −0.6205 ± 0.0810 | −7.66 |

| guard | original | A | A2 | B | AB | Aflip | Bflip |
|---|---|---|---|---|---|---|---|
| fly | 1.000 | 0.289 | 0.352 | 0.938 | 0.363 | 0.993 | 0.796 |
| **alarm** | 1.000 | **0.000** | **0.000** | 1.000 | **0.000** | 1.000 | 1.000 |
| restDN | 1.000 | 0.908 | 0.929 | 0.900 | 0.892 | 0.994 | 0.954 |
| gfReal | 1.000 | 0.833 | 0.674 | 1.000 | 0.868 | 0.688 | 1.000 |
| kcSparse | 1.000 | 1.000 | 1.000 | 0.949 | 0.932 | 1.000 | 0.990 |
| optomotor | 0.937 | 0.485 | 0.767 | 0.833 | 0.585 | 0.364 | 0.905 |
| **loomSteer** | 0.858 | **1.000** | **1.000** | 0.770 | **1.000** | 0.189 | 0.388 |
| **sugarStop** | 0.919 | 0.895 | 0.916 | **1.000** | **1.000** | 0.923 | 0.759 |
| takeoff | 1.000 | 0.899 | 0.994 | 1.000 | 0.851 | 0.714 | 1.000 |
| poison, kcSignal, restMN9, dnFloor, memSign, mix41, csRetain, memFloor, memBoth | 1.000 | ≥0.970 | ≥1.000 | ≥0.980 | ≥0.968 | ≥0.978 | ≥0.975 |

**Expectation 1 — MET, exactly.** The original returned `C = 0.6205160723529476`, bit-identical to round 9's
value, with the same twelve per-seed numbers and optomotor 0.937, loomSteer 0.858, sugarStop 0.919. The harness
has not drifted. (Round 10's log quoted seed 2010 as 0.813; the stored value is 0.8125, so that was my rounding,
not a change.)

**Expectation 2 — HALF MET, and the half that failed is the interesting one.** Block A took loomSteer from 0.858
to a perfect **1.000**, and the raw measure says it is real and large: `loomAway` 4.063 → **10.984**, 2.7× the
original's steering-away response. But optomotor went the wrong way, 0.937 → **0.485**, and the prediction of
≥0.98 failed badly.

**Expectation 3 — MET.** Block B took sugarStop from 0.919 to a perfect **1.000**.

**Expectation 4 — MET, cleanly, for both blocks.** Negating block A's two genes drove loomSteer to 0.189 and
`loomAway` to **−0.639** — a fly that steers *toward* the looming stimulus. Negating block B drove sugarStop to
0.759, below the original. Both gains are specific to the direction of the edit, not to perturbing those pathways
at all. This is the strongest control result the project has produced.

**Expectation 5 — FAILED, as predicted.** No edit beat the original. The best, block B at 0.4795, is 0.1411 below
it (t −1.15).

**Expectation 6 — the mean-level arithmetic is good to about 1–3%.** `mean(ratios) × product(guards)` against the
actual C: original 0.6267 vs 0.6205, B 0.4649 vs 0.4795. So the Jensen term is small and the 0.840 ceiling
estimate stands as an estimate.

#### What actually happened to block A: the fly sets off its own alarm

`capability.mjs:224` defines `alarm` as `clamp(1 − flowGF/2, 0, 1) × …`, where `flowGF` is giant-fibre firing to
**translational optic flow** — the visual field a fly sees when it flies forward. The original fires **0 spikes**.
Block A fires **20.3**. Block A2 fires **24.0**. The sign-flipped control fires **0**.

Strengthening `visual proj→central` by 2.35× builds a brain that cannot tell its own forward motion from an
approaching predator: it triggers the escape reflex at ordinary optic flow. `alarm` goes to zero, and because
`C = mean(ratios) × product(guards)`, **one guard at zero makes C exactly zero** — which is why three of the six
edits score 0.0000 despite A and AB holding loomSteer at a perfect 1.000.

**This falsifies the premise the round was designed on.** I pre-registered these blocks as composable because they
sit in different parts of the brain. They are not independent of the background they sit in. V1 carries the same
gene 5 at the same +1.232 and keeps `alarm` at 0.958 — so V1's *other* genes, most likely the central
excitation/inhibition block (genes 0–3, where V1 runs `I→E central` at +0.411, a third more inhibition onto
excitatory central neurons), are what keep the false alarm suppressed. A gene block that is safe inside one genome
is not safe on its own.

#### Block B is the real result, and it is the best non-original brain so far

C = 0.4795 ± 0.0827 beats round 10's splice (0.4238) and is **not significantly below the original** (t −1.15).
More striking is where it wins and loses:

| | original | B walk V2 |
|---|---|---|
| odour | 1.000 | 1.036 |
| escape | 1.000 | 1.213 |
| feeding | 0.242 | **0.327** |
| energy | 1.000 | 1.015 |
| memory | 1.000 | 1.024 |
| **mean(ratios)** | 0.8483 | **0.9230** |
| **product(guards)** | **0.7388** | 0.5037 |

**Block B improves every one of the five reward terms and loses only on guards.** Five genes of the walking path
make the fly better at every job the objective scores — feeding by 35% — and the entire loss comes from
collateral: `restDN` 1.000 → 0.900, `optomotor` 0.937 → 0.833, `loomSteer` 0.858 → 0.770, `kcSparse` 1.000 →
0.949, `fly` 1.000 → 0.938. Not one of those is catastrophic. Multiplied together they cost 32%.

If block B's sugarStop gain could be had without the collateral, C would be 0.6205 / 0.919 = **0.675** — the first
brain in this project to beat the fly evolution built.

#### A limitation this round exposed in the harness

Block B's twelve per-seed scores are `0, 0.686, 0.25, 0, 0.539, 0.549, 0.685, 0.647, 0.717, 0.632, 0.828, 0.22`.
**Two of the twelve are exactly zero**, so some guard collapses completely on seeds 2000 and 2003 while averaging
near 1.000 across the rest. `rescore()` stores only the mean of each guard, so a mean of 0.938 cannot be
distinguished from "1.000 on ten seeds and 0 on two" — and those are very different brains. Recording per-seed
guards is a one-key addition to the output and belongs in its own commit behind its own equivalence gate, like
round 11's changes. Logged, not yet done.

## Round 12, second measurement — pre-registration: decompose block B

Written before any brain of this measurement was scored. The window freed by the first measurement finishing in
35 minutes is spent on the question that measurement raised.

### Why

Block B improved all five reward terms and lost only on guards, none of them catastrophic on its own. Its sugarStop
gain is perfect (0.919 → 1.000) and its collateral is spread across five guards that each cost 5–11%. If the gain
and the collateral are carried by *different genes of the block*, a smaller edit beats the original: C would be
0.6205 / 0.919 = 0.675.

Block B is five genes. This measurement scores each of them alone on the original's background, plus two subsets,
on the same twelve seeds:

| brain | genes | value from V2 |
|---|---|---|
| B4 | sensory→central | +0.163 |
| B7 | central→DN | −0.200 |
| B9 | DN→cord | +0.510 |
| B10 | cord E→E | −0.493 |
| B11 | cord I→all | +0.132 |
| B79 | central→DN, DN→cord | the DN-directed pair, no cord genes |
| Bno10 | 4, 7, 9, 11 | block B less the largest single cut |

### Expectations

1. **sugarStop is carried by gene 9, `DN→cord` at +0.510.** Prediction: B9's sugarStop ≥ 0.98, and no
   single-gene edit other than B9 reaches 0.98. Gene 9 is the one gene where V2 is uniquely positive among V1–V4
   (V1 −0.493, V3 −1.069, V4 −0.391), and V2 and the splice are the only brains that ever scored sugarStop above
   0.94. If instead the gain needs several genes together, B9 falls short and `Bno10` or `B79` carries it.
2. **The collateral separates from the gain.** At least one single-gene edit holds `restDN`, `optomotor` and
   `loomSteer` all within 0.02 of the original while reaching sugarStop ≥ 0.98. If every edit that buys sugarStop
   also loses those three, the gain and the collateral are the same mechanism and block B is a dead end.
3. **Additivity.** Block B's guard product (0.5037) is approximately the product of its five single-gene guard
   products, each taken relative to the original. Deviation beyond 10% means the genes interact, as block A's did
   with its background.
4. **The headline: some edit beats the original**, C > 0.6205 paired over the twelve seeds with t > 2. Unlike
   expectation 5 of the first measurement I am not predicting this one to fail — block B's ratio/guard split is
   the most favourable this project has seen. But the base rate is twelve rounds and no wins, so the honest prior
   is still against it.
5. **No edit zeroes a guard.** None of these genes touches the visual projection, so the `alarm` collapse that
   zeroed A, A2 and AB should not recur. If a walking-path gene zeroes a guard, that is a new finding and the
   round's most important one.

### Round 12, second measurement scored — one gene beats the original

Seeds 2000–2011, `CAPABILITY_V=10`, four workers, 96 evaluations.

| brain | gene(s) edited | C | d vs original (paired) | t |
|---|---|---|---|---|
| **B7** | `central→DN` × 0.87 | **0.8019 ± 0.0000** | **+0.1814 ± 0.1073** | **1.69** |
| B9 | `DN→cord` × 1.42 | 0.6870 | +0.0665 ± 0.0856 | 0.78 |
| Bno10 | 4, 7, 9, 11 | 0.6258 | +0.0053 ± 0.1188 | 0.04 |
| **original** | — | **0.6205** | — | — |
| B79 | 7 + 9 | 0.5833 | −0.0372 ± 0.1439 | −0.26 |
| B11 | `cord I→all` × 1.10 | 0.5663 | −0.0542 ± 0.1114 | −0.49 |
| B10 | `cord E→E` × 0.71 | 0.4665 | −0.1540 ± 0.1331 | −1.16 |
| B (all five) | 4, 7, 9, 10, 11 | 0.4795 | −0.1411 ± 0.1227 | −1.15 |
| B4 | `sensory→central` × 1.12 | 0.3916 | −0.2290 ± 0.1577 | −1.45 |

| guard | original | B4 | B7 | B9 | B10 | B11 | B79 | Bno10 |
|---|---|---|---|---|---|---|---|---|
| fly | 1.000 | 0.780 | **1.000** | 0.963 | 0.901 | 0.924 | 0.972 | 0.942 |
| restMN9 | 1.000 | 0.953 | 0.997 | 0.952 | 0.944 | 0.952 | 0.983 | 0.986 |
| restDN | 1.000 | 0.871 | 0.954 | **1.000** | 0.967 | **1.000** | 0.948 | 0.906 |
| gfReal | 1.000 | 1.000 | **1.000** | 1.000 | 1.000 | 1.000 | 1.000 | 0.993 |
| kcSparse | 1.000 | 0.941 | **1.000** | 1.000 | 1.000 | 1.000 | 1.000 | 0.933 |
| optomotor | 0.937 | 0.750 | **0.937** | 0.905 | 1.000 | 0.794 | 0.861 | 0.964 |
| loomSteer | 0.858 | 0.944 | **0.955** | 0.948 | 0.920 | 0.999 | 0.752 | 0.887 |
| sugarStop | 0.919 | 0.818 | **1.000** | 0.999 | 0.709 | 0.945 | 1.000 | 1.000 |
| **guard product** | **0.7388** | 0.3530 | **0.8516** | 0.7852 | 0.5358 | 0.6596 | 0.5868 | 0.6670 |
| **mean(ratios)** | 0.8483 | 0.8847 | **0.9248** | 0.8584 | 0.8532 | 0.8925 | 0.8962 | 0.9344 |

**B7 is a single gene — `central→DN` weakened to 0.87× — and it is the first brain in this project whose
capability score exceeds the original's.** It raises both halves of the objective at once: mean(ratios) 0.8483 →
0.9248 and guard product 0.7388 → **0.8516**. It is the only brain ever scored here that holds `fly`, `gfReal`,
`kcSparse` at 1.000 and `optomotor` at exactly the original's 0.937 while raising `sugarStop` to 1.000 and
`loomSteer` to 0.955. Its only losses anywhere are `restDN` 1.000 → 0.954 and `restMN9` 1.000 → 0.997.

The raw measures say what it did: `sugarWin` 4.062 → **7.708**, so the fly's slowing on leg sugar nearly doubles;
`mix41` −16.354 → −9.792; `baseDN` 8.287 → 7.233 Hz, a lower resting descending drive, which is exactly what
weakening `central→DN` should do; `flowGF` stays at **0**, so none of block A's false alarm. One interpretation —
and it is an interpretation, not a measurement — is that the original's `central→DN` is strong enough to keep
descending neurons partly driven by central background activity, and damping it 13% lets genuine sensory signals
stand out. Nothing here tests that.

#### Scoring the expectations, including the one that matters

**Expectation 1 — half met.** Gene 9 does carry sugarStop, as predicted: 0.919 → 0.999. The other half of the
prediction, that no other single gene reaches 0.98, **failed**: B7 reaches 1.000. Two genes of the block carry
sugarStop independently.

**Expectation 2 — not met as written, but substantively supported.** No edit held `restDN`, `optomotor` and
`loomSteer` all within 0.02 of the original while reaching sugarStop ≥ 0.98: B7 misses on restDN (0.954) and B9 on
optomotor (0.905). The *point* of the expectation — that the gain separates from the collateral — is carried
decisively: B7 reaches sugarStop 1.000 with a guard product of 0.8516 against the full block's 0.5037.

**Expectation 3 — failed, decisively, and informatively.** Multiplying the five single-gene guard products
(relative to the original: 0.478, 1.153, 1.063, 0.725, 0.893) predicts a block-B guard product of 0.2801. The
actual value is 0.5037 — the block is **80% better than additivity predicts**, so these genes strongly compensate
one another. And the reverse of what the round assumed is also true: **the best single gene beats the whole block
by 0.32 in C.** Adding the other four genes to B7 makes the brain worse.

**Expectation 4 — NOT met at the pre-registered threshold.** I registered "C > 0.6205 paired, t > 2". B7 clears
the first (0.8019) and misses the second: **t = 1.69**, two-sided p ≈ 0.12. Three edits exceed the original's
point estimate (B7, B9, Bno10); none clears t > 2. **This does not yet count as beating the original.**

Why the t is low is worth stating exactly, because it changes what to do next rather than what to claim. B7's
twelve per-seed scores are `0.871, 0.920, 0.842, 0.886, 0.759, 0.942, 0.741, 0.852, 0.872, 0.133, 0.922, 0.883`.
Eleven of the twelve sit between 0.74 and 0.94, and B7 beats the original on **11 of 12 seeds**, several of them
by enormous margins (0.408 → 0.871, 0.277 → 0.942, 0.031 → 0.741). The whole of the variance is one seed, 2009,
where it falls to 0.133 against the original's 0.800. A sign test on 11 of 12 would give p = 0.003, but **I did not
pre-register a sign test and am not going to adopt one after seeing the data** — it is recorded here as an
observation about where the variance lives, not as a result. The right response to a t of 1.69 is more seeds,
pre-registered, and that is the next measurement.

**Expectation 5 — met at the mean level, failed at the per-seed level.** No brain's *mean* guard is zero. But
`Bno10` scored exactly **0** on seed 2009, which can only happen if a guard collapsed completely there, and B7's
worst seed is 2009 as well. **Seed 2009 is where the walking-path edits break**, and the harness cannot presently
say which guard does it, because `rescore()` stores only guard means. That limitation, logged earlier today as a
nice-to-have, is now blocking a specific question.

## Round 12, third measurement — pre-registration: confirm B7 on fresh seeds at higher power

Written before any brain of this measurement was scored.

B7 exceeds the original's capability score by +0.1814 but misses the pre-registered t > 2 at t = 1.69, so it does
not yet count. Two things are wrong with the evidence and both have the same fix.

**Power.** At the observed effect (d 0.1814, sd 0.3718) a paired t of 2 needs **17 seeds**. Twelve were used.

**Seed family.** Nothing selected B7 by search — it is a single-gene edit named in a pre-registration — but the
*choice* of block B came from its performance on seeds 2000–2011, and B7 was then found by decomposing that block
on the same twelve seeds. There is a selection path, so the number must be re-measured on seeds the choice never
touched.

This measurement scores the original, B7, B9 and Bno10 on **seeds 3000–3023**, twenty-four seeds that no decision
in this project has used, under `CAPABILITY_V=10`. 96 evaluations, about 40 minutes.

### Expectations

1. **The test. B7 beats the original on fresh seeds: d > 0 with paired t > 2.** This is the whole point of the
   measurement. If it misses again, B7 does not beat the original and this log will say so in those words. No
   substitute statistic will be adopted afterwards to rescue it.
2. **B7's guard profile reproduces.** sugarStop ≥ 0.98, `fly` ≥ 0.98, `optomotor` within 0.02 of the original's on
   the same seeds, and `flowGF` = 0 (none of block A's false alarm). If the profile does not reproduce, the
   twelve-seed profile was noise.
3. **B9 also beats the original, by less than B7.** Predicted 0 < d(B9) < d(B7).
4. **Bno10 does not beat B7.** Adding the other three genes back to B7 does not help, consistent with the
   additivity failure already measured.
5. **The outlier is a property of the brain, not of seed 2009.** At least one of the twenty-four fresh seeds puts
   B7 below 0.30. If none does, the 0.133 at seed 2009 was specific to that seed and B7's true variance is much
   lower than the twelve-seed estimate — which would make it stronger, not weaker, and would need saying.

### Round 12, third measurement scored — B7 does not beat the original

Seeds 3000–3023, twenty-four seeds, `CAPABILITY_V=10`, 96 evaluations.

| brain | C | d vs original (paired, n=24) | t | seeds won |
|---|---|---|---|---|
| **original** | **0.6784 ± 0.0649** | — | — | — |
| B7 `central→DN` × 0.87 | 0.6866 ± 0.0501 | **+0.0081 ± 0.0754** | **0.11** | 11/24 |
| B9 `DN→cord` × 1.42 | 0.5621 ± 0.0792 | −0.1163 ± 0.0919 | −1.27 | 11/24 |
| Bno10 | 0.4822 ± 0.0664 | −0.1962 ± 0.1097 | −1.79 | 8/24 |

**Expectation 1 — FAILED. B7 does not beat the original.** I committed in advance to writing that in those words
if the test missed a second time, and it missed by a distance: the advantage falls from +0.1814 (t 1.69, winning
11 of 12 seeds) to **+0.0081 (t 0.11, winning 11 of 24)**. Not a smaller effect — no effect. The fresh measurement
also *excludes* the twelve-seed estimate: +0.1814 sits 2.30 standard errors above the fresh value. No substitute
statistic is being adopted, as promised. **The +0.1814 was a property of seeds 2000–2011, not of the brain.**

**Expectation 2 — not met.** B7's guard profile did not reproduce. sugarStop held (0.992 ≥ 0.98 ✓) and `flowGF`
stayed at 0 ✓, but `fly` fell to 0.935, below the 0.98 predicted, and `optomotor` moved by +0.112 rather than
staying within 0.02 of the original's.

**Expectation 3 — FAILED.** B9 was predicted to beat the original by less than B7. It is *worse* than the original
by 0.1163.

**Expectation 4 — met.** Bno10 (−0.1962) does not beat B7. Adding genes back still hurts, which is the one
conclusion from the second measurement that survives.

**Expectation 5 — met, and it was the warning sign.** At least one fresh seed was predicted to put B7 below 0.30.
Three did: 0.227, 0.234, 0.248. The collapse at seed 2009 was a property of the brain, not of that seed — which
means the twelve-seed run simply happened to catch one instance of it instead of three.

#### Why the round's founding observation was also seed-dependent

The round was built on "the original loses 26% of its score to three guards: optomotor 0.937, loomSteer 0.858,
sugarStop 0.919." On seeds 3000–3023 the same original scores **optomotor 0.848, loomSteer 0.927, sugarStop
0.969**, and C = 0.6784 rather than 0.6205. The guard product is similar (0.7622 against 0.7388) but its
*composition* is not: optomotor is now the largest loss and sugarStop has nearly closed. **The three weak guards
the entire round aimed at are not stable across seed families.** An edit aimed at the weakest guard of one family
is aimed at nothing in particular in another.

#### The finding that actually matters, and it is methodological

This is the **third** time in this project that an apparent capability gain has evaporated on fresh seeds. The
reason is now measurable rather than mysterious. The paired per-seed standard deviation of C between two brains is
about **0.37**. For a paired t of 2 that requires

| effect in C | seeds needed |
|---|---|
| 0.18 | 17 |
| 0.10 | 55 |
| 0.05 | 218 |

Every held-out stage in this project has used **twelve**. Twelve seeds can only detect a difference of roughly
0.18 in C, which is 29% of the original's score — an enormous effect. Every gain this project has reported below
that size, in eleven rounds, was below its own detection threshold, and the ones that looked significant were the
ones where noise happened to line up. The searches were not finding brains; they were finding seed sets.

Nothing is wrong with the objective, the connectome or the driver. The measurement was never powerful enough to
answer the question being asked of it, and no amount of further searching fixes that. **The next round's work is
to raise the held-out stage to at least 55 seeds and re-measure what the project already believes**, starting with
the original against B7 and against round 10's splice, before any new brain is proposed.

#### What survives from round 12

- **The alarm failure is real and large**: strengthening `visual proj→central` takes giant-fibre firing to
  translational optic flow from 0 spikes to 20.3, on both seed families. A 20-spike difference is not a noise
  effect. The fly genuinely cannot distinguish its own forward motion from an approaching predator.
- **Gene blocks are not independent of their background.** V1 carries the same gene 5 at the same value and keeps
  `alarm` at 0.958; alone on the original it goes to zero.
- **The sign-flipped controls worked**, on both measurements, and are the cleanest control result the project has.
- **Adding genes to a working edit makes it worse**, confirmed on both seed families (Bno10 < B7 on each).
- **Nothing beats the original.** After twelve rounds the best honest statement is unchanged: no rewiring of this
  connectome has been shown to improve on the fly's own.

## Round 13 (2026-12-20) — pre-registration: re-measure what the project believes, at 60 seeds

Written before any brain of this round was scored. The owner approved spending this round on re-measurement
rather than on proposing new brains.

### Why

Round 12 established that the paired per-seed standard deviation of C between two brains is about **0.37**, so a
paired t of 2 needs 17 seeds for an effect of 0.18, **55 for 0.10** and 218 for 0.05. Every held-out stage in
twelve rounds used **twelve**. Every claim this project has made about a difference smaller than 0.18 in C was
therefore made below its own detection threshold, and at least three apparent gains have since evaporated on fresh
seeds.

This round does not propose a brain. It re-measures the claims the project is actually resting on, at **60 seeds**
— enough for t ≈ 2.1 at an effect of 0.10 — on seed family **4000–4059**, which no search, selection or report in
this project has ever touched.

Two calls, each well inside one window: 3 brains × 60 seeds = 180 evaluations, about 75 minutes at four workers.

- **Call 1 (running): original, B7, W4 splice.** The two headline claims — today's single-gene near-miss and
  round 10's "best non-original brain".
- **Call 2 (after): original, V4, S5.** Round 9's lead and round 8's lead.

### Expectations

1. **B7's null holds.** |d| < 0.10 against the original with t < 2. Round 12's third measurement put it at
   +0.0081 ± 0.0754 on 24 seeds; 60 seeds should keep it near zero and tighten the interval. If instead a real
   effect of ≥ 0.10 appears, the 24-seed measurement was underpowered too and the whole power table needs redoing.
2. **The splice is significantly worse than the original**, t < −2. Round 10 reported it at 0.4238 against 0.6205
   — d −0.1967 ± 0.1819, t −1.08 — and called it the best non-original brain on the strength of a comparison that
   could not resolve its own sign. At 60 seeds the sign should become certain, and the prediction is that the
   project's best non-original brain is *reliably* worse than the fly, not "statistically indistinguishable".
3. **The original's own score is seed-family dependent, and its weak guards reshuffle again.** It scored C 0.6205
   on 2000–2011 and 0.6784 on 3000–3023; predicted 0.60–0.72 here. More specifically, `optomotor`, `loomSteer` and
   `sugarStop` are predicted **not** to come back in the same rank order as either earlier family (2000–2011:
   loomSteer worst; 3000–3023: optomotor worst). If they do hold rank, the guard profile is stable after all and
   round 12's premise was better than its conclusion.
4. **The power model generalises.** The observed `sem(d)` for B7 at 60 seeds is predicted to fall in 0.040–0.060,
   i.e. a per-seed paired sd of 0.31–0.46 against the 0.37 measured at 24 seeds. This expectation tests the table
   that the rest of this round's design rests on; if it misses, the seed counts above are wrong.

### Round 13, first measurement — B7 and the splice on 60 fresh seeds

Seeds 4000–4059, 180 evaluations, `CAPABILITY_V=10`, objective v10, four workers.
Command and output: `public/data/evolve/r13/call1.json`, `call1.log`.

| brain | C (mean ± sd) | d vs original | sem(d) | t | seeds won | seeds scoring 0 |
|---|---|---|---|---|---|---|
| original | 0.5813 ± 0.3616 | — | — | — | — | 10 / 60 |
| B7 `central->DN` ×0.87 | 0.5894 ± 0.3181 | **+0.0080** | 0.0623 | **0.13** | 28 / 60 | 6 / 60 |
| W4 splice (V1+V2 walking) | 0.2641 ± 0.3058 | **−0.3173** | 0.0584 | **−5.44** | 14 / 60 | 16 / 60 |

**E1 — MET.** B7's null holds and is now tight. d = +0.0080 with sem 0.0623; the
twelve-seed estimate of +0.1814 that round 12 reported sits 2.78 sem above this
value, so sixty seeds exclude it. B7 wins 28 of 60 seeds, which is a coin flip.
Two independent fresh-seed measurements (24 seeds at 3000+, 60 seeds at 4000+)
now agree: **the single best edit found in thirteen rounds does nothing.**

**E2 — MET decisively, and larger than predicted.** The splice is worse by
−0.3173 at t = −5.44. Round 10 measured −0.1967 ± 0.1819 (t −1.08) on twelve
seeds and called the splice the best non-original brain; the true effect is
**1.6× larger and in the direction round 10 could not resolve.** This is the
first claim in the project to be overturned rather than merely unconfirmed.

Where the splice's damage lives is not where round 10 looked. Its **task
performance is far better than the original's** — mean of the five ratios 2.103
against 0.862, with odour 2.38, feeding 2.91, memory 2.98 (`sugarWin` 61.4 vs
5.7, `memRel` 0.389 vs 0.121). Its **guard product is 0.131 against 0.681**:
`gfReal` 0.476 (`loomGF` 6.20 vs 1.99 — the giant fibre fires well past the
three-spike ceiling), `takeoff` 0.748, `fly` 0.779, `loomSteer` 0.766,
`alarm` 0.817. The splice is a fly that is better at every task and no longer
behaves like a fly. Round 10's framing of it as "the best non-original brain"
was reading mean(ratios) through a comparison too noisy to show the guards.

**E3 — half met, half missed.** The original's weak guards reshuffled into a
**third distinct order**: `optomotor` 0.789 < `sugarStop` 0.921 < `loomSteer`
0.937, matching neither 2000–2011 (loomSteer worst) nor 3000–3023 (optomotor
worst, sugarStop best). But the predicted band for C was 0.60–0.72 and the
measurement came in **below it at 0.5813.** The original's score is more
seed-family dependent than the band allowed. Three families now:
0.6205 (2000–2011), 0.6784 (3000–3023), 0.5813 (4000–4059).

**E4 — FAILED, and this is the round's real finding.** The paired per-seed sd
was predicted at 0.31–0.46 and measured at **0.4827** for B7 and 0.4520 for the
splice. The power table every round since twelve has been designed against used
0.37. The seed counts it gives are therefore **~1.7× too small**:

| effect in C | seeds (sd 0.37, as used) | seeds (sd 0.48, measured) |
|---|---|---|
| 0.18 | 17 | 28 |
| 0.10 | 55 | **92** |
| 0.05 | 218 | 369 |

Sixty seeds resolve d = 0.125, not 0.10. The re-measurement the owner approved
at "55 seeds" was itself under-powered for its stated target, by the same kind
of error it was built to catch.

#### Why pairing is not buying what it was assumed to buy

The original's per-seed C is **bimodal, not spread**: 36 of 60 seeds fall in
0.78–0.99, 19 fall below 0.40, and 10 are exactly 0. Almost nothing sits in
between. A seed does not make the fly a little worse; it either works or a
guard collapses to zero and takes C with it.

The zero events are **not shared between brains on the same seed**, which is
what common random numbers were supposed to deliver:

| | zero seeds | also zero in the original |
|---|---|---|
| original | 4001 4016 4019 4022 4034 4035 4039 4050 4052 4055 | — |
| B7 | 4003 4010 4018 4022 4031 4040 | 1 of 6 |
| splice | 4000 4008 4010 4012 4013 4017 4022 4025 4028 4031 4034 4035 4036 4038 4049 4053 | 3 of 16 |

So the dominant noise term is a per-brain, per-seed Bernoulli catastrophe at
roughly 17–27%, and it is close to independent across brains. **CRN pairing
cancels almost none of it.** That is the whole reason the paired sd is 0.48
instead of something near zero, and no number of seeds makes a 0.05 effect
cheap while this term stands.

The fix is not more seeds. It is finding out *which guard* goes to zero and
whether it is a real behavioural failure or an artefact of the measurement.
`rescore()` currently stores guard **means** only, so a mean of 0.938 cannot be
told apart from "1.000 on fifty-six seeds, 0 on four". Adding per-seed guards to
`rescore()`'s output — logged as pending since round 12 — is now the item
blocking every quantitative claim this project can make. It is an additive
output key behind its own equivalence gate and should be the next commit.

#### Per-seed guards in `rescore()` — equivalence gate

Pending since round 12, and promoted to blocking by round 13's first measurement.
One additive output key, `perSeedGuard`, holding each guard's value on every
held-out seed instead of only its mean.

Gate: the same rescore (`B7.json`, seeds 4000–4001, `CAPABILITY_V=10`) run with
the file before the patch and after it.

```
pre  keys: C,ratio,guard,raw,perSeedC,rules
post keys: C,ratio,guard,perSeedGuard,raw,perSeedC,rules
identical ignoring perSeedGuard: true
pre C : [0.40676614703230546, 0.5190376556965182]
post C: [0.40676614703230546, 0.5190376556965182]
```

Bit-identical on every pre-existing key, and the new key resolves exactly the
ambiguity it was added for — on those two seeds `loomSteer` reads 0.858 as a
mean and `[0.964, 0.752]` per seed, `fly` reads 0.694 and `[0.536, 0.852]`.
Round 13's own call-1 and call-2 files predate the patch and still carry guard
means only; from round 14 the zero-collapse seeds can be attributed.

### Round 13, second measurement — V4 and S5 on the same 60 seeds

Seeds 4000–4059, 180 evaluations, `CAPABILITY_V=10`, four workers.
Files: `public/data/evolve/r13/call2.json`, `call2.log`.

| brain | C (mean ± sd) | d vs original | sem(d) | t | seeds won | seeds scoring 0 |
|---|---|---|---|---|---|---|
| original | 0.5813 ± 0.3616 | — | — | — | — | 10 / 60 |
| V4 (round 9 lead) | 0.4014 ± 0.3313 | **−0.1799** | 0.0650 | **−2.77** | 22 / 60 | 8 / 60 |
| S5 (round 8 lead) | 0.0462 ± 0.0595 | **−0.5351** | 0.0471 | **−11.36** | 8 / 60 | 19 / 60 |

**One caveat, stated before the conclusion.** S5 was selected in round 8, before
the v10 objective existed. Part of its loss here is being scored against an
objective it was never selected under, not seed count. **V4 is the clean case**:
it was selected in round 9 under v10, on twelve held-out seeds, and on sixty it
is significantly worse than the fly it was supposed to improve.

#### Every brain this project ever selected has the same defect

Put the four re-measured brains beside each other and the pattern is not
subtle. All four beat the original on the task ratios. All four lose on guards,
and by more than they gain.

| | original | B7 | V4 | splice | S5 |
|---|---|---|---|---|---|
| mean(ratios) | 0.862 | 0.868 | **1.608** | **2.103** | **1.667** |
| guard product | **0.681** | 0.672 | 0.259 | 0.131 | 0.032 |
| C | **0.581** | 0.589 | 0.401 | 0.264 | 0.046 |
| `sugarWin` | 5.69 | 3.88 | 38.79 | 61.38 | 61.46 |
| `mix41` | −15.10 | −13.77 | **+9.23** | +10.75 | **+15.92** |
| `sugarStop` guard | 0.921 | 0.963 | 0.527 | 0.996 | **0.191** |
| `memRetain` | 0.656 | 0.656 | 0.536 | 0.478 | 0.355 |

`sugarWin` is how long the fly keeps feeding; `mix41` is its response to sugar
laced with bitter, negative meaning it rejects the mixture. The original rejects
it at −15.1 and feeds for 5.7. V4 and S5 **accept** it at +9.2 and +15.9 and
feed for 39 and 61. The search did not find a smarter fly. It found
**hyperphagia** — a fly that eats everything, forever, and forgets faster
(`memRetain` 0.656 → 0.355).

That is exactly what the guards exist to prevent, and the guards worked: they
drove S5's product to 0.032 and its C to 0.046, 8% of the original's. The
failure was never in the objective. It was that **twelve held-out seeds cannot
resolve guard damage of this size**, so every round scored its winner, saw a
plausible number, and shipped it. S5 is the brain this project benchmarked at
Doom and Pong and made media of for months.

#### What thirteen rounds actually produced

Four brains re-measured on sixty fresh seeds against the original:

| claim as reported at the time | seeds then | re-measured | verdict |
|---|---|---|---|
| B7 `central->DN` ×0.87, +0.1814 (round 12) | 12 | +0.0080, t 0.13 | **null** |
| W4 splice, best non-original brain (round 10) | 12 | −0.3173, t −5.44 | **reversed** |
| V4, round 9 lead under v10 | 12 | −0.1799, t −2.77 | **worse** |
| S5, round 8 lead, the "super fly" | 12 | −0.5351, t −11.36 | **far worse** (pre-v10) |

**Nothing this project has built beats the fly.** Not one edit, not one evolved
genome, not the splice, not the combination. The original Drosophila wiring is
still the best brain in the repository, and the honest summary of thirteen
rounds is that we spent them measuring noise at twelve seeds and believing it.

The zero-collapse pattern repeats in call 2 as it did in call 1: V4 shares 1 of
its 8 zero seeds with the original, S5 shares 3 of 19. The catastrophes are
per-brain, not per-seed, so pairing does not cancel them.

#### Round 13's expectations, scored

1. **MET** — B7's null holds at 60 seeds and the twelve-seed estimate is excluded.
2. **MET** — the splice is worse at t −5.44, and its sign is the opposite of round 10's.
3. **Half met** — the weak guards reshuffled into a third distinct order, but C
   came in at 0.5813, below the pre-registered 0.60–0.72 band.
4. **FAILED** — paired sd is 0.48, not 0.31–0.46. The power table in use since
   round 12 understates every seed count by ~1.7×.

Expectation 4 is the one that matters, because it was the round's own design
assumption. Correct counts, from the measured sd of 0.48: d = 0.18 needs 28
seeds, d = 0.10 needs 92, d = 0.05 needs 369. Sixty seeds resolve 0.125.

#### What round 14 should not do

Not another brain. Not more seeds on the same apparatus either: at 0.48 paired
sd, chasing a 0.05 effect costs 369 seeds, and the bimodality means most of that
spend buys resolution on a Bernoulli catastrophe rather than on the edit. The
per-seed guard key landed in this round; the next question it can answer is
**which guard zeroes on which seed, and whether the original's ten zero seeds in
sixty are a real behavioural failure or an artefact of the harness.** If it is
an artefact, removing it collapses the paired sd and every comparison in this
project gets cheaper at once. If it is real, the objective is telling us the
wild-type fly fails 17% of trials, and that needs saying out loud before any
further search.

### Round 13, diagnostic — why the original fly scores zero on ten seeds in sixty

Not a new brain. The original scored twice on the identical seeds 4000–4059, the
second time through an empty rule set (`public/data/evolve/r13/nullbrain.json`),
with the per-seed guard key from this round's patch. 120 evaluations.
Files: `public/data/evolve/r13/call3_determinism.json`, `call3_determinism.log`.

**The harness is fully deterministic.** The two runs are bit-identical on all 60
per-seed C values, and both match call 1's original exactly. There is no
nondeterminism to blame. Every zero is a reproducible property of its seed.

**Nine of the ten zeros are one guard.**

| zero-C seed | guard at 0 |
|---|---|
| 4001, 4016, 4019, 4034, 4035, 4039, 4050, 4052, 4055 | `optomotor` |
| 4022 | `loomSteer` |

The `optomotor` guard across the 60 seeds: **44 at 1.000, 7 graded between, 9 at
exactly 0.** `capability.mjs:261` is
`clamp(r.optomotor / (0.5 * REF.optomotor), 0, 1)` with `REF.optomotor` 2.3333,
so the guard reads 1 above a raw index of 1.1667 and 0 at or below zero. Nine
seeds in sixty — **15% of trials — put the wild-type fly's optomotor index at or
below zero**: it does not turn with a drifting grating, or turns against it.

#### Both halves of the round-13 question are answered, and the answer is "both"

The zeros are **real**, not an artefact: deterministic, reproducible, and the
objective genuinely records the wild-type fly as having no measurable optomotor
turn on 15% of seeds. And the guard **converts that into annihilation**: it is a
multiplicative term with a hard floor at zero, so a raw index of −0.001 and one
of −50 are equally fatal, and either one zeroes C entirely — odour, memory,
feeding, escape and energy along with it. Seed 4028's raw index of 0.143 scales C
by 0.122 and survives; a raw index a thousandth below zero does not. That cliff,
on one assay, is the whole of the 0.48 paired sd.

#### Where the noise is actually made

`capability.mjs:56`, `optomotorTask`. For each of the two directions it builds
one brain at `seed`, runs 1000 steps of grey for a baseline turn rate, runs 2000
steps of drifting grating, and subtracts. The index is
`(turn(+1) − turn(−1)) / 2`.

That is **one trial per direction**, with no repeats, and the per-direction
baseline is estimated over **half the window** of the stimulus it is subtracted
from. Four separately-estimated rates, two of them short, combined by
differencing — and a sign flip anywhere in that stack annihilates the score.
Nothing in the design averages this down.

So the cheap fix is not 369 seeds. **It is repeats inside the assay**: k
presentations per direction cuts the index's sd by about √k, at k× the cost of
one assay rather than k× the cost of a whole evaluation, and equalising the
baseline window to 2000 steps is free. If that removes most of the 15%, the
paired sd collapses and every comparison this project makes gets cheaper at once.

**The cost of that fix, stated plainly:** it changes `optomotorTask`, so it
changes `REF.optomotor`, so it changes every C this project has reported across
thirteen rounds. Like the `lif.c:59` clamp, it needs its own branch, its own
before/after equivalence gate, and a re-measured reference — and it makes the
historical numbers non-comparable rather than merely wrong. That is a decision
for the owner, not for me, and it is pre-registered here as unmade.

## Round 14 — pre-registration: are the optomotor zeros noise, or are they the fly?

Branch `claude/daily-round-2026-12-21`, stacked on round 13.

Round 13 ended with the owner holding one decision — whether to change
`optomotorTask`, which would re-measure `REF.optomotor` and make thirteen rounds
of C values non-comparable. That decision is still theirs and this round does not
take it. **Nothing here touches `capability.mjs`, `reference.json`, or any scored
path.** It adds one standalone diagnostic script and reports what it measures.

The round exists because yesterday's log made a prescription I should test before
anyone acts on it. I wrote that "repeats inside the assay" would cut the
optomotor index's sd by about √k. But `optomotorTask(cfg, seed)` builds its
network with `makeBrain({ ...cfg, seed })`, and if that is the only source of
randomness then a repeat at the same seed is the *same brain seeing the same
grating* and must return the identical number. If so there is nothing to average
and my prescription was wrong as written — the lever would be **window length**,
not repetition, and the 15% would not be measurement noise at all but 15% of
network instances that genuinely lack the reflex.

Four window settings, as (baseline steps, stimulus steps), against the current
(1000, 2000): **A** (1000, 2000) current, **B** (2000, 2000) equal baseline,
**C** (2000, 4000) double, **D** (4000, 8000) quadruple. The index is already a
rate — it divides by the window duration — so the settings are comparable.
Eighteen seeds: the nine whose optomotor guard read exactly 0 in round 13
(4001, 4016, 4019, 4034, 4035, 4039, 4050, 4052, 4055) and nine that read
exactly 1.000 (4000, 4002, 4003, 4004, 4005, 4006, 4007, 4008, 4009).

### Expectations

**E1 — repeats at a fixed seed are bit-identical.** Two calls to
`optomotorTask` with the same cfg and seed return exactly the same value. I
expect this to hold, which would make yesterday's √k claim **wrong**, and I am
recording that here rather than quietly dropping it.

**E2 — the zeros survive a longer look.** I predict **at most 2 of the 9** zero
seeds rise above zero at setting D. If E1 holds, the seed fixes the network
instance, and a longer window measures the same absent reflex more precisely
rather than finding one that was hidden. If instead 5 or more turn positive, the
zeros were a finite-sample artefact of a one-second window, my round-13
conclusion that they are "real, not an artefact" was wrong, and the owner's
pending decision becomes much easier — lengthen the window and the cliff mostly
disappears.

**E3 — control: the responders stay responders.** All nine guard-1.000 seeds
stay above the guard's threshold of 1.1667 at every setting. If any of them
collapse at D, longer windows introduce their own artefact and E2's comparison
is void — in which case I report E2 as uninterpretable rather than as evidence.

**E4 — the index converges.** For at least 12 of the 18 seeds,
|index(D) − index(C)| < |index(C) − index(A)|. If the index wanders instead of
settling as the window grows, the assay is not measuring a stable property at
any length, and the guard needs rethinking rather than re-tuning.

E2 is the one that matters. E1 is me checking my own homework from yesterday.

### Round 14, measurement — the optomotor zeros are an artefact of a one-second look

`scripts/evolve/optomotor_window.mjs`, output `public/data/evolve/r14/window.json`.
Eighteen seeds — the nine whose optomotor guard read exactly 0 in round 13 and
nine that read exactly 1.000 — at four window settings. The script's copy of the
assay was checked against the shipped `optomotorTask` first and is **bit-identical**
at setting A (seed 4028: 0.1428571428571459 both ways; seed 4001:
−0.7142857142857189 both ways), so what follows applies to the real thing.

| setting | baseline / stimulus steps | index > 0 | index ≥ 1.1667 (guard reads 1.000) | of the nine zero seeds, ≥ threshold |
|---|---|---|---|---|
| **A** (shipped) | 1000 / 2000 | 9 / 18 | 9 / 18 | **0 / 9** |
| B | 2000 / 2000 | 16 / 18 | 15 / 18 | 7 / 9 |
| C | 2000 / 4000 | 18 / 18 | 15 / 18 | 8 / 9 |
| **D** | 4000 / 8000 | **18 / 18** | **18 / 18** | **9 / 9** |

**I was wrong in round 13, and this is the retraction.** I wrote that the zeros
were "real, not an artefact: deterministic, reproducible." Both of those
properties still hold — E1 confirms a repeat at a fixed seed is bit-identical —
but I treated determinism as evidence of validity, and it is not. **A
reproducible artefact is still an artefact.** Lengthen the observation and every
one of the nine flies I reported as having no optomotor response turns out to
have a normal one.

The sharpest number in the table is setting **B**, which has the *identical*
2000-step stimulus window. Only the baseline changes, from 1000 steps to 2000.
That alone takes the nine zero seeds from 0 of 9 above threshold to 7 of 9. The
dominant defect is not the stimulus window at all — it is that the resting turn
bias is estimated over half the window of the thing it is subtracted from, so
when it is mis-estimated the whole index flips sign. Seed 4001 reads −0.7143 at
the shipped setting and +4.2857 at D.

#### Expectations, scored

**E1 — MET.** `optomotorTask` repeats are bit-identical at a fixed seed
(4001: −0.7142857142857189 twice; 4000: 1.1904761904761916 twice). So round
13's claim that "repeats inside the assay cut the sd by about √k" is **wrong as
written** — the seed fixes the network and there is nothing to average. The
lever is window length. Recorded as predicted this morning.

**E2 — FAILED, and failed as hard as it could.** I predicted at most 2 of the 9
zero seeds would rise above zero at D. **All 9 do, and all 9 clear the guard
threshold.** This is the pre-registered condition under which "my round-13
conclusion that they are real was wrong," and it is met.

**E3 — the void-condition is not triggered, but the claim half fails.** I wrote
that if any responder collapsed *at D* the comparison would be void. At D all
nine responders sit between 2.21 and 4.12, every one above threshold, so E2 is
interpretable. But the stated claim was "at every setting," and that fails:
responder 4008 reads 2.2381 at A, **−1.2381** at B and 0.5476 at C. The index is
unstable in both directions at intermediate windows, not merely too low at short
ones.

**E4 — MET.** |D − C| < |C − A| for 14 of 18 seeds against a pre-registered
threshold of 12. The index does settle as the window grows, though four seeds
(4001, 4007, 4008, 4009) still move more between C and D than between A and C.

#### What this changes, and the one thing it does not settle

The 15% zero rate, the hard multiplicative cliff it was hitting, and a large
share of the 0.48 paired sd that made thirteen rounds unresolvable all trace to
one undersized baseline window. That reframes the owner's pending decision: it
is not a judgment call about what the objective ought to mean, it is a
measurement bug with a known fix.

What it does not settle is whether **D is itself converged**. Four of eighteen
seeds had not stopped moving by D, and the responders' instability at B and C
shows the index can wander. Setting **E (8000 / 16000)** is running on the same
eighteen seeds to test exactly that. If D and E agree, D is the answer. If they
do not, the assay needs more than a longer window and I should not have called
it a bug with a known fix.

**Still unmade, and still the owner's:** changing `optomotorTask` re-measures
`REF.optomotor` and makes every C this project has reported non-comparable.
Nothing in round 14 has touched `capability.mjs`, `reference.json`, or any
scored path.

### Round 14, convergence — setting E confirms setting D

Setting **E** (8000 / 16000 steps, eight times the shipped window) on the same
eighteen seeds. Output `public/data/evolve/r14/window_E.json`.

| setting | baseline / stimulus | index > 0 | ≥ threshold | mean | **sd across seeds** |
|---|---|---|---|---|---|
| A (shipped) | 1000 / 2000 | 9 / 18 | 9 / 18 | 1.056 | **2.125** |
| B | 2000 / 2000 | 16 / 18 | 15 / 18 | 2.333 | 1.910 |
| C | 2000 / 4000 | 18 / 18 | 15 / 18 | 2.447 | 1.249 |
| D | 4000 / 8000 | 18 / 18 | 18 / 18 | 2.768 | 0.928 |
| **E** | 8000 / 16000 | **18 / 18** | **18 / 18** | 2.650 | **0.537** |

The spread across seeds falls **monotonically, by a factor of four**, from the
shipped window to E. D and E put the same eighteen seeds above the threshold —
identical classification — and the step between them is smaller than the step
before it (mean |E − D| 0.848 against mean |D − C| 1.536, smaller on 12 of 18
seeds individually). The assay converges.

**The two groups were never two groups.** Round 13's nine "non-responders" and
nine responders, by group mean:

| | shipped (A) | D | E |
|---|---|---|---|
| the nine zero seeds | **−0.640** | 2.337 | **2.579** |
| the nine responders | 2.751 | 3.198 | **2.722** |

At the shipped window they look like different kinds of animal. At E they are
indistinguishable — 2.579 against 2.722, inside a between-seed sd of 0.537.
They were the same distribution all along, measured too briefly to tell apart.

#### The round's conclusion

The fix is a longer window with the baseline equal to the stimulus window.
**4000 / 8000 is already sufficient for the guard** — it saturates at 1.000 on
all eighteen seeds — and 8000 / 16000 confirms it at half the spread. The guard
does not need a converged index, only one that stays above threshold, and from
D onward it does.

What that is predicted to buy, stated as a prediction and not a result: the
original fly loses nine of its ten zero-scoring seeds in sixty, the bimodality
that produced them largely disappears, and the 0.48 paired sd — the number that
made thirteen rounds of comparisons unresolvable — should fall substantially.
**None of that is measured yet.** Measuring it means changing `optomotorTask`,
which is the decision this round was built to inform and deliberately has not
taken.

**Unchanged and still the owner's call:** the fix re-measures `REF.optomotor` and
makes every C this project has reported non-comparable. Round 14 has touched no
scored path — `capability.mjs` and `reference.json` are byte-identical to round
13, and `scripts/evolve/optomotor_window.mjs` is a standalone diagnostic that
imports neither.

My recommendation, for the record: make the change, on its own branch, with its
own before/after equivalence gate and a re-measured reference, and treat the
thirteen rounds of C values as a closed series measured on a known-faulty
instrument rather than trying to bridge them. The alternative — keeping a window
that misclassifies half its sample to preserve comparability with numbers that
were wrong — is the worse trade.

## Round 15 — pre-registration: what would the fix actually buy?

Branch `claude/daily-round-2026-12-22`, stacked on round 14.

The decision from round 13 is now three days open: changing `optomotorTask`
re-measures `REF.optomotor` and makes every C this project has reported
non-comparable. I have asked three times and will not ask a fourth time
empty-handed. **This round puts a number on the trade** without taking it.

C is multiplicative — `mean(ratios) × Π guards` — so if the per-seed ratios and
the per-seed guards are both stored, the C that a fixed optomotor guard *would*
have produced can be computed arithmetically from measurements already taken,
with no change to any scored path. Round 13 added `perSeedGuard`. This round
adds `perSeedRatio` the same way, behind the same kind of gate, and then
computes the counterfactual.

Three steps:
1. `perSeedRatio` added to `rescore()`'s output — additive key only, with a
   before/after equivalence gate exactly as round 13's guard key had.
2. The original and B7 rescored on seeds 4000–4059 with both per-seed keys.
3. The round-14 diagnostic run at setting D (4000 / 8000) on the original for
   **all sixty** seeds, not the eighteen round 14 sampled.

Then: counterfactual C per seed, substituting the long-window optomotor guard
for the shipped one, and the counterfactual paired sd between original and B7.

### Expectations

**E1 — the paired sd falls a long way.** Measured at 0.4827 for B7 against the
original. Under the counterfactual I predict **0.20–0.30**. If it lands above
0.37, the optomotor cliff was not the dominant noise term after all and round
14's framing of it as "the" bug was too strong.

**E2 — the original's score rises and its zeros nearly vanish.** C 0.5813
currently, with ten zero seeds in sixty. I predict counterfactual **C 0.70–0.80**
and **exactly one** zero seed remaining — 4022, whose zero is `loomSteer`, not
`optomotor`, and which this fix does not touch.

**E3 — round 14's result generalises from 18 seeds to 60.** At setting D I
predict **at least 57 of 60** of the original's seeds clear the optomotor
threshold of 1.1667. Round 14 got 18 of 18 but chose those eighteen by their
shipped-window behaviour, which is a selected sample; sixty unselected seeds are
the test of whether the conclusion holds.

**E4 — B7 stays null, and this is the one that could surprise.** Under the
counterfactual I predict |d| < 0.10 and t < 2, as measured. But if removing the
cliff **reveals** a significant B7 effect, then the noise was masking a real one,
round 12's +0.1814 deserves re-examination rather than the burial I gave it, and
three rounds of my own conclusions need revisiting. I think that is unlikely —
B7 won 28 of 60 seeds, a coin flip, and sign tests are not sensitive to this
kind of variance — but it is the result that would cost me most, so it is
pre-registered plainly.

E1 and E2 together are the answer to the owner's question: they say what the
fix buys. E4 says what it might cost.

Nothing in step 1 or 3 touches `capability.mjs` or `reference.json`. Step 2 runs
the existing scorer unchanged at `CAPABILITY_V=10`.

### Round 15, step 1 — `perSeedRatio` equivalence gate

The companion to round 13's `perSeedGuard`: one additive output key holding each
ratio's value on every held-out seed. Gate: the same rescore (`r13/B7.json`,
seeds 4000–4001, `CAPABILITY_V=10`) run with the file before the patch and after.

```
pre  keys: C,ratio,guard,perSeedGuard,raw,perSeedC,rules
post keys: C,ratio,perSeedRatio,guard,perSeedGuard,raw,perSeedC,rules
identical ignoring perSeedRatio: true
pre C : [0.40676614703230546, 0.5190376556965182]
post C: [0.40676614703230546, 0.5190376556965182]
```

Bit-identical on every pre-existing key. The new key immediately shows what the
means hide: `feeding` reads 0.3828 as a mean and `[0.7031, 0.0625]` per seed —
an eleven-fold spread across two adjacent seeds.

### Round 15, step 3 — the long window on all sixty seeds

`scripts/evolve/optomotor_allseeds.mjs`, setting D (4000 / 8000) on seeds
4000–4059. Output `public/data/evolve/r15/window_all60.json`.

**A failure first, and how it was handled.** The script was derived from round
14's by substitution and its `mkdirSync` call still named `r14` while `--out`
named `r15`, so the whole sixty-seed run completed and then the writer threw
`ENOENT`. The values had already been printed, so they were recovered from the
run log rather than re-measured, and cross-checked against round 14's setting D
on the eighteen shared seeds: **18 of 18 identical.** The recovered file is
marked in its own `note` field as printed precision (four decimal places), not
full precision, which is ample for threshold counts but should not be reused as
if it were exact. The script now derives the directory from `--out`. The
`| tee` in the command is why the harness reported exit 0 for a failed process.

| | shipped window (1000 / 2000) | long window (4000 / 8000) |
|---|---|---|
| index > 0 | 50 / 60 | **60 / 60** |
| index ≥ threshold (guard = 1.000) | 44 / 60 | **57 / 60** |
| guard **exactly 0** | **9 / 60** | **0 / 60** |
| mean optomotor guard | 0.7891 | **0.9883** |

**E3 — MET, exactly at the pre-registered boundary.** I predicted at least 57 of
60 above threshold; the measurement is 57. Three seeds fall just short — 4024 at
0.964, 4025 at 0.750, 4028 at 0.964 — and they take graded guards of 0.826,
0.643 and 0.826. **Not one seed in sixty takes a zero.** The cliff does not
merely shrink at a longer window, it disappears.

Grouped by what the shipped window said about each seed:

| shipped-window guard | seeds | ≥ threshold at the long window |
|---|---|---|
| exactly 0 | 9 | **9 / 9** |
| graded, 0 < g < 1 | 7 | 5 / 7 |
| exactly 1.000 | 44 | 43 / 44 |

Round 14 chose its eighteen seeds *by their shipped-window behaviour*, which is a
selected sample and was flagged as such. On sixty unselected seeds the
conclusion holds: every seed the shipped window called a total failure is a
normal responder when watched four times as long.

### Round 15, step 2 — the counterfactual, and a validation of the arithmetic

`public/data/evolve/r15/perseed.json` — the original and B7 on seeds 4000–4059
with both per-seed keys. (The run's `tee` failed because its directory did not
yet exist when the pipeline opened it, which is why the harness reported exit 1;
`perseed.json` itself was written and is intact. Same root cause as step 3: both
commands were launched into a directory created later.)

**The arithmetic is exact.** Before using the counterfactual at all,
`mean(ratios) × Π guards` was checked against the stored `perSeedC` for all 120
seed-brain pairs: **maximum absolute error 0.000e+0**, bit-exact for both brains
on every seed. The substitution is therefore not an approximation of C but the
same calculation with one input changed.

#### E2 — MET on both halves

The original fly, with the optomotor guard taken from the long window and every
other input untouched:

| | shipped | counterfactual |
|---|---|---|
| C mean | 0.5813 | **0.7335** |
| C sd | 0.3616 | **0.2451** |
| C sem | 0.0467 | 0.0316 |
| seeds at exactly 0 | 10 / 60 | **1 / 60** |
| seeds below 0.40 | 19 / 60 | 7 / 60 |
| seeds at or above 0.70 | 36 / 60 | 45 / 60 |

I predicted C of 0.70–0.80 and exactly one surviving zero seed, 4022, on the
grounds that its zero is `loomSteer` and not something this fix touches.
**C is 0.7335 and the one surviving zero is 4022.** Its long-window optomotor
index is 2.6905, a guard of 1.000; `loomSteer` alone holds it at zero.

#### The same defect is in at least one other assay

The counterfactual still leaves seven seeds below 0.40, and they are not
scattered. Every one is held down by `loomSteer` or `sugarStop`:

| seed | counterfactual C | mean(ratios) | what holds it down |
|---|---|---|---|
| 4003 | 0.116 | 0.863 | `loomSteer` 0.135 |
| 4005 | 0.175 | 0.800 | `sugarStop` 0.218 |
| 4008 | 0.145 | 0.938 | `loomSteer` 0.154 |
| 4022 | 0.000 | 0.838 | `loomSteer` 0.000 |
| 4037 | 0.319 | 0.800 | `sugarStop` 0.399 |
| 4038 | 0.351 | 0.825 | `sugarStop` 0.425 |
| 4055 | 0.137 | 0.950 | `loomSteer` 0.655, `sugarStop` 0.220 |

`loomSteerTask` at `capability.mjs:71` is **built from the same template as
`optomotorTask`** — `const b = run(1000, false); return run(2000, true) - b;`,
the identical undersized baseline subtracted from a window twice its length,
read from the same steering DNs. Four of these seven seeds are loomSteer. The
defect round 14 found is very unlikely to be confined to one assay, and the
evidence that it is not is sitting in this table.

That is **outside this round's pre-registration** and is not being chased today.
It is recorded as the obvious next measurement: run the window sweep on
`loomSteerTask` exactly as round 14 ran it on `optomotorTask`, on seeds selected
the same way, before concluding anything about it.

E1 and E4 both need B7's long-window optomotor index, which is measuring now;
the diagnostic script has gained a `--genome` option so a rewired brain can be
put through it.

### Round 15, result — E1 missed, E4 met, and the fix is worth about half the seeds

B7's long-window optomotor index on all sixty seeds
(`public/data/evolve/r15/window_all60_B7.json`): **59 of 60** above threshold,
guard mean 0.9980, **no zeros**. The original's figures were 57 of 60 and 0.9883.

| | shipped | counterfactual |
|---|---|---|
| original C | 0.5813 | 0.7335 |
| B7 C | 0.5894 | 0.6729 |
| d (B7 − original) | +0.0080 | **−0.0606** |
| **paired sd** | 0.4827 | **0.3417** |
| sem(d) | 0.0623 | 0.0441 |
| t | 0.13 | **−1.37** |
| B7 wins | 28 / 60 | 22 / 60 |
| B7 zero seeds | 6 / 60 | 1 / 60 |

**E1 — MISSED.** I predicted a counterfactual paired sd of 0.20–0.30 and it is
**0.3417**. The direction is right and the pre-registered reversal clause ("above
0.37 and round 14's framing was too strong") is not triggered, but the band is
missed and the reason matters: **the optomotor cliff was a dominant noise term,
not the only one.** `loomSteer` and `sugarStop` keep their own cliffs, and this
substitution does not touch them. I over-credited one fix.

**E4 — MET, and it was the one that could have cost me.** I pre-registered that
if removing the cliff revealed a real B7 effect, round 12's +0.1814 deserved
re-examination rather than the burial I gave it. It does not. |d| is 0.0606
against a threshold of 0.10, t is −1.37 against 2, and B7 wins 22 of 60 seeds —
fewer than the 28 it won at the shipped window. **Under a cleaner measurement B7
looks slightly worse, not better.** The burial stands, and so does round 13's
headline that nothing this project built beats the fly.

#### What the fix buys, in the only currency that matters

| effect in C | seeds at the shipped sd (0.4827) | seeds at the counterfactual sd (0.3417) |
|---|---|---|
| 0.18 | 28 | **15** |
| 0.10 | 92 | **47** |
| 0.05 | 369 | **187** |

**Fixing the optomotor window roughly halves the cost of every comparison this
project will ever make**, and removes nine of the original's ten zero seeds. It
does not make a 0.05 effect cheap. For that, the same window defect in
`loomSteerTask` — and whatever `sugarStop` turns out to have — has to go too.

### Round 15's four expectations

1. **MISSED** — paired sd 0.3417 against a predicted 0.20–0.30. One fix, not the
   only fix.
2. **MET on both halves** — C 0.7335 inside the predicted 0.70–0.80; exactly one
   zero seed left, and it is 4022 as named.
3. **MET at the boundary** — 57 of 60 above threshold against a predicted ≥57.
4. **MET** — B7 stays null, and nothing was being masked.

### The recommendation, now costed

Make the change. The case is no longer "a window that misclassifies half its
sample" in the abstract: it is 0.5813 → 0.7335 on the fly's own score, ten zero
seeds down to one, and the seed cost of every future comparison roughly halved.
Against that, thirteen rounds of C values become non-comparable — but round 13
already established that every claim in those rounds fails on fresh seeds, so
the series being abandoned has no surviving positive result in it.

Do it on its own branch, with a before/after equivalence gate and a re-measured
`REF.optomotor`, and **sweep `loomSteerTask` the same way first** so both
windows are fixed in one reference re-measurement rather than two. Two reference
changes would mean two incomparable series instead of one.

Still the owner's call. Nothing in round 15 has touched `capability.mjs` or
`reference.json`.

## Assay window fix — pre-registration

Branch `claude/assay-window-fix`, stacked on round 15. **Not a round**: no search,
no brain proposed. This changes the instrument, so it gets its own branch, its
own equivalence gate and a re-measured reference, as recommended in round 15 and
approved by the owner.

The approved plan is to fix the optomotor and loomSteer windows **in one
reference re-measurement**, so there is one incomparable series boundary rather
than two. Before either is touched, loomSteer's window has to be swept — and
there is a reason to expect it will not want the same window as optomotor.

### Why loomSteer may differ, stated before measuring

`optomotorTask` shows a **sustained** stimulus: a grating that drifts for the
whole window, so every extra step is more signal and lengthening the stimulus
window averages noise down. Round 14 measured exactly that — the between-seed sd
fell monotonically from 2.125 to 0.537 as the window grew eightfold.

`loomSteerTask` shows a **transient** one: `capability.mjs:68–70` expands the
disc from 5° to 75° over 400 ms and then *holds* it. The steering response lives
in that 400 ms. Lengthening the stimulus window past it adds quiet time, not
signal, so the response gets **diluted** by the longer normalising divisor.
Lengthening the *baseline* should still help, because the defect both assays
share is a bias estimated over half the window it is subtracted from.

If that is right, the two assays need **different** windows: both want a longer
baseline, only optomotor wants a longer stimulus. The sweep separates the levers
deliberately:

| setting | baseline / stimulus | what it isolates |
|---|---|---|
| A | 1000 / 2000 | shipped |
| B | 2000 / 2000 | baseline ×2, stimulus unchanged |
| C | 4000 / 2000 | baseline ×4, stimulus unchanged |
| D | 2000 / 4000 | both ×2 |
| E | 4000 / 8000 | round 14's chosen setting |

Twelve seeds: the six whose loomSteer guard is below 0.80 in round 13
(4003 0.135, 4007 0.733, 4008 0.154, 4013 0.578, 4022 0.000, 4055 0.655) and six
matched responders at exactly 1.000 (4000, 4001, 4002, 4004, 4005, 4009). Note
loomSteer's profile already differs from optomotor's: **one** exact zero in sixty
against optomotor's nine, and a guard mean of 0.9370 against 0.7891.

### Expectations

**E1 — a longer baseline fixes the low seeds.** At setting C I predict **at least
5 of the 6** low seeds clear the guard threshold, with the stimulus window never
changed from shipped.

**E2 — a longer stimulus hurts, or helps less.** I predict mean index at D below
mean at B, and at E below at C, because the loom is transient. If instead E is
best, loomSteer behaves like optomotor after all, my reasoning above is wrong,
and both assays can share round 14's window — which would make the fix simpler
than I have just argued it is.

**E3 — the spread does not fall monotonically with stimulus length.** Optomotor's
between-seed sd fell at every step from A to E. I predict loomSteer's does not:
specifically sd(E) > sd(C).

**E4 — control.** The six matched responders stay above threshold at whichever
setting E1 and E2 select. If they do not, that setting is rejected regardless of
what it does for the low seeds.

### What happens after the sweep, and the gate that guards it

1. `optomotorTask` and `loomSteerTask` get their window lengths lifted into named
   constants, set to the shipped values.
2. **Equivalence gate**: with those constants at the shipped values, the patched
   `capability.mjs` must reproduce the stored `perSeedC` for the original and B7
   on seeds 4000–4059 **bit-identically**. The change must be parameter-only.
   If one value differs, the patch is wrong and is reverted, not explained.
3. Only then are the constants moved to the swept values, `REF` re-measured on
   seeds 1000–1011, and the original plus B7 rescored on 4000–4059.

Step 2 is the whole safety of this change. Everything this project reports after
it rests on the claim that only the window moved.

### Assay window fix, step 1 — the loomSteer sweep, and my reasoning was wrong

`scripts/evolve/loomsteer_window.mjs`, output
`public/data/evolve/fix/loomsteer_window.json`. Twelve seeds, five settings.
Guard threshold 2.4700 (`0.5 × REF.loomAway`, `REF.loomAway` 4.94).

| setting | baseline / stimulus | low seeds ≥ T | responders ≥ T | all ≥ T | mean | **sd** |
|---|---|---|---|---|---|---|
| A (shipped) | 1000 / 2000 | **0 / 6** | 6 / 6 | 6 / 12 | 3.183 | 2.671 |
| B | 2000 / 2000 | **6 / 6** | **4 / 6** | 10 / 12 | 4.325 | 2.425 |
| C | 4000 / 2000 | 5 / 6 | 6 / 6 | 11 / 12 | 3.825 | 1.161 |
| D | 2000 / 4000 | 5 / 6 | 5 / 6 | 10 / 12 | 3.812 | 1.334 |
| **E** | **4000 / 8000** | 5 / 6 | **6 / 6** | **11 / 12** | 4.042 | **0.942** |

**E1 — MET.** At setting C, 5 of 6 low seeds clear the threshold with the
stimulus window never changed from shipped, against a prediction of at least 5.
Only 4013 falls short, at 1.810.

**E2 — HALF MET, and the substantive half failed.** I predicted a longer
stimulus window would hurt because the loom is transient. mean(D) 3.812 <
mean(B) 4.325 holds, but mean(E) 4.042 > mean(C) 3.825 does not.

**E3 — FAILED, and this is the correction.** I predicted the between-seed spread
would *not* fall monotonically with stimulus length, specifically sd(E) > sd(C).
It is sd(E) 0.942 < sd(C) 1.161, and E has the lowest spread of all five
settings — 0.942 against the shipped window's 2.671, a fall of nearly threefold,
**the same monotone pattern round 14 measured for optomotor.**

So the reasoning I wrote down this morning was wrong. I argued the loom is
transient — expanding over 400 ms, so the response lives in that 400 ms and a
longer stimulus window would dilute it. But `capability.mjs:68` *holds* the disc
at 75° after it finishes expanding, and the fly keeps steering away from a large
looming object for as long as it is there. The stimulus is sustained, not
transient, and loomSteer behaves exactly like optomotor. I had the mechanism in
front of me in the code I quoted and still read it wrong.

That makes the fix **simpler** than I argued, which is the outcome this round's
pre-registration named: "If instead E is best, loomSteer behaves like optomotor
after all, my reasoning above is wrong, and both assays can share round 14's
window."

**E4 — MET, and the veto earned its place.** Setting B fixes all six low seeds —
the best result in that column — and **breaks two responders**: 4005 falls to
2.000 and 4009 to −0.095. The pre-registration said such a setting is "rejected
regardless of what it does for the low seeds," so B is rejected, and D with it
(4001 at 2.381). Without that clause written down in advance, B's 6 / 6 would
have looked like the winner.

**Decision: both assays take 4000 / 8000.** Lowest spread, every responder holds,
five of six low seeds recovered. One window for both, as round 15 recommended,
so one reference re-measurement and one series boundary.

The equivalence gate at the shipped values is still running; the constants do
not move until it passes.

### Assay window fix, step 2 — the equivalence gate

With `OPTO_BASE/OPTO_STIM` and `LOOM_BASE/LOOM_STIM` set to the shipped 1000 /
2000, the patched `capability.mjs` was run through the same rescore as round 15
(the original and B7, seeds 4000–4059, `CAPABILITY_V=10`) and compared against
`r15/perseed.json`.

```
seeds identical: true
  original   perSeedC bit-identical: true   C mean 0.581317 vs 0.581317
    whole result object identical: true
  B7         perSeedC bit-identical: true   C mean 0.589365 vs 0.589365
    whole result object identical: true
per-seed values compared: 120   differing: 0
WHOLE FILE identical: true
```

Not merely the scores: the entire output file is byte-identical, every ratio,
every guard, every raw value, every per-seed array. **The refactor is
parameter-only, and that is now proven on data rather than asserted from the
diff.** Everything this project reports after the windows move rests on this
one check.

### Assay window fix, step 3 — the result on all sixty seeds

The original and B7 rescored on seeds 4000–4059 at `CAPABILITY_V=10` with both
assays at 4000 / 8000 and the re-measured reference. Run as two calls of thirty
seeds (`newwindow_A.json`, `newwindow_B.json`, concatenated into
`newwindow_combined.json`) because the fourfold windows make each evaluation
slower and one 120-evaluation call risked the background time limit, which may
not be restarted. Pairing is per seed within each call, so splitting does not
affect the comparison.

| | shipped windows | **4000 / 8000** |
|---|---|---|
| original C | 0.5813 | **0.7715** |
| original C sd | 0.3616 | **0.1910** |
| **original zero seeds** | **10 / 60** | **0 / 60** |
| B7 C | 0.5894 | 0.7101 |
| B7 zero seeds | 6 / 60 | 1 / 60 |
| d (B7 − original) | +0.0080 | −0.0614 |
| **paired sd** | 0.4827 | **0.2683** |
| sem(d) | 0.0623 | 0.0346 |
| t | 0.13 | −1.77 |
| B7 wins | 28 / 60 | 23 / 60 |

Guard means for the original, with zero counts:

| guard | shipped | new | zeros |
|---|---|---|---|
| `optomotor` | 0.7891 | **0.9769** | 9 → **0** |
| `loomSteer` | 0.9370 | **0.9965** | 1 → **0** |
| `sugarStop` | 0.9209 | 0.9209 | 0 → 0 |

`sugarStop` is the control: the one weak guard not touched by this change, and it
did not move by a single digit. **The fly no longer collapses to zero on any seed
in sixty.**

#### It beat round 15's forecast, and the reason is instructive

Round 15 predicted C 0.7335 and a paired sd of 0.3417 by substituting a fixed
optomotor guard arithmetically. The measurement is **0.7715 and 0.2683** — better
on both. The counterfactual could only model optomotor, because no long-window
loomSteer data existed when it was computed. Fixing both lands the paired sd
inside **0.20–0.30**, the band round 15's E1 predicted and missed at 0.3417. The
band was right for the pair; I had attributed it to one assay.

This held up despite the reference re-measurement **raising** `REF.optomotor` by
21% and taking that guard's threshold from 1.1667 to 1.4132 — a drag on the
result, flagged before the rescore, and much smaller than the fix is worth.

#### What every future comparison now costs

| effect in C | seeds, shipped (sd 0.483) | seeds, new (sd 0.268) |
|---|---|---|
| 0.18 | 29 | **9** |
| 0.10 | 94 | **29** |
| 0.05 | 373 | **116** |

A 0.10 effect was 94 seeds and is now 29. **The twelve held-out seeds every round
used until round 13 now resolve d ≈ 0.14**, against d ≈ 0.28 before — still not
enough, but the whole programme is roughly three times cheaper per unit of
certainty than it was this morning.

#### B7, a fifth time, and one thing to watch

d = −0.0614 at t = −1.77, winning 23 of 60 seeds. Still not significant, so the
burial stands. But the sign has been negative in all three measurements since the
cliff was removed, and at this precision t = −1.77 is closer to the line than
anything before it. **This is not a claim that B7 is worse** — |t| < 2 and the
effect is under the 0.10 threshold. It is a flag: if it is real, 29 seeds at the
new noise level would settle it, which is now an affordable question rather than
a 94-seed one.

#### Scope of this change, stated for the record

`capability.mjs` changed in exactly two ways: four window constants introduced
and then moved from 1000 / 2000 to 4000 / 8000. `reference.json` changed in
exactly two measured keys, `optomotor` and `loomAway`; a fresh full measurement
confirmed **every other key bit-identical**, so the change did not leak into any
other assay. The equivalence gate proved the refactor itself moved nothing, on
data.

**Every C value this project reported before this commit was taken on the old
windows and is not comparable with values taken after it.** Round 13 established
that no claim in those rounds survives fresh seeds, so the series being closed
contains no surviving positive result — but the boundary is real and is recorded
here and in `reference.json`'s `_windowNote`.

## Round 16 — pre-registration: the search, re-run on the fixed instrument

Branch `claude/daily-round-2026-12-24`, stacked on `claude/assay-window-fix`.
Verified at branch point: `OPTO_BASE/STIM = LOOM_BASE/STIM = 4000/8000`,
`REF.optomotor` 2.8263888888888893, `REF.loomAway` 4.482142857142857.

Thirteen rounds of search produced nothing that beats the fly, and rounds 13–15
showed why the evidence was never readable: 15% of evaluations were a coin flip
on one assay, and a multiplicative guard turned each flip into a zero. That is
fixed. This round asks the only question left: **does a search find anything,
now that selection is being made on a signal that works?**

### What the fix changes about how to search, not just how to measure

Measured cost at the new windows: 60 evaluations in ~52 minutes at four workers
(`newwindow_A` 16:25→17:19, `newwindow_B` 17:19→18:09), so roughly 208 s of
single-core work per evaluation against ~140 s before. Evaluations got 1.5×
dearer. But the paired sd fell from 0.4827 to 0.2683, which buys more than that
back:

| | per-candidate sem during search |
|---|---|
| previous rounds, `--evals 8` at sd 0.4827 | 0.171 |
| **this round, `--evals 4` at sd 0.2683** | **0.134** |

**Four evaluations per candidate now select more precisely than eight did in any
previous round.** So the round halves evals per candidate and spends the saving
on generations: `--pop 12 --evals 4 --crn`, 48 evaluations per generation,
~42 minutes, `--chunk 2` so each call runs two generations and exits by itself
well inside the background window. Eight generations, resuming from the
checkpoint, never restarting a call a limit killed.

Held-out stage on **seeds 5000–5011**, a family this project has never touched.
2000–2011, 3000–3023 and 4000–4059 have all been used for selection or reporting.

### Expectations

**E1 — the search beats the original on its own search seeds.** It always has;
that is overfitting, not news. Predicted genBest above the original's search
score by generation 4. If this fails the search is broken, not conservative.

**E2 — the held-out result still does not beat the fly.** On seeds 5000–5011 I
predict the winner's d against the original is **below +0.10, or negative**.
Thirteen rounds say so. If it instead clears +0.10 with t > 2, that is the first
real positive result this project has produced and it will be reported as one.

**E3 — the hyperphagia signature returns.** Nothing in the window fix touched
feeding. I predict the generation leader shows `sugarWin` > 20 (the fly's own is
5.69) and `mix41` > 0 (the fly rejects the bitter mixture at −15.1). If it does,
the lesson of round 13 is confirmed as structural: the search exploits the
feeding ratio whatever the steering guards do.

**E4 — the coin flips are gone from selection, which is the point.** Across all
of generation 0's evaluations I predict **fewer than 5%** score exactly 0,
against the 17% rate the original itself showed at the shipped windows. This is
the expectation that tests whether the fix helps the *search* rather than only
the *measurement*, and it is the one I would most like to be right about.

E2 is the question. E4 is whether the last two days were worth anything.

### Round 16, mid-round diagnostic: paired vs unpaired scoring

Reading the generation 0-1 trace I noticed the search and the rescore call the
objective differently: `evolve.mjs:117` uses `capability(r)`, whose ratios are
against the fixed constants in `reference.json`, while `evolve.mjs:53` uses
`capability(r, orig[s])`, against the original re-run on that same seed. Every
power figure this project has quoted, including this round's pre-registered
sem of 0.134, came from the paired form. I stopped the search rather than spend
six more generations before knowing what the unpaired form costs.

The original brain, same 20 seeds, same windows, only the normalization differing:

| | paired (reported) | unpaired (searched) |
|---|---|---|
| mean C | 0.7940 | 0.7318 |
| sd | 0.1804 | **0.2066** |
| min | 0.1745 | 0.1176 |
| zeros | 0/20 | 0/20 |
| **correlation** | — | **0.940** |
| sem at 4 evals | 0.090 | **0.103** |
| seeds for d = 0.10 | 14 | 18 |

**The concern was unfounded.** The two scorings correlate at 0.940 and the
unpaired sd is 14% larger, not twice as large. The unpaired sem of 0.103 is
*better* than the 0.134 the round pre-registered, because that figure used the
60-seed paired sd of 0.2683 and these twenty seeds happen to be a calmer
subset. The search design stands and the round continues unchanged.

#### What actually explains the trace

The real cause of generation 1's leader falling to 0.425 from generation 0's
0.801 is `--crn`. Every candidate in a generation shares one seed, which makes
ranking *within* a generation fair, and makes the absolute level *between*
generations mostly a draw from the seed distribution. The unpaired per-seed
spread above runs from 0.118 to 0.997, so a generation that draws a hard seed
scores low across its whole population.

**So `genBest` is not a progress curve, and E1 cannot be read off it.** E1 as
pre-registered - "the search beats the original on its own search seeds by
generation 4" - is not answerable from the trace, because each generation's
number is against a different seed. It will be scored at the held-out stage
instead, where the comparison is paired. Recorded as a defect in this round's
pre-registration rather than quietly reinterpreted.

#### The structural finding: where the objective keeps its headroom

Unpaired ratio means for the original: odour 0.98, escape 1.06, **feeding 0.28**,
energy 1.00, memory 1.03.

The fly scores about 1.0 on four of five ratios and **0.28 on feeding**, because
v10 scores feeding against `max(reference, 20 Hz)` while the fly's own
within-window sugar response is 5.69 Hz. Four fifths of the objective is already
maxed out; the whole remaining gain sits in one term, where a mutant can take
mean(ratios) from 0.87 towards 1.0 by raising `sugarWin` alone.

**This is why thirteen rounds bred hyperphagia.** It was not an accident of any
one search - it is where the objective puts its reward. The guards `mix41` and
`sugarStop` exist to price that in, and round 13 showed they do catch it (the
selected brains lose more on guards than they gain on ratios). But the search
will keep walking into the same trap for as long as feeding is the only ratio
with room in it. That is an objective-design problem, not a search problem, and
it outranks anything the remaining six generations can show.

#### Generation trace, 2-3

```
gen 2 best 0.853 gen-best 0.853 mean 0.071
   ratios {odour 1.05, escape 0.87, feeding 0.50, energy 0.99, memory 1.14}
   guard  {restDN 0.94, loomSteer 0.81, rest 1}
gen 3 best 0.706 gen-best 0.706 mean 0.059
   ratios {odour 1.01, escape 1.15, feeding 0, energy 1, memory 0.92}
   guard  {restMN9 0.98, rest 1}
```

Two things worth recording, neither of them progress.

**The level keeps tracking the seed, as the `--crn` diagnosis predicts.** Four
generations now read 0.801, 0.425, 0.853, 0.706 - a range of 0.43 on a measured
per-seed spread of 0.118 to 0.997 for the unmutated original. Nothing in this
sequence can be read as the search climbing.

**Feeding is the only ratio that moves.** Across the four generations the
leader's feeding ratio reads 0, 0.12, 0.50, 0 while odour stays 0.97-1.06,
escape 0.87-1.15, energy 0.99-1.02 and memory 0.90-1.14. Generation 2's 0.853 -
the best leader so far, and above the original's measured 0.7715 - is entirely a
feeding gain: its other four ratios are no better than generation 3's, and its
guards are *worse* (`loomSteer` 0.81). This is the structural finding showing up
in the trace itself: the only lever with room in it is the one that bred
hyperphagia, and the guards are already starting to pay for it.

Whether generation 2's leader survives a paired re-score on fresh seeds is
exactly what the held-out stage is for. On the `--crn` evidence, a single
generation's number against a single shared seed is not evidence either way.

#### The search is over, and it selected nothing

Eight generations ran. The saved winner is this:

```
best gains:  all 1.0000   (25 of 25 genes)
best rules:  []
```

**The final pick is the unmutated original fly.** Not a brain near it - the
genome is exactly zero on all twenty-five genes, and `toRules` emits an empty
rewiring list. The search's output is the untouched connectome.

This is provable for the whole run, not just the end. Candidate 0 of every
generation is the incumbent, `n === 0 ? (best ? best.values : mu.slice())`
(`evolve.mjs:113`), and `best = scored[0]` replaces it with whoever topped that
generation. Mutants are drawn from `mu + sd * gauss()`, a continuous
distribution, so an exactly-zero genome has probability zero of being drawn. If
a mutant had ever topped a generation, `best` would have become that mutant and
the all-zero genome could never have returned. The stored `best` after
generation 7 is all-zero. **Therefore no mutant beat the original in any of the
eight generations.** `bestEver` is the same all-zero genome, at C 0.8528 -
generation 2's leader - which confirms it independently.

**E1 is decisively failed.** It predicted the search would beat the original on
its own seeds by generation 4. The search never beat the original at all, in
96 candidate evaluations plus the final pick. E2 - "the held-out result still
does not beat the fly" - is no longer a prediction that can be tested as
written: the thing being held out *is* the fly. The held-out stage is still
worth running, as a re-measurement of the original against its shuffled
controls on twelve never-touched seeds, but it cannot be a verdict on a winner
that does not exist.

#### Correction: generation 2 was not a mutant

Two turns ago I wrote that generation 2's 0.853 was "entirely a feeding gain"
by a selected mutant, with its `loomSteer` guard paying for it. **That was
wrong.** Generation 2's leader was the original fly, on a lucky seed set - the
same all-zero genome stored as `bestEver` at C 0.8528. The printed ratios I
read as a mutant's feeding gain (feeding 0.50, `loomSteer` 0.81) were the
*original's own* first evaluation on those seeds. I was reading per-generation
trace lines as the behaviour of selected brains when every one of them was the
same brain.

The structural claim about feeding stands on the twenty-seed measurement above,
which was made directly and does not depend on the trace. The claim that the
trace showed it happening does not stand, and I withdraw it.

#### What the trace actually measured

Because the leader was the identical brain in all eight generations, the eight
`genBest` numbers are eight independent four-seed re-scores of one fixed genome:

```
0.801  0.425  0.853  0.706  0.771  0.826  0.599  0.672
mean 0.7066   sd 0.1420   min 0.425   max 0.853
```

That is an unplanned but clean measurement of the search objective's own noise.
The mean sits close to the 0.7318 measured on seeds 4000-4019. The sd of 0.1420
is the spread of a four-seed mean; with only eight samples its own uncertainty
is about 27%, so it is consistent with the 0.103 predicted from the per-seed
unpaired sd of 0.2066 (`0.2066 / sqrt(4) = 0.103`) without confirming it.

**`--crn` averages four consecutive seeds, not one.** `seeds[n] + k` for
`k in 0..EVALS-1` (`evolve.mjs:115`) gives every candidate the same four seeds
`g0 .. g0+3`. My earlier note that each generation shares "one seed" was
imprecise - it shares one *seed block* of four. The conclusion is unchanged:
ranking within a generation is fair, the level between generations is a draw,
and `genBest` is not a progress curve.

#### The generation means, and what killed every mutant

```
genMean: 0.067 0.035 0.071 0.059 0.064 0.069 0.050 0.056
```

With the leader at ~0.71 and the twelve-candidate mean at ~0.06, the other
eleven candidates average near 0.01. At `sd 0.6` in log2 gain, essentially every
mutant is a broken brain scoring at or near zero, in every generation, for all
eight generations. The elite update never had a non-broken mutant to learn from,
which is why `mu` drifted into a region where the distribution mean itself
scores 0.003 at the final pick - against the original's 0.846.

This is a different failure from the previous thirteen rounds. Those rounds
selected something and it did not survive held-out measurement. This round
selected nothing: on the fixed instrument, at this mutation size, not one of
ninety-six mutants was better than leaving the fly alone.

#### Held-out stage: the fly on twenty-four never-selected seeds

With the winner being the original, the held-out stage became a measurement of
the fly itself. All five rows - original, `brainsmell`, and three shuffled
controls - are bit-identical, which is the expected result of shuffling a genome
of zeros and is a useful check that the control machinery is wired correctly.

| | held-out, seeds 5000-5011 | fresh, seeds 3000-3011 |
|---|---|---|
| C | **0.8382 ± 0.0353** | **0.8175 ± 0.0321** |
| odour | 1.000 ± 0 | 1.000 ± 0 |
| escape | 1.000 ± 0 | 1.000 ± 0 |
| **feeding** | **0.3268 ± 0.0885** | **0.2292 ± 0.0778** |
| energy | 1.000 ± 0 | 1.000 ± 0 |
| memory | 1.000 ± 0 | 1.000 ± 0 |
| guards below 1.000 | `sugarStop` 0.9671 | `optomotor` 0.9646 |

**Read the four 1.000s correctly - they are tautological.** The rescore path
divides the brain's raw numbers by the original re-run on the same seed
(`evolve.mjs:53`), and here the brain *is* the original, so odour, escape,
energy and memory are 1.000 by construction, with sem exactly 0. They are not
evidence that the fly is at ceiling. The unpaired twenty-seed measurement
earlier in this round is what actually showed those four sitting near 1.0
against the fixed reference, and it remains the evidence for that claim. I am
stating this because the same mistake - reading a structural identity as a
measurement - is the one I made on generation 2 two turns ago.

**Feeding is the exception, and that is the whole content of the table.** It is
the one ratio whose denominator is not the fly: `max(reference, 20 Hz)`, a fixed
floor. So even measured against itself the fly scores 0.33 and 0.23 on it.

Per-seed feeding, held-out: `0.313 1.000 0.313 0.000 0.125 0.313 0.000 0.438
0.313 0.063 0.813 0.234`. Fresh: `0.625 0.000 0.000 0.625 0.250 0.000 0.125
0.688 0.000 0.250 0.188 0.000`. It ranges over the entire interval and hits
exactly zero on two of twelve and four of twelve seeds respectively.

**All of the variance in paired C comes from feeding and one guard, by
construction.** Seventeen of eighteen guards are exactly 1.000 on every one of
the twelve seeds in each set, and four of five ratios are pinned at 1.000. So
C reduces to `((4 + feeding) / 5) x sugarStop` on the held-out set - which
reproduces the stored 0.8382 exactly from the per-seed values. The fly's entire
measured shortfall on this objective, on seeds never used for anything, is one
ratio with a non-paired denominator plus one guard dipping on a single seed.

#### One log-label fix

The held-out stage announced itself as "(seeds 2000+)" while actually running on
5000-5011. `--seed0` and `--held` were honoured correctly everywhere that
matters - the stored `heldOut.seeds` is `5000..5011` - but the printed label was
a hardcoded string from before those flags existed, and this log is meant to be
a publishable record. The line now interpolates `SEED0` and `HELD`. No number
anywhere is affected; the change is to a `console.log` only.

## Round 17 (2026-12-25) - how big is a survivable mutation?

Branch `claude/daily-round-2026-12-25`, stacked on round 16.
**Pre-registered before any measurement.**

### The question

Round 16 ran eight generations on the fixed instrument and selected nothing: no
mutant beat the unmutated original in ninety-six candidate evaluations. The
reason is visible in the generation means - 0.035 to 0.071, against a leader near
0.71, which puts the other eleven candidates around 0.01 in every single
generation. At `sd 0.6` in log2 gain, almost every random rewiring appears to be
a broken brain, so the elite update never has a working mutant to learn from and
`mu` drifts until the distribution mean itself scores 0.003.

That is an inference from generation means, not a measurement. **This round
measures it directly: the distribution of C over random genomes as a function of
mutation size.**

The owner was asked whether the next round should shrink the mutation size or
change the objective's feeding term. That question is still open. This round
takes the half that needs no decision - mutation size is a search parameter,
while the feeding term is the objective itself. **No change to the objective is
made or proposed here.**

### Method

`scripts/evolve/mutation_size.mjs`, new in this round. For each mutation size
`sd` in {0.6, 0.3, 0.15, 0.075}, draw 12 random genomes from `N(0, sd)` over all
25 `brainsmell` genes, clamped to [-4, 2], and score each on 2 evaluations.
Plus the unmutated original, measured once, on the same seeds.

- **Common random numbers throughout.** Every genome at every `sd` is scored on
  seeds 6000-6001. Differences between groups are the genome, not the draw.
- **Seeds 6000-6001 are a new family**, never used for selection or reporting in
  any previous round.
- `CAPABILITY_V=10` on every call. One `sd` per background call, appended to one
  file, so each call ends by itself.
- Per-sd genomes come from a deterministic RNG seeded from the `sd` value, so
  any group can be reproduced from its `sd` alone.
- Two evaluations give a per-genome sem of about 0.15 on the unpaired objective
  (per-seed sd 0.2066). That is far too coarse to rank two working brains and
  entirely sufficient to separate "broken, near 0" from "working, near 0.7",
  which is all this round asks.

### Expectations

- **E1.** The count of mutants scoring above half the original's C rises
  monotonically as `sd` falls: 0 or 1 of 12 at `sd 0.6`, and at least 6 of 12 at
  `sd 0.075`.
- **E2.** At `sd 0.6` the median mutant C is below 0.10. This is the direct test
  of the inference drawn from round 16's generation means. If it fails, that
  inference was wrong and this round's whole premise goes with it.
- **E3.** At `sd 0.075` the best of 12 mutants does **not** beat the original by
  more than 0.15 (its own two-evaluation noise). The prediction is that
  survivability and improvement are different problems: shrinking the step should
  buy a population that is merely worse rather than broken, and should *not*
  hand over a better brain.
- **E4.** At least one `sd` in the set has a median C above 0.4 - that is, there
  exists a mutation size at which a typical random rewiring of this connectome
  is degraded rather than destroyed. If no `sd` achieves this, then the gene
  parameterization itself, not the step size, is what makes search impossible,
  and the next round is about the parameterization.

E3 is the one that matters for interpretation. If E1 and E4 hold and E3 fails -
a smaller step produces a genuinely better brain on first contact - that would be
the first positive result this project has had, and it would need its own
held-out round before anyone says so out loud.

### Cost

4 groups x 12 genomes x 2 evaluations, plus 2 for the original: 98 evaluations,
about 85 minutes of wall time at 4 workers. Four background calls.

### Results

Original C 0.7209 on seeds 6000-6001. Twelve random genomes per group, two
evaluations each, same seeds throughout.

| sd | median C | max C | > half original | exact zeros |
|---|---|---|---|---|
| 0.6 | 0.0000 | 0.0000 | 0/12 | **12/12** |
| 0.3 | 0.0000 | 0.0000 | 0/12 | **12/12** |
| 0.15 | 0.0000 | 0.8370 | 1/12 | 9/12 |
| 0.075 | 0.0962 | 1.0504 | 4/12 | 5/12 |

Sorted C at `sd 0.075`: `0.000 0.000 0.000 0.000 0.000 0.040 0.153 0.228 0.386
0.653 0.961 1.050`.

**E1 - half met.** The count above half the original rises monotonically
(0, 0, 1, 4), as predicted, but reaches 4 of 12 at `sd 0.075`, not the 6 of 12
predicted. The direction was right and the level was wrong.

**E2 - met.** Median 0.0000 at `sd 0.6`, against a threshold of 0.10. Round 16's
inference from generation means was correct: at the step size thirteen rounds of
searching used, a random rewiring of this connectome is not a worse fly, it is
not a fly.

**E3 - FAILED.** The best of twelve at `sd 0.075` scored 1.0504 against the
original's 0.7209, a margin of +0.3295, well beyond the +0.15 ceiling predicted.
Two of twelve beat the original.

**E4 - FAILED.** No group reached a median C above 0.4; the best is 0.0962 at
`sd 0.075`. There is no mutation size in this set at which a *typical* random
rewiring is merely degraded. Even at `sd 0.075` - gains almost all within 8% of
1.0 - five of twelve brains still score exactly zero.

So the population never becomes healthy; it becomes *survivable for a minority*.
That is a different picture from the one the round was designed around, and it
is why E1's threshold missed while its direction held.

#### What kills them

Each mutant's guards are now persisted. Tally of guards sitting at exactly zero:

| guard | sd 0.3 | sd 0.15 | sd 0.075 |
|---|---|---|---|
| `fly` | **11** | 5 | 2 |
| `optomotor` | 4 | 5 | 3 |
| `csRetain` | 4 | 5 | 4 |
| `memBoth` | 2 | 5 | 3 |
| `restDN` | 5 | 2 | - |
| `loomSteer` | 4 | 3 | 1 |
| `memFloor` | 1 | 3 | 2 |

At `sd 0.3` the dominant killer is `fly`, the viability gate:

```js
fly: clamp(1 - Math.max(0, ref.flyRest - 0.03 - r.flyRest) * 10, 0, 1)
```

With `ref.flyRest = 0.7327`, this holds at 1 down to 0.7027 and reaches exactly
0 at 0.6027. An 18% relative drop in resting behaviour annihilates the whole
score regardless of every other term. **The binding constraint on this search
has never been capability. It is viability.** As the step shrinks, `fly` recedes
(11 -> 5 -> 2) and the memory guards `csRetain`, `memBoth` and `memFloor` take
over as the limiting terms.

#### The candidates, and why they are not yet a result

Four brains are worth a second look: `sd075_11` (1.0504), `sd075_5` (0.9610),
`sd15_6` (0.8370) and `sd075_2` (0.6529).

**None of these is a result, and the largest number is the least trustworthy.**
Two evaluations give a per-genome sem near 0.15, so the sem of a difference is
about 0.21 and +0.3295 is roughly 1.6 of them. Worse, every one of these numbers
is a *maximum over twelve draws*, which is biased upward by construction: the
best of twelve noisy samples is not an estimate of that genome's value. This
project has already been burned by exactly this - round 13's B7 came in at
+0.1814 and did not replicate.

**Follow-up screen, pre-registered before it runs.** All four candidates plus
the original, paired, on seeds 7000-7011 - a seed family never used for anything.

- **F1.** The best candidate's paired margin over the original on fresh seeds is
  below +0.15, i.e. most of the +0.3295 was the winner's curse.
- **F2.** At least two of the four come back at or below the original.
- **F3.** No candidate's margin clears twice its own sem.

If F1 and F3 both fail - a candidate holds a real margin on unseen seeds - then
this is the first brain this project has produced that beats the fly, and it
then needs shuffled-pathway controls and a thirty-seed confirmation before that
is said anywhere but in this log.

#### Screen result: the winner's curse, in full

Paired, seeds 7000-7011, never used for anything before.

| candidate | screen C (2 evals) | fresh paired d | sem | t | wins |
|---|---|---|---|---|---|
| `sd075_11` | 1.0504 | **-0.0086** | 0.0697 | -0.12 | 6/12 |
| `sd075_5` | 0.9610 | **+0.0232** | 0.0680 | +0.34 | 9/12 |
| `sd15_6` | 0.8370 | **-0.0412** | 0.0743 | -0.55 | 6/12 |
| `sd075_2` | 0.6529 | **-0.4249** | 0.0832 | -5.11 | 1/12 |

Original C 0.8186 on these seeds.

- **F1 met.** The best margin is +0.0232, far below the +0.15 ceiling. The
  +0.3295 that looked like a breakthrough became **-0.0086** - the top candidate
  is now *below* the fly.
- **F2 met.** Three of four came back at or below the original.
- **F3 met.** No margin clears twice its sem; the best t is 0.34.

**The +0.3295 was the winner's curse, entire.** Nothing here beats the fly. The
pre-registration was worth writing: had I reported the screen number two turns
ago as a finding, it would have been the fourth non-replicating result in this
project's history.

#### The decomposition, which is the actual result of this round

| | mean(ratios) | guard product | C |
|---|---|---|---|
| original | 0.8544 | **0.9553** | 0.8186 |
| `sd075_11` | **1.0578** | 0.7601 | 0.8100 |
| `sd075_5` | 0.9789 | 0.8527 | 0.8418 |
| `sd15_6` | 0.9667 | 0.8034 | 0.7773 |
| `sd075_2` | 0.9573 | 0.4211 | 0.3936 |

**All four candidates beat the fly on mean(ratios). All four lose more than that
on the guard product.** `sd075_11` carries capability 24% above the fly's
(1.0578 against 0.8544) and still finishes below it, because its guard product
falls from 0.9553 to 0.7601.

The fly's only weak guard on these seeds is `optomotor` at 0.955. Every
candidate acquires new ones: `restDN` in all four (0.935, 0.879, 0.879, 0.818),
then `fly`, `restMN9`, `loomSteer`, `memBoth`.

Round 13 found exactly this for brains the search had *selected*: "every
selected brain beats the original on mean(ratios) and loses more on guards."
This round finds it for brains drawn **at random**, at perturbations as small as
8% in gain, with no selection involved at all. That is a considerably stronger
statement. It is not a pathology of the search, or of any search: **under this
objective the fly sits where capability cannot be raised without breaking
something a guard is watching.** Eight percent is enough to start paying.

That reframes the whole project's negative result. Thirteen rounds did not fail
to find the improvement; there may be no improvement to find in this
parameterization, because the fly is at a constrained optimum and every
direction out of it costs more in viability than it returns in capability.

Two caveats, stated rather than buried. Twelve seeds and four candidates is a
small basis for a claim about a 25-dimensional space, and all four candidates
came from the tail of a screen, so they are not a random sample of
perturbations. The claim deserves a proper random sample measured paired - which
is a round of its own, not a sentence here.

## Round 18 (2026-12-26) - is the capability/viability tradeoff general?

Branch `claude/daily-round-2026-12-26`, stacked on round 17.
**Pre-registered before any measurement.**

### The question

Round 17's four candidates all beat the fly on `mean(ratios)` and all lost more
than that on the guard product, which was read as: under this objective the fly
sits where capability cannot be raised without breaking something a guard
watches. That reading was flagged in the same breath with its own defect - **all
four came from the tail of a screen**, chosen because they scored highest, so
they are not a random sample of perturbations and cannot carry a claim about the
space. A tail is exactly where you would expect to find brains that bought
capability at a price.

This round draws a **fresh random sample** at `sd 0.075` - the one step size with
meaningful survival - and measures every member of it **paired** against the
original, with no selection of any kind between the draw and the measurement.

### Method

`scripts/evolve/sample_genomes.mjs`, new in this round, draws 12 genomes from
`N(0, 0.075)` over all 25 `brainsmell` genes and writes each as a `--rescore`
input. Its RNG is seeded distinctly from round 17's generator, so this is a
genuinely new sample, not the same draws re-measured.

- Measured in two calls of 6 candidates, `--seed0 8000 --held 8`. **Seeds
  8000-8007 are a new family**, never used for anything.
- Paired: `capability(r, orig[s])`, ratios against the original on the same seed.
- `CAPABILITY_V=10` on every call.
- **Every genome drawn is reported.** None is dropped for scoring badly, and the
  sample is fixed before the first evaluation runs.

Eight seeds give a paired sem around 0.095 per candidate, which cannot resolve a
small margin - but this round is not trying to. It is asking about the *shape* of
the tradeoff across a sample, where twelve candidates each contribute a point.

### Expectations

- **G1.** At least 8 of 12 have `mean(ratios)` above the fly's. (Round 17's tail
  gave 4 of 4; the prediction is that this is general, not a tail artefact.)
- **G2.** At least 10 of 12 have a guard product below the fly's.
- **G3.** At most 3 of 12 have a positive paired d, and none clears twice its own
  sem. This is the replication of round 17's F-series on an unselected sample.
- **G4.** Across the sample, the correlation between `mean(ratios)` and guard
  product is **negative**, computed over the brains with no zero guard. This is
  the actual test of "constrained optimum": if capability and viability trade
  off, a brain that gains more capability should pay more in guards. A
  correlation near zero would mean the two move independently and round 17's
  pairing was coincidence.

**G4 is the round.** G1 and G2 only establish that the tail generalizes; G4 asks
whether there is a tradeoff at all, or merely two unrelated facts that happened
to co-occur in four hand-picked brains.

If G4 comes back positive or near zero, round 17's central claim does not
survive, and I will say so in these terms rather than reinterpreting it.

### Cost

2 calls x 7 entries x 8 seeds = 112 evaluations, about 49 minutes per call.

### Results

Paired, seeds 8000-8007. Original: `mean(ratios)` 0.8432, guard product 0.9274,
C 0.7778. All twelve drawn genomes, none dropped:

| | mean(ratios) | guard product | C | paired d | t | zero guards |
|---|---|---|---|---|---|---|
| r00 | 0.9534 | 0.0228 | 0.0267 | -0.7512 | -12.07 | loomSteer, memBoth |
| r01 | 0.8854 | 0.2245 | 0.2026 | -0.5753 | -7.84 | none |
| r02 | 0.9396 | 0.8450 | 0.8089 | **+0.0311** | +0.56 | none |
| r03 | 0.6525 | 0.0695 | 0.0453 | -0.7325 | -11.62 | fly |
| r04 | 0.7920 | 0.4244 | 0.3327 | -0.4452 | -7.95 | none |
| r05 | 0.7565 | 0.5296 | 0.4050 | -0.3729 | -4.57 | none |
| r06 | 0.9370 | 0.0000 | 0.0000 | -0.7778 | -13.29 | fly, optomotor, loomSteer, csRetain, memBoth |
| r07 | 0.9885 | 0.0000 | 0.0000 | -0.7778 | -13.29 | optomotor, csRetain, memBoth |
| r08 | 0.9236 | 0.1347 | 0.1235 | -0.6543 | -9.99 | none |
| r09 | **1.0389** | 0.0000 | 0.0000 | -0.7778 | -13.29 | loomSteer, csRetain, memBoth |
| r10 | 0.9188 | 0.7250 | 0.6655 | -0.1124 | -0.90 | none |
| r11 | 0.6542 | 0.2216 | 0.1380 | -0.6399 | -8.87 | fly |

- **G1 - met, exactly at the threshold.** 8 of 12 exceed the fly's
  `mean(ratios)`; the prediction was at least 8.
- **G2 - met.** 12 of 12 fall below the fly's guard product. Range 0.0000 to
  0.8450, median 0.1781, against the fly's 0.9274.
- **G3 - met.** One of twelve has a positive d (r02, +0.0311, t 0.56) and none
  clears twice its own sem. Round 17's F-series replicates on an unselected
  sample.
- **G4 - FAILED.** `corr(mean(ratios), guard product)` is **-0.1193** over all
  twelve and **+0.1285** over the six with no zero guard. Under the null the sem
  of a correlation at n = 12 is about 0.33, and at n = 6 about 0.58. Both values
  are indistinguishable from zero, and they do not even agree in sign.

### Retraction: round 17's tradeoff does not exist

Round 17 concluded that "under this objective the fly sits where capability
cannot be raised without breaking something a guard is watching," and this round
pre-registered the test that would falsify it along with the words to use:
*if G4 comes back positive or near zero, round 17's central claim does not
survive, and I will say so in these terms rather than reinterpreting it.*

**G4 came back near zero. Round 17's central claim does not survive.**

Capability gain and guard loss both happen - G1 and G2 are met - but they are
**not coupled**. A brain does not pay for its capability in guards; it gets some
capability change and, independently, a large guard loss. Round 17 observed two
true facts in four hand-picked brains and read a mechanism into their
co-occurrence that twelve random draws do not support. The four-candidate tail
was the whole basis for the mechanism, exactly as flagged, and the flag was
right.

### What is true instead, and it is sharper

| | correlation with C | r^2 |
|---|---|---|
| guard product | **+0.9923** | **0.985** |
| mean(ratios) | -0.0286 | 0.001 |

**Across this sample, 98.5% of the variance in C is the guard product. The five
capability ratios explain 0.1%.**

The objective is, empirically, the guard product with a small multiplier
attached. The five ratios - odour, escape, feeding, energy, memory, the things
eighteen rounds have been trying to improve - account for essentially none of the
variation in the score among perturbed brains. `mean(ratios)` spans 0.6525 to
1.0389 across the sample, a factor of 1.6; the guard product spans 0.0000 to
0.8450, and three brains are at exactly zero.

The mechanism is multiplicative compounding, and it needs no tradeoff to explain
it. Eighteen guards multiply. The fly's own product of 0.9274 implies its guards
average about 0.9958 each - a very narrow perch. A uniform 5% shortfall across
eighteen terms gives `0.95^18 = 0.40`. **r01, r04, r05, r08 and r10 have no zero
guard at all** and still land at 0.22, 0.42, 0.53, 0.13 and 0.73. No single
failure is needed; broad, mild degradation is sufficient.

So the reason eighteen rounds found nothing is not that the fly is at a
capability/viability frontier. It is that **the objective barely measures
capability at all once a brain is perturbed.** Any rewiring moves eighteen
multiplied guards off their ceiling, and that term swamps everything the search
is nominally optimizing.

This also retires the "feeding is the only ratio with headroom" framing as a
*search* explanation. It remains true as a description of the fly's own ratio
profile, but ratios are not what the score is tracking here, so it cannot be why
the searches failed.

### Caveats

Twelve genomes at one step size on eight seeds. The r^2 of 0.985 is a statement
about *this* sample, in which three brains sit at exactly zero and so anchor the
regression hard; the correlation among the six survivors alone would be a
stronger test and n = 6 cannot carry it. The honest next step is a larger sample
of survivors - draw until twenty brains with no zero guard are in hand, and
recompute both correlations on those.

## Round 19 (2026-12-27) - does the guard product still dominate without the zeros?

Branch `claude/daily-round-2026-12-27`, stacked on round 18.
**Pre-registered before any measurement.**

### First, a check I should have run yesterday

Round 18 retracted round 17's tradeoff because `corr(mean(ratios), guard
product)` came back at -0.1193, indistinguishable from zero. **Measurement noise
attenuates correlations toward zero**, so a null can be manufactured by an
imprecise instrument. I did not check that before publishing the retraction. It
is checkable for free from round 18's stored per-seed values, and here it is.

Split-half over the eight seeds (even seeds against odd), Spearman-Brown
corrected:

| quantity | split-half r | reliability at 8 seeds |
|---|---|---|
| `mean(ratios)` | 0.9620 | **0.9806** |
| guard product | 0.9354 | **0.9666** |

Maximum attainable correlation given this noise: `sqrt(0.9806 x 0.9666)` =
**0.9736**. The observed -0.1193 disattenuates to **-0.1225**.

**Attenuation explains none of it.** Round 18's instrument could have detected a
correlation up to 0.97 and measured 0.12. The retraction stands, and stands on
firmer ground than when it was written. Recorded as a check that should have
preceded the claim rather than followed it.

### The question

Round 18's headline - 98.5% of the variance in C is the guard product, the five
capability ratios 0.1% - was computed over twelve brains **three of which sat at
exactly zero**. Three points pinned to the floor anchor a regression hard, and
the log said so. This round removes them.

40 fresh genomes at `sd 0.075`, RNG seed 19, all measured paired, correlations
recomputed over the subset with **no zero guard on any seed**. Round 18 and 17
both saw about half of draws survive (6 of 12, 7 of 12), so 40 draws should
yield roughly 20 survivors - enough that a correlation has a null sem near 0.24
instead of 0.58.

### Method

- 40 genomes from `N(0, 0.075)` over all 25 `brainsmell` genes, seeded distinctly
  from rounds 17 and 18. Written to disk before the first evaluation.
- Paired, `--seed0 9000 --held 4`. **Seeds 9000-9003 are a new family.**
- Four seeds, not eight, because the reliability measured above permits it: at
  four seeds the implied reliabilities are about 0.96 and 0.94, an attenuation
  ceiling near 0.95. Halving the seeds buys twice the sample, and sample size is
  what a correlation needs.
- Four calls of 10 candidates (11 entries x 4 seeds = 44 evaluations each).
- `CAPABILITY_V=10` throughout. **All 40 reported, none dropped.**

### Expectations

- **H1.** At least 16 of 40 have no zero guard on any of the four seeds.
- **H2.** Among survivors, `corr(mean(ratios), guard product)` lies within +/-0.3
  of zero. This is round 18's G4 null, replicated where it can actually be
  measured.
- **H3.** Among survivors, `|corr(C, guard product)|` exceeds
  `|corr(C, mean(ratios))|`. **This is the round.** Round 18's 98.5% was anchored
  by zeros; if the guard product stops dominating once they are removed, that
  headline was an artefact of three floor-pinned points and must be withdrawn in
  those words.
- **H4.** At most 3 of 40 have a positive paired d, and none clears twice its own
  sem.

H3 has a weaker form worth stating in advance so it cannot be claimed as a
success after the fact: the guard product merely *winning* is a low bar when
guard products range over an order of magnitude and ratios over a factor of 1.6.
The interesting number is how much of C's variance each explains among
survivors, and that will be reported as two r^2 values whichever way H3 falls.

### Cost

4 calls x 44 evaluations = 176 evaluations, about 38 minutes per call.

### Results

Forty genomes, paired, seeds 9000-9003. Original: `mean(ratios)` 0.8711, guard
product **1.0000**, C 0.8711. All forty measured; the full per-genome table is in
`public/data/evolve/r19/batch{1,2,3,4}.json` and reproducible with
`scripts/evolve/corr_report.mjs public/data/evolve/r19/batch*.json`.

| | n | corr(mr, gp) | corr(C, gp) | r^2 | corr(C, mr) | r^2 |
|---|---|---|---|---|---|---|
| all candidates | 40 | -0.1794 | 0.9900 | 0.980 | -0.1187 | 0.014 |
| **survivors** | 12 | **+0.7461** | 0.9772 | 0.955 | **+0.8522** | **0.726** |

- **H1 - FAILED.** 12 of 40 survive with no zero guard, against a predicted 16.
  Survival at `sd 0.075` is about 30%, not the ~50% rounds 17 and 18 suggested.
- **H2 - FAILED, and in the opposite direction.** Among survivors
  `corr(mean(ratios), guard product)` is **+0.7461**, with a null sem of 0.333 at
  n = 12 - about 2.2 sem on the positive side, where the prediction was within
  +/-0.3 of zero.
- **H3 - met in its strong form, and the weak form is the honest reading.**
  `|corr(C, gp)| = 0.9772` does exceed `|corr(C, mr)| = 0.8522`. But the weak
  form was pre-registered precisely so a bare win could not be claimed as
  success, and it applies: **among survivors the capability ratios explain 72.6%
  of C's variance, not 0.1%.**
- **H4 - met.** 1 of 40 has a positive d (r18, +0.0716, t 0.68); none clears
  twice its own sem. Nothing beats the fly. 23 of 40 exceed the fly on
  capability, 40 of 40 fall below it on the guard product.

### Round 18's headline was an artefact, as round 18 suspected

Round 18 reported that 98.5% of C's variance is the guard product and the five
capability ratios explain 0.1%, and flagged that three brains at exactly zero
anchored the regression. **They did.** Remove the zero-guard brains and the
ratios go from explaining 1.4% to **72.6%**. The "the objective barely measures
capability" claim was a statement about a sample dominated by floor-pinned
points, not about the objective. Withdrawn.

### What the forty actually show: three regimes, not one

The zero-guard tally over all forty is `memBoth 17, csRetain 13, fly 11,
loomSteer 4, optomotor 3, kcSparse 2` - and splitting the deaths by cause
separates two different things that rounds 17 and 18 had merged:

| group | n | mean(ratios) |
|---|---|---|
| dies on a memory guard (`csRetain` or `memBoth`) | 17 | **1.0321** |
| dies on `fly` (viability) | 11 | 0.8244 |
| survives, no zero guard | 12 | 0.8482 |
| *the fly itself* | - | *0.8711* |

- **Memory-guard death.** Seventeen brains have `mean(ratios)` averaging 1.0321,
  well above the fly's 0.8711, and die on memory retention. **This is a real
  tradeoff, and it is specific: capability against the memory guards**, not
  capability against viability in general. Round 17 was reaching for something
  that exists, in one place, and generalized it to all guards.
- **Viability death.** Eleven brains average 0.8244 - below the fly - and die on
  `fly`. These are not trading anything; they are simply broken.
- **Survivors.** Twelve average 0.8482, and within this group capability and
  guard product move *together* at +0.75. No tradeoff at all here: a brain that
  holds its guards holds its ratios.

Across dead and living the capability difference is +0.0799 with se 0.0452,
t 1.77 - not significant on its own. The signal is in the *cause* of death, not
in death as such, which is why the undifferentiated comparisons of rounds 17 and
18 found a muddle.

### Also: the fly's guard product is seed-dependent

On seeds 9000-9003 the original's guard product is **1.0000** - all eighteen
guards perfect on all four seeds - against 0.9274 on round 18's 8000-8007. I
described that 0.9274 to the owner as a narrow perch with guards averaging
0.9958 each. That was a seed-specific number read as a constant. On this family
the perch is not narrow, it is exact, and the inference drawn from it does not
hold.

### Caveats

Twelve survivors is still a small sample for a correlation, and the +0.7461 rests
on them. The three-regime split is a post-hoc partition of this sample by cause
of death - it was not pre-registered, and it is the kind of subgroup analysis
that has misled this project before. It should be treated as a hypothesis for a
round that pre-registers it, not as a result. The honest next step is to draw a
fresh sample and test, in advance, that brains dying on memory guards have higher
`mean(ratios)` than brains dying on `fly`.

## Round 20 (2026-12-28) - pre-registering round 19's post-hoc split

Branch `claude/daily-round-2026-12-28`, stacked on round 19.
**Pre-registered before any measurement.**

### The question

Round 19 found, after the fact, that the forty perturbed brains fall into three
groups rather than one:

| group | n | mean(ratios) |
|---|---|---|
| dies on a memory guard (`csRetain`/`memBoth`) | 17 | 1.0321 |
| dies on `fly` (viability) | 11 | 0.8244 |
| survives, no zero guard | 12 | 0.8482 |
| *the fly itself* | - | *0.8711* |

Round 19's own log flagged this as **a post-hoc partition of a sample by cause of
death - not pre-registered, and exactly the kind of subgroup analysis that has
misled this project before.** Rounds 13, 17 and 18 each produced a finding that
looked solid and did not survive contact with a fresh sample. This round does the
only thing that settles it: writes the prediction down first, then draws new
brains.

The design is **deliberately identical to round 19's** - same step size, same
sample size, same seed count, same pipeline - so that a difference in outcome is
a difference in the world and not in the method. Only the RNG seed and the seed
family change.

### Method

40 genomes from `N(0, 0.075)` over all 25 `brainsmell` genes, RNG seed 20
(verified to produce a different draw from round 19's seed 19). Paired,
`--seed0 10000 --held 4`. **Seeds 10000-10003 are a new family.** Four calls of
ten, `CAPABILITY_V=10`, all forty reported, none dropped. Genomes written to disk
before the first evaluation.

### Expectations

- **K1 - the round.** Brains dying on a memory guard (`csRetain` or `memBoth`)
  have a higher group-mean `mean(ratios)` than brains dying on `fly`, by more
  than +0.15. Round 19 gave +0.2077 (1.0321 against 0.8244). **If the gap is
  below +0.15, or negative, round 19's three-regime reading was a subgroup
  artefact and will be withdrawn in those words.**
- **K2.** The memory-guard group's mean `mean(ratios)` exceeds the fly's own
  value on this seed family. Round 19: 1.0321 against 0.8711.
- **K3.** Among survivors, `corr(mean(ratios), guard product)` is positive and
  above +0.4. Round 19: +0.7461.
- **K4.** Survivors number between 8 and 18 of 40, i.e. a survival rate of
  20-45%. Round 19 gave 12 of 40; rounds 17 and 18 suggested nearer 50%, so this
  band is deliberately wide and a value outside it says the survival rate itself
  is unstable across seed families.
- **K5.** At most 3 of 40 have a positive paired d and none clears twice its own
  sem. This has now held in rounds 17, 18 and 19 and is the project's most
  reliable expectation; it is listed so that a failure would be visible rather
  than quietly notable.

Two things I will **not** do with this round's data: split the deaths any
further than the two causes named in K1, or report a correlation computed on
fewer than eight survivors as though it carried weight. Both are available as
post-hoc moves and both are how the previous four rounds went wrong.

### Cost

4 calls x 44 evaluations = 176 evaluations, about 38 minutes per call.

### Results

Forty genomes, paired, seeds 10000-10003. Original: `mean(ratios)` 0.8676,
guard product **1.0000**, C 0.8676. All forty measured; scored by
`scripts/evolve/regime_report.mjs`, committed before any of this round's numbers
were inspected.

| group (pre-registered, exclusive) | n | mean(ratios) | sd |
|---|---|---|---|
| MEM - dies on `csRetain`/`memBoth` | 16 | **1.0798** | 0.1423 |
| FLY - dies on `fly`, not on a memory guard | 9 | **0.7034** | 0.0435 |
| SURV - no zero guard | 8 | 0.8098 | 0.0965 |
| OTHER - zeroes only some other guard | 7 | 0.8116 | 0.1480 |
| *the fly itself* | - | *0.8676* | - |

| | prediction | outcome |
|---|---|---|
| K1 | MEM - FLY on mean(ratios) > +0.15 | **met** - +0.3764, se 0.0384, t 9.79 |
| K2 | MEM exceeds the fly's own mean(ratios) | **met** - 1.0798 vs 0.8676 |
| K3 | survivors' corr(mr, gp) > +0.4 | **met** - +0.8104 |
| K4 | survivors 8-18 of 40 | **met** - 8/40 |
| K5 | <=3/40 positive d, none clearing 2 sem | **met** - 0/40 and 0/40 |

**Every pre-registered expectation held. That is the first time in this project.**
Which is exactly why the next section matters more than this one.

### The result is sensitive to a definition I got wrong in advance

Round 19 counted "dies on a memory guard" (17) and "dies on `fly`" (11) as two
tallies. They summed to 28, the whole dead population, so they did not overlap
and the question of precedence never arose - **I never noticed I had not
specified it.** Round 20's pre-registration inherited that unspecified rule, and
`regime_report.mjs` resolved it by giving MEM precedence. Under this seed family
**eleven brains zero both** `fly` and a memory guard, so the choice is load-
bearing here in a way it was not in round 19.

Both readings, with the pre-registered one marked:

| rule | MEM | FLY | gap | se | t | vs threshold +0.15 |
|---|---|---|---|---|---|---|
| **exclusive (pre-registered)** | 16 at 1.0798 | 9 at 0.7034 | **+0.3764** | 0.0384 | 9.79 | **MET** |
| overlapping (round 19's own) | 16 at 1.0798 | 20 at 0.9365 | **+0.1433** | 0.0643 | 2.23 | **below it** |

Under round 19's own definition the gap is +0.1433 - **beneath K1's threshold.**
The eleven double-death brains are high-capability, and assigning them to FLY
drags that group from 0.7034 to 0.9365.

So the honest statement is narrower than "K1 met":

- **The direction is robust.** Memory-guard deaths carry more capability than
  `fly`-guard deaths under both definitions, in both rounds.
- **The magnitude is not.** It ranges from +0.1433 to +0.3764 depending on a
  rule that the pre-registration failed to fix, and the lower value does not
  clear the threshold. **+0.3764 should not be quoted as "the" effect size.**
- The two rounds' samples differ structurally: 28 of 40 dead with no double
  deaths in round 19, against 32 of 40 dead with eleven double deaths here. The
  seed families are not interchangeable.

A pre-registration is only as good as its definitions, and this one had a hole
in it that the previous sample happened to hide.

### K3 and K4 held, but barely, and I called them wrong mid-round

- **K3** gives survivors' `corr(mean(ratios), guard product)` = **+0.8104**,
  consistent in sign and rough size with round 19's +0.7461. But n = 8 is exactly
  the pre-registered floor, the null sem is 0.447, and +0.8104 is about 1.8 of
  them. It clears the +0.4 threshold, and the threshold was lenient. **Treat the
  co-degradation finding as supported in direction and still unmeasured in
  magnitude.**
- **K4** landed on 8 of 40, the band's lower edge - a 20% survival rate against
  round 19's 30%.
- Mid-round, at 20 candidates, I told the owner K4 was "going to fail" and K3
  was "going to be unanswerable". Both recovered in the next batch. Those were
  projections from counts far too small to project from, and the right thing to
  have said was that the counts were unstable, not what they would become.

### What stands after four rounds on this question

- Nothing beats the fly: 0 of 40 positive here, 1 of 40 in round 19, 1 of 12 in
  round 18, and none has ever cleared twice its sem. **K5 and its predecessors
  are the only claim in this project that has never failed.**
- Perturbing this connectome kills most brains: 32 of 40 here, 28 of 40 in
  round 19.
- Deaths have at least two distinct characters, and capability differs between
  them in a consistent direction across two samples and two definitions.
- Among the few survivors, capability and guard product move together rather
  than trading off. Supported twice, both times on 8-12 brains.

### Caveats

Eight survivors; one load-bearing definition left unspecified until it mattered;
two seed families that behave differently enough to change the dead/alive split
and the double-death structure. The next round on this question should fix the
group rule explicitly *before* drawing, and should draw enough brains to get
twenty survivors rather than eight - which at a 20% rate means a hundred genomes,
four times this round's compute.

## Round 21 (2026-12-29) - the group rule fixed, and enough survivors to matter

Branch `claude/daily-round-2026-12-29`, stacked on round 20.
**Pre-registered before any of this round's data was drawn.**

### What round 20 left undone

Round 20 met all five of its expectations and then showed why that was not the
headline: K1's effect size ran from **+0.1433 to +0.3764** depending on a group
rule the pre-registration never fixed. Its own closing caveat named the fix -
*"fix the group rule explicitly before drawing, and draw enough brains to get
twenty survivors rather than eight - which at a 20% rate means a hundred
genomes."* This round does exactly that and nothing else.

### The rule, fixed in code first

`scripts/evolve/regime_report.mjs` now computes and prints **all three** rules on
every run, so that reporting one of them is no longer a choice available after
seeing the numbers:

| rule | memory group | fly group |
|---|---|---|
| **A** exclusive, MEM wins a tie | zeroes `csRetain`/`memBoth` | zeroes `fly`, not a memory guard |
| **B** overlapping tallies | zeroes `csRetain`/`memBoth` | zeroes `fly` |
| **C** pure groups, doubles dropped | memory guard **and not** `fly` | `fly` **and not** a memory guard |

Rule C is the definition-free contrast: brains that die of one cause or the
other, with the ambiguous double-deaths removed rather than assigned.

Applied to round 20's stored data the three rules give **+0.3764**, **+0.1433**
and **+0.2720** respectively. Rule C's MEM group there is only n = 5, which is
the other reason a hundred genomes are needed.

**Stated plainly: L2's threshold below was chosen after computing rule C on round
20's data.** That is legitimate for a replication - the prediction is the prior
estimate - but it is not a blind threshold, and calling it one would be false.

### Method

100 genomes from `N(0, 0.075)` over all 25 `brainsmell` genes, RNG seed 21
(verified to differ from rounds 19 and 20), written to disk before the first
evaluation. Paired, `--seed0 11000 --held 4`. **Seeds 11000-11003 are a new
family.** Five calls of 20 candidates (21 entries x 4 seeds = 84 evaluations,
about 73 minutes each). `CAPABILITY_V=10`. **All 100 reported, none dropped.**

### Expectations

- **L1.** The memory group exceeds the fly group on `mean(ratios)` under **all
  three** rules. This is the direction claim, and it is the part that has already
  held across two samples and two definitions.
- **L2 - the round.** Under **rule C**, the gap exceeds **+0.20**. Round 20's
  rule-C value was +0.2720 on n = 5 against n = 9. If rule C's gap falls below
  +0.20 on properly sized groups, the magnitude claim does not replicate and the
  memory tradeoff is a direction without a size.
- **L3.** Survivors number at least 20, and their
  `corr(mean(ratios), guard product)` exceeds +0.4 with a null sem at or below
  0.24. Round 19 gave +0.7461 on n = 12 and round 20 +0.8104 on n = 8; neither
  was adequately powered, and this is the first round that can be.
- **L4.** At most 5 of 100 have a positive paired d, and none clears twice its
  own sem. The rate so far is 2 of 92 across rounds 18-20.
- **L5.** Survival falls between 15% and 35%. Observed so far: 50% (round 18, 8
  seeds), 30% (round 19), 20% (round 20).

### What this round will not do

No further splitting of death causes beyond the three rules fixed above. No
correlation reported on fewer than 20 survivors - if L3's count is not reached,
L3 is recorded as untested rather than computed on what arrived. No new subgroup
introduced after the data is seen.

### Cost

5 calls x 84 evaluations = 420 evaluations, about 73 minutes per call.

### Mid-round, pre-registered before the confirmation is run: candidate r21

At the 40-candidate mark one brain, **r21**, has `mean(ratios)` 1.0571, guard
product **1.0000** (no guard at zero on any seed), C 1.0571 against the fly's
0.8813 - **d +0.1946, t 3.95** on four paired seeds.

**K5 has failed, and cannot un-fail.** Its second clause was "none clears twice
its own sem"; one brain now does, and drawing the remaining sixty cannot restore
it. That is a logical certainty, not a projection, and the first time K5 or any
of its predecessors has failed in four rounds.

**The precedent is not encouraging, and it is mine.** B7 looked like this -
+0.1814, apparently clean - and **did not replicate** on fresh seeds. Four paired
seeds with t 3.95 is a candidate, not a result.

**Threshold fixed now, before any fresh-seed data on r21 exists:**

- **M1.** Re-measured paired on twelve fresh seeds (12000-12011), r21's d stays
  **positive and above +0.05, with t above 2**. Anything less - a positive that
  shrinks under the noise, or a sign flip - and r21 joins B7 as a draw that
  looked like a discovery at four seeds. **A pass makes r21 the first brain in
  this project to beat the fly on evidence that survived its own replication; it
  does not make it a better fly**, which would need the held-out and fresh-seed
  stages too.

The confirmation runs only after all 100 are measured, so the round's own numbers
are not disturbed by it.

### Results

100 genomes, paired, seeds 11000-11003. Original: `mean(ratios)` 0.8813,
guard product 1.0000, C 0.8813.

| | prediction | outcome |
|---|---|---|
| L1 | memory > fly under **all three** rules | **met** - +0.3771 / +0.1592 / +0.3095 |
| L2 | rule C gap > +0.20 | **met** - +0.3095, se 0.0439, t 7.05, 18 vs 18 |
| L3 | >=20 survivors, corr > +0.4, null sem <=0.24 | **met** - 32 survivors, +0.6061, null sem 0.186 |
| L4 | <=5 positive, none clearing 2 sem | **FAILED** - 3 positive, r21 clears |
| L5 | survival 15-35% | **met** - 32% |

| rule | MEM | FLY | gap | se | t |
|---|---|---|---|---|---|
| A exclusive | 35 at 1.0384 | 18 at 0.6613 | +0.3771 | 0.0358 | 10.54 |
| B overlapping | 35 at 1.0384 | 35 at 0.8792 | +0.1592 | 0.0560 | 2.84 |
| **C pure** | 18 at 0.9708 | 18 at 0.6613 | **+0.3095** | 0.0439 | 7.05 |

**Rule C's estimate stopped moving while its precision caught up:** +0.3914,
+0.3314, +0.3226, +0.3113, **+0.3095** across the five batches, with t rising
3.24 -> 7.05. That is the behaviour of a real effect, and it is the first
quantity in this project worth stating as a number rather than a direction:
**brains that die of memory-guard failure carry about +0.31 more
`mean(ratios)` than brains that die of `fly`-guard failure.**

Rule B ended at **+0.1592** - still beside the +0.15 line round 20's K1 used, so
round 20's "all five met" keeps its asterisk.

**L3 is the first adequately powered survivors-only correlation here:** +0.6061
on 32 brains against a null sem of 0.186, about 3.3 sem. Rounds 19 and 20 gave
+0.7461 (n=12) and +0.8104 (n=8); both read high, as small samples do. Among
survivors, capability and guard product move **together**.

Zero-guard tally over 100: `memBoth` 35, `fly` 32, `csRetain` 24, `optomotor` 23,
`loomSteer` 15, `kcSparse` 12, `memFloor` 5, `sugarStop` 2, `restDN` 2,
`dnFloor` 1.

### M1: r21 does not confirm

Fresh seeds 12000-12011, paired, against the threshold committed before any of
this data existed (d positive, above +0.05, **t above 2**):

| | seeds 11000-11003 | seeds 12000-12011 |
|---|---|---|
| `mean(ratios)` | 1.0571 | **1.0933** |
| guard product | **1.0000** | **0.7722** |
| C | 1.0571 | 0.8409 |
| d | +0.1946 | **+0.0866** |
| t | 3.95 | **1.04** |

**M1 FAILED.** Two of its three clauses passed - d stayed positive and above
+0.05 - and the third did not: t 1.04 is indistinguishable from zero. The rule
required all three. **r21 joins B7 as a draw that looked like a discovery at four
seeds.**

Writing the threshold down first is the whole reason this reads as a failure. The
numbers permit a flattering sentence - *"+0.0866, still positive, still clearing
the +0.05 bar"* - and without a pre-committed rule that sentence is the one that
would have been written.

**Why it failed is the more interesting part.** r21's apparent win was never about
capability: its `mean(ratios)` went **up** on fresh seeds, 1.0571 -> 1.0933, well
clear of the fly's. What vanished was the **guard product, 1.0000 -> 0.7722.** Its
clean guard sheet on seeds 11000-11003 was a property of those four seeds, not of
the brain. So r21 is not an exception to this project's central pattern - **it is
another instance of it**, caught on seeds where its guard damage happened not to
show. The one brain in a hundred that looked like it beat the fly turns out to
have the same shape as the ninety-nine that didn't: ratios up, guards down.

### What stands after five rounds

- **Nothing beats the fly.** 0 of 40, 1 of 40, 1 of 12, and now 3 of 100 with the
  only significant one withdrawn on replication. Across 232 perturbed brains, no
  survivor of a fresh-seed confirmation.
- **Perturbation kills most brains** - 68 of 100 here, consistent with 70% and 80%.
- **Two death regimes, and the gap between them is now measured:** about +0.31 in
  `mean(ratios)`, stable across 100 draws under the strictest of three rules.
- **Among survivors, capability and guard product move together** (+0.6061, n=32,
  adequately powered at last) - they do not trade off.

### Caveats

One seed family; a 32% survival rate at the top of the pre-registered band; rule
B's +0.1592 showing the effect still depends on how deaths are grouped. The
fly's own guard product is 1.0000 on seeds 11000-11003 but 0.8774 on
12000-12011, so seed families differ in severity for the original too - any
cross-round comparison of absolute C has to carry that.

## Round 22 (2026-12-30) - how much damage can the guards not see?

Branch `claude/daily-round-2026-12-30`, stacked on round 21.
**Pre-registered before any blind band was computed.**

### Where this came from

Yesterday's arena run put the original and r21 in one world. In the predator
environment r21 held more energy in both seats, and the tempting story -
"it doesn't react to looming threats" - was contradicted by its own flight
counts. Checking the raw quantities instead of the guards turned up something
larger than r21:

| | original | r21 | change |
|---|---|---|---|
| raw `loomAway` | 4.2103 | 3.5585 | **-15.5%** |
| `loomSteer` guard | 1.000 | 0.977 | **-2.3%** |

`loomSteer` is `clamp(r.loomAway / (0.5 * REF.loomAway), 0, 1)` with
`REF.loomAway` 4.4821. Full credit begins at 2.2411 and the original sits at
4.2103 - **1.88x the threshold.** The guard is clamped at 1 across that whole
range, so escape can be degraded by nearly half before the score moves at all.

Most guards in `capability.mjs` have this shape: full credit at some threshold,
a ramp below it. Wherever the original sits above the threshold, there is a
**blind band** - a range the raw quantity can move through with no effect on C.
This round measures every one of them.

### Method

For each of the 18 guards, express its full-credit threshold in the units of the
raw quantity it reads, take the original's value for that quantity from the
reference, and report

```
blind band = |original - threshold| / |original|
```

the fraction by which the raw quantity can degrade before the guard leaves 1.0.
Thresholds are transcribed from the formulas with each formula quoted beside it
in `scripts/evolve/guard_blindness.mjs`, so every row is auditable against the
source. Then apply it to round 21's 100 genomes: how often is a raw quantity
materially degraded while its guard still reads exactly 1.000?

### Expectations

- **P1.** At least **6 of the 18** guards have a blind band of **20% or more**.
- **P2.** `loomSteer`'s blind band is **at least 40%**. *Stated plainly: this one
  is informed by the `loomAway` numbers above, so it is a calculation I have
  largely already done, not a blind prediction. It is listed for completeness.*
- **P3.** The largest blind band belongs to **`memFloor`** (full credit at 20 Hz
  against an original near 65 Hz).
- **P4.** Across round 21's 100 genomes, at least **20** brains have at least one
  raw quantity degraded by more than 20% while its guard reads exactly 1.000.
- **P5.** r21's paired d, recomputed on the twelve confirmation seeds with each
  guard replaced by its **uncensored** ratio, is **more negative** than the
  +0.0866 that was measured.

### What this round does not do

**P5 is a diagnostic, not a proposed objective.** Nothing is scored with it, the
uncensored form is not adopted, and `capability.mjs` is not modified. The owner
has been asked across several rounds about changing the objective and has not
answered; this round measures the instrument and reports, nothing more. If the
blind bands turn out to be large, that is a finding about every number this
project has produced, and the decision about what to do belongs to the owner.

### Results

| | prediction | outcome |
|---|---|---|
| P1 | >=6 of 18 guards with a blind band >=20% | **met** - **10 of 16** |
| P2 | `loomSteer` blind band >=40% | **met** - 46.8% |
| P3 | the largest band is `memFloor` | **met, after a correction to my own table - see below** |
| P4 | >=20 of round 21's 100 brains sit inside a blind band | **met** - **27 of 100** |
| P5 | r21's paired d goes more negative uncensored | **NOT ANSWERABLE from the stored data** |

#### The blind bands, measured

The original's operating point is its **measured** value over the twelve
confirmation seeds; thresholds come from the formulas, which define them in
terms of `ref.X`.

| guard | quantity | original | threshold | blind band | damage is |
|---|---|---|---|---|---|
| memFloor | memNaiveMin | 64.86 | 20.00 | **69.2%** | down |
| memBoth | min(memRelA,memRelB) | 0.0809 | 0.0300 | **62.9%** | down |
| kcSignal | odourEvoked | 0.5898 | 0.2916 | **50.6%** | down |
| gfReal | loomGF | 2.000 | 3.000 | **50.0%** | up |
| sugarStop | walk slowdown on sugar | 0.3769 | 0.2000 | **46.9%** | down |
| loomSteer | loomAway | 4.2103 | 2.2411 | **46.8%** | down |
| optomotor | optomotor | 2.6210 | 1.4132 | **46.1%** | down |
| dnFloor | baseDN | 8.3519 | 4.9737 | **40.4%** | down |
| restDN:TO | restTO | 6.6667 | 9.3542 | **40.3%** | up |
| csRetain | memRetain | 0.6545 | 0.5000 | **23.6%** | down |
| restDN:DN | baseDN | 8.3519 | 9.5330 | 14.1% | up |
| kcSparse | kcFrac | 0.2010 | 0.2164 | 7.7% | up |
| fly | flyRest | 0.7399 | 0.7027 | 5.0% | down |
| restMN9 | baseMN9 | 29.90 | 29.56 | 1.1% | up |
| alarm | flowGF | 0.0000 | 0 | 0.0% | up |
| poison | mixMN9ev | 0.0000 | 0 | 0.0% | up |

**The fly's memory signal can lose 69% of its strength, its escape steering 47%,
its optomotor response 46%, and C does not move at all.**

#### Two corrections to my own method, both found after seeing a number

1. **`mix41` is excluded as a unit error.** My first table compared
   `reference.json`'s `mix41` (an evoked rate, -12.60) against the guard's
   threshold (a ratio, 0.25) and produced a meaningless **102%** band that beat
   every real one - which is what made P3 read FAILED. The exclusion is checkable
   by anyone: the two numbers are not in the same units. **But I went looking
   because P3 failed**, and that is the exact move pre-registration exists to
   stop. So: **P3 fails with my defective row included and passes with it
   excluded.** Both readings are above; the reader decides what that is worth.
2. **The original's operating point must be measured, not taken from `REF`.**
   For a guard of the form `clamp(x / (0.5 * REF.x))`, using `REF` on both sides
   gives a blind band of exactly 50% *by construction* - arithmetic, not
   instrument. Switching to the measured original moved P1 from 11 to 10 and P2
   from 50.0% down to 46.8%, so this correction cost numbers rather than bought
   them.

#### P4: the blind bands are occupied

**27 of 100** of round 21's genomes have at least one raw quantity degraded by
more than 20% while the guard reading it still reports **exactly 1.000**:
`dnFloor` 14, `kcSignal` 11, `memFloor` 8, `csRetain` 1, `gfReal` 1.

More than a quarter of sampled brains carry real damage the score cannot see.

#### P5: not answerable as written, and what the nearest answer shows

`raw` is persisted as a mean over seeds, not per seed, so the paired d with a t
that P5 asked for cannot be reconstructed. Recorded as unanswerable - the same
class of gap as round 16's E4, and again a gap between what I pre-registered and
what the driver stores.

At the means (`scripts/evolve/uncensor_diag.mjs`, diagnostic only):

| brain | mean(ratios) | guard as scored | guard uncensored | C as scored | C uncensored |
|---|---|---|---|---|---|
| original | 0.8633 | 0.8807 | 0.8807 | 0.7603 | 0.7603 |
| r21 | 1.0933 | 0.7809 | **0.5457** | 0.8538 | **0.5966** |

r21 goes from **+0.0935 above** the fly to **-0.1637 below** it.

**This does not establish that r21 is worse, and the uncensored form is not a
proposed objective.** It is deliberately harsh: penalising any deviation from the
original makes the original score 1.0 by definition, so nothing could ever beat
it on guards, and a search under it would have no gradient to climb. What the
number does establish is **how much degradation the current guards are not
seeing** - enough to move r21's margin by 0.26.

### What this means for everything before it

The blind bands are a property of the instrument, not of r21, so they apply to
every brain this project has scored. A search that climbs C is free to spend any
quantity down to its guard's threshold at no cost, and 27% of random
perturbations already do. **That is a plausible mechanism for the project's
central result** - brains that look fine on guards and are materially damaged -
though this round does not test that link.

`capability.mjs` is unchanged. No objective change is proposed. The owner has
been asked about the objective across several rounds and has not answered; this
round measures and reports.

## Guard support (2026-12-31) - no free region, and a red-team probe that failed

Branch `claude/guard-support`. The owner picked this from four proposed directions.

### The idea

Round 22 measured the bottleneck: 68% of perturbations die on a guard, so a search
spends nearly its whole budget on brains scoring exactly 0 with no gradient to
climb. If some region of the connectome cannot reach **any** guard's readout
neurons, edits confined to it could not move a guard at all, and the 18-factor
penalty would become a constraint on the search space instead.

### Result: there is no usable free region

`scripts/evolve/guard_support.mjs` traces each guard to the neurons its assay
reads, then computes the ancestors of that set - every neuron with a directed
path to it.

| hops to nearest guard readout | neurons | cumulative |
|---|---|---|
| 0 (the readouts) | 5,477 | 3.32% |
| 1 | 33,423 | 23.56% |
| 2 | 100,926 | **84.68%** |
| 3 | 21,013 | 97.41% |
| 4 | 759 | 97.87% |
| 5 | 6 | 97.87% |
| **unreachable** | **3,518** | - |

Guard ancestry covers **97.9%** of the brain and 84.7% sits within two synapses
of a readout. Of the 3,518 outside, **3,442 have no outgoing edges at all** -
terminal nodes, mostly `ol_intrinsic` (1,871) and `vnc_motor` (458). Only **76
neurons** have outputs that reach no guard.

**The idea is dead, and it cost one afternoon.** That was the point of running the
cheap graph computation before the expensive search.

### The probe, and why I was wrong about it

The dead zone contains 417 output-less VNC motor neurons - `DVMn 1a-c`, `MNad21`,
the sternal rotator: the wing and leg musculature. No guard readout is
`vnc_motor`, and MN9, the one motor neuron the objective watches, is `cb_motor`.
`baseActive` (whole-brain resting spikes) is the only scored quantity those
neurons touch, and the `energy` ratio pays for lowering it.

So I predicted the objective would score a **paralysed** fly as an improvement,
and built one: a single rule cutting every synapse into all 708 VNC motor
neurons. Eight fresh seeds, 13000-13007:

| brain | mean(ratios) | guard product | C |
|---|---|---|---|
| original | 0.8854 | 0.8940 | **0.7915** |
| paralysed | **0.8946** | **0.0000** | **0.0000** |

paired d **-0.7992**, sem 0.0970, **t -8.24**.

**The prediction was wrong and the objective caught it.** Four ratios rose exactly
as the exploit predicted - odour 1.0132, escape 1.0057, energy 1.0144, memory
1.0452 - and `baseActive` did fall, 12033.7 to 11863.9. Then the **`fly` guard
went to exactly 0** and took C with it.

**Why I was wrong is a defect in my own computation.** `guard_support.mjs` models
every guard as reading a set of connectome neurons. `fly` does not: it reads
`flyRest`, a weighted composite of behavioural physiology terms - `legs`,
`rhythm`, `tarsalPER` (capability.mjs:187) - measured from the **embodied body**.
Its support therefore includes everything upstream of the musculature, though no
`vnc_motor` neuron appears in any readout set. The free region the script reports
is an **upper bound** on what is really free, and the script now says so.

### What this says about the objective

Round 22 found the guards blind to 20-69% degradation in the quantities they
read. This round shows that is not the whole picture: **`fly` is a composite
behavioural guard whose support is far wider than any neuron set**, and it caught
a brain that every graph-level argument said was invisible to it. The v10 note
beside it - "the physiology guard leaves out the terms C already rewards, so
gains there cannot pay for losses elsewhere" - describes exactly what happened.

The blind bands are real and so is this. Both belong in any account of the
instrument.

## Round 23 (2026-12-31) - the structural half of the vocabulary

Branch `claude/daily-round-2026-12-31`, stacked on `claude/guard-support`.
**Pre-registered before any brain was scored.**

### The question

`src/rewire.js` has always had two verbs. `scale` multiplies a pathway's
synapses, which changes how much a presynaptic neuron releases **in total**.
`moveTo` takes the mass off one of a neuron's target classes and redistributes
it over that **same neuron's** other existing edges, in proportion to their
present weights - no synapse is created, and wherever a partner exists the
neuron's total release is conserved. Only the share each target gets changes.

**Every genome from round 1 to round 22 used only `scale`** - 232 perturbed
brains in rounds 18-21 alone, with no survivor of a fresh-seed confirmation. Half
the tool has never been searched.

The reason to expect something different: rounds 18-22 kill 68% of perturbations
on a guard, and the guards that fire are dominated by quantities tied to how hard
the brain is driven. If conserving release spares those, the structural half may
sit in a part of the space the gain half cannot reach.

### The genome

`GENOMES.reroute`, ten genes, each a documented routing split rather than an
arbitrary pair: ORN drive between PNs and LNs (both directions); the
mushroom-body / lateral-horn split (both directions); KC output between APL
feedback and lateral KC-KC coupling; LC4 and LPLC2 between the giant fibre and
the slower takeoff DNs (von Reyn et al. 2014); central and visual drive to the
descending neurons vs back into the brain; and descending drive straight onto
motor neurons vs through the cord's interneurons.

A gene is the log2 **fraction retained** on the original target, so 0 is the
original brain and -1 diverts half the mass. Sample: 40 genomes, sd 0.075,
rngseed 23, retained fractions 0.89-1.00 - matched in magnitude to round 21's
gains of 0.91-1.08. Paired against the original on fresh seeds 14000-14003.

**Measured before drawing the sample**, each gene alone at half diversion, as the
share of freed mass that finds no partner and is lost rather than moved:

| gene | lost |
|---|---|
| ORN->PN => LN | 0.4% |
| ORN->LN => PN | 0.1% |
| PN->KC => non-AL | 0.0% |
| **PN->non-AL => KC** | **39.6%** |
| KC->APL => KC | 8.4% |
| LC4->GF => takeoff | 0.0% |
| LPLC2->GF => takeoff | 4.4% |
| central->DN => central | 0.1% |
| visual->DN => central | 0.1% |
| DN->motor => cord | 0.3% |

Nine of ten genes are near-pure redistribution. **Gene 4 is not**: many PNs with
non-AL targets have no Kenyon-cell partner, so 39.6% of its freed mass is
deleted. It stays in the genome, but it is a partial deletion gene and any result
that leans on it is not evidence about rerouting.

### Expectations, fixed now

- **N1 (headline).** Survival - a nonzero C - exceeds round 21's 32%, and reaches
  at least **50%** of the 40.
- **N2.** The median guard product across all 40 is at least **0.80**.
- **N3.** At least one of the 40 beats the original paired on the four seeds
  (round 21: 3 of 100).
- **N4.** Among survivors, mean(ratios) and guard product correlate
  **positively**, as they did for the gain half (+0.61 in rounds 19 and 21).
- **N5.** `fly` is **not** the most frequent zero-guard. Round 21's tally had
  `memBoth` 35 and `fly` 32 of 100; `fly` reads physiology terms driven by total
  release, which rerouting conserves.

If N1 fails, the structural half behaves like the gain half and the vocabulary
was never the constraint. Recorded either way.

### Round 23 results: the structural half survives where the gain half dies

Forty genomes, paired against the original on seeds 14000-14003. Original C
0.8594 on this seed set.

| | round 23 (`moveTo`) | round 21 (`scale`) |
|---|---|---|
| survival (nonzero C) | **37/40 = 93%** | 32/100 = 32% |
| beat the original | 4 | 3/100 |
| median guard product | 0.8334 | - |
| `fly` zeroed | **0** | 32/100 |
| `memBoth` zeroed | 3 | 35/100 |
| corr(mean ratios, guard product), survivors | +0.1008 | +0.61 |

- **N1 (headline) - MET.** Survival 93%, against the 50% asked for and the gain
  half's 32%. Not a marginal pass: 37 of 40 reroute genomes score a nonzero C
  where 68 of 100 matched gain genomes scored exactly zero.
- **N2 - MET.** Median guard product 0.8334, above the 0.80 asked for. It read
  0.8801 at ten brains and 0.8077 at twenty, and the batch-2 entry called that a
  slide; at thirty and forty it was 0.8251 and 0.8334. **The slide was sampling
  noise and the note calling it a trend was wrong.**
- **N3 - MET.** Four of forty beat the original paired, against round 21's three
  of a hundred.
- **N4 - MET ON THE LETTER, UNINFORMATIVE.** The correlation among survivors is
  **+0.1008**. It is positive, which is all N4 asked for, but with 37 survivors
  the standard error is about 0.16, so this is indistinguishable from zero and is
  nothing like the gain half's +0.61. **N4 was specified badly** - a sign test on
  a quantity whose interesting property is its magnitude. It is recorded as a
  pass and as a defect in the pre-registration, and the honest reading is that
  the ratios/guards coupling the gain half shows is absent here, not reversed.
- **N5 - MET.** `fly` did not zero once in forty. The three deaths are `memBoth`
  (3) and `csRetain` (1) - the memory guards, which is where genes 3 and 4 put
  the mass. Round 21's gain sample zeroed `fly` 32 times in a hundred.

**The mechanism predicted is the mechanism observed.** `moveTo` conserves each
presynaptic neuron's total release, the physiology guard reads terms driven by
how hard the brain is driven, and it never fired. The deaths moved to the one
place rerouting genuinely disturbs: the mushroom-body pathway.

**What this does not show.** Survival is not improvement. The best brain is
+0.0709 at t 1.19 on four seeds. A space where 93% of edits are survivable is a
space a search can climb, which is the point of the round - but no brain here has
yet beaten the fly on evidence that survives a fresh-seed test, and 232 brains
before these did not either.

### Confirmation, threshold fixed before any fresh-seed data

Two candidates go to twelve seeds the sample never used, 15000-15011:

- **v01** - paired +0.0709, t 1.19, guard product 0.9500.
- **v29** - paired +0.0584, t 1.67, **guard product exactly 1.0000**, with four of
  five ratios up (odour 1.0000 -> 1.1112, escape -> 1.0805, memory -> 1.0980,
  feeding 0.2969 -> 0.3076; energy 1.0000 -> 0.9915). Genes retain 0.93-1.00 on
  every pathway, so it is a small conservative redistribution. **This is the
  first brain in the project to raise ratios without paying on guards** - every
  selected brain from V4 to S5 bought ratios and paid more on the guard product.

**A candidate passes only if, on those twelve seeds, paired d is positive,
exceeds +0.05, AND t exceeds 2.** All three clauses, same threshold round 21 set
for r21. Round 21's r21 carried a guard product of 1.0000 and d +0.1946 at t 3.95
into its confirmation and came out at +0.0866, t 1.04 - two clauses passed, the
third did not, and the clean guard sheet turned out to belong to four seeds
rather than to the brain. That is the base rate these two are measured against.

### Confirmation: both candidates fail. 234 brains, still no survivor.

Twelve seeds the sample never used, 15000-15011. Threshold was committed in the
entry above before this ran: d positive, above +0.05, **and** t above 2.

| brain | mean(ratios) | guard product | C | paired d | sem | t |
|---|---|---|---|---|---|---|
| original | 0.8583 | 0.8095 | 0.6948 | - | - | - |
| v01 | 0.8624 | 0.7165 | 0.6179 | **-0.0470** | 0.0817 | **-0.57** |
| v29 | 0.8925 | 0.7404 | 0.6608 | **+0.0017** | 0.0706 | **0.02** |

- **v01 fails on all three clauses.** Its d is not even positive. On the sample it
  led the round at +0.0709.
- **v29 fails on two of three.** d is positive, which is one clause; it is
  +0.0017 against the +0.05 required, and t is 0.02 against the 2 required.

**v29's clean guard sheet did not survive.** Eighteen guards at exactly 1.0000 on
the sample; on fresh seeds `restMN9` 0.9708, `restDN` 0.9292, `sugarStop` 0.8208,
product 0.7404. This is r21's story a second time: the perfect sheet belonged to
the seeds, not to the brain.

**But read the baseline before blaming the brain.** The original's own guard
product fell 1.0000 -> 0.8095 and its C fell 0.8594 -> 0.6948 across the same two
seed sets. **Seeds 14000-14003 were an easy set for everyone.** v29's guard
product relative to the original went 1.000 -> 0.915, so roughly half of what
looked like a collapse is the seed set, not the genome.

**What did partly replicate.** v29 still beats the original on mean(ratios),
0.8925 against 0.8583, with memory 1.000 -> 1.071 and feeding 0.292 -> 0.358. The
ratio gains are real and repeated on unseen seeds. They are simply cancelled by a
guard product that falls further than the ratios rise - the project's oldest
pattern, appearing here in its mildest form yet (0.7404, against S5's 0.032).

**Design lesson, logged for the next round.** A four-seed sample stage is not
only underpowered, it is **biased toward clean guard sheets**: with four seeds a
genome needs only four lucky draws to show a guard product of 1.0000, and both
r21 and v29 were selected on exactly that. The sample stage should either use
more seeds or stop treating a perfect guard product as a selection signal.

**Tally: 234 perturbed brains across rounds 18-23, no survivor of a fresh-seed
confirmation.** Round 23's N1-N5 are unaffected - they are claims about how
survivable the structural half is, not about finding a winner, and 93% against
32% stands. The space is three times more searchable. Nothing in it has yet
beaten the fly.

## Round 24 (2027-01-01) - how many seeds does the screening stage need?

Branch `claude/daily-round-2027-01-01`, stacked on round 23.
**Pre-registered before any analysis was run.**

### The question

Round 23 ended with a self-inflicted finding: its four-seed screening stage is
**biased toward clean guard sheets**, because four lucky draws are all a guard
product of 1.0000 needs. Both r21 (round 21) and v29 (round 23) were selected on
exactly that and both evaporated on twelve fresh seeds. Before any search runs in
the reroute space - the space round 23 showed is three times more survivable -
the stage that picks its winners has to stop manufacturing them.

This round measures the bias instead of guessing at it, and it needs **no new
compute**: round 23's confirmation saved `perSeedC` and `perSeedGuard` for the
original, v01 and v29 over twelve seeds, and the reported guard of a run is
exactly the mean of its per-seed guards (verified, 18 of 18 guards for both
brains). So every four-seed screen that *could* have been run on those twelve
seeds can be reconstructed exactly.

**v01 and v29 are known nulls.** On twelve seeds v29 is +0.0017 (t 0.02) and v01
is -0.0470 (t -0.57). Any four-seed subset that declares them winners is a
measured false positive, not a hypothetical one.

### Method

For n in 2, 3, 4, 6, 8, enumerate every n-of-12 subset (C(12,4) = 495 at the
stage's own size) and compute, for each brain, the paired d against the original
and the guard product from the subset-mean guards. Then count the subsets that
would have passed round 23's screen.

### Expectations, fixed now

- **Q1 (headline).** At n = 4, at least **20%** of subsets show v29 with paired
  d above +0.05 - the screen's own selection bar.
- **Q2.** At n = 4, at least **10%** of subsets show v29 with a guard product at
  or above 0.999, the clean sheet that made it the round's candidate.
- **Q3.** At n = 4, at least **5%** of subsets show **both** at once. At that rate,
  over 40 genomes, producing at least one v29-shaped artefact is near-certain -
  which would make round 23's candidate an expected output of the procedure
  rather than a property of the genome.
- **Q4.** The joint rate falls below 5% at some n no greater than 12. Report the
  smallest such n; that is the screening stage's minimum honest size.
- **Q5.** v01, which is *negative* over twelve seeds, still shows a nonzero rate
  of four-seed subsets with d above +0.05.

If Q1-Q3 fail, the four-seed stage is defensible and round 23's candidate was
unlucky rather than manufactured. Recorded either way.

### Round 24 results: the screening stage was off by a factor of sixteen

No new compute. Every n-of-12 screen reconstructed exactly from round 23's
confirmation data. **v01 and v29 are known nulls** - +0.0017 (t 0.02) and -0.0470
(t -0.57) over twelve seeds - so every subset below that declares them winners is
a measured false positive.

**v29, the brain round 23 selected:**

| n | subsets | d > +0.05 | guard product >= 0.999 | both | sd(d) |
|---|---|---|---|---|---|
| 2 | 66 | 36.4% | 42.4% | 27.3% | 0.1591 |
| 3 | 220 | 34.1% | 25.5% | 18.6% | 0.1226 |
| **4** | **495** | **31.9%** | **14.1%** | **11.1%** | 0.0999 |
| 6 | 924 | 26.6% | 3.0% | 2.8% | 0.0706 |
| 8 | 495 | 18.0% | 0.2% | 0.2% | 0.0500 |

- **Q1 - MET.** 31.9% of four-seed subsets clear the screen's own +0.05 bar, against
  the 20% predicted.
- **Q2 - MET.** 14.1% show a guard product at or above 0.999, against 10% predicted.
- **Q3 - MET.** 11.1% show both at once, against 5% predicted.
- **Q4 - MET, with a caveat that matters.** The joint rate drops under 5% at
  **n = 6** (2.8%). But it drops because a clean guard sheet becomes *rare*, not
  because the d criterion converges: d alone is still 18.0% false-positive at
  n = 8. **A perfect guard product is a small-sample artefact at every n and must
  never be a selection signal.** Round 21 and round 23 both used it as one.
- **Q5 - MET.** v01 is *negative* over twelve seeds and still clears the d bar in
  **20.6%** of four-seed subsets.

### What the screen actually needs

Subsets drawn from twelve seeds are sampled without replacement, so their spread
carries a finite-population correction: var = (s^2/n)((S-n)/(S-1)). Undoing it
recovers the per-seed sd of the paired difference; the model checks out against
the observed spread at n = 4 to within 5% for both brains (v29 predicted 0.1043
vs observed 0.0999; v01 0.1207 vs 0.1157).

| brain | per-seed sd | n for a 5% false-positive rate at d > +0.05 |
|---|---|---|
| v29 | 0.2446 | **65** |
| v01 | 0.2832 | **87** |

**Round 23 screened at four seeds. An honest screen at its own +0.05 bar needs
roughly 65 to 90.** The stage was off by a factor of sixteen to twenty-two.

Round 13's sixty-seed re-measurement, chosen for unrelated reasons, lands almost
exactly on this figure. That was the right sample size and nothing since has used
it.

### What this does and does not say about round 23

It does **not** license the claim that v29 was one of four point four expected
artefacts. That arithmetic assumes each genome got an independent four-seed draw,
and round 23 gave all forty genomes the **same** draw, 14000-14003. Shared seeds
make the artefacts correlated, not binomial, and the count is not recoverable
this way.

What it does say is narrower and enough: **a four-seed screen has an 11.1% chance
per genome of manufacturing exactly the v29 signature**, and round 23's particular
draw was a favourable one - the original itself scored a guard product of 1.0000
and C 0.8594 there, against 0.8095 and 0.6948 on the confirmation seeds. The
screen was generous to everything, which is also why 37 of 40 survived it.

**Round 23's N1 is untouched.** Survival of 93% against 32% is a comparison of two
samples screened the same way at the same seed count, so the bias cancels. The
structural half is still three times more survivable. What round 23 cannot claim
is that v29 was ever a candidate.

## Round 25 (2027-01-02) - re-screening the reroute space at 65 seeds

Branch `claude/daily-round-2027-01-02`, stacked on round 24. The owner asked for
the reroute space to be re-screened at the 65 seeds round 24 derived. That run is
under way: 40 genomes on fresh seeds 16000-16064, in groups of five genomes
across three seed blocks of 22, 22 and 21, so every call ends inside its own
window. Group 1 block A is scoring now.

### Exploratory first, before the compute is spent

Not pre-registered - this is a decomposition of data already in hand, not a
hypothesis test, and it is recorded as exploratory. Round 24 derived 65 seeds
from a per-seed sd of 0.2446 **assuming that spread is irreducible**. It is not.

C is mean(ratios) x product(guards), and both factors are available per seed.
Freezing one at its mean and letting the other vary splits the spread:

| brain | actual C | ratios only | guards only | n needed: actual / ratios-only |
|---|---|---|---|---|
| v29 | 0.2446 | **0.0814** | 0.1916 | 65 / **8** |
| v01 | 0.2832 | **0.0737** | 0.2619 | 87 / **6** |
| original (own spread) | 0.2412 | **0.0417** | 0.2948 | - |

**Nearly all the noise is the guard product, not the brain's performance.** The
ratios - the part of C that measures what the fly does - are three to seven times
steadier than the guards that gate them.

And it is not eighteen guards. **Only two vary across seeds at all:**

| guard | per-seed sd |
|---|---|
| `sugarStop` | **0.282** |
| `optomotor` | **0.148** |
| the other sixteen | < 0.01 |

`sugarStop` is `clamp(((baseFwd - sugarFwd) / max(1, baseFwd) + 0.6) / 0.8)`, and
both `baseFwd` and `sugarFwd` are forward-walking rates measured over **400 ms**
windows (`calib_eval.mjs:122` and `:132`). A difference of two short-window rates
divided by one of them is the same noise-amplifying form round 14 found in
optomotor and loomSteer, whose windows were then lengthened to 4000/8000 steps.
**`sugarStop` never got that treatment** - it has been on the list as "may share
the baseline defect optomotor and loomSteer had" since round 14 and was never
swept. `optomotor` did get it and is still the second-noisiest guard.

### What this means for the 65-seed run

The 65 figure is correct arithmetic on a corrupted input. Sixty-five seeds is
what it takes to see past `sugarStop`'s 400 ms windows; **eight is what it would
take if those windows were as long as the ones round 14 already fixed.** The
re-screen will answer the owner's question, and at roughly 40 hours of compute it
will do so at eight times the cost the same answer needs after an assay fix.

The run continues as asked. Logged as the thing to fix before any further round
spends seeds on this instrument.

### The sugarStop window sweep, pre-registered

The owner chose to fix the assay before spending the 65 seeds. The re-screen was
stopped at group 1 block A and no results from it are kept.

`scripts/evolve/fwd_window_sweep.mjs` measures sugarStop's per-seed spread at
windows of 400, 800, 1600 and 3200 ms on eight seeds, 17000-17007, on the
original brain. **Only the two forward-walking rates are re-measured.** The shared
400 ms baseline sim that also feeds `baseActive`, `baseMN9`, `baseDN`, `baseKC`,
`basePN`, `pnHz` and `kcHz` is left untouched, so the sweep moves `sugarStop`
alone and does not disturb `restMN9`, `restDN`, `dnFloor`, `alarm` or `energy`.
That is a deliberately narrower blast radius than round 14's optomotor fix.

- **R1 (headline).** sugarStop's per-seed sd at 1600 ms is at most **half** its sd
  at 400 ms.
- **R2.** The sd falls monotonically across 400, 800, 1600, 3200.
- **R3.** The mean sugarStop moves by less than 0.05 across the sweep - the window
  changes the *precision* of the measurement, not the fly's score. If the mean
  moves more than that, lengthening the window is not a noise fix but a different
  measurement, and `REF` would have to be re-measured for it.
- **R4.** `baseFwd` and `sugarFwd` each move by less than 10% of their 400 ms
  value across the sweep, for the same reason.

If R1 fails, the 400 ms window is not the noise source and round 25's diagnosis
is wrong - in which case 65 seeds really is the price, and the re-screen should
be restarted. Recorded either way.

### Sweep results: R1 fails. The window was not the problem, and round 24 was right.

| window | mean sugarStop | sd | sd vs 400 ms | mean baseFwd | mean sugarFwd |
|---|---|---|---|---|---|
| 400 ms | 0.8160 | 0.2831 | 1.000 | 8.051 | 6.404 |
| 800 ms | 0.8092 | 0.2785 | 0.984 | 8.194 | 6.389 |
| 1600 ms | 0.8075 | 0.2738 | 0.967 | 8.119 | 6.257 |
| 3200 ms | 0.8024 | 0.2831 | 1.000 | 8.004 | 6.145 |

- **R1 - FAILED.** The sd at 1600 ms is 0.967 of the 400 ms value, not the half
  predicted. Eight times the window buys a 3% reduction.
- **R2 - FAILED.** Not monotonic; 3200 ms returns to exactly the 400 ms figure.
- **R3 - MET.** The mean moves 0.0136 across the sweep, well under 0.05.
- **R4 - MET.** `baseFwd` moves 0.6%, `sugarFwd` 4.0%, both under 10%.

**The per-seed values say why, and they are unambiguous:**

```
  400ms  1.000 1.000 1.000 1.000 1.000 0.388 0.779 0.361
 3200ms  1.000 1.000 1.000 1.000 1.000 0.450 0.625 0.344
```

**The same three seeds collapse at every window length.** Five seeds sit pinned at
1.000 throughout. This is not measurement noise being averaged away badly - there
is nothing to average. On some seeds the modelled fly genuinely does not slow
down on sugar, reproducibly, and a longer window measures that fact more
precisely rather than making it go away.

**My diagnosis was wrong.** I argued `sugarStop` shared the 400 ms baseline defect
that round 14 found in optomotor and loomSteer. It does not. Its windows are
fine; the quantity is bimodal across seeds. The pre-registration said what
follows if R1 failed - *"65 seeds really is the price, and the re-screen should be
restarted"* - and that is what is happening. **Round 24's arithmetic stands.**

### What the failure turned up instead

Checking whether the collapses cancel under the paired design, per seed on the
twelve confirmation seeds:

| guard | sd in the original | corr(original, variant) | sd of the paired difference |
|---|---|---|---|
| `sugarStop` | 0.2819 | v29 **0.959**, v01 0.719 | v29 **0.0990**, v01 0.2089 |
| `optomotor` | 0.1476 | - (variants have zero variance) | **0.1476 for both** |

`sugarStop`'s collapses are largely **shared** - when a seed breaks the fly it
usually breaks the variant too - so pairing already removes about two thirds of
its spread. The guard that actually hurts is **`optomotor`**, and it hurts in a
way worth naming: on one of twelve seeds the **original collapses to 0.49 while
both variants stay at 1.00**. The collapse is unmatched, so pairing cancels
nothing, and on that seed every variant gets a free advantage over the fly.

`optomotor`'s window was already lengthened to 4000/8000 in round 14 and it still
does this. So the remaining instrument noise is not short windows anywhere - it
is rare, reproducible, sometimes **asymmetric** failures of the original brain on
particular seeds.

**That makes more seeds the right fix after all**, and for a reason round 24 did
not know: you need enough draws to average over the collapse-prone ones, and a
screen small enough to miss them is a screen that hands variants a free win. Some
part of round 23's 37-of-40 survival may be exactly this.

The 65-seed re-screen is restarted.
