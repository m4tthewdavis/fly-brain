# S5 memory checks (memory.mjs, 5 pairings, γ4, seeds 3000–3003, normal and --swap)

Same protocol as the red team's (`../redteam.md`, finding 6). The original's numbers are from `r8_mem/` and I2's from `../redteam/`, first 4 seeds of each.

| Pair | Brain | counterbalanced memRel | weaker side | CS+ drop | CS− drop | CS− kept |
|---|---|---|---|---|---|---|
| banana–pheromone (never trained) | original | 0.118 | 0.108 | −43 / −45% | −31 / −34% | 0.66–0.69 |
| | I2 start | 0.114 | 0.087 | −81 / −82% | −67 / −73% | 0.27–0.33 |
| | **S5** | **0.193** | **0.193** | −80 / −79% | −61 / −60% | 0.39–0.40 |
| vinegar–pheromone (the trained pair) | I2 start | 0.111 | 0.062 | −79 / −82% | −73 / −66% | 0.27–0.34 |
| | **S5** | **0.189** | **0.134** | −78 / −79% | −65 / −55% | 0.35–0.45 |

- **Transfer: passes.** On the pair it never saw, S5's counterbalanced memory is 0.193, against 0.118 for the original (1.64×). Both directions are equal.
- **Specificity: still a weakness, smaller than I2's.**
  - After training, S5 keeps only 35–45% of its response to the *unpaired* odour; the original keeps 66–69%.
  - S5's ratio of paired drop to unpaired drop (1.3) is close to the original's (1.4). So the extra memory is proportionally specific, but it rides on a large general dimming of the memory output.
  - The red team's proposed CS− retention guard (≥ 0.5) would fail S5, as it would fail I1 and I2.
- **Behaviour:** the readout (descending-neuron preference shift) stays about 0 for every brain, as before.
