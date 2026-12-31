# Bot simulations and replays

## 1. Replay a recorded decision

To try v1.8, open **Bot controls**, select Pathfinder, Guild combo, Armorer or Ruins hunter and choose **Classic** for a fixed specialty or **Adaptive** to allow pivots. The short note previews the current decision. Use **Bot action** to step through it or **Bot turn** to advance the active player. Each seat retains its own settings.

The [baseline report](reports/classic-02/Expedition-Lab-Baseline.md) covers 32 complete games. From the project root, try the following examples with Node 20.11 or later. No server, room, network or new dependencies are needed.

```sh
npm run replay -- duel-1-4 --round 19
npm run replay -- duel-1-4 --action 433 --options
npm run replay -- four-2-1 --seat 3 --summary
npm run replay -- four-2-1 --export example.json
npm run replay -- example.json --round 16
npm run verify:baseline
```

The first command shows one round. The second lists legal alternatives at a single decision. Use a game ID alone to read the entire transcript. Seats and action numbers in the transcript start at 1. Filters affect printed output only. The complete replay is always verified. Export saves the entire recording to a fresh file. The text view contains private information and is for offline simulations only.

A recording includes the effective settings, limits, seed, seats, ruleset, recorder format, engine, card and bot source revisions, opening and final state checks and every accepted action. Setup includes dice priority, revealing two flowers, choosing huts and resolving clockwise order. Each action has an acting seat, sequence number and check of the resulting state including RNG. The full board, including bridges and moved flowers, is checked at the start and finish. Playback never asks a bot to choose. A changed decision policy can therefore be compared against archived choices. Incompatible engine or card revisions are rejected. Keep this release of the project alongside the recordings for playback after a redesign.

## 2. Run a comparison

```sh
npm run benchmark -- reports/trial-01 10 1 4
npm run verify:baseline -- reports/trial-01
npm run replay -- four-1-1 --dir reports/trial-01 --round 1
npm run simulate -- 5 forager,mineFarmer reports/custom-01
npm run replay -- game-1 --dir reports/custom-01
npm run simulate -- 5 forager,mineFarmer
```

Use a fresh folder for each comparison. The benchmark takes an output folder, seed count, first seed, worker count, style and roster. Defaults are reports/local, 10, 1, up to four workers, classic and standard. Each seed runs six pairings in both seat orders plus four rotations of Forager, Guild farmer, Mine farmer and Opportunist. One seed is a quick 16-game smoke test. The benchmark uses 150 rounds, 30,000 gameplay actions and 500 actions per turn as safety limits. The custom simulator accepts two to four seats and uses a 15,000-action limit. Without an output folder it only prints the lightweight JSON result. Use that mode for very large batches. Recorded batches keep a compressed file per game while running and assemble the complete set in memory for reporting.

A benchmark or recorded custom run replays every action before publishing statistics. Verification repeats the analysis and compares it with the saved statistics. Files in the output folder include the following.

| File | Contents |
| --- | --- |
| Expedition-Lab-Baseline.md | Readable strategy comparisons, pace, card decisions and replay IDs |
| players.csv | One row per seat per game for spreadsheet filtering |
| cards.csv | Per-card totals by player count and strategy plus combined rows marked all |
| summary.json | Strategy summaries, ranges across seeds, matchup matrix, outliers and stop counts |
| schedule.json | Reproducible game IDs, seeds, seats, limits and version information |
| replays.json.gz | All action records, compressed together |
| statistics.json.gz | Full per-game data including setup, turn boundaries, scores, per-seat cards, alternatives, commissions and first visits |

Open CSV files directly in a spreadsheet. The compressed files contain JSON arrays. The temporary games directory is redundant once the packed recordings verify. Machine-readable replay and statistics seats start at 0. CSV seat, placement, priority and play order start at 1. The historical comparison scripts remain available for earlier experiments.

### Reading the measurements

- A round follows the full clockwise order. Personal turns count extra turns separately. Defeat ends a turn. The winning turn counts even when it ends mid-action sequence. Unfinished games remain in the win-rate denominator and are excluded from loss scores.
- First gain and opening gains count resource rewards, including automatic gains. Opening turns are each player's first five turns. Opening hit rate counts turns with at least one reward. The opening hands, initial market and commissions are available to check whether a redesign changed the starting conditions.
- A card is offered once per actual resource decision with at least two distinct options. A row containing identical copies counts as automatic. Marketplace purchases are separate. The alternatives field counts which cards a player passed over when choosing another. Early, middle and late gains are personal turns 1–5, 6–15 and 16 onward.
- Draw counts include opening hands and hands drawn at cleanup, even if the player never gets another turn. Discarded means discarded for an effect. Unused means left in hand at cleanup. Per-copy tracking follows the original shuffle using a private RNG copy, checks all zones after each action and distinguishes converting an unplayed copy from converting the same copy just played.
- Treasure generated includes overflow. Remote Standing is a subset of treasure and card conversions made away from the hut. The collector checks both treasure conservation and the three sources of Standing for each player.
- Decisions count actions with multiple distinct legal alternatives after grouping identical cards in the same zone. A meaningful human decision may take several such steps. Travel-only turns include movement without gaining a card or treasure, scoring, discovering, destroying, fighting or claiming a bonus. Reused clearings count entries into forests cleared by other players. Nearby rival choices count decisions when a rival already occupies a vertex adjacent to a personally unexplored site of that resource type. These are proxies for interaction.
- A lead change requires a different sole leader. The first lead and ties are excluded. Peak deficit is measured after scoring actions. Turn and action counts cannot directly estimate elapsed time at the table.

### Experimental limits

Keep seeds and seats fixed when comparing rule changes. Compare outcomes by map since rotations share the same board. Extra randomness in setup can shift later draws even on a matched seed. Both included batches use last placement for the dice winner. Test the alternative separately before drawing conclusions about placement. All seats switch style together in the matched Tactical batch. A change in win rate measures the strategy against the changed field. To isolate one seat, keep the other policies fixed and repeat with seats swapped.

## 3. Inspect games in the browser

Start the site with `npm start`. Open [Simulation lab](http://localhost:8080/lab.html) from **Game options** or **Statistics & replays** from **Bot controls**. Use localhost or HTTPS so the browser can verify state checks. When publishing, keep both compressed files in each of `reports/classic-02`, `reports/tactical-02`, `reports/specialists` and `reports/adaptive` alongside the rest of the site. The lab uses no room connection. The v1.6 archive requires reports/ruleset-4, reports/baseline-01 and reports/tactical-01. It includes the frozen rules needed for the older replays. The original sets cover two seeds per style. The specialist sets cover four seeds per style. Use more seeds for balance conclusions.

1. Select Classic or Tactical for the original roster, or Specialists or Adaptive for the new roster. Choose a player count. Compare strategies, filter games by strategy or ID, or inspect the card table. **Compare bots** uses the matched built-in sets.
2. Open a game from the table or jump straight to a highlight. Step through actions, jump by turn or use automatic playback. Inspect the legal options and changes in Standing, treasure and turn resources. New tactical recordings include a short reason for each decision.
3. Switch from the full review to one player to see their hand and the revealed terrain. The viewer is read-only. It verifies the recorded actions against the engine and uses a checkpoint every 24 actions to speed up seeking.
4. Use **Open replay** for an exported recording such as `example.json` above or a single compressed game. Use **Open batch** and select both `statistics.json.gz` and `replays.json.gz` from one recorded run together. Imported files stay in the browser for that session.

## 4. Compare bot decisions

In a local game, choose the active player's strategy, then select a **Decision style**. During priority, **Dice winner prefers** selects first hut (two public reveals) or first turn (last placement). The online room fallback is unchanged.

| Style | CLI name | Decision priorities |
| --- | --- | --- |
| Classic | classic | Original strategy and default control |
| Tactical | tactical | Look for a winning conversion sequence, plan combat boosts and retreats, draw before committing to travel and check routes home or to reachable Ruins |
| Commission racer | commission | Add priority for reachable public commissions |
| Adaptive | adaptive | Change focus as Energy supply, gear, combo pieces, Ruins access and the public race change |
| Denial | denial | Race nearby rivals to resources and contest their site bonuses |

The original strategies keep their previous policies except when Adaptive is selected. Adaptive and all four new specialists use the new planner. It reevaluates after each action using public information and its own cards. The planner cannot inspect the random seed, concealed terrain, future draw order, hidden supply or rival hands. It checks a limited set of current-turn opportunities and falls back to the chosen strategy. It can still miss a win or choose a poor long-term route.

Append the style after the benchmark worker count. For custom matches use `strategy:style:priority` per seat. Omitted styles use `classic` and omitted priorities use `last`. Use a fresh folder for each run.

```sh
npm run verify:baseline -- reports/tactical-02
npm run benchmark -- reports/trial-tactical 10 1 4 tactical
npm run simulate -- 5 mineFarmer:classic,mineFarmer:tactical reports/paired
npm run simulate -- 2 forager:adaptive:first,guildFarmer:commission,mineFarmer:denial,opportunist:tactical reports/styles
```

### Specialist strategies

| Strategy | CLI name | What to watch in a replay |
| --- | --- | --- |
| Pathfinder | pathfinder | Routes to unexplored flowers, compares blocked Mountain edges, Rope Bridge and Camouflage with normal walks. |
| Guild combo | guildCombo | Favors Echo and draw effects. Sequences Foraging and Mine plays ahead of Arcane Momentum and tries to keep its enablers. |
| Armorer | armorer | Compares each slot against current equipment using initiative and guardian matchups. Looks for fights it can win with remaining Health. |
| Ruins hunter | ruinsHunter | Builds toward Black Forests, approaches Camouflage crossings, and can wait outside a sealed Ruin when its deck contains a promising card. |

All four specialists reassess the next legal action. Classic holds the specialty fixed. Tactical favors destinations reachable this turn. Commission racer and Denial emphasize commissions and contested sites respectively. Adaptive keeps a preference for the original specialty but can favor another plan. For example, a deck with less than 0.44 potential Energy per card can pivot toward Foraging. A visible equipment upgrade can pull a bot toward a Mine. When a rival's Standing plus treasure reaches seven below the goal, a bot with enough convertible value becomes more willing to head home.

The planner compares public offers, uses the additional pioneer card only after entry and treats fog boundaries as destinations. It evaluates combat buffs with current Health and considers the actual first-attack bonus of a Longbow. The closing check considers the hut, Banker, Home Sweet Home, Ancient Map, conversion after play, Echo and the Supply commission. It never simulates hidden draws. The planner uses bounded searches and heuristics. It can miss combinations and usually avoids voluntary fights without a projected guaranteed win. It does not learn between games.

### Reproduce the matched comparison

```sh
npm run benchmark -- reports/trial-fixed 4 1 4 classic specialists
npm run benchmark -- reports/trial-adaptive 4 1 4 adaptive specialists
npm run replay -- four-1-1 --dir reports/adaptive --round 4
npm run simulate -- 3 pathfinder,guildCombo:adaptive,armorer,ruinsHunter:adaptive
npm run compare:adaptive -- 12 5
```

The last benchmark argument accepts `standard`, `specialists` or four unique strategy IDs separated by commas. Both bundled sets use seeds 1–4 and identical seats. Open [fixed](reports/specialists/Expedition-Lab-Baseline.md) or [adaptive](reports/adaptive/Expedition-Lab-Baseline.md) for detailed reports. Each set has 48 duels and 16 four-player games. **Compare bots** compares the selected roster across styles. All seats switch together, so a difference in win rate measures relative performance in two fields. To isolate one change, use a mixed match and reverse seat order in a second run. The four maps provide examples for review and limited evidence for balance.

For a direct test, `compare:adaptive` pairs each specialist with its own Adaptive version, swapping seats on each seed. The arguments above use 12 new maps beginning at seed 5. That gives 24 duels per specialist. This lightweight command prints results without saving recordings. Use the regular benchmark for replays.

### v1.8 head-to-head check

Each row compares the same specialist with and without Adaptive. Each cell shows Adaptive wins out of 24 duels. The first set informed development. The second set uses separate seeds. All 192 duels finished. Run `npm run compare:adaptive -- 12 17` for the second set.

| Specialist | Seeds 5–16 | Seeds 17–28 |
| --- | ---: | ---: |
| Pathfinder | 6 | 9 |
| Guild combo | 8 | 13 |
| Armorer | 9 | 11 |
| Ruins hunter | 10 | 13 |
| **Total out of 96** | **33** | **46** |

Across these maps the fixed strategies won more often. Adaptive is an experimental play style. Reviewing the choices it makes can show when flexibility costs a bot the consistency of its original plan. In particular, check Pathfinder’s detours before concluding anything about the power of traversal cards.

Branching from a recorded decision remains future work.

## 5. Test each redesign with a specific question

| Proposal | Replay or statistic to inspect |
| --- | --- |
| Mountaineer | Count blocked edges actually crossed, earlier arrivals and turns stranded on the return. Compare with a plain +1 Energy card. |
| Rope Bridge | Compare use by the builder with use by opponents, including who first reaches the newly accessible site. |
| Echo | Identify the duplicated card, extra draws and Standing, turn length and games with repeated chains. Test with a bot that can deliberately sequence a combo. |
| Equipment | Measure turns held, fights whose outcome changed, and when the first Black Forest became beatable. |
| Ruins | Track first feasible approach, actual visits, failed attempts, turns to convert loot and the score of players who skipped the trip. |

Use human review for enjoyment, readability and whether a choice feels meaningful. Keep any future online analytics separate and opt-in.
