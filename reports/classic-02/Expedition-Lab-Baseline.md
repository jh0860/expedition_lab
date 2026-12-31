# Expedition Lab playtest baseline

All 32 recordings were replayed through the rules engine with setup, acting seats, legal actions, per-action state checks and final state verified. These are bot games. Rounds measure pace, not minutes at a physical table.

Each seed uses the same map for every matchup. Duels swap seats, and four-player games rotate the four strategies. Repeated games on one seed share map conditions. The dice winner always chooses last placement in these policies, so these results cannot compare first and last placement.

## Duels

24 of 24 games finished on 2 map seeds. Median finish was round 32.5 (range 13–40). The first player to reach 25 Standing won 16 of 24 completed races. Wins by actual turn order were 14 / 10.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| Opportunist | 8 / 12 | 66.7% | 34.5 | 34.5 | 39.3 |
| Guild farmer | 6 / 12 | 50% | 30.5 | 31.5 | 24 |
| Mine farmer | 6 / 12 | 50% | 32 | 33 | 18.5 |
| Forager | 4 / 12 | 33.3% | 33 | 33 | 23.9 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| Opportunist | 0.117 | 11.7% | 15.7 | 27.4 | 4.2 | 2.5 |
| Guild farmer | 0.333 | 28.3% | 4.7 | 26.8 | 5.7 | 0.9 |
| Mine farmer | 0.333 | 31.7% | 4.6 | 24.1 | 6.3 | 1.7 |
| Forager | 0.583 | 53.3% | 4.8 | 24 | 4.2 | 1.3 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| Opportunist | 4.417 | 1.917 | 1.833 | 0 |
| Guild farmer | 11.667 | 2.917 | 1.583 | 0.167 |
| Mine farmer | 11.5 | 2.417 | 2.583 | 0.083 |
| Forager | 15.5 | 0.917 | 0.5 | 0.25 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 351 | 351 | 0 | 0 |
| dark | 137 | 125 | 12 | 0 |
| black | 3 | 3 | 0 | 0 |

### Duel wins by opponent

Each row shows wins against each column.

| Winner | Forager | Guild farmer | Mine farmer | Opportunist |
| --- | --- | --- | --- | --- |
| Forager | — | 1 | 1 | 2 |
| Guild farmer | 3 | — | 2 | 1 |
| Mine farmer | 3 | 2 | — | 1 |
| Opportunist | 2 | 3 | 3 | — |

### Card decisions

Across all seats, 1 games included a player converting more than 20 treasure within a single turn. Of 1 Precious Caches converted, 0 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Trinket | 369 | 20 | 5.4% | 17 | 16 |
| Toss | 176 | 68 | 38.6% | 233 | 2 |
| Mountaineer | 133 | 56 | 42.1% | 565 | 5 |
| Clear the Way | 130 | 62 | 47.7% | 323 | 1 |
| Camouflage | 108 | 44 | 40.7% | 308 | 1 |
| Preservation | 69 | 4 | 5.8% | 4 | 0 |
| Bolster | 64 | 44 | 68.8% | 298 | 5 |
| Momentum | 62 | 48 | 77.4% | 557 | 2 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | duel-2-8 | Guild farmer | 13 | 3 / 50 | 330 |
| Slowest win | duel-2-7 | Mine farmer | 40 | 51 / 4 | 896 |
| Largest deficit overcome (22) | duel-2-4 | Forager | 23 | 43 / 50 | 623 |
| Most Standing in a turn (30) | duel-1-4 | Guild farmer | 24 | 50 / 27 | 653 |
| Most cards played in a turn (13) | duel-2-1 | Guild farmer | 30 | 17 / 50 | 844 |
| Most treasure converted in a turn (30) | duel-1-4 | Guild farmer | 24 | 50 / 27 | 653 |

In duel-1-4, P1 went from 7 to 37 Standing in round 24. Treasure conversion contributed 30 points. Inspect actions 653–687 to see the sequence.

## Four players

8 of 8 games finished on 2 map seeds. Median finish was round 27.5 (range 16–33). The first player to reach 25 Standing won 3 of 8 completed races. Wins by actual turn order were 1 / 1 / 2 / 4.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| Mine farmer | 4 / 8 | 50% | 27.5 | 27.5 | 14.8 |
| Guild farmer | 2 / 8 | 25% | 23 | 23.5 | 9.8 |
| Forager | 1 / 8 | 12.5% | 33 | 34 | 22.6 |
| Opportunist | 1 / 8 | 12.5% | 24 | 24 | 25.1 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| Mine farmer | 0.45 | 45% | 4 | 25.4 | 3.9 | 2.1 |
| Guild farmer | 0.45 | 40% | 3.8 | 14.8 | 1.4 | 1.3 |
| Forager | 0.675 | 60% | 2 | 22.4 | 2.4 | 2.6 |
| Opportunist | 0.15 | 15% | 7.5 | 17.9 | 2.9 | 2.1 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| Mine farmer | 5.375 | 2.375 | 2.25 | 0 |
| Guild farmer | 6.5 | 2.875 | 0.625 | 0.125 |
| Forager | 10.375 | 1 | 0.5 | 0.125 |
| Opportunist | 1.125 | 2 | 2 | 0.125 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 157 | 157 | 0 | 0 |
| dark | 42 | 42 | 0 | 0 |
| black | 3 | 3 | 0 | 0 |

### Card decisions

Across all seats, 0 games included a player converting more than 20 treasure within a single turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Toss | 84 | 23 | 27.4% | 122 | 0 |
| Trinket | 79 | 4 | 5.1% | 7 | 1 |
| Clear the Way | 61 | 23 | 37.7% | 186 | 0 |
| Camouflage | 44 | 16 | 36.4% | 115 | 0 |
| Arcane Momentum | 44 | 10 | 22.7% | 51 | 0 |
| Mountaineer | 31 | 22 | 71% | 251 | 1 |
| Gold Panning | 28 | 16 | 57.1% | 116 | 0 |
| Momentum | 26 | 16 | 61.5% | 198 | 0 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | four-2-1 | Guild farmer | 16 | 23 / 50 / 3 / 2 | 796 |
| Slowest win | four-2-4 | Forager | 33 | 32 / 56 / 3 / 39 | 1554 |
| Largest deficit overcome (28) | four-2-4 | Forager | 20 | 32 / 56 / 3 / 39 | 875 |
| Most Standing in a turn (28) | four-2-3 | Opportunist | 23 | 11 / 50 / 27 / 3 | 1057 |
| Most cards played in a turn (11) | four-1-3 | Mine farmer | 22 | 53 / 41 / 30 / 40 | 1065 |
| Most treasure converted in a turn (20) | four-1-2 | Forager | 24 | 5 / 52 / 22 / 26 | 1094 |

In four-2-3, P2 went from 18 to 46 Standing in round 23. Treasure conversion contributed 3 points. Inspect actions 1057–1066 to see the sequence.

## Reading the data

A strategy can win because it reaches strong cards early, uses them well or faces weak opposition. Check a replay before interpreting a win rate as the effect of one card.

Run `npm run replay -- duel-1-1 --dir "reports/classic-02"` from the project to read a game. Use `--action 42 --options` to inspect one decision. See SIMULATIONS.md for definitions and verification instructions.
