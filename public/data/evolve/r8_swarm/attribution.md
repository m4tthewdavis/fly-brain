# Round 8 swarm · S12 attribution: which networks carry the I2 leader's advantage

The I2 generation-6 leader (`init_I2_gen6.json`) was rescored under CAPABILITY_V=9 on held-out seeds 2000–2011, paired against the original. "reset_X" puts block X back to the original wiring (gain 1) and keeps every other gene. "only_X" keeps the leader's gains in X alone. This was run in the coordinator's container, because the S12 agent could not start under the cloud session limit. Raw output: `attr/attribution_v9.{json,log}`.

| Variant | C (12 seeds) | Δ vs leader (paired t) | odour | escape | feeding | energy | memory | lowest guard | γ4 naive min (Hz) |
|---|---|---|---|---|---|---|---|---|---|
| original | 0.806 ± 0.087 | −0.54 (−4.9) | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | loomSteer 0.86 | 64.8 |
| **leader (I2 gen 6)** | **1.344 ± 0.043** | — | 1.29 | 1.00 | 2.43 | 1.19 | 0.90 | loomSteer 0.99 | 58.6 |
| reset central 0–3 | 0 | −1.34 | 1.36 | 0.55 | 2.27 | 0.88 | 0.20 | kcSparse 0.03 | 126.8 |
| reset sensory 4 | 1.282 ± 0.064 | −0.06 (−1.8) | 1.15 | 1.20 | 2.10 | 1.19 | 0.84 | kcSparse 0.99 | 58.1 |
| reset vision 5–6 | 0 | −1.34 | 1.28 | 1.02 | 2.36 | 1.18 | 0.93 | loomSteer 0.00 | 58.6 |
| reset descending 7, 9 | 1.183 ± 0.063 | −0.16 (−2.9) | 1.30 | 1.11 | 2.76 | 1.09 | 0.89 | restDN 0.87 | 58.6 |
| reset body 8, 10, 11 | 0.727 ± 0.090 | −0.62 (−6.2) | 1.28 | 1.18 | 1.48 | 1.10 | 0.91 | fly 0.81 | 58.5 |
| reset antennal lobe 12–19 | 0 | −1.34 | 2.04 | 1.24 | 2.58 | 1.44 | 0.44 | memBoth 0.00 | 0.2 |
| reset mushroom body 20–24 | 0 | −1.34 | 1.56 | 1.07 | 2.44 | 1.27 | 0.20 | memBoth 0.00 | 0.1 |
| only antennal lobe | 0.187 ± 0.067 | −1.16 | 1.17 | 1.18 | 0.87 | 0.88 | 0.46 | fly 0.38 | 91.8 |
| only mushroom body | 0 | −1.34 | 1.07 | 1.06 | 1.06 | 0.90 | 0.51 | kcSparse 0.00 | 113.9 |
| only antennal + mushroom | 0.002 | −1.34 | 1.21 | 0.98 | 0.91 | 0.81 | 0.17 | kcSparse 0.04 | 126.6 |

**What it shows**

- **The leader's edge on held-out seeds is real but does not come from memory.** C is 1.34 vs 0.81 (paired t 4.9). Its memory is 0.90 of the original's, and the gain comes from feeding (2.4×), odour (1.3×) and energy (1.2×).
- **The networks are co-adapted, not modular.** Putting any one of central, vision, antennal lobe or mushroom body back to the original drives C to 0 by breaking a guard, and every "only" variant fails. The evolved gains in one block compensate for those in another.
  - Restoring the antennal lobe or mushroom body alone silences the γ4 memory output cell (0.1–0.2 Hz).
  - Restoring the central brain makes Kenyon cells fire far too densely (kcSparse 0.03).
  - Restoring vision kills looming-evoked steering (loomSteer 0).
- **Feeding lives mostly in the body loop.** Resetting ascending and cord gains drops feeding from 2.43 to 1.48 and C by 0.62.
- **The sensory→central and descending genes matter least** (−0.06 and −0.16).

**Pre-registered expectation 3** ("resetting the mushroom body costs the most memory, resetting the antennal lobe the most odour"):
- *Memory half met:* the mushroom body ties with the central brain at 0.20.
- *Odour half wrong:* resetting the antennal lobe *raised* odour to 2.04, and the largest odour loss came from resetting sensory→central (1.15).
