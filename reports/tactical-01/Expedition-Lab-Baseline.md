# Expedition Lab playtest baseline

All 160 recordings were replayed through the rules engine with setup, acting seats, legal actions, per-action state checks and final state verified. These are bot games. Rounds measure pace, not minutes at a physical table.

Each seed uses the same map for every matchup. Duels swap seats, and four-player games rotate the four strategies. Repeated games on one seed share map conditions. The dice winner always chooses last placement in these policies, so these results cannot compare first and last placement.

## Duels

120 of 120 games finished on 10 map seeds. Median finish was round 21 (range 9–31). The first player to reach 25 Standing won 96 of 120 completed races. Wins by actual turn order were 59 / 61.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| mineFarmer / tactical | 52 / 60 | 86.7% | 18 | 18.5 | 28.8 |
| forager / tactical | 25 / 60 | 41.7% | 24 | 25 | 21.2 |
| guildFarmer / tactical | 24 / 60 | 40% | 21.5 | 22.5 | 20 |
| opportunist / tactical | 19 / 60 | 31.7% | 23 | 23 | 25.3 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| mineFarmer / tactical | 0.393 | 36.3% | 18.3 | 25.9 | 5 | 0.5 |
| forager / tactical | 0.74 | 67.3% | 3.6 | 26.9 | 3.2 | 0.6 |
| guildFarmer / tactical | 0.403 | 38% | 5.5 | 22.2 | 4.6 | 0.4 |
| opportunist / tactical | 0.103 | 10.3% | 9.8 | 20.8 | 3 | 0.8 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| mineFarmer / tactical | 4.8 | 1.2 | 2.167 | 0 |
| forager / tactical | 13.25 | 0.117 | 0.05 | 0 |
| guildFarmer / tactical | 7.417 | 2.517 | 0.25 | 0.017 |
| opportunist / tactical | 2 | 1.633 | 0.6 | 0 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 1439 | 1439 | 0 | 0 |
| dark | 468 | 420 | 10 | 38 |
| black | 2 | 2 | 0 | 0 |

### Duel wins by opponent

Each row shows wins against each column.

| Winner | forager / tactical | guildFarmer / tactical | mineFarmer / tactical | opportunist / tactical |
| --- | --- | --- | --- | --- |
| forager / tactical | — | 10 | 3 | 12 |
| guildFarmer / tactical | 10 | — | 3 | 11 |
| mineFarmer / tactical | 17 | 17 | — | 18 |
| opportunist / tactical | 8 | 9 | 2 | — |

### Card decisions

Across all seats, 18 games included a player converting more than 20 treasure within a single turn. Of 127 Precious Caches converted, 46 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Trinket | 974 | 55 | 5.6% | 40 | 36 |
| Clear the Way | 763 | 205 | 26.9% | 1068 | 11 |
| Toss | 723 | 215 | 29.7% | 844 | 4 |
| Supply Cache | 378 | 203 | 53.7% | 1566 | 9 |
| Gold Panning | 340 | 181 | 53.2% | 1175 | 17 |
| Bolster | 271 | 192 | 70.8% | 1286 | 16 |
| Wild Might | 219 | 161 | 73.5% | 247 | 4 |
| Hike | 206 | 176 | 85.4% | 1255 | 4 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | duel-6-8 | mineFarmer / tactical | 9 | 50 / 4 | 194 |
| Slowest win | duel-5-3 | forager / tactical | 31 | 56 / 38 | 749 |
| Largest deficit overcome (28) | duel-7-5 | guildFarmer / tactical | 16 | 54 / 35 | 360 |
| Most Standing in a turn (52) | duel-10-5 | mineFarmer / tactical | 19 | 5 / 58 | 422 |
| Most cards played in a turn (15) | duel-6-6 | guildFarmer / tactical | 20 | 18 / 54 | 507 |
| Most treasure converted in a turn (30) | duel-1-7 | mineFarmer / tactical | 16 | 57 / 26 | 423 |

In duel-10-5, P2 went from 6 to 58 Standing in round 19. Treasure conversion contributed 30 points. Inspect actions 422–435 to see the sequence.

## Four players

40 of 40 games finished on 10 map seeds. Median finish was round 20 (range 11–31). The first player to reach 25 Standing won 19 of 40 completed races. Wins by actual turn order were 8 / 10 / 12 / 10.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| mineFarmer / tactical | 28 / 40 | 70% | 18 | 18.5 | 19.3 |
| forager / tactical | 6 / 40 | 15% | 26 | 26 | 18.4 |
| guildFarmer / tactical | 3 / 40 | 7.5% | 23 | 23 | 16.8 |
| opportunist / tactical | 3 / 40 | 7.5% | 20 | 20 | 23.3 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| mineFarmer / tactical | 0.335 | 30.5% | 17.9 | 20.8 | 4.2 | 1.1 |
| forager / tactical | 0.76 | 66.5% | 2.4 | 18.1 | 2.8 | 1.1 |
| guildFarmer / tactical | 0.395 | 36% | 2.9 | 13 | 3.5 | 0.9 |
| opportunist / tactical | 0.125 | 12% | 8.7 | 14.7 | 1.9 | 1.6 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| mineFarmer / tactical | 2.65 | 1.1 | 2.55 | 0 |
| forager / tactical | 9.975 | 0.175 | 0.05 | 0 |
| guildFarmer / tactical | 4.9 | 2.625 | 0.35 | 0 |
| opportunist / tactical | 1.475 | 1.75 | 0.725 | 0 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 680 | 680 | 0 | 0 |
| dark | 292 | 267 | 7 | 18 |
| black | 0 | 0 | 0 | 0 |

No player acquired a Ruins card. These matches provide no evidence about the strength of Ruins rewards once acquired.

### Card decisions

Across all seats, 16 games included a player converting more than 20 treasure within a single turn. Of 81 Precious Caches converted, 31 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Trinket | 385 | 28 | 7.3% | 27 | 19 |
| Toss | 360 | 106 | 29.4% | 450 | 1 |
| Clear the Way | 347 | 98 | 28.2% | 543 | 2 |
| Wild Might | 129 | 72 | 55.8% | 121 | 1 |
| Transmute | 119 | 30 | 25.2% | 128 | 2 |
| Bolster | 118 | 74 | 62.7% | 523 | 3 |
| Gold Panning | 116 | 75 | 64.7% | 528 | 4 |
| Supply Cache | 102 | 80 | 78.4% | 516 | 3 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | four-1-4 | mineFarmer / tactical | 11 | 13 / 4 / 4 / 51 | 470 |
| Slowest win | four-10-4 | forager / tactical | 31 | 39 / 57 / 22 / 13 | 1399 |
| Largest deficit overcome (41) | four-10-3 | mineFarmer / tactical | 19 | 56 / 44 / 17 / 6 | 845 |
| Most Standing in a turn (48) | four-9-4 | mineFarmer / tactical | 12 | 13 / 3 / 27 / 59 | 541 |
| Most cards played in a turn (12) | four-7-3 | forager / tactical | 24 | 19 / 51 / 38 / 12 | 1153 |
| Most treasure converted in a turn (30) | four-4-4 | mineFarmer / tactical | 22 | 14 / 18 / 7 / 54 | 957 |

In four-9-4, P4 went from 11 to 59 Standing in round 12. Treasure conversion contributed 18 points. Inspect actions 541–548 to see the sequence.

## Reading the data

A strategy can win because it reaches strong cards early, uses them well or faces weak opposition. Check a replay before interpreting a win rate as the effect of one card.

Run `npm run replay -- duel-1-1 --dir "reports/tactical-01"` from the project to read a game. Use `--action 42 --options` to inspect one decision. See SIMULATIONS.md for definitions and verification instructions.
