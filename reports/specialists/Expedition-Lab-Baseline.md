# Expedition Lab playtest baseline

All 64 recordings were replayed through the rules engine with setup, acting seats, legal actions, per-action state checks and final state verified. These are bot games. Rounds measure pace, not minutes at a physical table.

Each seed uses the same map for every matchup. Duels swap seats, and four-player games rotate the four strategies. Repeated games on one seed share map conditions. The dice winner always chooses last placement in these policies, so these results cannot compare first and last placement.

## Duels

48 of 48 games finished on 4 map seeds. Median finish was round 21 (range 12–27). The first player to reach 25 Standing won 36 of 48 completed races. Wins by actual turn order were 29 / 19.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| armorer | 18 / 24 | 75% | 20 | 20 | 32.8 |
| ruinsHunter | 16 / 24 | 66.7% | 19.5 | 19.5 | 29.9 |
| guildCombo | 10 / 24 | 41.7% | 21 | 21 | 22.9 |
| pathfinder | 4 / 24 | 16.7% | 21 | 21 | 24.3 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| armorer | 0.533 | 52.5% | 12.3 | 30.5 | 3.3 | 1 |
| ruinsHunter | 0.658 | 60.8% | 14.3 | 24.7 | 5.2 | 1 |
| guildCombo | 0.508 | 50% | 8.8 | 21.7 | 3.7 | 1 |
| pathfinder | 0.717 | 66.7% | 5.7 | 19.3 | 3.6 | 0.4 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| armorer | 5.458 | 0.958 | 1.625 | 0.042 |
| ruinsHunter | 7.625 | 1.458 | 1.917 | 0.333 |
| guildCombo | 7.708 | 1.917 | 1.458 | 0 |
| pathfinder | 12.333 | 1.167 | 1.083 | 0.167 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 347 | 347 | 0 | 0 |
| dark | 62 | 62 | 0 | 0 |
| black | 3 | 3 | 0 | 0 |

### Duel wins by opponent

Each row shows wins against each column.

| Winner | pathfinder | guildCombo | armorer | ruinsHunter |
| --- | --- | --- | --- | --- |
| pathfinder | — | 2 | 0 | 2 |
| guildCombo | 6 | — | 3 | 1 |
| armorer | 8 | 5 | — | 5 |
| ruinsHunter | 6 | 7 | 3 | — |

### Card decisions

Across all seats, 6 games included a player converting more than 20 treasure within a single turn. Of 17 Precious Caches converted, 8 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Toss | 477 | 24 | 5% | 76 | 2 |
| Mountaineer | 248 | 118 | 47.6% | 462 | 1 |
| Clear the Way | 246 | 108 | 43.9% | 359 | 0 |
| Trinket | 151 | 80 | 53% | 0 | 78 |
| Camouflage | 143 | 57 | 39.9% | 192 | 4 |
| Momentum | 124 | 88 | 71% | 447 | 2 |
| Bolster | 112 | 74 | 66.1% | 311 | 5 |
| Hike | 99 | 65 | 65.7% | 330 | 1 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | duel-4-9 | armorer | 12 | 50 / 26 | 278 |
| Slowest win | duel-2-12 | armorer | 27 | 24 / 55 | 620 |
| Largest deficit overcome (29) | duel-4-8 | armorer | 13 | 50 / 34 | 272 |
| Most Standing in a turn (34) | duel-4-8 | armorer | 13 | 50 / 34 | 276 |
| Most cards played in a turn (12) | duel-1-4 | guildCombo | 15 | 51 / 43 | 310 |
| Most treasure converted in a turn (25) | duel-4-8 | armorer | 13 | 50 / 34 | 276 |

In duel-4-8, P1 went from 4 to 38 Standing in round 13. Treasure conversion contributed 25 points. Inspect actions 276–288 to see the sequence.

## Four players

16 of 16 games finished on 4 map seeds. Median finish was round 20 (range 18–28). The first player to reach 25 Standing won 9 of 16 completed races. Wins by actual turn order were 3 / 6 / 5 / 2.

| Strategy | Wins / games | Win rate | Median win round | Median personal turn to win | Mean Standing on loss |
| --- | --- | --- | --- | --- | --- |
| pathfinder | 5 / 16 | 31.3% | 20 | 20 | 20.1 |
| ruinsHunter | 5 / 16 | 31.3% | 19 | 19 | 17.7 |
| armorer | 4 / 16 | 25% | 20 | 20 | 28.9 |
| guildCombo | 2 / 16 | 12.5% | 23.5 | 23.5 | 16.9 |

### Access and scoring

Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.

| Strategy | Opening gains | Hit rate | Cards | Treasure | Commissions | Takeovers per game |
| --- | --- | --- | --- | --- | --- | --- |
| pathfinder | 0.7 | 62.5% | 9 | 17.6 | 3.7 | 1.3 |
| ruinsHunter | 0.537 | 47.5% | 7.8 | 16.6 | 3.6 | 1.8 |
| armorer | 0.4 | 37.5% | 7.6 | 22.2 | 4.6 | 2.5 |
| guildCombo | 0.487 | 48.7% | 2.5 | 16.5 | 2.2 | 2 |

### Mean resource cards gained per player

| Strategy | Foraging | Guild | Mine | Ruins |
| --- | --- | --- | --- | --- |
| pathfinder | 9.563 | 0.938 | 1.25 | 0.438 |
| ruinsHunter | 4.688 | 1.625 | 2.25 | 0.375 |
| armorer | 3.813 | 0.875 | 2.188 | 0.063 |
| guildCombo | 5.563 | 2.25 | 1.875 | 0.125 |

| Guardian | Encounters | Cleared | Defeats | Fled |
| --- | --- | --- | --- | --- |
| forest | 175 | 175 | 0 | 0 |
| dark | 67 | 67 | 0 | 0 |
| black | 5 | 5 | 0 | 0 |

### Card decisions

Across all seats, 3 games included a player converting more than 20 treasure within a single turn. Of 5 Precious Caches converted, 3 were played and converted on the same turn.

The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.

| Card | Offered | Chosen | Pick rate | Plays | Conversions |
| --- | --- | --- | --- | --- | --- |
| Toss | 273 | 5 | 1.8% | 79 | 0 |
| Clear the Way | 127 | 46 | 36.2% | 276 | 0 |
| Mountaineer | 72 | 47 | 65.3% | 227 | 0 |
| Gemstone | 54 | 1 | 1.9% | 4 | 1 |
| Gold Panning | 53 | 32 | 60.4% | 193 | 0 |
| Bolster | 51 | 32 | 62.7% | 183 | 0 |
| Camouflage | 46 | 32 | 69.6% | 126 | 0 |
| Rope Bridge | 42 | 16 | 38.1% | 2 | 1 |

### Replays to inspect

| Reason | Game | Strategy | Round | Final Standing in seat order | Action |
| --- | --- | --- | --- | --- | --- |
| Fastest win | four-1-4 | ruinsHunter | 18 | 50 / 27 / 16 / 38 | 799 |
| Slowest win | four-2-4 | pathfinder | 28 | 24 / 52 / 36 / 24 | 1209 |
| Largest deficit overcome (34) | four-2-4 | pathfinder | 23 | 24 / 52 / 36 / 24 | 963 |
| Most Standing in a turn (36) | four-2-3 | armorer | 20 | 53 / 41 / 36 / 14 | 821 |
| Most cards played in a turn (11) | four-4-4 | guildCombo | 19 | 52 / 26 / 21 / 27 | 784 |
| Most treasure converted in a turn (26) | four-2-4 | guildCombo | 22 | 24 / 52 / 36 / 24 | 907 |

In four-2-3, P1 went from 17 to 53 Standing in round 20. Treasure conversion contributed 11 points. Inspect actions 821–825 to see the sequence.

## Reading the data

A strategy can win because it reaches strong cards early, uses them well or faces weak opposition. Check a replay before interpreting a win rate as the effect of one card.

Run `npm run replay -- duel-1-1 --dir "reports/specialists"` from the project to read a game. Use `--action 42 --options` to inspect one decision. See SIMULATIONS.md for definitions and verification instructions.
