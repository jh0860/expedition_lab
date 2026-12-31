# Expedition Lab playtest baseline

All 160 recordings were replayed through the rules engine with setup, acting seats, legal actions, per-action state checks and final state verified. These are bot games. Rounds measure pace, not minutes at a physical table.

Each seed uses the same map for every matchup. Duels swap seats, and four-player games rotate the four strategies. Repeated games on one seed share map conditions. The dice winner always chooses last placement in these policies, so these results cannot compare first and last placement.

## Duels

120 of 120 games finished on 10 map seeds. Median finish was round 22 (range 10–33). The first player to reach 25 Standing won 96 of 120 completed races. Wins by actual turn order were 60 / 60.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| Mine farmer | 48 / 60 | 80% | 18.5 | 19 | 23.4 |
| Guild farmer | 27 / 60 | 45% | 24 | 25 | 21.9 |
| Opportunist | 24 / 60 | 40% | 23 | 23.5 | 27.2 |
| Forager | 21 / 60 | 35% | 28 | 29 | 28.2 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| Mine farmer | 0.393 | 36.3% | 16 | 26.5 | 4.3 | 0.5 |
| Guild farmer | 0.403 | 38% | 4.5 | 26.3 | 4.7 | 0.6 |
| Opportunist | 0.103 | 10.3% | 11.3 | 22.5 | 3.3 | 0.7 |
| Forager | 0.75 | 68.3% | 3.2 | 30.6 | 2.8 | 0.8 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| Mine farmer | 5.117 | 1.3 | 2.15 | 0 |
| Guild farmer | 7.35 | 2.717 | 0.233 | 0 |
| Opportunist | 2 | 1.717 | 0.733 | 0 |
| Forager | 13.7 | 0.217 | 0.117 | 0 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 1480 | 1480 | 0 | 0 |
| dark | 540 | 528 | 12 | 0 |
| black | 2 | 2 | 0 | 0 |

### Duel wins by opponent

Each row shows wins against each column.

| Winner | Forager | Guild farmer | Mine farmer | Opportunist |
| --- | --- | --- | --- | --- |
| Forager | — | 6 | 3 | 12 |
| Guild farmer | 14 | — | 3 | 10 |
| Mine farmer | 17 | 17 | — | 14 |
| Opportunist | 8 | 10 | 6 | — |

No player acquired a Ruins card. These matches provide no evidence about the strength of Ruins rewards once acquired.

### Card decisions

Across all seats, 19 games included a player converting more than 20 treasure within a single turn. Of 131 Precious Caches converted, 53 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Trinket | 1009 | 53 | 5.3% | 44 | 40 |
| Clear the Way | 791 | 223 | 28.2% | 1340 | 9 |
| Toss | 742 | 220 | 29.6% | 912 | 3 |
| Supply Cache | 386 | 207 | 53.6% | 1875 | 1 |
| Gold Panning | 332 | 183 | 55.1% | 1189 | 8 |
| Bolster | 272 | 196 | 72.1% | 1316 | 7 |
| Wild Might | 220 | 162 | 73.6% | 305 | 1 |
| Hike | 212 | 180 | 84.9% | 1399 | 0 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | duel-9-9 | Mine farmer | 10 | 52 / 11 | 199 |
| Slowest win | duel-1-3 | Opportunist | 33 | 35 / 54 | 793 |
| Largest deficit overcome (36) | duel-3-6 | Guild farmer | 19 | 53 / 43 | 496 |
| Most Standing in a turn (52) | duel-10-5 | Mine farmer | 19 | 5 / 58 | 422 |
| Most cards played in a turn (13) | duel-1-4 | Guild farmer | 18 | 32 / 53 | 502 |
| Most treasure converted in a turn (30) | duel-1-7 | Mine farmer | 16 | 52 / 26 | 420 |

In duel-10-5, P2 went from 6 to 58 Standing in round 19. Treasure conversion contributed 30 points. Inspect actions 422–435 to see the sequence.

## Four players

40 of 40 games finished on 10 map seeds. Median finish was round 21 (range 12–34). The first player to reach 25 Standing won 19 of 40 completed races. Wins by actual turn order were 12 / 9 / 9 / 10.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| Mine farmer | 24 / 40 | 60% | 18.5 | 19 | 26.7 |
| Opportunist | 8 / 40 | 20% | 22 | 22.5 | 24.5 |
| Forager | 4 / 40 | 10% | 28.5 | 28.5 | 19.6 |
| Guild farmer | 4 / 40 | 10% | 23.5 | 24 | 18.5 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| Mine farmer | 0.335 | 30.5% | 17.5 | 21.1 | 4.3 | 1.2 |
| Opportunist | 0.13 | 12.5% | 10.3 | 17.4 | 2.3 | 1.6 |
| Forager | 0.745 | 65.5% | 2.5 | 18.1 | 2.4 | 1.4 |
| Guild farmer | 0.395 | 36% | 3.6 | 15 | 3.4 | 1.1 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| Mine farmer | 2.625 | 1.125 | 2.55 | 0 |
| Opportunist | 1.525 | 2 | 0.7 | 0 |
| Forager | 10.25 | 0.25 | 0.175 | 0 |
| Guild farmer | 4.95 | 2.625 | 0.425 | 0 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 705 | 705 | 0 | 0 |
| dark | 258 | 249 | 9 | 0 |
| black | 1 | 0 | 1 | 0 |

No player acquired a Ruins card. These matches provide no evidence about the strength of Ruins rewards once acquired.

### Card decisions

Across all seats, 12 games included a player converting more than 20 treasure within a single turn. Of 92 Precious Caches converted, 37 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Trinket | 393 | 26 | 6.6% | 31 | 21 |
| Toss | 369 | 109 | 29.5% | 467 | 3 |
| Clear the Way | 351 | 101 | 28.8% | 654 | 2 |
| Wild Might | 134 | 76 | 56.7% | 131 | 0 |
| Transmute | 128 | 34 | 26.6% | 147 | 3 |
| Bolster | 118 | 74 | 62.7% | 495 | 1 |
| Gold Panning | 113 | 77 | 68.1% | 513 | 2 |
| Supply Cache | 102 | 80 | 78.4% | 586 | 3 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | four-1-4 | Mine farmer | 12 | 13 / 4 / 4 / 50 | 520 |
| Slowest win | four-4-3 | Guild farmer | 34 | 48 / 39 / 45 / 50 | 1573 |
| Largest deficit overcome (39) | four-10-3 | Mine farmer | 17 | 53 / 42 / 4 / 23 | 705 |
| Most Standing in a turn (50) | four-3-1 | Mine farmer | 16 | 3 / 4 / 52 / 36 | 643 |
| Most cards played in a turn (13) | four-10-3 | Forager | 18 | 53 / 42 / 4 / 23 | 760 |
| Most treasure converted in a turn (30) | four-3-1 | Mine farmer | 16 | 3 / 4 / 52 / 36 | 643 |

In four-3-1, P3 went from 2 to 52 Standing in round 16. Treasure conversion contributed 30 points. Inspect actions 643–654 to see the sequence.

## Reading the data

A strategy can win because it reaches strong cards early, uses them well or faces weak opposition. Check a replay before interpreting a win rate as the effect of one card.

Run `npm run replay -- duel-1-1 --dir "reports/baseline-01"` from the project to read a game. Use `--action 42 --options` to inspect one decision. See SIMULATIONS.md for definitions and verification instructions.
