# Expedition Lab playtest baseline

All 32 recordings were replayed through the rules engine with setup, acting seats, legal actions, per-action state checks and final state verified. These are bot games. Rounds measure pace, not minutes at a physical table.

Each seed uses the same map for every matchup. Duels swap seats, and four-player games rotate the four strategies. Repeated games on one seed share map conditions. The dice winner always chooses last placement in these policies, so these results cannot compare first and last placement.

## Duels

24 of 24 games finished on 2 map seeds. Median finish was round 27.5 (range 12–52). The first player to reach 25 Standing won 17 of 24 completed races. Wins by actual turn order were 12 / 12.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| guildFarmer / tactical | 9 / 12 | 75% | 28 | 28 | 10 |
| forager / tactical | 6 / 12 | 50% | 30 | 30 | 21.2 |
| mineFarmer / tactical | 6 / 12 | 50% | 26 | 26.5 | 15.7 |
| opportunist / tactical | 3 / 12 | 25% | 30 | 30 | 34.9 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| guildFarmer / tactical | 0.333 | 28.3% | 12.2 | 22.9 | 5.3 | 1.1 |
| forager / tactical | 0.583 | 53.3% | 5.9 | 26.1 | 3.9 | 1.5 |
| mineFarmer / tactical | 0.333 | 31.7% | 6.9 | 21.3 | 5.2 | 1.2 |
| opportunist / tactical | 0.117 | 11.7% | 10.7 | 24.2 | 3.9 | 2.5 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| guildFarmer / tactical | 12.25 | 2.833 | 0.833 | 0.083 |
| forager / tactical | 15 | 0.583 | 0.167 | 0.083 |
| mineFarmer / tactical | 8.167 | 2.167 | 2.333 | 0.083 |
| opportunist / tactical | 3.917 | 1.917 | 1.417 | 0 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 336 | 336 | 0 | 0 |
| dark | 116 | 77 | 4 | 35 |
| black | 3 | 3 | 0 | 0 |

### Duel wins by opponent

Each row shows wins against each column.

| Winner | forager / tactical | guildFarmer / tactical | mineFarmer / tactical | opportunist / tactical |
| --- | --- | --- | --- | --- |
| forager / tactical | — | 1 | 3 | 2 |
| guildFarmer / tactical | 3 | — | 3 | 3 |
| mineFarmer / tactical | 1 | 1 | — | 4 |
| opportunist / tactical | 2 | 1 | 0 | — |

### Card decisions

Across all seats, 0 games included a player converting more than 20 treasure within a single turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Trinket | 362 | 17 | 4.7% | 14 | 14 |
| Toss | 161 | 66 | 41% | 206 | 1 |
| Mountaineer | 121 | 52 | 43% | 458 | 4 |
| Clear the Way | 116 | 59 | 50.9% | 239 | 4 |
| Camouflage | 82 | 35 | 42.7% | 176 | 3 |
| Preservation | 63 | 4 | 6.3% | 5 | 2 |
| Momentum | 62 | 46 | 74.2% | 555 | 6 |
| Hike | 58 | 45 | 77.6% | 489 | 2 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | duel-2-8 | guildFarmer / tactical | 12 | 3 / 50 | 290 |
| Slowest win | duel-1-10 | forager / tactical | 52 | 46 / 50 | 1272 |
| Largest deficit overcome (34) | duel-2-12 | mineFarmer / tactical | 28 | 40 / 50 | 653 |
| Most Standing in a turn (33) | duel-1-2 | forager / tactical | 16 | 50 / 7 | 382 |
| Most cards played in a turn (15) | duel-1-9 | mineFarmer / tactical | 21 | 51 / 37 | 527 |
| Most treasure converted in a turn (20) | duel-1-1 | guildFarmer / tactical | 18 | 4 / 50 | 459 |

In duel-1-2, P1 went from 17 to 50 Standing in round 16. Treasure conversion contributed 20 points. Inspect actions 382–404 to see the sequence.

## Four players

8 of 8 games finished on 2 map seeds. Median finish was round 24.5 (range 12–33). The first player to reach 25 Standing won 7 of 8 completed races. Wins by actual turn order were 3 / 1 / 1 / 3.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| forager / tactical | 3 / 8 | 37.5% | 24 | 24 | 14 |
| mineFarmer / tactical | 3 / 8 | 37.5% | 25 | 25 | 12 |
| guildFarmer / tactical | 2 / 8 | 25% | 22.5 | 23 | 15.2 |
| opportunist / tactical | 0 / 8 | 0% | — | — | 18.1 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| forager / tactical | 0.675 | 60% | 3.3 | 21.3 | 3.5 | 2.1 |
| mineFarmer / tactical | 0.45 | 45% | 5.3 | 18.6 | 2.5 | 2.3 |
| guildFarmer / tactical | 0.45 | 40% | 4.4 | 16.8 | 3 | 1.9 |
| opportunist / tactical | 0.15 | 15% | 1.8 | 14 | 2.4 | 2.4 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| forager / tactical | 10.125 | 0.25 | 0.375 | 0.125 |
| mineFarmer / tactical | 5.375 | 2.375 | 2.375 | 0 |
| guildFarmer / tactical | 6.875 | 2.875 | 1 | 0.125 |
| opportunist / tactical | 0.75 | 2 | 1.625 | 0 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 137 | 137 | 0 | 0 |
| dark | 54 | 45 | 0 | 9 |
| black | 3 | 3 | 0 | 0 |

### Card decisions

Across all seats, 1 games included a player converting more than 20 treasure within a single turn. Of 1 Precious Caches converted, 1 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Toss | 86 | 23 | 26.7% | 102 | 0 |
| Trinket | 77 | 3 | 3.9% | 10 | 0 |
| Clear the Way | 56 | 22 | 39.3% | 115 | 0 |
| Camouflage | 44 | 16 | 36.4% | 139 | 0 |
| Arcane Momentum | 43 | 9 | 20.9% | 48 | 1 |
| Mountaineer | 31 | 23 | 74.2% | 200 | 1 |
| Gold Panning | 26 | 15 | 57.7% | 163 | 0 |
| Momentum | 26 | 16 | 61.5% | 181 | 0 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | four-2-1 | guildFarmer / tactical | 12 | 3 / 50 / 3 / 2 | 546 |
| Slowest win | four-2-2 | guildFarmer / tactical | 33 | 52 / 4 / 17 / 3 | 1586 |
| Largest deficit overcome (21) | four-2-4 | mineFarmer / tactical | 16 | 13 / 24 / 20 / 51 | 717 |
| Most Standing in a turn (32) | four-2-1 | guildFarmer / tactical | 12 | 3 / 50 / 3 / 2 | 532 |
| Most cards played in a turn (11) | four-1-1 | mineFarmer / tactical | 22 | 22 / 9 / 50 / 18 | 1074 |
| Most treasure converted in a turn (25) | four-2-2 | guildFarmer / tactical | 33 | 52 / 4 / 17 / 3 | 1578 |

In four-2-1, P2 went from 18 to 50 Standing in round 12. Treasure conversion contributed 18 points. Inspect actions 532–546 to see the sequence.

## Reading the data

A strategy can win because it reaches strong cards early, uses them well or faces weak opposition. Check a replay before interpreting a win rate as the effect of one card.

Run `npm run replay -- duel-1-1 --dir "reports/tactical-02"` from the project to read a game. Use `--action 42 --options` to inspect one decision. See SIMULATIONS.md for definitions and verification instructions.
