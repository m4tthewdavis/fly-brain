# 58 · Benchmarks outside the objective

How the evolved fly ([doc 56](56-evolve.md), round-4 `v4_brainsmell`) compares with the original on
tests it was never selected on. Doom is in [doc 57](57-doom.md); the research log has the
pre-registrations.

## Classic fly-vision tests (`scripts/doom/vision_bench.mjs`, 12 paired seeds)

Turning is steering-DN left − right, stimulus minus baseline. Each index is signed so that positive is
a real fly's direction.

| test | real fly | original | evolved | v6 fresh |
|---|---|---|---|---|
| optomotor: turn with a rotating grating | + | **+2.4 ± 0.4** (11/12) | **−2.3 ± 0.8** (3/12) | +0.8 ± 0.7 (8/12) |
| fixation: turn toward a dark bar | + | −1.8 ± 0.5 (1/12) | −2.7 ± 0.3 (0/12) | −2.6 ± 0.4 (0/12) |
| loom: steer away | + | +3.8 ± 0.5 (11/12) | +4.5 ± 0.4 (12/12) | +2.9 ± 0.6 (10/12) |
| loom: looming-escape DN rise | | +70 Hz | +81 Hz | +69 Hz |

The evolved fly reverses the optomotor reflex, which nothing in the objective measured. Objective v6
adds it as a guard.

## Stress (`scripts/bench/stress.mjs`, 8 paired seeds)

The same stress goes to both brains. The four-job C of each is scored against the **intact original**
on the same seed, so 1.0 means "as good as a healthy original fly".

| stress | original | evolved |
|---|---|---|
| none | 1.00 | **1.76 ± 0.06** |
| injury: 5% of central-brain neurons silenced | 0.61 ± 0.15 | **1.48 ± 0.19** |
| injury: 10% | 0.34 ± 0.12 | **0.91 ± 0.23** |
| injury: 20% | 0.19 ± 0.12 | 0.33 ± 0.15 |
| sloppy wiring: every synapse × exp(0.25·N(0,1)) | 0.39 ± 0.10 | **1.44 ± 0.09** |
| sloppy wiring: σ 0.5 | 0.11 ± 0.07 | 0.09 ± 0.07 |

Six-odour discrimination as the odour gets fainter (receptor drive; the objective uses 40 Hz):

| drive | original margin, accuracy | evolved margin, accuracy |
|---|---|---|
| 40 Hz | 0.21, 100% | **0.42**, 100% |
| 20 Hz | 0.13, 94% | **0.37, 100%** |
| 10 Hz | −0.02, **48%** | **0.13, 92%** |

- **The evolved fly is the more robust brain.** It still beats a *healthy* original with 5% of its
  central neurons silenced, and with synapse strengths jittered by ±25%. The original under the same
  stress keeps 61% and 39% of its own healthy score.
- Pre-registered expectation 2, that the evolved fly sits on guard limits and would degrade faster, was
  wrong.
- At σ 0.5 and 20% injury both collapse.
- **It smells far better at low concentration.** At a quarter of the objective's odour drive the
  original is at chance, and the evolved fly is right 92% of the time.

## Pong (`scripts/bench/pong.mjs`, 10 paired games of 20 balls)

The fly is the paddle, and the ball drifts and looms on its eyes. Steering uses the Doom rule.

| player | hits |
|---|---|
| original | 32.5 ± 3.9% |
| original, blind | 31.0 ± 3.5% |
| evolved | 27.5 ± 4.8% |
| evolved, blind | 25.0 ± 4.4% |
| v6 fresh | 23.5 ± 2.7% |
| still paddle (chance) | 24.5 ± 3.3% |
| random paddle | 21.5 ± 3.3% |

- Neither fly tracks the ball.
- The original sits a little above chance, and equally so blind, so the gain comes from how it drifts,
  not from seeing the ball.
- The evolved fly is at chance and not reliably different from the original (4–6 games).

Clip: `docs/bench/pong_seed1.gif`.

## Summary

| better for the evolved fly | no better, or worse |
|---|---|
| the four selected jobs (1.76–1.83×) | Doom firing levels (it fires less) |
| injury and sloppy wiring | Pong |
| faint odours | the optomotor reflex (reversed) |
| loom avoidance, slightly | bar fixation (both fail) |
| the Doom maze, slightly (it walks more) | |

## The v6 "fresh" brain (2026-12-08)

The best brain from the v6 re-evolution ([doc 56 log](56-evolve-log.md)), which ties the original under
v6, went through the same Pong and vision tests (columns and rows above, "v6 fresh").

- **Optomotor:** partly restored. It turns the right way on 8 of 12 seeds, but at +0.8 ± 0.7 Hz it
  averages a third of the original's +2.4. This matches its partial guard score (0.75).
- **Looming:** it steers away less strongly than either the original or the v4/v5 winner. Its
  looming-escape DN rise equals the original's.
- **Pong:** 23.5 ± 2.7% hits (47 of 200), the same as a still paddle (24.5%). It hit 9 of 20 on seed 1
  ([clip](bench/pong_v6fresh_seed1.gif)) and 3–5 on every other seed.
- **Verdict:** no better than the original on any of these tests.

## Round 3 brains A and E (2026-12-09)

The two round 3 winners that beat the original under v6 ([doc 56 log](56-evolve-log.md)), on the
same tests (`public/data/doom/vision_r3{A,E}_*.json`, `public/data/bench/pong_r3{A,E}_fly_*.json`).

| test | real fly | original | A | E |
|---|---|---|---|---|
| optomotor: turn with a rotating grating | + | +2.4 ± 0.4 (11/12) | **+6.2 ± 0.6 (12/12)** | **+5.8 ± 1.4 (12/12)** |
| fixation: turn toward a dark bar | + | −1.8 ± 0.5 (1/12) | **+0.8 ± 0.6 (9/12)** | −0.3 ± 0.8 (7/12) |
| loom: steer away | + | +3.8 ± 0.5 (11/12) | +0.2 ± 0.7 (7/12) | −1.2 ± 0.5 (2/12) |
| loom: looming-escape DN rise | | +70 Hz | +73 Hz | +66 Hz |
| Pong hits (10 games) | | 32.5 ± 3.9% | 21.5 ± 3.2% | 26.0 ± 3.6% |

- **Optomotor:** both turn the right way on every seed, at more than twice the original's strength.
- **Fixation:** A is the first brain in this project to turn toward a dark bar, as a real fly does
  (9 of 12 seeds). The original and every earlier winner turn away.
- **Looming:** both are worse than the original at steering away. A barely steers; E turns toward the
  looming object. Their escape neurons still fire as strongly, so the four-job objective, which scores
  the neurons and not the turn, cannot see it.
- **Pong:** neither tracks the ball. E is level with the original (−1.3 ± 1.4 hits per game, paired);
  A is a little worse (−2.2 ± 1.1), at the level of a random paddle. Clip of E: [`bench/pong_r3E_seed1.gif`](bench/pong_r3E_seed1.gif).
- **Verdict:** better than the original at the two course-control reflexes (optomotor, and for A
  fixation), worse at loom steering, no better at Pong.
