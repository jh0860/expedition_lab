# Expedition Lab playtest baseline

All 64 recordings were replayed through the rules engine with setup, acting seats, legal actions, per-action state checks and final state verified. These are bot games. Rounds measure pace, not minutes at a physical table.

Each seed uses the same map for every matchup. Duels swap seats, and four-player games rotate the four strategies. Repeated games on one seed share map conditions. The dice winner always chooses last placement in these policies, so these results cannot compare first and last placement.

## Duels

48 of 48 games finished on 4 map seeds. Median finish was round 21 (range 12–31). The first player to reach 25 Standing won 39 of 48 completed races. Wins by actual turn order were 23 / 25.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| armorer / adaptive | 19 / 24 | 79.2% | 19 | 19 | 26.6 |
| ruinsHunter / adaptive | 14 / 24 | 58.3% | 20.5 | 20.5 | 25.7 |
| guildCombo / adaptive | 10 / 24 | 41.7% | 22.5 | 22.5 | 23.6 |
| pathfinder / adaptive | 5 / 24 | 20.8% | 22 | 22 | 21.3 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| armorer / adaptive | 0.542 | 54.2% | 12.5 | 29 | 3.9 | 1.1 |
| ruinsHunter / adaptive | 0.642 | 60% | 13.1 | 23 | 4.9 | 1 |
| guildCombo / adaptive | 0.508 | 50.8% | 10 | 22.2 | 2.7 | 1.2 |
| pathfinder / adaptive | 0.725 | 68.3% | 4.5 | 20.2 | 2.8 | 0.4 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| armorer / adaptive | 5.333 | 1 | 1.625 | 0 |
| ruinsHunter / adaptive | 7.333 | 1.667 | 1.792 | 0.292 |
| guildCombo / adaptive | 7.833 | 1.958 | 1.458 | 0.042 |
| pathfinder / adaptive | 11.5 | 1.292 | 1.167 | 0.042 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 337 | 337 | 0 | 0 |
| dark | 59 | 59 | 0 | 0 |
| black | 1 | 1 | 0 | 0 |

### Duel wins by opponent

Each row shows wins against each column.

| Winner | pathfinder / adaptive | guildCombo / adaptive | armorer / adaptive | ruinsHunter / adaptive |
| --- | --- | --- | --- | --- |
| pathfinder / adaptive | — | 2 | 1 | 2 |
| guildCombo / adaptive | 6 | — | 2 | 2 |
| armorer / adaptive | 7 | 6 | — | 6 |
| ruinsHunter / adaptive | 6 | 6 | 2 | — |

### Card decisions

Across all seats, 6 games included a player converting more than 20 treasure within a single turn. Of 14 Precious Caches converted, 10 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Toss | 454 | 27 | 5.9% | 68 | 1 |
| Clear the Way | 238 | 98 | 41.2% | 350 | 2 |
| Mountaineer | 221 | 110 | 49.8% | 502 | 0 |
| Camouflage | 150 | 56 | 37.3% | 174 | 0 |
| Trinket | 149 | 77 | 51.7% | 0 | 75 |
| Momentum | 121 | 87 | 71.9% | 437 | 2 |
| Rope Bridge | 106 | 24 | 22.6% | 2 | 0 |
| Bolster | 104 | 70 | 67.3% | 303 | 4 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | duel-4-9 | armorer / adaptive | 12 | 50 / 26 | 278 |
| Slowest win | duel-3-6 | guildCombo / adaptive | 31 | 50 / 17 | 614 |
| Largest deficit overcome (29) | duel-4-8 | armorer / adaptive | 13 | 50 / 33 | 272 |
| Most Standing in a turn (34) | duel-1-9 | ruinsHunter / adaptive | 20 | 15 / 71 | 448 |
| Most cards played in a turn (11) | duel-1-11 | ruinsHunter / adaptive | 21 | 51 / 11 | 466 |
| Most treasure converted in a turn (25) | duel-1-8 | armorer / adaptive | 23 | 50 / 26 | 513 |

In duel-1-9, P2 went from 37 to 71 Standing in round 20. Treasure conversion contributed 9 points. Inspect actions 448–465 to see the sequence.

## Four players

16 of 16 games finished on 4 map seeds. Median finish was round 20 (range 15–29). The first player to reach 25 Standing won 9 of 16 completed races. Wins by actual turn order were 4 / 4 / 2 / 6.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| armorer / adaptive | 5 / 16 | 31.3% | 20 | 20 | 25 |
| pathfinder / adaptive | 4 / 16 | 25% | 25 | 25 | 21.5 |
| guildCombo / adaptive | 4 / 16 | 25% | 20 | 20 | 19.2 |
| ruinsHunter / adaptive | 3 / 16 | 18.8% | 16 | 16 | 24.2 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| armorer / adaptive | 0.362 | 35% | 5.9 | 22.5 | 4.6 | 2.3 |
| pathfinder / adaptive | 0.713 | 65% | 10.6 | 15.9 | 2.1 | 0.9 |
| guildCombo / adaptive | 0.475 | 46.3% | 6.9 | 17.9 | 3.2 | 1.6 |
| ruinsHunter / adaptive | 0.575 | 53.7% | 9.3 | 17.3 | 2.5 | 1.6 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| armorer / adaptive | 3.688 | 1.188 | 2.063 | 0.063 |
| pathfinder / adaptive | 9.125 | 1.188 | 1.438 | 0.25 |
| guildCombo / adaptive | 4.75 | 2.125 | 1.625 | 0.188 |
| ruinsHunter / adaptive | 5.438 | 1.688 | 2.063 | 0.563 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 162 | 162 | 0 | 0 |
| dark | 63 | 63 | 0 | 0 |
| black | 3 | 3 | 0 | 0 |

### Card decisions

Across all seats, 1 games included a player converting more than 20 treasure within a single turn. Of 5 Precious Caches converted, 2 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Toss | 269 | 8 | 3% | 80 | 0 |
| Clear the Way | 124 | 47 | 37.9% | 271 | 0 |
| Mountaineer | 72 | 44 | 61.1% | 225 | 0 |
| Gold Panning | 50 | 30 | 60% | 193 | 0 |
| Gemstone | 50 | 0 | 0% | 2 | 1 |
| Bolster | 48 | 32 | 66.7% | 195 | 3 |
| Camouflage | 47 | 29 | 61.7% | 134 | 0 |
| Alchemy | 41 | 8 | 19.5% | 24 | 1 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | four-1-1 | ruinsHunter / adaptive | 15 | 14 / 2 / 26 / 50 | 657 |
| Slowest win | four-4-1 | guildCombo / adaptive | 29 | 33 / 67 / 32 / 30 | 1234 |
| Largest deficit overcome (31) | four-4-1 | guildCombo / adaptive | 16 | 33 / 67 / 32 / 30 | 667 |
| Most Standing in a turn (39) | four-2-3 | ruinsHunter / adaptive | 13 | 25 / 50 / 22 / 20 | 497 |
| Most cards played in a turn (12) | four-3-4 | guildCombo / adaptive | 15 | 29 / 25 / 50 / 22 | 634 |
| Most treasure converted in a turn (21) | four-4-1 | ruinsHunter / adaptive | 27 | 33 / 67 / 32 / 30 | 1119 |

In four-2-3, P2 went from 2 to 41 Standing in round 13. Treasure conversion contributed 7 points. Inspect actions 497–504 to see the sequence.

## Reading the data

A strategy can win because it reaches strong cards early, uses them well or faces weak opposition. Check a replay before interpreting a win rate as the effect of one card.

Run `npm run replay -- duel-1-1 --dir "reports/adaptive"` from the project to read a game. Use `--action 42 --options` to inspect one decision. See SIMULATIONS.md for definitions and verification instructions.
