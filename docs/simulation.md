# 🤖 Simulation

All commands run from the repo root. pnpm runs through Node's corepack, so prefix every command with `corepack`.

## Balance run

```
corepack pnpm sim --games 8000 --bots tuned,tuned --label "Round 7"
```

- Deals a random loadout each game: species split, sub-factions, Banners, battlefields, first player.
- Prints win rates per species and sub-faction (target 45–55%), first-player win rate, game length, lane wins and card stats.
- Also prints the species matchup matrix, per-battlefield stats (first-player win rate, share of contested lanes each Banner species wins) and the best and worst 3-species decks. ⚠ marks a matchup outside 40–60%, a species winning over 60% of its contested lanes on a battlefield, or a first player winning over 58% of games on one.
- Saves the summary to `packages/sim/results/`. A `--label` marks the run as a balance round for the dashboard's history.

## Bots

| Bot | Plays by |
|---|---|
| `random` | Any legal move |
| `greedy` | The move with the best board score one step ahead, after its own follow-up choices (targets, cards to keep) |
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

Writes the latest labelled round, the round history, bot ratings, card stats, species matchups, battlefield stats and 3-species decks to `packages/sim/dashboard/`. The dashboard reads uploaded copies of those files.

## Timing (16 threads)

| Run | Time |
|---|---|
| 8000 `tuned` games | ~40 s |
| 1200 `ismcts` games | ~14 min |
