# Expedition Lab

A dependency-free JavaScript prototype for a competitive exploration and deckbuilding game. Browser pass-and-play and Node simulations use the same rules engine.

## Setting

In a land new to your kingdom, ancient guardians watch the forests and established settlements, Guilds, and camps hold knowledge you have yet to discover. You are one of several explorers competing for the Crown’s favor. Set out from your encampment, uncover its secrets, and return with discoveries and treasure. The first explorer to reach 50 Standing earns the Crown’s favor and wins.

The land is inhabited; it is new to the explorers’ kingdom, not uninhabited. The central settlement is an expedition encampment, with a marketplace and a home hut for each explorer. Standing represents favor with the Crown.

## Run locally

Use Node 20.11 or newer. Extract the download and run this command from the folder containing package.json:

```sh
npm start
```

Open http://localhost:8080. Select a seed and player count, then choose New game. The default map has 19 flowers. Each flower is one central site plus its six surrounding hexes, enclosed by a black outline. Hover or keyboard-focus destinations to preview the cost. Click a gold vertex to travel or exit, or a tile's center marker to enter. Open Actions in the lower-right corner beside the sidebar to see grouped travel and conversion choices. Travel options name their direction and preview their destination on hover or keyboard focus. Click outside or press Escape to close the menu. End turn stays separate in that corner, including when the hand is expanded; resolve combat before ending a turn. Turn status sits in the upper-left board pocket. Game options (including save/load) and bot controls expand in the upper-right pocket. The market stays visible as small cards at the lower left; click Marketplace to inspect the offers, then click outside or press Escape to collapse. Its access message and disabled purchase buttons reflect the active troop’s location and treasure. Save/load uses versioned JSON.

## Shared resource display and Crown Commissions

Open **Crown & Resources** on desktop or **Crown** on a phone to inspect the four public rows and two current objectives. Every site of a type uses the same row. On your first harvest of a site, choose one of two face-up cards for your discard pile. The pioneer of each individual site reveals a third option if stock allows. Unchosen cards stay face up. Restore the row to two immediately while the reserve lasts. Press Escape to hide the choice temporarily. Select **Choose resource card** to reopen it.

Each of the seven [Crown Commissions](DESIGN.md#crown-commissions) awards 1–3 Standing directly to the first player to meet its requirement. Both can score in the same turn. Claimed and impossible commissions are replaced at turn end, including after defeat and before extra turns. The Commission discard pile reshuffles when needed. Setup reveals never score.

Local save version 20 applies current conversion values to all unplayed Marketplace cards. When loading an older save, remove Strike It Rich from circulation. Replace its offer from the reserve if possible. Refund an unused owned copy as 5 carried treasure up to the carry limit. If the card was in hand, draw a replacement if available. Keep previously awarded treasure and Standing. Local save version 21 preserves earlier board layouts and mixed Mine piles, replacing retired Campfire tiles with Grassland. Online rooms use ruleset 4. Finish older rooms before updating GitHub Pages and running `npm run rooms:deploy` from the same release.

Resource piles are finite, shuffled once at game setup, and shared by all sites of the same type. Common cards (green dot) have 3 copies, uncommon cards (blue dot) 2, and rare cards (red dot) 1. There are 20 Foraging cards, 20 Guild cards, 6 Mine cards and 4 Ruins cards. The temporary Mine supply overrides rarity. Take a Precious Cache automatically while supplies last. No pile refills, including after a card is destroyed or converted. Take the last card automatically. An empty pile gives no card. Board guide shows remaining stock.

| Pile | Common · 3 each | Uncommon · 2 each | Rare · 1 each |
| --- | --- | --- | --- |
| Foraging | Clear the Way, Toss | Hike, Supply Cache, Wild Might, Trinket, Gold Panning, Bolster, Momentum | — |
| Guild | Transmute, Arcane Passage | Healer, Recycle, Magical Imbuement, Serene Focus, Alchemy, Empower, Refresh | — |
| Mine | — | Precious Cache (6 copies for now) | — |
| Ruins | — | Ancient Blessing, Relic | — |

Clear the Way chooses +1 Energy or +1 Power/+1 Health. Gold Panning gives +1 treasure and draws one; Bolster gives +1 Power/+1 Health and draws one; Momentum gives +1 Energy and draws one. Transmute gives +2 treasure, draws one, then requires choosing a hand card to discard (including the newly drawn card). Alchemy gives +2 treasure and draws one. Empower gives +2 Power/+2 Health and draws one; Refresh gives +2 Energy and draws one. Serene Focus draws two. Ordinary Foraging cards convert for 1 Standing, Guild cards for 2, and Mine cards for 10; Trinket remains 7 and Relic 25. Starter cards retain the fixed 6 Wander / 2 Strike / 2 Barter starting deck.

Supply Cache opens a discard-choice pop-up after being played, then draws two after your selection; it no longer grants Health. Discarded cards are eligible for reshuffles immediately, while played reusable cards remain held out until turn end. Strike gives +1 Power/+1 Health; Wild Might gives +2 Power/+1 Health; Healer gives +5 Health; Magical Imbuement gives +2 Energy/+2 Power/+1 Health/+1 Speed; Ancient Blessing gives +6 Energy/+5 Power/+5 Health.

**Explored** means a resource tile (Foraging Site, Guild, Mine or Ruins) has been harvested by at least one player. **Explored by you** means your own troop has harvested it. Revealing a tile or standing on an adjacent vertex does not explore it. Each player may harvest each resource tile once; a depleted pile still records that player’s exploration but awards no card.

Arcane Passage teleports to any explored Guild, including one explored only by another player. Unexplored Guilds must first be reached without Passage. If the destination has not been explored by you, arrival harvests it for you and lets you choose from the Guild row if stock remains. It grants no additional pioneer bonus. Returning to a Guild explored by you grants no further card. Teleportation costs no Energy; exiting costs 1 Energy. Player-colored dots identify who has explored each resource tile.

Toss (common Foraging, conversion 1) destroys exactly one card from your hand or cards you played this turn, including Toss itself. It draws no cards and can be played alone to destroy itself. Choose the target after playing Toss; the pop-up labels cards as In hand or Played this turn. Effects already generated by a destroyed card remain for the turn. Older discard cards, draw-deck cards, opponents’ cards and already-destroyed cards cannot be targeted. Recycle (uncommon Guild, conversion 2) destroys another hand card, then draws two, and cannot be played alone. Destruction is permanent, yields no Standing, and never returns a card to resource stock. Toss remains reusable unless destroyed.

Health bonuses increase full effective Health for every encounter that turn with no base-Health cap: Healer gives a standard troop 7 effective Health, or 8 with Fighter. Damage does not persist between fights. Site/troop/guardian stats are unchanged. Destroy-on-use cards explicitly say so inside their rules box, including Trinket, Relic and market cards.

Mountains have a thin grey border on their exact hex edges, drawn in a dedicated layer over all tile and black flower borders. Shared mountain edges are drawn only once for consistent thickness; the wider black flower outlines remain visible around the grey line. Foraging Sites, Guilds, Mines and Ruins show a small player-colored dot for every player who has already harvested there. The Actions menu keeps unaffordable local options visible, greyed out with the missing Energy/treasure amount. Disabled choices are not legal engine actions.

Played reusable cards enter discard and can still be converted, but are held out of reshuffles until turn end. Draw cards can reshuffle other discarded cards normally. This prevents reusable draw cards from recycling themselves indefinitely in one turn. A pending resource choice pauses all other game actions and costs no additional Energy.

Version 9 and newer saves preserve finite stock, cards already awarded, pending choices, and played-card reshuffle protection. Legacy saves reconstruct finite stock from known owned/destroyed cards, keeping valid remaining pile order; older converted cards cannot be reconstructed. New games give the exact listed stock. Previously harvested resource tiles remain explored.

Both Training Camps and Recruitment Sites are free when unowned, and cost 3 carried treasure to take over. Bonuses stay independent and do not stack across sites of the same type.

| Guardian | Power | Health | Speed | Carried treasure | Energy on victory |
| --- | ---: | ---: | ---: | ---: | ---: |
| Forest | 1 | 3 | 2 | 2 | 1 |
| Dark Forest | 3 | 6 | 3 | 3 | 1 |
| Black Forest | 6 | 10 | 4 | 10 | 1 |

Higher Speed attacks first; equal Speed uses a coin flip. Troops have base Speed 2, with +1 from owning Scout. Wild Might and Magical Imbuement give +1 Speed this turn; Ancient Blessing gives +3 Speed this turn. Speed stacks and resets with other temporary bonuses at turn end. Health still resets for each encounter.

Treasure rewards respect the 20 carry limit. Energy is available immediately in the current turn, including for exiting. Entry plus exit costs 2 Energy, so each new cleared forest now costs a net 1 Energy before travel. Cleared forests stay cleared for everyone. Vertex path blocking is unchanged.

Card plays show a brief effect popup with actual gains. The Turn effects section in the sidebar displays available Energy, effective Power/Health/Speed, carried treasure, temporary card buffs, Energy gained from cards/guardians, owned Scout/Fighter bonuses, Banker permission and queued extra turns. Energy sources are cumulative gains this turn; the large Energy number shows what remains spendable. Combat also shows temporary Power/Health bonuses. Version 8 saves migrate older takeover costs and pending guardians to these rules.

## Playing cards at the table

Your hand is a bare overlapping fan at the bottom edge of the viewport, with small resting cards partly tucked below the screen. No panel, heading, pile counts, instructions, or generic play button surrounds the cards. Hover or keyboard-focus a card to lift and enlarge it. Click a card once to select and inspect it, then click it again to play. You can also drag a card out of the open hand onto the board; release it outside the play area or back over your hand to cancel. Select Arcane Passage or Seize Control first and choose its destination before playing or dragging.

Click outside the hand or press Escape to clear a selected card; the hand remains fanned. If a card is selected, the first outside board click only clears that selection, preventing accidental movement. Scroll the board in either direction to reach destinations near the fixed hand. Cards also support keyboard activation and arrow-key selection. Combat uses the same hand interaction; drag onto the encounter panel to prepare. Cards unavailable during combat stay visibly marked. The marketplace displays full card faces when expanded. Visual hand state is not part of the save format and does not affect bot simulations.

The fantasy skin uses mottled olive-gray stone frames and panels, subtly worn edges, muted parchment rules panels, and original landscape vignettes. `retro.css` contains the theme; `src/card-art.js` supplies lightweight inline SVG art. Repeating stone and parchment textures live in `assets/` and require no external downloads. Card type strips and reusable-card discard reminders are omitted; only single-use market cards show a destruction reminder.

The Current Expedition ledger shows available Energy, effective Power and Health (including site and card bonuses), carried treasure with its coin supply and numeric count, and separate hand/draw/discard counts. Ownership badges and active Banker permission appear when applicable.

## Physical treasure feedback

Carried treasure appears as wooden coin tokens in a twenty-slot supply, including a compact supply in combat. Each player has a separate stone Standing counter. Gaining treasure sends a brief stream of coins toward the supply; converting treasure moves coins toward Standing and counts the dial upward. Converting a card uses a parchment seal instead of coins, making clear that the card awards Standing directly. Purchases and defeat show treasure spent or lost. Receipts use actual amounts after the carry limit, with excess treasure explicitly left behind. Combat rewards animate when Continue returns to the board.

Feedback is brief, ignores pointer input, and never delays actions or changes rules/save data. Reduced-motion preferences omit flights and use immediate counters. Starting/loading a game clears transient effects. Bot action steps show feedback; full-turn fast-forward and headless simulations retain their immediate resolution.

## Resources and conversion

| Resource         | Purpose                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| Standing         | Abstract victory progress. Reach 50 to win. Secure and cannot be spent. |
| Carried treasure | Persistent currency that can be spent or lost on defeat.                |
| Energy           | Temporary action resource supplied by cards and the Scout bonus.     |

Card conversion values are based on source: starter cards 1 Standing, ordinary Foraging cards 1, Guild cards 2, ordinary Mine cards 10, unused Marketplace cards their purchase price. Trinket is 7 and Relic is 25. All card conversions still cost 1 Energy, including played cards; already-generated effects remain for the turn. Carried-treasure effects are unchanged. Existing saves use these current card values without changing Standing already earned.

Convert all carried treasure to Standing for free inside your base. Convert any one owned card from hand, discard pile, or draw deck for its conversion value in Standing, paying 1 Energy. The selected card is permanently removed, the remaining draw deck is shuffled, and all other hand/discard cards stay where they are. The hand is not refilled. Draw-deck choices display alphabetically so the shuffled order is not revealed.

Moving an edge, entering a tile, and exiting a tile each cost 1 Energy. Standard troops have no automatic Energy. Recruitment Sites provide Scout (+1 Energy per turn and +1 Speed); Training Camps provide Fighter (+1 Power/+1 Health). Owning both still gives only 1 automatic Energy. Cleared forests stay cleared, with normal Energy costs and no further fights. Defeat returns the troop to base, removes carried treasure, and ends the turn; Standing, deck and owned upgrades remain.

Nonconsumable cards can be played and then converted from discard in the same turn; generated bonuses remain for the turn. Unplayed cards converted from any zone provide no play effect. Purchases and site fees spend carried treasure; Standing is never part of the payment pool.

## Combat and ownership

Entering an uncleared forest opens a preparation dialog. Play cards, then click Fight or Flee. Flee returns to the exact vertex used to enter, costs no additional Energy, does not refund entry Energy, leaves the guardian uncleared, and keeps your turn, treasure and played-card bonuses. It is available only during preparation, before Fight is clicked. It cannot move you to a different vertex or bypass the forest. Illustrated troop and guardian cards show effective Power, Health and Speed, with a separate current-health number and bar. Buffs update the cards during preparation. Combat plays out strike by strike: the attacker lunges, the defender flashes, and damage reduces its health at impact. Continue returns to the board after reviewing the result; Skip animation jumps to the result. Reduced-motion preferences minimize movement and flashing. Bot turn fast-forward and headless simulations still resolve immediately. Arcane Passage and Seize Control cannot be played in that window. World actions, including conversion, remain locked until you fight or flee. Power and Health bonuses stack and last through the turn. Every fight uses full effective Health; persistent damage remains tabled.

A player may own one Training Camp and one recruitment site. Both site types are free to claim when unowned after entering; taking either from a rival costs 3 carried treasure. Recruitment Sites grant Scout (+1 Energy/+1 Speed). Training Camps grant Fighter. Losing either site removes only its corresponding bonus. Ownership survives defeat. Opportunist acquires unowned sites only when it owns none of that type, and otherwise seeks rival-owned replacements.

## Consumable Marketplace

One shared seven-card market deck has one copy of each unique card. Two offers are visible. Buy from a vertex bordering a Marketplace using carried treasure; buying costs no Energy and puts the card in discard. Vacant slots refill only at turn end, including before a Time Lord extra turn. Exhausted stock does not recycle.

| Card | Treasure to buy | Standing if converted unused | Effect |
| --- | ---: | ---: | --- |
| Unburden | 2 | 2 | Discard any number of hand cards for 2 Energy each |
| Journey | 3 | 3 | Gain 5 Energy |
| Home Sweet Home | 3 | 3 | Return to your hut and draw one card |
| Omnipotence | 4 | 4 | Draw three cards |
| Seize Control | 4 | 4 | Take ownership of a revealed Training Camp or Recruitment Site |
| Banker | 5 | 5 | Convert treasure and cards remotely this turn at normal costs |
| Time Lord | 7 | 7 | Take an extra turn after this turn ends |

Unburden opens a mandatory decision window: discard cards individually for +2 Energy each, then finish; zero cards is allowed. No other actions can occur until the choice is finished. It works during combat preparation. Home Sweet Home works on the world map, keeps carried treasure and bonuses, and does not automatically convert treasure; it cannot bypass combat.

Every market card is destroyed on play, like exile, and cannot then be converted. Converting an unused card costs 1 Energy and awards Standing equal to its price. Banker converts carried treasure for free; each remote card conversion still costs 1 Energy and shuffles the remaining draw deck. The card named Banker keeps its name.

## Courier's investment and conversion plan

Courier initially retains useful cards and spendable treasure, and seeks Scout recruitment, a first Camp, safe fights and useful market purchases. It can still convert treasure cards and excess copies during this phase.

It commits to aggressive conversion when its reusable engine is ready (at least 8 printed Energy and 5 printed recurring treasure income across its cards, plus a troop/Camp bonus), when its Standing reaches 60% of the target, when a rival reaches 80%, or when treasure or one owned card can finish the game. Default Standing thresholds are 30 and 40. Single-use cards do not satisfy engine thresholds.

During investment it holds carried treasure for spending, except to win or when carrying capacity is full. Later it converts treasure promptly and cashes out surplus exploration cards. Phase commitment persists through lost upgrades and save/load. The interface shows the active plan. These are provisional heuristics; DESIGN.md records exact retention limits. Legacy replacement Courier remains a separate comparison policy.

## Tests and simulations

```sh
npm test
npm run simulate -- 10
node scripts/compare-four-player.js 42
node scripts/compare-bots.js 5 all
node scripts/compare-legacy-couriers.js multiplayer 10
node scripts/compare-legacy-couriers.js duel 50
node scripts/compare-treasure-economy.js multiplayer 10
node scripts/compare-treasure-economy.js duel 50
```

The four-player script rotates Courier, Builder, Delver and Opportunist through four seats on one map seed; replacement Courier is excluded. The full five-policy comparison runs 100 two-player games. Simulations use the same legal-action API as human play and check market-card conservation. They are heuristic-bot diagnostics, not estimates of optimal human play or human game duration.

Reports in `reports/` are historical snapshots. The merged-currency results are in `reports/treasure-economy-comparison.md`. Courier phase changes are evaluated in `reports/courier-phase-comparison.md`. The new treasure-card effects and corrected site bonuses are evaluated with both older Couriers in `reports/legacy-couriers-treasure-comparison.md`; that schedule excludes the current phased Courier. Existing reports retain their original terminology and policy descriptions.

## Card catalog

Open **Game options → Card catalog** or **Crown & Resources → Card catalog**. The link opens a separate tab. Locally, run `npm start` and visit [the catalog](http://localhost:8080/catalog.html). On GitHub Pages the catalog lives beside the game at `catalog.html`.

Search names or effects, select Playable, Proposed or All, then narrow by source, rarity and use. The URL retains the filters and view for sharing. Reset clears filters within the selected tab. Copy counts represent initial stock. No game state or room credentials are read.

### Editing cards

1. Change a playable entry in `src/card-definitions.js`. Keep existing IDs and order for saves and seeded shuffles. Starter copies are per player. Common, uncommon and rare supplies default to 3, 2 and 1. Market value follows cost. The six Precious Caches override the usual rarity count.
2. Put unimplemented ideas in `src/card-proposals.js`. Proposed effects are text only. When implementing one, remove the draft, add a playable definition, and test its behavior. New mechanics may require changes to resolution, AI and text formatting. For a balance change, review version compatibility and legacy stock before deploying.
3. Run `npm run refresh-assets` to update both pages and regenerate the reference in DESIGN.md. Run `npm test` before publishing.

## Project structure and saves

- `src/card-definitions.js` supplies active cards and derives stock, decks and sources.
- `src/card-rules.js` generates card text and assigns artwork styles.
- `src/content.js` exposes these definitions alongside site stats, guardians and legacy supplies.
- `src/board.js`: map geometry and legal edges.
- `src/game.js`: state, rules, seeded randomness and save loading.
- `src/bots.js`: strategy priorities, routing and Courier phases.
- `src/app.js`: browser interface.
- `src/tile-art.js`: board palette and icons.
- `src/card-hand.js`: fanned card interaction and card faces.
- `src/card-art.js`: original fantasy card vignettes.
- `retro.css`: vintage card frames, parchment and interface theme.
- `DESIGN.md`: current rules, assumptions and tabled systems.
- `tests/`: rule and strategy checks.

`applyAction` returns a new state and rejects illegal actions. Board geometry is shared and immutable. Save format v6 supports the market and migrates older saves. Internal fields/action identifiers such as `bank`, `deposit` and `movement` are retained for compatibility; their game labels are Standing, conversion and Energy. The optional saved `courierPhase` defaults to investment and advances under the current thresholds when an older save loads. Start a new game for the exact current starter deck.

## GitHub

Copy the downloaded sources into your existing working repository to preserve its Git history. For a new repository, initialize it and commit first. Create an empty GitHub repository, then add its URL and push:

```sh
git init -b main
git add .
git commit -m "Initial prototype"
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

The site is buildless. Publish the repository root through GitHub Pages or another static host. Relative URLs support a repository subpath. No dependencies need installation to run or test. A .nojekyll file is included. Online multiplayer needs additional infrastructure.

## Current Courier comparison

The revised Courier was tested in 10 four-player games and 50 one-versus-one games, excluding replacement Courier. Multiplayer wins: Delver 5, Courier 3, Builder 2, Opportunist 0. Duel wins across 25 appearances each: Delver 17, Builder 15, Opportunist 11, Courier 6; one Opportunist–Courier game reached the round limit. No execution or market-card conservation errors occurred. Courier now purchases, recruits and fights, but can still remain in investment too long. The report and raw data are `reports/courier-phase-comparison.md` and `.json`.

```sh
node scripts/compare-current.js multiplayer 10
node scripts/compare-current.js duel 50
```

Trinket can be played and destroyed for 5 carried treasure, or converted normally for 7 Standing. Relic offers 20 carried treasure or 25 Standing. The carried payout costs no Energy, respects the 20 carry limit, and can be spent or lost on defeat. Destroyed copies cannot also be converted. Older saves retain remaining Energy for the unfinished turn; future turns use the corrected Scout/Fighter site bonuses. Reports before `legacy-couriers-treasure-comparison.md` predate these changes.


## Unified treasure economy

Barter, Alchemy, and Precious Cache now generate 1, 2, and 5 carried treasure respectively. There is no separate Coin pool. Treasure is persistent, spendable, limited to 20, vulnerable to defeat, and freely convertible to Standing at base or under Banker. Income cards remain reusable; converting the card itself still costs 1 Energy and removes it for its original Standing value. Converting treasure remains free, including treasure generated at base. The central-encampment conversion alternative is not implemented.

Save v6 migrates any unspent Coin in an older unfinished turn into the active player’s carried treasure, capped at capacity, and removes the old pool. Bots evaluate recurring treasure income separately from destroy-on-play treasure cards. Replacement upgrades compare recurring income amounts; Trinket and Relic cannot replace reusable income cards. Reports before `treasure-economy-comparison.md` use the earlier currency rules.


## Refreshing a GitHub Pages deployment

Before uploading changed source files, run `npm run refresh-assets`. This updates asset URLs from the contents of the current files, including nested JavaScript modules and textures, so browsers request matching versions. Upload the updated `index.html` along with the source, styles, and `assets/` folder. The generated import map preserves relative project URLs such as `/expedition_lab/`; no bundler is required. Run the command again after further edits.

If a page still shows an older layout immediately after deployment, use Ctrl+Shift+R (Windows) or Command+Shift+R (Mac). An incognito/private window can help check whether the ordinary browser has cached an older release. Existing game saves are unaffected.

Version 11 saves retain pending Unburden choices. Older saves add the two new market cards to remaining stock if absent, and add the extra common Arcane Passage copy once. Card IDs retain their effects through the Alchemy/Transmute name swap.

Version 12 saves preserve pending hand choices. Supply Cache, Toss and Recycle are played without a preselected target; a pop-up then shows eligible targets (the remaining hand, plus cards played this turn for Toss). Choose one card to resolve the discard/destruction, followed by any draw effect. All other actions stay locked until that choice is complete, including in combat.

Version 13 saves preserve temporary Speed. Legacy pending encounters adopt the new Speed and one-Energy rewards. The hand remains fanned; the optional turn summary opens under Turn effects in the sidebar. An orange badge counts available map/conversion options plus distinct playable hand cards; the Actions menu includes a hand opener. The active player’s base has a darker tile/hut .

Version 14 saves record the encounter entry vertex, including after preparation cards are played. Older pending encounters without a recorded entry can still be fought, but cannot offer a reliable Flee destination; future encounters record it normally.

Every acquired resource or purchased marketplace card appears in a confirmation pop-up with its full face, player and source, and an explicit Continue button. A resource choice triggers confirmation once you select a card. Drawing already-owned cards and exhausted piles do not announce acquisitions. Bot turn fast-forward groups its acquisitions into one confirmation. The Board Guide expands above other panels and scrolls internally. Carried treasure uses coin slots and its numeric count without a progress bar; player overviews show Standing and a /50-style target without extra lore subtitles or a progress track.

The destination preview sits directly above Actions. Opening the action menu grows the control stack upward and carries the preview above the expanded menu; closing it brings the preview back above the compact controls.

Version 15 introduces the 6 Wander / 2 Strike / 2 Barter starter and revised resource rarities (20 Foraging, 20 Guild, 6 Mine). Version 21 separates Mine and Ruins rewards in new games. Loaded games preserve their existing finite piles and owned decks. Revised card effects apply to existing cards, including pending Recycle choices. Transmute draws before its discard choice; Supply Cache discards before drawing and Recycle destroys before drawing. If Transmute has no available card to draw or discard, it still grants treasure and completes without an impossible choice.

### Resource-specialist bot experiment

Three selectable specialists target Foraging/Forests (`forager`), Guilds/Dark Forests (`guildFarmer`), or Mines/Dark Forests (`mineFarmer`). They aggressively convert or destroy treasure-producing cards without a draw effect, favor engine cards in pioneer choices, and avoid plain-income market purchases. Higher-tier specialists may gather lower-tier upgrades while preparing. Forests do not respawn and resource sites remain once per player.

Run `node scripts/farming-comparison.js 50` for 200 four-player games against the unchanged Opportunist: 50 seeded boards, each with four cyclic seat rotations. The script checkpoints raw results after each game and writes summary statistics on completion. See `reports/farming-comparison.md` for the recorded run, behavior details, and limitations. These are heuristic experiments rather than optimal-play solvers.

### Responsive table foundation

`responsive.css` owns layout and breakpoints. On phones, **Menu** opens player details, game and bot controls, planning, scouting and the board guide. **Online room** and **Market** are available from the top row. In portrait the hand sits above Actions and End turn. A short landscape screen puts the controls and hand beside the board. Waiting players can inspect their own hand without a disabled action bar.

Scroll or swipe the table in either direction, including beyond the edges. A mouse or pen can also drag the board. Use the 100–400% zoom slider or the minus and plus buttons. **Fit map** returns to the whole board. **Find troop** centers your own piece in a room and the active piece in shared-screen play. Touch a destination once to preview, again to move. Tap a card to inspect and again to play, or drag it onto the board.

The colored strip shows the active player's current Energy, Power, Health, Speed, Treasure and Standing. Tap **History** for a chronological breakdown within each turn, with the newest turn first. It records card plays separately from cards still in play, so consuming, destroying or converting a card preserves its earlier effect. The strip recaps the last player's cards until the new player acts. Local games and online rooms share this presentation. The room server must also be updated for complete online history.

### Shared flower discovery

New games begin with only the central encampment flower revealed. When any troop arrives at a vertex, every flower touching that vertex turns face up for all players immediately, even if the arrival spent the last Energy. Reveal the entire seven-hex flower, permanently and without an extra cost or reward. Revealing is separate from exploring: a resource tile becomes **explored** only when harvested. A merely revealed Guild is not an Arcane Passage destination. Seize Control targets revealed sites only.

Uncharted flowers conceal terrain colors, icons, mountain borders, site identities, tooltips, and movement-menu terrain names. New games shuffle wilderness flower placement while retaining site counts; the 37-flower map retains its existing outer Mine ring. Bots pursue visible opportunities or discovery boundaries and stop route planning at uncharted boundaries. Shared discovery survives saves and player changes. Version 16 records revealed flowers; earlier saves keep their fully charted boards. Existing focused mechanics tests explicitly use fully revealed fixtures; discovery tests use the real fog-enabled default. Historical simulation reports predate fog and the new map shuffle and are not current fog-enabled results.

New games on the site use the 19-flower board. The 37-flower generator remains available to the engine and existing large-map saves still load. All 18 wilderness flowers are shuffled and placed face-down without placement guarantees. Seven Foraging flowers each have two opposite Foraging Sites beside a Dark Forest center. Both Training Camps and both Recruitment Sites have one Foraging Site each, giving 18 in total. Guilds and Mines have the same ring of three Mountains, two Dark Forests and a Grassland approach. Six Black Forests surround the single Ruins tile. See [the flower inventory](DESIGN.md#standard-board-and-resource-access) for exact layouts.

### Opening access playtest

Run `node scripts/resource-access.js 50` to replay 50 four-player openings with fog and normal setup. The test bots chase fresh sites, play movement and simple draw cards, take Scouts along the way and skip combat and scoring. The report distinguishes cards gained from turns with at least one gain. This measures access under that policy, not win rate or optimal play.

## Online multiplayer (2–4 devices)

The same game now supports invite-code rooms via a separate Cloudflare Worker
and SQLite Durable Objects backend. See [MULTIPLAYER.md](MULTIPLAYER.md) for the
one-time free account setup, deployment commands, joining rooms, and local
testing. Local pass-and-play and bots still work without any online service.

Use **Online room** for saved seats, connection status, temporary Delver
substitution and host controls. **Step away** stops syncing and keeps your seat
on this browser. **End room** permanently deletes the match for everyone.
Update the Worker and the site together for this release.

### Opening placement

New games roll dice for placement priority, with tied rolls rerolled. The winner
chooses first or last hut selection. The first actual selector reveals any two
face-down wilderness flowers publicly, then chooses a free hut; the other
players place in order. The last hut selector plays first, then turns proceed clockwise around the occupied encampment huts. Starting hands
are drawn after setup. The highlighted flowers and huts are clickable; online
players can only make choices on their own setup turn.
