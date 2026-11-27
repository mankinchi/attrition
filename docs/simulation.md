# 🤖 Simulation

All commands run from the repo root. pnpm runs through Node's corepack, so prefix every command with `corepack`.

## Balance run

```
corepack pnpm sim --games 8000 --bots tuned,tuned --label "Round 7"
```

- Deals a random loadout each game: species split, sub-factions, Banners, battlefields, first player.
- Prints win rates per species and sub-faction (target 45–55%), first-player win rate, game length, lane wins and card stats.
- Saves the summary to `packages/sim/results/`. A `--label` marks the run as a balance round for the dashboard's history.

## Bots

| Bot | Plays by |
|---|---|
| `random` | Any legal move |
| `greedy` | The move with the best board score one step ahead |
| `cardAware` | Greedy, also scoring hand quality and active Presence/Stance effects |
| `tuned` | Greedy with weights learned by `tune` |
| `rusher`, `spreader`, `bluffer`, `hoarder` | Greedy with a style bias: one lane, all lanes, face-down cards, hand size |
| `lookahead` | Plays the top 4 greedy moves 2 turns ahead in 12 sampled worlds |
| `ismcts` | Monte Carlo tree search over sampled worlds, 1000 iterations a move |

Bots never see hidden cards: every decision re-deals what the player can't see.

## Ladder

```
corepack pnpm ladder --bots random,tuned,lookahead,ismcts --games 200
```

Round-robin between bots, both seats on the same deals. Prints the win-rate matrix and each species' win rate per pairing.

## Tuning

```
corepack pnpm tune --generations 30 --mutants 8 --games 400
```

Mutates the `tuned` weights and keeps a mutant only if it beats the current weights by 54%, confirmed at 52% on fresh games. Writes `packages/sim/src/tuned-weights.json`.

## Dashboard data

```
corepack pnpm export-dashboard
```

Writes the latest labelled round, the round history, bot ratings and card stats to `packages/sim/dashboard/`. The dashboard reads uploaded copies of those files.

## Timing (16 threads)

| Run | Time |
|---|---|
| 8000 `tuned` games | ~20 s |
| 200-game ladder of 8 greedy-style bots | ~11 s |
| 600 `ismcts` games | ~10 min |
