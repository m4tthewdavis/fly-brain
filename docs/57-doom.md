# 57 · The fly plays Doom

Does the evolved "super fly" brain ([doc 56](56-evolve.md)) play Doom any better than the fly evolution
made? Nothing here was trained or tuned for the game. The question is only whether a brain that is
better at the fly's own jobs carries any of that over to a game it was never built for.

## Setup (`scripts/doom/`)

- **Game.** [ViZDoom](https://github.com/Farama-Foundation/ViZDoom) 1.3 with the free Freedoom assets,
  in two of its standard scenarios:
  - *defend the center*: monsters close in from all sides; the player can turn and shoot; 26 rounds.
  - *health gathering*: an acid floor drains health; the player survives by walking onto medkits.
- **Eyes.** Each game frame (160 × 120) is projected onto the fly's 2 × 721 ommatidial columns. A
  column looks along its own direction through Doom's 90° field of view and averages about 3°. Columns
  outside the screen see the frame's mean brightness. The columns drive the trained optic-lobe model
  and through it the connectome, exactly as the loom test of the capability objective does.
- **Buttons.** The brain's own descending neurons, with the roles `src/sim/motor.js` gives them, are
  read every 60 ms:

  | button | neurons | rule |
  |---|---|---|
  | turn left / right | steering DNs (DNa02, DNa01, DNp09), left minus right | z > 1 / z < −1 against this brain's own resting imbalance |
  | attack | looming-escape DNs (giant fibre DNp01, takeoff DNp02/DNp04) | z > 1 against their own resting rate |
  | move forward | walking DNs minus 2 × MDN | above motor.js's 4 Hz walking threshold |

  Each brain is calibrated on its own resting activity: 1 s settling and 1 s baseline on the opening
  frame. So a brain that is simply more active does not press buttons more often for that reason alone.
- **Players.**
  - the original fly and the round-4 winner (`v4_brainsmell`), each also run **blind**: it sees only
    the opening frame all game, which tests whether vision drives its play;
  - a **random** player that presses each button with probability 0.5.
- **Pairing.** Seeds 1–10. Each seed fixes both the game and the brain's noise, so the two flies play
  the same games.

## Results

10 paired games per player and level. My way home was capped at 5, because every game there runs the full
60 s. Values are mean ± SEM. "W–L" counts the games the evolved fly won and lost against the original
on the same seed, ties left out, with a two-sided sign test.

| level | measure | original | evolved | original, blind | evolved, blind | random | evolved vs original, W–L | firing (or walking) original / evolved |
|---|---|---|---|---|---|---|---|---|
| defend the center | kills | 2.10 ± 0.62 | 1.30 ± 0.30 | 1.80 ± 0.33 | 1.10 ± 0.23 | 1.30 ± 0.26 | 2–3 (p 1.00) | 26% / 16% fire |
| health gathering | survival (s) | 13.5 ± 0.9 | 12.7 ± 0.5 | 13.0 ± 0.4 | 13.6 ± 0.8 | 13.1 ± 0.6 | 2–3 (p 1.00) | 24% / 40% walk |
| basic | monster killed | 5 / 10 | 5 / 10 | 5 / 10 | 4 / 10 | 4 / 10 | reward 5–5 | 12% / 14% fire |
| defend the line | kills | 7.2 ± 1.2 | 4.9 ± 0.8 | 10.0 ± 1.9 | 4.2 ± 1.0 | 12.4 ± 1.4 | 2–8 (p 0.11) | 22% / 11% fire |
| predict position | hits | 0 | 0 | 0 | 0 | 0 | — | 17% / 22% fire |
| my way home | exit found | 1 / 5 | 2 / 5 | 1 / 5 | 2 / 5 | 1 / 10 | 1–0 | 25% / 47% walk |

*Basic* counts a kill from the episode reward (more than −150). The kill ends the game, so the game's
kill counter, read from the last live frame, misses it.

**What it shows**
- **No fly plays Doom.** Neither beats the random player reliably, and blind flies score about the same
  as sighted ones.
- **The evolved fly is no better, and fires less.**
  - It never beats the original reliably. Defend the line comes closest to a difference, against it,
    at 2–8.
  - It presses the trigger about half as often wherever the trigger matters.
  - The cause is in the readout. Its looming-escape DNs rest at 137 Hz (sd 13) against the original's
    106 Hz (sd 9), so an approaching monster has to raise them further above their own baseline before
    the trigger counts.
  - It was selected for this restraint: `alarm` and `gfReal` penalise escape without a threat.
- **It walks more:** 40–47% of decisions against 24–25%. That is the one trait that pays, in the maze,
  where it finds the exit on 2 of 5 games against 1, sighted and blind alike.
- **The readout decides part of the answer.** A fixed trigger threshold for both brains would make the
  evolved fly, with its higher resting rate, fire far more. The relative rule was fixed before any game.

Clips (original left, evolved right, same game): `docs/doom/defend_the_center_seed2.gif`,
`docs/doom/health_gathering_seed6.gif`.
