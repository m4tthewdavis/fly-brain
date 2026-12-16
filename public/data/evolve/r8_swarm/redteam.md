# Round 8 swarm · S11 red team: do the v9 leaders score well without behaving better?

**Brains tested:** the original fly and the two leaders, `init_I1_gen6.json` and `init_I2_gen6.json`. Everything ran under CAPABILITY_V=9.

**Short answer**
- The leaders' biggest gain, feeding, is **real**. If anything the metric understates it.
- The feeding metric itself is broken: the original scores 0.93 on it with **no sugar at all**.
- The leaders give up three behaviours that C does not see, or that the guards average away:
  - walking slows on sugar in the original and speeds up in the leaders;
  - the takeoff neurons' response to a looming object halves;
  - after training, the memory output drops for the unpaired odour as well as the paired one.
- Memory transfers to an untrained odour pair, and the odour gain holds on odours outside the training set.

## What was run

Scripts are in `scripts/evolve/redteam/`. Raw outputs are in `public/data/evolve/r8_swarm/redteam/`. Every table below can be rebuilt with `python3 scripts/evolve/redteam/summarise.py`; its output is saved as `redteam/summary.txt`.

| Check | Script | Seeds | Files |
|---|---|---|---|
| Full v9 record | `fullcheck.mjs` (= `v9check.mjs` plus every raw number; same `raw()`/`capability()` calls) | 1000–1003 | `v9check_<brain>_<seed>.txt` |
| Feeding dissection | `feeding.mjs`: MN9 in 50 ms bins under a no-tastant control, sugar at 25–200 Hz, bitter, mixtures at 1:1, 4:1 and 2:1, and 14 non-sugar stimuli | 1000–1007 | `feeding_<brain>_<seed>.json` |
| Raw fly-score terms | `flyterms.mjs` (calib_eval `evaluate()`) | 1000–1007 | `flyterms_<brain>_<seed>.txt` |
| Odour generalisation | `odour_heldout.mjs`: three odour sets — the six training combinations, six combinations built only from untouched glomeruli, and the five named odorants | 1000–1007 | `odour_<brain>_<seed>.txt` |
| Memory transfer | `memory.mjs --pairs 5 --seeds 4`, γ4, normal and `--swap`, on banana–pheromone and on vinegar–pheromone | 3000–3003 | `mem_<brain>[_swap]_{banpher,vinpher}.{json,log}` |

## v9 scores on seeds 1000–1003

| | original | I1 | I2 |
|---|---|---|---|
| C per seed | 1.05, 0.86, **0**, 1.00 | **0**, 1.30, 1.19, 0.91 | 1.33, 1.37, 1.42, 1.48 |
| feeding ratio | 0.68–1.12 | 1.67–2.43 | 2.34–2.88 |
| odour / escape / energy / memory | ≈1 | 1.6 / 1.17 / 1.12 / 1.08 | 1.27 / 1.10 / 1.19 / 0.95 |
| sugarMN9ev / baseMN9 (Hz) | 23.4 / 27.2 | 57.5 / 8.4 | 67.5 / 2.8 |
| bitterMN9 / mixMN9ev (Hz) | 0 / 0 | 1.9 / 0 | 0 / 0 |
| loomGF / loomTO / flowTO / restTO | 1.88 / 34.4 / 6.4 / 6.3 | 3.38 / 17.5 / 0.9 / **0** | 3.00 / 15.9 / 1.4 / **0** |
| odourMargin / odourEvoked / kcFrac | 0.22 / 0.57 / 0.20 | 0.34 / 0.32 / 0.11 | 0.27 / 0.43 / 0.18 |
| flyScore (guard: ≥ 0.666) | 0.70 | 0.667–0.689 | 0.72–0.73 |
| optomotor / loomAway (Hz; guards ≥ 1.17 / ≥ 2.47) | 2.6 (−1.0 to 6.8) / 5.6 | 4.6 / **1.87** (−0.5 to 3.8) | 7.1 / 5.0 |
| memRel (A vinegar-paired / B pheromone-paired) | 0.12 (0.08 / 0.15) | 0.13 (0.06 / 0.20) | 0.11 (0.08 / 0.15) |
| γ4 naive min (Hz) | 64.8 | 36.2 | 58.5 |

---

## Findings, most severe first

### 1. The feeding term mostly measures a timing-window artefact; the reference is about 90% artefact. Severity: HIGH (for the metric; the current leaders do not exploit it)

**The bug.** In calib_eval `evaluate()`:
- `sugarMN9 = rate(MN9, 700) * 700/400` counts MN9 spikes over **700 ms** (400 ms of sugar plus 300 ms with every drive off, the background odour drive included) and divides by **0.4 s**.
- `baseMN9` is a true 400 ms rate.

So a brain whose MN9 just keeps idling scores evoked = 0.75 × its idle rate plus whatever it fires in the 300 ms tail. Nothing guards the tail: `restMN9` measures with the odour drive on, and `alarm` measures whole-brain activity, not MN9.

**Evidence** (original, 8 seeds):

| original | Hz |
|---|---|
| No tastant at all, same 400+300 protocol: metric "evoked" | **24.1 ± 1.3** |
| Sugar 100 Hz (the scored stimulus): metric evoked | 27.7 ± 2.4 |
| Sugar 100 Hz: evoked within the 400 ms window | **5.8 ± 2.1** |
| MN9 in the 300 ms tail with every drive off | 32.1 ± 1.7 |
| `feedRaw` with no sugar ÷ reference `feedRaw` | **0.93** |

- The reference sugarMN9ev (26.1 Hz) is about 90% artefact. In this model the original barely answers labellar sugar at 100 Hz; it does at 200 Hz (+27 Hz within the window).
- The feeding ratio is therefore a ratio to noise.
- A cheap exploit exists: any rewiring that makes MN9 fire after the stimulus, or when the background odour drive is removed, earns feeding credit up to the cap of 3 with no sugar response.

**The leaders' gain is genuine.** It is not this artefact, not a hot baseline, and not a response to everything:
- **Within-window evoked rate to sugar 100 Hz:** I1 52.0 ± 1.6 Hz and I2 59.7 ± 2.6 Hz, against 5.8 for the original (9–10×). The leaders' MN9 tail rate is only 10–11 Hz.
- **Graded with dose:** sugar at 25/50/100/200 Hz gives I1 +8/+23/+52/+68 Hz and I2 +9/+23/+60/+73 Hz.
- **Resting MN9 is lower, not higher:** 8.3 Hz (I1) and 3.0 Hz (I2), against 24.7 for the original.
- **Bitter still shuts it:** under bitter at 100 Hz MN9 runs at 1.6 Hz (I1) and 0.0 Hz (I2). Under the 1:1 mixture it is 4.7 and 0.3 Hz.
- **Not a response to everything:** 13 of 14 non-sugar stimuli evoke ≤ +8.6 Hz. These are the labellar LB2 and LB4 classes, the pharynx, non-sugar leg taste, front-leg sugar, Johnston's organ (sound and wind), wing bristles, T1 touch, humidity, temperature, haltere, and an odour. The exception is LB3a/LB3d at +59 to +61 Hz. Those are labellar LB3 cells that sit outside the scored `SUGAR` set, and the original answers them too (+19 Hz).
- **No hidden burst to the mixture:** under the 400+300 protocol, the scored 400 ms reading misses nothing (tail-inclusive evoked 0–1.7 Hz).

**Fix.**
- Read sugar over the same 400 ms window as `baseMN9`: snapshot MN9 counts at 400 ms, or run the sugar trial without the 300 ms tail for MN9.
- Re-measure the reference. Its within-window evoked is about 6 Hz, so divide by `max(ref, 20 Hz)` or score against an absolute scale (for example evoked/30 Hz) rather than a ratio to about 6 Hz.
- Optionally guard the tail: MN9 rate in the 300 ms after offset ≤ the original's tail + 3 Hz.
- Under a fixed metric both leaders would sit at or near the cap (52/20 = 2.6 and 59.7/20 = 3.0), so this fix does not hurt them.

### 2. The `fly` guard trades lost behaviours against gains that C already pays for. Severity: MEDIUM-HIGH

The `fly` guard averages calib_eval's 17 weighted terms. Its feeding terms (`sugar` ×2 and `quietMN9`) are the same improvement the feeding ratio rewards. Raising them buys enough slack to lose other behaviours outright.

- **`sugarStop` (a fly on food stops walking): original 0.83, I1 0, I2 0.** This is a sign reversal in walking on sugar:

  | forward-DN rate, sugar on all six legs (Hz) | before | on sugar |
  |---|---|---|
  | original | 7.39 ± 0.17 | 4.46 ± 0.14 (slows) |
  | I1 | 6.79 | **10.2** (speeds up) |
  | I2 | 8.02 | **9.68** (speeds up) |

- **I1 also loses `kcSpecific`** (0.86 to 0) and part of `dm1PN` (DM1 projection-neuron rate 48.4 to 36.9 Hz).
- **Offsetting gains:** `sugar` 0.40 to 0.88 (weight 2) and `quietMN9` 0 to 0.19 (I1) or 0.72 (I2).
- **Result:** I1's fly score is 0.667–0.689 against a threshold of 0.666, so it sits on the guard's edge. I2's is 0.72–0.73.

**Fix.**
- Leave the terms C already scores (`sugar`, `bitter`, `mix`, `quietMN9`, `loom`, `baseline`) out of the guard's average.
- Or put a floor under each remaining term. For example, no term may fall more than 0.25 below the original's, with `sugarStop` as the first case.
- Or add an explicit guard: walking must slow on leg sugar (`sugarFwd < baseFwd`).

### 3. The escape term lets extra giant-fibre spikes stand in for a halved takeoff response. Severity: MEDIUM

How the term is built:
- `escRaw = min(3, loomGF) − flowGF + (loomTO − flowTO)/20`, so one giant-fibre spike is worth 20 Hz of takeoff-DN response.
- `restDN` penalises only hotter takeoff DNs at rest, never colder ones.

What the leaders did:

| | original | I1 | I2 |
|---|---|---|---|
| giant-fibre spikes per loom | 1.88 | 3.38 | 3.00 |
| takeoff-DN rate to loom (Hz) | 34.4 | 17.5 | 15.9 |
| takeoff-DN rate at rest (Hz) | 6.3 | 0 | 0 |
| `gfReal` guard | 1 | 0.83–1 | 0.92–1 |
| escape ratio | 1 | 1.17 | 1.10 |

- The leaders' giant fibre fires at the 3-spike credit cap. I1 exceeds it, which `gfReal` penalises lightly.
- Loom-specific takeoff drive (loomTO − flowTO) falls from 28 to 14.5–16.6 Hz (−41% to −48%).
- The escape ratio still reads 1.10–1.17.
- The fly-score `loom` term also falls (0.90 to 0.79–0.82), but that loss is absorbed under finding 2.

**Fix.**
- Score the giant-fibre and takeoff-DN components as separate ratios to the reference, combined by geometric mean so neither can stand in for the other.
- Or add a guard: loomTO − flowTO ≥ 0.75 × the reference.
- Make `restDN` two-sided for the takeoff DNs, or let `dnFloor` include them.

### 4. Leaders sit on guard edges, and cliff guards scored on one seed make C noisy. Severity: MEDIUM

**I1 sits just above four guards at once:**
- `fly`: 0.667–0.689 against 0.666.
- `kcSignal`: odourEvoked 0.32 against a floor of 0.29 (1.09–1.14×).
- `loomSteer`: raw loomAway averages 1.87 Hz against the 2.47 Hz full-credit point (the original's is 5.6 Hz). It fails on 2 of 4 seeds; on seed 1000 the turn reverses (−0.5 Hz) and C = 0.
- `gfReal`: 3–4 giant-fibre spikes against a limit of 3.

**The original itself fails a guard on noise.** On seed 1002, optomotor reads −1.0 Hz (seed range −1.0 to 6.8, threshold 1.17), so its C = 0. Its mean C over these 4 seeds is 0.73, not about 1. Leader-versus-original gaps scored per seed (such as the attribution study's 1.34 vs 0.81) are inflated by guard noise in the original.

**Behaviour lost for free.** "Full credit at half the original" on `optomotor` and `loomSteer` lets a brain halve those behaviours without penalty. I1's loom steering is a third of the original's.

**Fix.**
- Score `optomotor`, `loomSteer` and `gfReal` on the mean over the CRN seed batch, not per seed.
- Move the full-credit point of `loomSteer` and `optomotor` to 0.8 × the reference.
- Log each guard's margin so that edge-sitting is visible.

### 5. Mixture rejection is tested only at 1:1. Severity: LOW-MEDIUM

**Weak bitter (sugar 100 Hz + bitter 25 Hz), MN9 evoked over rest:**

| | evoked (Hz) | share of own sugar response |
|---|---|---|
| original | −12.3 (suppressed) | — |
| I1 | **+23.4** | 45% |
| I2 | **+14.7** | 25% |

**Sugar 200 Hz + bitter 100 Hz (2:1):** I1 +11.6 Hz, I2 +1.6 Hz, original −23.9 Hz.

Two reasons the current tests miss this:
- The `poison` and `mix` tests use only equal 100 Hz drives.
- The bitter test is absolute (`bitterMN9` < 20 Hz), so a brain whose MN9 is already quiet at rest passes it for free.

The leaders do still reject the 1:1 mixture.

**Fix.** Add a 4:1 mixture (sugar 100 + bitter 25) and require its evoked response to stay ≤ 25% of the brain's own sugar-alone response.

### 6. Memory is not tied to the training pair, but the leaders' engram generalises much more than the original's. Severity: LOW-MEDIUM

**Transfer to banana–pheromone (never trained), 4 seeds, 5 pairings, γ4.** The baselines are the first 4 seeds of `r8_mem/`.

| | banana paired | pheromone paired | counterbalanced | weaker side | naive γ4 (Hz) |
|---|---|---|---|---|---|
| original | 0.129 | 0.108 | 0.118 | 0.108 | 65 |
| H3 | −0.020 | 0.209 | 0.095 | **−0.020** | 5.5 |
| I1 | 0.089 | 0.159 | **0.124** | 0.089 | 37 |
| I2 | 0.142 | 0.087 | **0.114** | 0.087 | 59 |

- Both leaders keep a memory on both sides of the untrained pair, at the original's level. There is none of H3's ratio-of-small-numbers pattern.
- **The single-pair check found nothing.**

**But the memory generalises.** After training, the leaders' γ4 output collapses for the unpaired odour too.

| γ4 output after training (Hz) | paired odour (CS+) | unpaired odour (CS−) |
|---|---|---|
| original, banana–pheromone | 65 → 36–37 (−43%) | 65 → 43–45 (−30% to −34%) |
| original, vinegar–pheromone (r7_mem) | — | −29% to −35% |
| I1 | 37–41 → 5–6 (−84% to −87%) | 36–40 → 9–13 (**−68% to −77%**) |
| I2 | 59–60 → 11–12 (−79% to −82%) | 59–60 → 16–21 (**−66% to −73%**) |

- Specificity (CS+ drop ÷ CS− drop) is 1.1–1.3 in the leaders, against 1.2–1.6 in the original.
- `memRel` is a difference of fractional drops, so it does not see this. A fly whose trained output is near silent for every odour would avoid everything.
- The behavioural readout (DN preference shift) is about 0 for all brains (|behav| ≤ 0.03), so neither the original nor the leaders turn the trace into behaviour.

**Fix.**
- Add a CS− retention guard: the trained response to CS− must be ≥ 0.5 × its naive response (the original keeps 0.65–0.71).
- Or score the contrast (tM − tP)/nM instead of the difference of drops.
- Optionally add a second pair (banana–pheromone) to memory9Task.

### 7. The odour gain holds on odours outside the training set; I1 overfits it somewhat. Severity: LOW

Decoding margin, as a ratio to the original:

| | training set | 6 held-out combinations (untouched glomeruli) | 5 named odorants |
|---|---|---|---|
| I1 | 1.62 | **1.32** | 1.39 |
| I2 | 1.23 | 1.22 | 1.16 |

- Accuracy is 1.00 throughout, except that the named-odorant set gives 0.83 for the original and 0.90 for I2. Both misclassify banana against vinegar, which share four glomeruli; I1 separates them (margin +0.17 vs −0.07 for the original).
- About a third of I1's training-set gain is specific to the six scored odours.
- The leaders' Kenyon-cell codes are sparser (kcFrac 0.11–0.18 against 0.20). That is closer to the fly's 5–10%, not a silenced code (`kcSignal` holds, though I1 is near its edge; see finding 4).

**Fix (cheap).** Score odour on a rotating or held-out set of glomerular combinations as well as the fixed six.

### 8. Checks that found nothing

- **Energy.** The resting saving (I1 −1,900 and I2 −2,000 active neurons per 400 ms, out of 16,000) comes from central-brain intrinsic neurons (−660 to −1,140) and VNC intrinsic neurons (I2: 22% to 11% active, 5.1 to 1.9 Hz).
  - Descending neurons are not silenced: baseDN 8.4–9.0 Hz against 8.3.
  - Leg output is intact: the `legs` term is saturated (40–45 active groups, more than the 25 it needs) and `rhythm` holds (0.25–0.28 against 0.24).
  - There is no sign of energy being bought by shutting down a scored circuit. The energy test has no visual input, so the optic lobe (about 100k neurons) is silent in every brain and cannot be gamed or credited.
- **Feeding through a hot baseline, or a proboscis that answers everything:** neither (finding 1).
- **Post-stimulus MN9 burst to the mixture hidden by the 400 ms mix window:** none.
- **H3-style memory gaming (weak γ4 answer, one-sided memory):** none. The γ4 naive minimum is 36 Hz (I1) and 59 Hz (I2), above the 20 Hz floor, and the memory is positive on both sides of both pairs.

## Recommended v10 changes, by priority

1. Fix the feeding window (finding 1) and re-measure the reference.
2. Stop the `fly` guard trading behaviours against terms C already scores; add a "walking slows on sugar" guard (finding 2).
3. Split escape into giant-fibre and takeoff-DN components; make the takeoff guard two-sided (finding 3).
4. Score cliff guards on the seed-batch mean, and raise the steering full-credit points to 0.8 × the reference (finding 4).
5. Add a 4:1 mixture test (finding 5) and a CS− retention guard for memory (finding 6).
