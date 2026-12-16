# Pong swarm brief (teams PA–PE)

The pre-registration is in docs/56-evolve-log.md, under "Pong branch". Work from branch `claude/pong-S5`, push to
`claude/pong-S5-<team>`, and change no code.

The search runs in chunks of 4 generations. Each call exits by itself in about 70–90 minutes:

    node scripts/evolve/pong_evolve.mjs --init public/data/evolve/r8_swarm/S5_brainsmell.json \
      --out public/data/evolve/pong/<team>.json <team flags> --gens 10 --balls 10 --workers 4 --chunk 4 --continue \
      >> public/data/evolve/pong/<team>.log 2>&1

1. When a call exits normally and the JSON does not yet have `"final": true`, start the next chunk with the same command.
   Push the JSON and log after every chunk.
2. If a command is stopped by a time limit instead of exiting by itself, do not restart it. Push what exists and report
   to the manager session.
3. When the JSON is final, run the held-out benchmark as 4 parallel processes, with seed ranges 1-3, 4-6, 7-8 and 9-10:

       node scripts/bench/pong.mjs --brain public/data/evolve/pong/<team>.json --mode fly --seeds A-B \
         --out public/data/evolve/pong/<team>_held_A-B.json > public/data/evolve/pong/<team>_held_A-B.log 2>&1

   Add `--trace public/data/evolve/pong/<team>_trace_s1.json` to the 1-3 process, then push everything.
4. Report the per-seed hits to the manager session. For comparison, S5 scored 9,7,3,4,5,3,3,3,5,5 and the original
   scored 11,3,9,5,5,5,9,5,6,7.
