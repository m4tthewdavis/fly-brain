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
