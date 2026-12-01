# Resource-specialist bot comparison

200 four-player games: 50 seeds, each played with all four cyclic starting-seat rotations. Default radius 2 (19 flowers), 50 Standing. Completed: 200/200. Limits: 150 rounds, 30,000 actions per game, 500 actions in a single turn.

Uses the latest 6 Wander / 2 Strike / 2 Barter starter, revised rarities, Transmute draw/discard, Recycle draw two, and Magical Imbuement Health 1. No game rules changed for this experiment.

## Policies

Forager prioritizes Foraging Sites and fresh ordinary Forests. Guild farmer prioritizes Guilds and fresh Dark Forests. Mine farmer prioritizes Mines and fresh Black Forests, using lower-tier resources to prepare when its target is not reachable. All three seek Scout/Fighter bonuses, keep engine cards, favor engine pioneer rewards, convert plain-income cards at base, and prioritize those cards as destruction targets. They avoid buying plain-income market cards. Barter, Trinket, Precious Cache, Relic, and Strike It Rich count as plain income; Gold Panning, Transmute, and Alchemy do not. If an income card is used before removal, its existing benefit is retained. Destruction effects may still trim weak starters when there is no plain-income target.

Specialists take fights their visible stats predict they can win for certain. Opportunist uses its existing policy, including 50% fights and contesting owned sites. All three specialists use the same 12-treasure return threshold and 12-card-Standing return threshold; they return sooner to finish or when full. Resources are harvested once per player per tile; forests clear globally and never respawn. Farming means pursuing fresh tiles.

## Results

| Bot | Wins | Win rate | Mean winning turn | Median | Winning turn range | Mean Standing on loss | Loss range |
| --- | ---: | ---: | ---: | ---: | --- | ---: | --- |
| Foraging + Forests | 130 | 65.0% | 27.2 | 27.0 | [19, 48] | 33.0 | [15, 49] |
| Guilds + Dark Forests | 27 | 13.5% | 30.7 | 31.0 | [20, 43] | 17.3 | [2, 47] |
| Mines + Black Forests | 23 | 11.5% | 29.4 | 29.0 | [21, 41] | 14.4 | [2, 48] |
| Opportunist | 20 | 10.0% | 32.8 | 30.0 | [22, 58] | 23.7 | [1, 47] |

Winning turn counts that winner’s own turns, including extra turns. Global rounds are retained separately in the raw records. Loss averages include completed games lost, and exclude wins and any capped games.

## Actual activity per game

| Bot | Forage harvests | Guild harvests | Mine harvests | Forest clears | Dark clears | Black clears | Plain-income cuts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Foraging + Forests | 5.3 | 0.3 | 0.0 | 26.4 | 0.4 | 0.0 | 2.4 |
| Guilds + Dark Forests | 4.8 | 2.3 | 0.0 | 4.8 | 5.4 | 0.0 | 2.5 |
| Mines + Black Forests | 5.7 | 2.3 | 0.0 | 5.4 | 3.0 | 0.1 | 2.6 |
| Opportunist | 2.1 | 2.2 | 0.0 | 5.1 | 3.1 | 0.0 | 0.7 |

## Outliers and access

Fastest: seed 22, rotation 3, Foraging + Forests wins on personal turn 19 (round 19).
Longest by rounds: seed 4, rotation 3, Opportunist wins in round 58 (personal turn 58). All 48 ordinary and 27 Dark Forests were cleared. Specialists finished at 36, 31, and 37 Standing; replay verification found Opportunist still owned Barter, Forager and Mine farmer had no remaining income cards, and Guild farmer retained Alchemy. This illustrates the risk of exhausting the available fights after removing recurring income.
Games with a losing player at 49 Standing: 1. Seed 10, rotation 1: Guild farmer won on turn 29 while Forager finished at 49.
Mine-specialist wins with a Mine harvest: 4. In seed 10, rotation 3, it first cleared a Black Forest on turn 16, first harvested a Mine on turn 17, cleared two Black Forests and harvested two Mines overall, then won on turn 23 with 58 Standing (31 from treasure, 27 from cards). Mine-specialist wins without harvesting a Mine: 19.

Foraging + Forests reached its target resource in 200/200 games; conditional mean first harvest personal turn 2.1.
Guilds + Dark Forests reached its target resource in 195/200 games; conditional mean first harvest personal turn 12.7.
Mines + Black Forests reached its target resource in 5/200 games; conditional mean first harvest personal turn 22.4.

## Interpretation and limits

The default map supplies 6 Foraging Sites, 3 Guilds, 3 Mines, 48 ordinary Forests, 27 Dark Forests, and 3 Black Forests. These are materially different opportunities. A passive Scout/Fighter troop can clear ordinary Forests without combat cards; higher tiers require stronger hands. Forest rewards are 2/3/10 treasure plus 1 Energy respectively.

Treat the mine specialist’s win rate alongside its actual Mine harvests: fallback victories do not establish a competitive Mine route. Failure to reach a Mine measures this heuristic’s setup/access limitations, not the optimal achievable Mine strategy. Bots use visible hand stats for route safety and do not search future draws or plan multi-turn card retention. The three specialists are new heuristics, not equally optimized agents. Opportunist was not retuned and has different risk tolerance.

Rotations reduce seat bias, but four rotations of a seed share a board and should not be treated as fully independent layouts. There is no untrimmed control, so this experiment cannot isolate whether cutting plain-income cards helps. No balance rules were changed after observing results.

Reproduce with `node scripts/farming-comparison.js 50`. Raw per-game scores, turns, harvests, clears, defeats, cut counts, score sources, and major event traces are in farming-comparison.json. Machine-readable aggregates are in farming-summary.json and farming-analysis.json.
