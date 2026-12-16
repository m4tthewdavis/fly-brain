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

## Daily round 3 lead G1 (2026-12-10)

G1 (`public/data/evolve/d3_G1_brainsmell.json`), the v7 lead, through the same vision tests (seeds 1–12)
and Pong (seeds 1–10, paired with the original):

| test | original | G1 |
|---|---|---|
| optomotor: turn with a rotating grating | +2.4 ± 0.4 Hz | **+4.4 Hz (12/12)** |
| loom: steer away | +3.8 Hz | **+5.1 Hz (11/12 ≥ 1.9)** |
| Pong hits (10 games) | 32.5 ± 3.9% | 25.0 ± 3.7% (still paddle 24.5%) |

- **Vision:** unlike A and E, G1 keeps both reflexes stronger than the original, which v7 asked for.
- **Swatter:** G1's giant fibre fires 10–16 ms earlier than the original's at l/v 10–40, all still after
  impact at l/v 10.
- **Pong:** no tracking (paired −1.5 ± 1.1 hits per game against the original), like every evolved brain.

## Daily round 4 brain H3 (2026-12-12)

H3 (`public/data/evolve/d4_H3_brainsmell.json`, round 4's best; not promoted, see doc 56), vision seeds 1–12,
Pong seeds 1–10:

| test | original | G1 | H3 |
|---|---|---|---|
| optomotor: turn with a rotating grating | +2.4 ± 0.4 Hz | +4.4 Hz | **+4.3 ± 0.6 Hz** |
| fixation: turn toward a dark bar | −1.8 ± 0.5 | −1.7 ± 0.6 | −4.0 ± 0.4 |
| loom: steer away | +3.8 Hz | +5.1 Hz | +4.0 ± 0.6 Hz |
| Pong hits (10 games) | 32.5 ± 3.9% | 25.0% | 26.5% (still paddle 24.5%) |

Like G1 it keeps the optomotor reflex stronger than the original; it turns away from a dark bar more than
any brain so far (a real fly turns toward it); it does not track the Pong ball.

## Daily round 7 searches A1, A2 (2026-12-14)

Two searches from H3 under v7, 30 × 32 each (`public/data/evolve/r7_A{1,2}_brainsmell.*`), rescored on 24
held-out seeds (`rescore_r7_A.*`):

| brain | C (v7) | odour | escape | feeding | energy | optomotor guard |
|---|---|---|---|---|---|---|
| original | 0.78 ± 0.07 | 1.00 | 1.00 | 1.00 | 1.00 | 0.86 |
| H3 | 1.46 ± 0.11 | 1.91 | 1.19 | 2.47 | 1.38 | 1.00 |
| A1 | 1.18 ± 0.16 | 2.37 | 0.96 | 2.58 | 1.29 | 0.68 |
| A2 | 1.07 ± 0.13 | 2.05 | 0.67 | 2.49 | 1.23 | 0.77 |

Neither beats H3 (paired t −1.31 and −2.01). Vision and Pong were not rerun for A1 or A2.

## Daily round 8: memory under v9, and a 13-agent swarm (2026-12-16)

v9 adds a fifth job, memory (counterbalanced γ4 MBON trace, two distinct odours). Held-out seeds 2000–2023
(`public/data/evolve/rescore_r8_v9.*`, `rescore_r8_v7.*`):

| brain | C (v9) | C (v7) | odour | escape | feeding | energy | memory |
|---|---|---|---|---|---|---|---|
| original | 0.78 ± 0.07 | 0.78 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| H3 | 0.10 ± 0.02 | 1.46 | 1.91 | 1.19 | 2.47 | 1.38 | 1.99 (one direction only) |
| I1 | 1.32 ± 0.09 | 1.33 | 1.71 | 1.16 | 2.31 | 1.21 | 1.52 |
| I2 | 1.16 ± 0.07 | 1.28 | 1.35 | 1.13 | 2.42 | 1.35 | 0.90 |
| **S5** | **1.47 ± 0.06** | 1.48 | 1.52 | 1.09 | 2.56 | 1.25 | 1.57 |

Fresh seeds 3000–3023 (v9): original 0.81, I1 1.16, **S5 1.51** (S5 − I1 t 3.93). S5 ties H3 under v7 (t 0.13).
Caveats: the feeding ratio is inflated by a metric bug (all brains), and the evolved brains depress the unpaired odour
too (CS− retention 0.39 for S5 vs 0.67 for the original). Vision and Pong were not rerun. Details: `docs/56-evolve-log.md`.

### S5 in Doom and Pong (pre-registered 2026-12-16, 14:20 UTC, before any game)

S5 plays the same games as the original: all six Doom levels (seeds 1–10; My way home 1–5) and Pong (seeds 1–10),
with the readout rules of doc 57 unchanged. Expectations: (1) S5 does not beat the original or the random player
reliably at any Doom level or at Pong (no game was selected on). (2) S5 fires less often than the original wherever
the trigger counts, as every evolved brain so far has (the alarm and gfReal guards favour a calm escape circuit).

**Results** (`public/data/doom/*_S5_fly.*`, `public/data/bench/pong_S5_*`; the original's games are the stored ones from
doc 57 and the Pong section, and replays of four of them matched exactly). W–L counts games S5 won and lost against the
original on the same seed; p is a two-sided sign test.

| game | original | S5 | random | S5 vs original W–L | fire (walk) original / S5 |
|---|---|---|---|---|---|
| Doom, defend the center (kills) | 2.10 ± 0.62 | 0.70 ± 0.26 | 1.30 | 0–5 (p 0.06) | 25% / 9% |
| Doom, health gathering (s survived) | 13.5 ± 0.9 | 13.1 ± 0.7 | 13.1 | 4–4 | walk 24% / 25% |
| Doom, basic (monster killed) | 5 / 10 | 3 / 10 | 4 / 10 | 0–2 | 12% / 22% |
| Doom, defend the line (kills) | 7.2 ± 1.2 | 7.7 ± 1.6 | 12.4 | 4–6 | 22% / 20% |
| Doom, predict position (hits) | 0 / 10 | 1 / 10 | 0 | 1–0 | 17% / 24% |
| Doom, my way home (exit found) | 1 / 5 | 1 / 5 (the same seed) | 1 / 10 | 0–0 | walk 31% / 28% |
| Pong (hits of 20) | 32.5 ± 3.9% | 23.5 ± 3.2% | 21.5% | 1–8 (p 0.04) | |

- Expectation 1, *met*: S5 beats neither the original nor the random player reliably anywhere. It is worse at Pong
  (at the still-paddle chance level, 24.5%) and probably at defend the center. Its defend-the-line mean rests on one
  21-kill game.
- Expectation 2, *partly wrong*: S5 fires far less in defend the center (9% vs 25%) and slightly less in defend the line,
  but *more* in basic and predict position, where a single monster sits ahead.
- Becoming a better fly on the five fly jobs, memory included, still does not carry over to games.

Clips (original left, S5 right, same game): `docs/doom/defend_the_center_S5_seed2.gif`,
`docs/doom/health_gathering_S5_seed6.gif`, `docs/bench/pong_S5_seed1.gif`.

## Daily round 9: objective v10, and the original leads again (2026-12-16)

v10 fixes the feeding metric (sugar read within its 400 ms window) and adds five guards from the red team: a physiology
guard (`fly`), slowing on sugar (`sugarStop`), loom takeoff (`takeoff`), sugar laced with bitter (`mix41`) and keeping the
unpaired odour after training (`csRetain`). Held-out seeds 2000–2023 (`public/data/evolve/rescore_r9_v10.*`):

| brain | C (v10) | feeding | memory | sugarStop | csRetain | takeoff |
|---|---|---|---|---|---|---|
| **original** | **0.62 ± 0.06** | 0.31 | 1.00 | 0.93 | 1.00 | 1.00 |
| H3 | 0.00 | 2.96 | 1.99 | 0.35 | 0 | 0.74 |
| I1 | 0.01 | 2.64 | 1.52 | 0.18 | 0.40 | 0.74 |
| S5 | 0.06 ± 0.01 | 2.83 | 1.57 | 0.23 | 0.52 | 0.65 |

Four v10 searches from S5 (`public/data/evolve/r9/V*`), held-out seeds 2000–2011; the original scores 0.62 on these:

| team | C (v10) | vs original | vs S5 |
|---|---|---|---|
| V1 smell + memory | 0.34 ± 0.08 | t −2.39 | t 4.14 |
| V2 taste + walking | 0.14 ± 0.04 | t −5.86 | t 1.21 |
| V3 vision + escape | 0.11 ± 0.02 | t −6.93 | t 0.56 |
| V4 all genes | 0.36 ± 0.08 | t −2.15 | t 3.90 |

No evolved brain beats the original under v10. The evolved feeding and memory gains are real, but every brain still
speeds up on sugar instead of slowing (sugarStop 0.40–0.50), except V2, which lost takeoff and CS− retention instead.
Details: `docs/56-evolve-log.md`.

## Fly swatter (2026-12-09)

Asked for by the user: how fast do the brains react to something approaching very fast, like a swatter?
An object of half-size l approaching at speed v looks the same to the eye whatever l and v are, as long as
l/v is the same (Fotowat et al. 2009). A swatter (about 5 cm half-width at about 5 m/s) has l/v ≈ 10 ms;
slower, predator-like approaches 20–80 ms.

**Brain level** (`scripts/bench/swatter.mjs`, 12 seeds × approaches from left and right; the dark disc
grows from 5° half-angle to impact, as atan((l/v)/time-to-impact)). First giant-fibre (DNp01) spike,
ms before impact (negative = after it), mean ± SEM, and how many of 24 approaches it came before impact:

| l/v | original | A | E | v4/v5 lead |
|---|---|---|---|---|
| 10 ms (swatter) | −84 ± 2 (0/24) | −79 ± 1 (0/24) | −82 ± 2 (0/24) | −83 ± 2 (0/24) |
| 20 ms | −69 ± 2 (0/24) | −61 ± 2 (0/24) | −61 ± 2 (0/24) | −62 ± 2 (0/24) |
| 40 ms | −34 ± 4 (0/24) | −23 ± 4 (3/24) | −19 ± 6 (3/24) | −28 ± 3 (0/24) |
| 80 ms | **+31 ± 6 (20/24)** | **+53 ± 5 (24/24)** | **+78 ± 16 (24/24)** | +52 ± 6 (24/24) |

Takeoff DNs (DNp02/DNp04, 6 spikes above their resting rate), ms before impact: at l/v 80 the original
600 ± 37, A 209 ± 10, E 175 ± 18; at l/v 40 the original 198 ± 19, A 31 ± 4, E 11 ± 7.
No brain fired the giant fibre in the grey period before an approach.

- **Against a swatter, every brain is too late.** The giant fibre fires about 80 ms after impact in all
  of them. That is the model's visual latency (optic lobe updated every 20 ms, then LC4/LPLC2 → GF),
  which the rewired central brain cannot shorten.
- **Against slower approaches, the evolved brains' giant fibre fires earlier and more reliably**: at
  l/v 80, 53–78 ms before impact on every approach, against 31 ms and 20 of 24 for the original. It
  fires at a smaller image (53–58° half-angle against 66°).
- **But their early warning is later.** The original's takeoff DNs start rising hundreds of ms earlier.
  The evolved brains made the takeoff DNs more selective (they fire less to optic flow, the objective's
  escape term), and here that costs early detection of slow approaches.

**Whole animal** (`scripts/bench/swatter_body.mjs`: body, legs, eyes and brain of
`scripts/loom_protocol.mjs`; the model's threat sphere, 0.35 cm radius, flies straight at the fly from
30° above at constant speed; 10 seeds per speed). Jumped before impact / got out of the way (thorax more
than the sphere's radius from the impact point):

| l/v | original | A | E |
|---|---|---|---|
| 10 ms (swatter) | 0/10 / 0/10 | 0/10 / 0/10 | 0/10 / 0/10 |
| 40 ms | 0/10 / 2/10 | 0/10 / 3/10 | 1/10 / 3/10 |
| 80 ms | 1/10 / 4/10 | 0/10 / 4/10 | 2/10 / 7/10 |

- Every fly is swatted by the swatter.
- Most flies that got away walked out of the way. The same seeds survive across brains, so it is the
  fly's walking at that moment, not its brain. Jumps mostly came 100–170 ms after impact.
- The whole-body model barely jumps at all: on its own standard looming test
  (`scripts/loom_protocol.mjs --conds=disk`, seeds 1–4) the original jumps 0 of 4 times, against a spec
  of 8 of 10. That is a limit of the body's escape motor program, not of these brains, and it makes
  the whole-animal differences (E 7/10 against 4/10, Fisher p ≈ 0.4) too small to mean anything.

**Reaction-time search (same day).** A search over the 12 escape-pathway gains with a reaction term
added to the objective ([log entry](56-evolve-log.md)) moved the giant fibre about 10 ms earlier at
every speed: −75 ± 1 ms at l/v 10 (0/24 before impact), −59 ± 2 at 20, −24 ± 3 at 40 (1/24), +40 ± 5 at 80
(24/24). It kept loom steering (3.6 Hz away, 12/12), but scored below the original on held-out C (0.78
against 0.94, t = −1.2). The target, firing before impact at l/v 40 on most approaches, was missed: the
model's optic lobe and loom detectors take about 115 ms to respond, and no central rewiring shortens that.

## Two brains in one arena (2026-12-09)

Video: [`docs/bench/two_flies_original_vs_A.mp4`](bench/two_flies_original_vs_A.mp4), 20 simulated seconds at real
speed. The 3D arena (`arena.html?env=predator&brains=original,r3_A_brainsmell&gpu=0`) with the original brain
(orange) and round 3's brain A (blue) side by side: sugar with a vinegar plume, a bitter patch, a block, and
a dark sphere swooping at one fly every 6 s (at the original at 6 s and 18 s, at A at 12 s). Recorded
with the `runUntil` hook, one frame every 50 ms of simulation; one run, one seed, so an illustration rather than a result.

| | original | A |
|---|---|---|
| distance walked | 32.0 cm | 18.6 cm |
| fed | no | yes, from 2.5 s on |
| energy at 20 s | 42% | 82% |
| takeoffs | 1 (at 10.3 s, not during a threat) | 0 |
| response to its threats | none visible | turned and walked off |

A found the food and settled; the original roamed the edge, walked backward more, and took one
spontaneous flight. Whether A is calmer by wiring or only less hungry needs runs that start both
equally fed, mirrored, over several seeds. Neither fly jumped away from a threat, in line with the
whole-body model's weak escape program (see the swatter section).

### Original and G1 (2026-12-10)

Video: [`docs/bench/two_flies_original_vs_G1.mp4`](bench/two_flies_original_vs_G1.mp4), same arena, threats and
recorder as above, with daily round 3's lead G1 (`brains=original,d3_G1_brainsmell`) as fly 1.

| | original | G1 |
|---|---|---|
| distance walked | 30.7 cm | 48.4 cm |
| fed | yes, from 6.1 s | yes, from 11.0 s (less) |
| energy at 20 s | 76% | 37% |
| takeoffs | 1 (10.2 s) | 3 (3.0, 7.6 and 15.5 s) |
| time in the air | 1.5 s | 4.6 s |

G1 is the restless one here: it turns often and takes off three times, none of them in step with the
threat aimed at it (12 s). The original fed this time, unlike in the run with A beside it: the other fly
in the arena is part of each fly's world, so the same seed does not give the same run. One run, one
seed; G1's 2.1× feeding ratio comes from 24 held-out runs of the capability tests, not from this clip.

## FlyTok on camera: original vs G1 (one filmed run)

`docs/bench/flytok_original_vs_G1.mp4`: 30 s, arena preset `flytok`, one run, not a statistic. The feed at (1.2, 0) smells of other flies and pays 300 ms sugar "likes" at random (p 0.15 every 100 ms); real food at (−1.2, 0) smells of vinegar. The feed goes dead at 20 s.

| | original | G1 |
|---|---|---|
| time at feed (first 20 s) | 1.9 s | 0 s |
| time at real food (first 20 s) | 0 s | 3.5 s |
| first arrival | feed at 11.2 s | real food at 8.6 s |
| time at dead feed (20–30 s) | 0.4 s | 0 s |
| food eaten | 0.012 | 0.109 |
| energy at end | 30% | 50% |
| takeoffs | 2 | 0 |

The 8-seed headless FlyTok benchmark (`scripts/bench/flytok.mjs`) is the test of the pre-registered expectations; this clip only illustrates it. Over 8 seeds no brain gets hooked: all three spend about 1–2.5 s of 30 at the real food and under 1 s at the feed, and none of the differences between brains is significant (results in `docs/56-evolve-log.md`, 2026-12-10). These runs use fixed weights, so they show attraction but not habit; the learning-on runs are below.

## FlyTok on camera with reward learning on (one filmed run)

`docs/bench/flytok_learn_original_vs_G1.mp4`: same preset and brains as above, with `?learn=1` (online three-factor rule in `src/mb/online.js`: sugar taste drives all 316 PAM dopamine cells, which depress recently co-active KC→MBON synapses in the 17 PAM compartments, 32,626 plastic edges). One run, not a statistic.

| | original | G1 |
|---|---|---|
| sugar tasted (reward time) | 0 s | 8.4 s |
| synapses weakened | 0 | 8,758 (mean depression 0.18) |
| first arrival | real food at 5.3 s (brief pass) | real food at 8.75 s |
| time at feed | 0.25 s | 2.3 s (first visit at 21.0 s, after the feed went dead) |
| time at real food | 0.4 s | 11.6 s |
| food eaten | 0 | 0.193 |
| energy at end | 6% | 51% |
| takeoffs | 4 | 2 |

The original never tasted sugar, so it never learned anything: its weights stayed fixed for the whole clip. G1 found the real food at 8.75 s and almost all its reward came from real food, not from feed "likes"; by 10 s it had weakened ~8,000 synapses and the change saturated near 8,700. It only visited the feed after it had gone dead.

This take is not a controlled comparison with the fixed-weight film. Fly 0 diverges from its fixed-weight path at 0.95 s and fly 1 at 4.1 s, both before any sugar, so the browser sim is not bit-reproducible between takes (worker timing). The paired headless 8-seed runs (`flytokL_*`) are the test of the learning expectations.

**8 seeds with learning on** (`scripts/bench/flytok.mjs --learn`, `public/data/bench/flytokL_*`), each paired
with its fixed-weight run on the same seed. Learning pulls flies toward the real food (original +2.4 s,
A +1.2 s, G1 +0.6 s of 30) and not the feed, but all three brains feed and eat a little less (energy at
the end −8 to −11 points). Nothing is significant on its own (|t| < 1.6), the sign of the eating drop is the
same in all three, and no brain spends more than 0.84 s at the dead feed. Full table and expectations in
`docs/56-evolve-log.md`, 2026-12-10.
