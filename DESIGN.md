# Working prototype decisions

## Physical-first design principle (standing priority)

Expedition Lab is designed as a real-life tabletop board game first. The
website is a faithful digital playtest and convenience layer, not a separate
ruleset. New mechanics must be practical, understandable and reproducible
with physical components and ordinary tabletop procedures. Digital features
may automate bookkeeping, simplify interaction, or embellish the visual
experience, but must not change gameplay, hidden information, probabilities,
setup, or strategic outcomes compared to the physical rules. In particular,
the standard board is assembled from the shuffled face-down wilderness flower
inventory, without forced site placement, special inner-ring distributions,
or rerolling maps for favorable conditions.

## Setting

In a land new to your kingdom, ancient guardians watch the forests and established settlements, Guilds, and camps hold knowledge you have yet to discover. You are one of several explorers competing for the Crown’s favor. Set out from your encampment, uncover its secrets, and return with discoveries and treasure. The first explorer to reach 50 Standing earns the Crown’s favor and wins.

The land is inhabited; it is new to the explorers’ kingdom, not uninhabited. The central settlement is an expedition encampment, with a marketplace and a home hut for each explorer. Standing represents favor with the Crown.

## Terminology

**Standing** represents favor with the Crown and is abstract victory progress. Reach 50 Standing to win. Standing is secure, survives defeat, and cannot be spent. **Treasure** is carried currency that can be spent or lost on defeat. **Convert treasure** transfers all carried treasure to Standing for free at base. **Convert a card** permanently removes one owned card from hand, discard, or draw deck and gains its conversion value in Standing for 1 Energy. Only the remaining draw deck is shuffled; other hand/discard cards stay in place. Banker permits both kinds of conversion remotely for the current turn, with their normal costs.

**Energy** replaces Movement as the turn resource used for travel and card conversion. Moving an edge, entering a tile, exiting a tile, or converting a card each costs 1 Energy. There is no default Energy grant; cards and the Scout bonus provide it. There is no separate Coin resource. The renamed terms do not change these action costs or the 50-point target.

## Implemented baseline

One troop per player. Five cards in hand. Standard troops begin each turn with zero Energy. Cards generate Energy, pooled for the turn. Moving along an edge, entering a tile, exiting a tile, and converting one card at base each cost 1 Energy. Unspent Energy expires at turn end. Mountains are impassable and edges between two mountain/hazard tiles are blocked. The central encampment has unrestricted occupancy. Other vertices hold one troop.

Each player may harvest each resource site once. The chosen card goes to their discard pile while stock lasts. Cards can be played from hand or permanently converted from hand, discard, or draw deck at home. Inventory travels with the troop. Standing is secure. Defeat returns the same troop home, removes carried treasure, preserves its upgrade and deck, and ends the turn with normal hand cleanup.

Cleared hazards stay cleared globally and no longer trigger combat. Every tile exit costs 1 Energy, including cleared forests; there are no free exits or once-per-turn trail benefits to track. Cleared terrain still blocks the same edges.

Training Camps grant the Fighter bonus (+1 Power and +1 Health) while owned. First claim is free after entering. Taking an owned Camp costs 3 carried treasure paid to the supply. Each player owns at most one. Ownership survives defeat. Camps never grant Energy.

Recruitment Sites grant the Scout bonus (+1 Energy per turn and +1 Speed). Training Camps grant the Fighter bonus (+1 Power and +1 Health). These bonuses are independent and can both be held: combined stats are 2 Power, 3 Health, and 1 automatic Energy.

## Provisional implementation choices

The standard board has 19 flowers (133 hexes). The 37-flower expansion is parked. The engine still supports older saves and uses the original generator’s offset basis of (-3,1) and (-2,3).

Players start with six Wander, two Strike and two Barter. Two Marketplace offers come from seven single-use cards. Both Training Camps and Recruitment Sites are free for their first owner and cost 3 carried treasure to take over. Ownership bonuses apply immediately. Guardian Speed is 2, 3 or 4 by tier. Higher Speed strikes first and ties use a coin flip. Power and Health bonuses last through the turn. The carry limit is 20 treasure.

## Shared resource display

During setup, shuffle the four finite resource piles separately. Deal two cards face up beside each pile. All sites of the same type share one row. These eight cards come from the printed stock. The Crown Commissions and the rows are public before hut selection.

On your first harvest of each individual site, take one card from the corresponding row into your discard pile. If you are the first explorer of that site, reveal a third card from the reserve before choosing, if one remains. Leave every unchosen card face up. Immediately fill empty spaces from the reserve until two cards are showing or the reserve runs out. Keep duplicate copies. If only one card remains, take it automatically. An empty row still records exploration. Never reshuffle a resource pile.

Until the equipment redesign, the Mine supply contains six identical Precious Caches. Take one directly and replenish its space while supplies last. The first visitor still pioneers the Mine for Royal Expedition. The Ruins have a separate row of two Relics and two Ancient Blessings in total. They count as a fourth resource type for Master Explorer.

## Crown Commissions

Shuffle the seven Commission cards. Reveal two alongside the resource rows. The first player to meet a face-up objective gains its Standing immediately, including during a turn that ends in defeat. Resolve a mandatory resource choice before awarding its Standing. A player can claim both commissions with one action. Claim each only once per appearance. Mark a claimed card until cleanup. Reaching 50 ends the game immediately.

| Commission | Requirement | Standing |
| --- | --- | ---: |
| Secure the Frontier | Defeat two guardians of any tier in one turn | 2 |
| Establish Relations | Explore a Guild | 2 |
| Royal Expedition | Pioneer a Mine | 3 |
| Supply the Encampment | Convert at least 10 carried treasure at your own hut in a single conversion | 2 |
| Pathfinder | Reveal at least two new flowers in one turn after setup | 2 |
| Military Presence | Gain ownership of a Training Camp, including a takeover or Seize Control | 1 |
| Master Explorer | Explore sites of two different resource types in one turn | 3 |

Personal first harvests count for exploration goals even when another player pioneered the site. Arcane Passage can qualify. Setup scouting, repeat visits, card conversions and remote treasure conversions do not advance these goals.

At turn end, including defeat or an extra turn, discard claimed commissions and any that no player can still complete. Refill to two, skipping impossible draws. Reshuffle the Commission discard pile as needed. Clear turn progress. No objective expires just for being difficult. Players can track the two objectives with the cards themselves and a marker on a partially completed goal.

## Next implementation work

Starting deck customization and Key Cards, equipment and non-treasure items, Bounties, dropped loot, richer troop rosters, and more capable bots remain to implement. There is no claim that these placeholder cards or bots establish balance. Full-board travel and deadlocks need broader playtesting.

## Tabled design systems

Multiple troops, roaming monsters, raiding and defenses, Cave/Chest/Artifact, Clock and day/night events, and the proposed rival-progress commission bonus.

## Combat preparation window

An uncleared hazard reveals its encounter before initiative is rolled. The player may play any number of cards other than Arcane Passage, Home Sweet Home and Seize Control from hand, then chooses Fight or Flee. Flee returns to the exact entry vertex without an additional Energy cost or entry refund; the guardian remains uncleared, treasure and played bonuses are retained, and the turn continues. Flee is available only before combat starts and never exits to a different vertex. The fight then resolves automatically. Travel, exit, conversions, purchases, and ending the turn are unavailable during preparation. Escape cannot dismiss the dialog. Power and Health remain active for the turn after victory. Arcane Passage is unavailable during combat preparation; it cannot bypass a pending encounter. There is no mid-attack response window in this implementation.

## Unified Energy update

Focus has been merged into Energy. Only the Scout bonus from an owned Recruitment Site grants +1 Energy per turn. First acquiring Scout during a turn grants that Energy immediately; switching sites cannot grant it again. Camps grant Fighter combat stats immediately, without Energy. Treasure conversion and market interactions cost no Energy. There is no discard-for-an-action fallback.

## Current card roster

The [card catalog](catalog.html) and these tables use the same definitions as the game. Starting counts are per player. Cost is the Marketplace price in carried treasure. Value is Standing gained for 1 Energy. Generate the tables with `npm run refresh-assets`.

<!-- playable-cards -->

| Source | Name | Copies | Cost | Value | Effect |
| --- | --- | ---: | ---: | ---: | --- |
| Starting deck | Wander | 6 | — | 1 | +1 Energy |
| Starting deck | Strike | 2 | — | 1 | +1 Power · +1 Health |
| Starting deck | Barter | 2 | — | 1 | Gain 1 carried treasure. |
| Foraging | Hike | 2 | — | 1 | +2 Energy |
| Foraging | Supply Cache | 2 | — | 1 | Discard a card from your hand. Draw 2 cards. Possible move to Guild |
| Foraging | Wild Might | 2 | — | 1 | +2 Power · +1 Health · +1 Speed · Possible move to Mine |
| Foraging | Trinket | 2 | — | 7 | Gain 5 carried treasure. Destroy this card after use. |
| Foraging | Clear the Way | 3 | — | 1 | Choose one: +1 Energy or +1 Power and +1 Health. |
| Foraging | Gold Panning | 2 | — | 1 | Gain 1 carried treasure. Draw 1 card. |
| Foraging | Bolster | 2 | — | 1 | +1 Power · +1 Health · Draw 1 card. |
| Foraging | Momentum | 2 | — | 1 | +1 Energy · Draw 1 card. |
| Foraging | Toss | 3 | — | 1 | Destroy a card from your hand or cards played this turn, including Toss. |
| Guild | Arcane Passage | 3 | — | 2 | Move to any explored Guild. |
| Guild | Healer | 2 | — | 2 | +5 Health · Placement under review |
| Guild | Magical Imbuement | 2 | — | 2 | +2 Energy · +2 Power · +1 Health · +1 Speed · Possible move to Mine |
| Guild | Transmute | 3 | — | 2 | Gain 2 carried treasure. Draw 1 card. Discard a card from your hand. |
| Guild | Serene Focus | 2 | — | 2 | Draw 2 cards. |
| Guild | Alchemy | 2 | — | 2 | Gain 2 carried treasure. Draw 1 card. |
| Guild | Empower | 2 | — | 2 | +2 Power · +2 Health · Draw 1 card. |
| Guild | Refresh | 2 | — | 2 | +2 Energy · Draw 1 card. |
| Guild | Recycle | 2 | — | 2 | Destroy another card from your hand. Draw 2 cards. Possible move to Foraging |
| Mine | Precious Cache | 6 | — | 10 | Gain 5 carried treasure. |
| Ruins | Relic | 2 | — | 25 | Gain 20 carried treasure. Destroy this card after use. |
| Ruins | Ancient Blessing | 2 | — | 10 | +6 Energy · +5 Power · +5 Health · +3 Speed |
| Marketplace | Time Lord | 1 | 7 | 7 | Take an extra turn after this turn ends. Destroy this card after use. |
| Marketplace | Journey | 1 | 3 | 3 | +5 Energy · Destroy this card after use. |
| Marketplace | Omnipotence | 1 | 4 | 4 | Draw 3 cards. Destroy this card after use. |
| Marketplace | Seize Control | 1 | 4 | 4 | Take ownership of any revealed Recruitment Site or Training Camp you do not own. Destroy this card after use. |
| Marketplace | Banker | 1 | 5 | 5 | Convert treasure and cards anywhere this turn. Pay normal conversion costs. Destroy this card after use. |
| Marketplace | Unburden | 1 | 2 | 2 | Discard any number of cards from your hand. +2 Energy for each card discarded. Destroy this card after use. |
| Marketplace | Home Sweet Home | 1 | 3 | 3 | Return to your home hut. Draw 1 card. Destroy this card after use. |

<!-- /playable-cards -->

The starting deck has 10 cards; draw five at turn cleanup. Resource piles are finite and shared: 20 Foraging, 20 Guild, 6 Mine and 4 Ruins cards, with no refill. Common (green) means three copies, uncommon (blue) means two, and rare (red) means one. The temporary Mine supply overrides rarity. Each resource tile can be harvested once per player. Choose one of two face-up cards, or one of three when pioneering if stock permits. Played reusable cards enter discard but are excluded from reshuffling until turn end. Unplayed cards are discarded at cleanup.

Transmute draws before choosing a discard, allowing the newly drawn card as a target. Supply Cache discards first; Recycle destroys another hand card first. Recycle cannot be played alone. If Transmute has no card to draw or discard, it completes the possible effects without opening an empty choice. Card bonuses last for the turn; combat Health resets for each encounter. Treasure persists between turns up to carrying capacity 20, is lost on defeat, and can be spent or freely converted to Standing at base. Card conversion costs 1 Energy per card, from any owned zone, and shuffles the draw deck. Generated bonuses remain if a played card is converted or destroyed. Trinket, Relic, and market cards are destroyed on use. New games use the revised starter and copy counts; older saves retain their finite piles and decks while using updated card effects.

Explored is a rules term for a resource tile (Foraging Site, Guild, Mine or Ruins) harvested by any player. Guilds explored by you are those harvested by your own troop. Visibility alone does not count. Harvesting an exhausted pile records exploration without awarding a card. Arcane Passage selects any explored Guild tile center from anywhere outside combat, with no Energy cost. A Guild explored only by another player is a valid destination; arriving harvests it for you, offering a choice from the Guild row if stock remains. The pioneer bonus has already been claimed. Returning to a Guild explored by you grants no additional card. Teleporting to the current explored Guild is permitted. Leaving still costs 1 Energy. Passage is unavailable during combat preparation.

The victory target is 50 Standing. A Relic converts for 25 Standing, half the target. Existing saves keep the victory target recorded when they were created; start a new game to use 50.

## Saves

Local save version 20 applies current conversion values to all unplayed Marketplace cards. When loading an older save, remove Strike It Rich from circulation. Replace its offer from the reserve if possible. Refund an unused owned copy as 5 carried treasure up to the carry limit. If the card was in hand, draw a replacement if available. Keep previously awarded treasure and Standing.

Save format v6 records the finite market, destroyed cards, queued extra turns, and remote conversion permission, alongside the existing roster and turn pools. Loading v1–v5 saves adds a fresh market when absent and initializes the new fields; existing market states are preserved. Loading v1 first merges remaining Energy and Focus for the unfinished turn and removes future baseline allowances. Loading v1/v2 maps legacy cards as follows: Stride → Hike; Prepare → Wander; Woodland Lore → Hike; Arcane passage → the new Arcane Passage; Deep silver → Precious Cache; Strike retains its identity with its new values. Existing deck sizes are preserved rather than replaced with the new starter. New turns reset all temporary bonuses. Start a new game for the exact new starter deck. Ownership now determines independent Scout/Fighter bonuses. Older saves retain remaining Energy for the unfinished turn, but future turns use Scout-only automatic Energy; obsolete Camp Energy flags are removed.

## Combat stats and benefit duration

Standard has 1 Power and 2 Health. Recruitment Sites grant Scout (+1 Energy per turn); Training Camps grant Fighter (+1 Power and +1 Health). Owning both gives 2 Power, 3 Health, and 1 automatic Energy. Each bonus survives defeat and lasts while its corresponding site remains owned. Losing one site removes only that bonus.

Power is damage per attack. Health determines how many enemy attacks the troop can survive. Played Power and Health add to the profile, stack, and last until turn end. They are not spent by fighting. There is no persistent damage tracker: each encounter uses full profile Health plus the current turn's Health bonus. Even a card named Healer therefore grants a temporary combat Health bonus, rather than healing a tracked wound. Played cards enter discard immediately, and can supply their effect again only after being drawn and played again. converting a card instead permanently removes it and gives no play effect.

Current combat buffs include Strike (+1 Power/+1 Health), Wild Might (+2 Power/+1 Health/+1 Speed), Magical Imbuement (+2 Energy/+2 Power/+1 Health/+1 Speed), Healer (+5 Health), Bolster (+1 Power/+1 Health and draw one), Empower (+2 Power/+2 Health and draw one), and Ancient Blessing (+6 Energy/+5 Power/+5 Health/+3 Speed). There are no permanent stat buffs from cards or equipment.

Entering any uncleared forest opens combat preparation. Forest guardians have 1 Power, 3 Health and 2 Speed and yield 2 treasure. Dark Forest guardians have 3 Power, 6 Health and 3 Speed and yield 3 treasure. Black Forest guardians have 6 Power, 10 Health and 4 Speed and yield 10 treasure. All grant 1 Energy on victory. Fleeing returns the troop to the entry vertex without refunding Energy. Once combat starts, the faster side strikes first. Break ties by coin flip. Attacks alternate until one side falls.

Victory clears that tile globally and leaves the troop on the tile with full combat Health and all turn bonuses intact. Treasure obeys the 20 carry limit. Defeat returns the same troop to base, removes all carried treasure, preserves Standing, deck, and ownership of both site types, then ends the turn and removes temporary bonuses.

Camps grant Fighter (+1 Power and +1 Health), with no Energy. Claiming requires entering the Camp tile; the first claim is free, taking another player’s Camp costs 2 (paid in carried treasure), and the previous owner gets no payment. Each player holds at most one Camp. The bonus applies immediately, survives defeat, and transfers with ownership.

Cleared forests remain cleared for the game and do not trigger another fight. They have no owner, combat stat bonus, or Energy discount. Every exit costs 1 Energy, as with all other tiles, and clearing does not remove blocked edges. There is no immediate mandatory exit or per-turn trail allowance. Old saves drop the obsolete pending free-exit and trail-use flags when loaded.

Persistent damage between fights and turns is tabled for future design work. Possible future rules include current/maximum Health, free full healing at base, and healing cards restoring Health up to the maximum; troop Health, enemy damage, and healing amounts would need coordinated recalibration. None of these proposals is implemented. Current Health buffs remain temporary and each fight starts at full effective Health.

## Bot policy revision

Courier now invests before converting aggressively. It retains up to two Hikes and Magical Imbuements, and one each of Ancient Blessing, Alchemy, Precious Cache, Wild Might, Supply Cache, Healer, and Arcane Passage. It still converts treasure cards and excess copies while investing. It deliberately seeks Scout recruitment, a first Camp, safe fights for treasure, and market support. Spendable carried treasure is retained during investment rather than automatically converted at base, except to win or when the carrying limit is full. Its initial home thresholds are 7 eligible conversion value or 8 carried treasure, rather than the former 3/2.

The plan commits permanently to its conversion phase when any of these is true: (1) the deck has at least 8 reusable printed Energy and 5 recurring printed treasure income across hand/deck/discard, plus an upgraded troop or owned Camp; (2) Standing reaches 60% of the target; (3) a rival reaches 80%; (4) carried treasure or one owned card could supply the remaining Standing needed to win. Single-use market cards do not satisfy the reusable resource thresholds. At the default 50 target, the Standing thresholds are 30 and 40. This is a provisional heuristic, not a proven optimal timing rule.

Once committed, Courier uses its former aggressive conversion priorities: retain one Hike, convert surplus exploration cards, preserve at least 5 printed Energy unless one conversion finishes the game, and consider non-Energy starter cards within 5 Standing of victory. It again converts carried treasure promptly and uses the short-trip 3/2 thresholds. Phase commitment survives lost upgrades and save/load, preventing oscillation as cards are converted. The interface shows the active Courier plan. Replacement Courier is a separate legacy comparison policy and does not use this two-phase plan.

Opportunist takes an unowned Camp only when it has none; with a Camp already held it targets only rival-owned Camps. This is a bot decision rule: human players may still switch between unowned Camps under the existing game rules. Recruit sites now have separate ownership and grant the Scout bonus while held. Their acquisition and takeover price is 3.

## Contested recruitment sites

Entering a Recruitment Site allows paying 3 to claim its Scout bonus. This applies to unowned and rival-owned sites, paid in carried treasure. Taking a rival’s site removes only their Scout bonus. Each player may own one Recruitment Site and one Training Camp independently; claiming another of the same type releases the previous site. First acquiring Scout during a turn adds 1 Energy immediately, but switching sites cannot repeat that grant. Already-generated Energy is not revoked by ownership changes. Ownership and bonuses survive defeat.

Opportunist applies the same destination rule to both types: acquire an unowned site when it has none of that type; once it owns one, target only rival-owned replacement sites. Builder and Delver acquire their first recruitment site but do not deliberately seek replacement sites while holding one. Courier now deliberately recruits Scout during its investment phase. These restrictions describe bot choices; human players may switch sites freely when they pay the cost.

On loading older saves, bonuses now follow site ownership. An old profile without a corresponding owned site no longer grants an unattached bonus.

## conversions from all owned card zones: two Courier policies

The all-zone conversion rule applies to every player and strategy. Conversion actions identify the source zone and remove that exact card copy; legacy hand-conversion action shapes remain valid. After every card conversion, shuffle only the remaining draw deck. Other hand and discard cards stay in place, and the hand is not refilled. Costs, base-only access, combat restrictions, and immediate victory checks are unchanged. Playing and converting the same card is allowed, and already-generated Energy, Power, Health, or treasure is not revoked by the conversion. Newly acquired site rewards are also eligible immediately once the troop reaches base with Energy to convert them.

The toolbar exposes Courier (aggressive) and Courier — replacements. The latter preserves useful cards until stronger copies justify their removal; two Hikes cover two Wander removals across turns and saves. Strict numeric improvements preserve every weaker-card effect; teleport cards are not numeric substitutes. A multi-effect upgrade covers one replacement, with transitive upgrade chains permitted. Both policies preserve a minimum of 5 printed Energy, except the aggressive policy may bypass that floor for a winning convert. Replacement history is recorded only for the replacement policy. Both can visit markets and use consumables. The revised default Courier also recruits during its investment phase; replacement Courier retains its earlier recruitment policy. Both keep the home-wait fix. Other strategies also use the new source zones and play numeric effects before converting when useful.

Deck-convert choices are shown alphabetically in the interface so the newly shuffled draw order is not revealed. Selecting an unplayed card for convert does not activate its effect; playing effects still requires a card in hand. Both Courier policies can use Energy from hand to fund conversions from any zone. If Energy cannot be generated or no eligible cards remain under their policy, they may end their turn. Existing saves use this rule immediately when loaded. Reports before `all-zone-convert-comparison.md` predate draw-deck access and the after-convert shuffle. The current matched 60-game rerun completed 59 games without errors: aggressive Courier won 2/30; replacement Courier won 0/30 with one unfinished game.

## Banker — implemented market card

Banker costs 5 carried treasure and converts unused for 5 Standing.

**This turn, you may convert carried treasure and cards anywhere. Treasure conversion is free. Each card conversion costs 1 Energy. Destroy this card.**

Remote treasure conversion transfers all currently carried treasure into permanent Standing, exactly like treasure conversion at base. It does not consume Energy or shuffle the draw deck. Remote card conversions follow the normal removal and draw-deck shuffle rules. Banker's permission lasts through the current turn, so treasure acquired later that turn can also be converted to Standing remotely. It does not grant permission to use world actions during combat preparation. The destroyed Banker cannot itself be converted after use. Banker keeps its card name; its effect uses conversion terminology.

## Consumable market — implemented

One shared market has two fixed offer slots. Its draw pile contains one copy of each of the seven market cards. Shuffle and fill both slots at game setup. A player on a vertex bordering a Marketplace may buy either visible card for its listed cost, using carried treasure. Standing is never spendable. Buying costs no Energy and places the purchased card in discard. The purchased slot stays empty for the rest of that turn; fill empty slots only at turn end, after hand cleanup/drawing and before the next turn (including an extra turn). There are no recycled or replenished copies after the seven-card stock runs out.

See the [current card roster](#current-card-roster) for prices and effects.

Every market card is single use: destroy it immediately when played, before resolving its effect, and record it separately from discard. Destroyed cards never return to the market or a player's deck and cannot be converted after use. Unused market cards can be converted normally for their listed values, with no play effect; this permanently removes them from market circulation. Playing Omnipotence removes itself from hand, then draws up to three cards available from deck/discard, giving a usual net gain of two cards. Draw effects can exceed the normal five-card hand size.

Time Lord's extra turn is queued for its owner and happens immediately after the current turn ends, including a turn ended by defeat. Cleanup discards the remaining hand and draws a normal five-card hand, the market restocks, and the same player begins a fresh turn. All temporary pools and Banker permission reset; Scout Energy is granted normally. Initiative, wounds, and treasure loss on defeat are unchanged. The round counter advances only on normal rotation from the last seat to the first, not for extra turns.

Seize Control targets a site without moving the troop or paying the ordinary takeover/recruitment price. Camp acquisition applies the usual one-Camp limit and Fighter bonus. Recruitment acquisition applies the usual one-Recruitment-Site limit and Scout bonus. The previous owner loses only the corresponding bonus. The player relinquishes their previous site of the same type. Owned sites cannot be targeted merely to reacquire their bonus. Arcane Passage, Home Sweet Home and Seize Control are unavailable during combat preparation; the other consumables may be played, but world actions stay locked until combat resolves. treasure conversion and conversions under Banker retain the same combat restriction.

## Market-aware bot policies

All five policies plan routes to affordable market offers and use carried treasure. They keep single-use market cards for their effects, except when an unused convert would immediately win. Consumables do not count as permanent upgrades or reusable Energy in the Courier retention rules. Both Courier variants retain their distinct exploration-card conversion policies.

Shared play heuristics use Time Lord and Omnipotence when drawn; Banker away from base when carried treasure or eligible conversions justify it; Journey when Energy is needed; and Seize Control for a new benefit or rival denial, avoiding unowned replacement sites with no gain. Market priorities differ by policy: Courier favors Banker, Builder favors extra turns/draw/ownership, Delver favors expedition support, and Opportunist favors Seize Control. These are first-pass fixed heuristics, not trained or optimized purchasing decisions. Income cards generate carried treasure before buying when needed. Standing is never part of an affordability calculation.


## Trinket and Relic liquidity option

Trinket may be played from hand and destroyed for 5 carried treasure; Relic for 20. Neither costs Energy to play. They retain full card-conversion values of 7 and 25 Standing respectively, from any owned card zone under the normal 1-Energy conversion rule. Destroying removes the card immediately, so the same copy cannot also be converted. Treasure remains spendable, vulnerable to defeat, and subject to the existing 20 carry limit; overflow is lost. At base (or with Banker), playing then freely converting the treasure gives the smaller Standing payout without spending Energy. Unplayed cards still cycle normally.

Bots initially liquidate these cards away from base when the entire payout fits, there is no active or in-hand Banker, and full card conversion would not immediately win. At base or under remote conversion they preserve the full card value. These are provisional heuristics; prior simulation reports predate these card effects and the corrected Scout/Fighter mapping.


## Unified treasure economy

Barter, Alchemy, and Precious Cache now generate 1, 2, and 5 carried treasure respectively. There is no separate Coin pool. Treasure is persistent, spendable, limited to 20, vulnerable to defeat, and freely convertible to Standing at base or under Banker. Income cards remain reusable; converting the card itself still costs 1 Energy and removes it for its original Standing value. Converting treasure remains free, including treasure generated at base. The central-encampment conversion alternative is not implemented.

Save v6 migrates any unspent Coin in an older unfinished turn into the active player’s carried treasure, capped at capacity, and removes the old pool. Bots evaluate recurring treasure income separately from destroy-on-play treasure cards. Replacement upgrades compare recurring income amounts; Trinket and Relic cannot replace reusable income cards. Reports before `treasure-economy-comparison.md` use the earlier currency rules.

Toss: common Foraging card, conversion value 1. After playing, destroy exactly one card from your hand or cards played this turn, including Toss itself. There is no draw effect. Already-generated bonuses remain active. The current-turn played-card protection identifies eligible reusable cards in discard; older discard cards and already-destroyed consumables are excluded. The choice is mandatory, works in combat, and blocks other actions until resolved. Recycle retains its hand-only target and draws two after destroying another hand card.

Current card conversion values: starters 1 Standing; ordinary Foraging cards 1; Guild cards 2; ordinary Mine cards 10; unused Marketplace cards their purchase price. Trinket remains 7 and Relic 25. Card conversion costs 1 Energy from any owned zone at base or under Banker, including cards already played this turn; effects are retained. Treasure conversion remains free. Lower card values do not change play effects or rarity counts.

## Shared fog of war

Only the encampment flower begins face-up before the setup scouting reveals (see Hut selection below). Arrival at a vertex reveals every touching flower in full for all players, free and permanently; resource harvesting and its pioneer bonus remain separate. **Revealed** means visible; **explored** means harvested. Arcane Passage still requires an explored Guild, and Seize Control can target only revealed sites. Wilderness flowers are shuffled for new games, preserving type counts and the full map’s outer Mine ring. Hidden flowers expose no terrain or site indicators. Bots plan using revealed land and frontier vertices. Legacy games remain fully charted.

The forest-clearing Energy reward remains unchanged: entering and exiting a fresh forest costs 2 Energy gross, with 1 refunded on victory; a cleared forest costs 2 with no reward. This is a first-clear tempo advantage. Followers receive combat-free access, not a cheaper Energy route. Whether to remove the ordinary Forest refund is an open balance question; no reward change is included in this fog update.

## Deck thinning

Campfires have been retired. The Foraging pile contains three copies of Toss. Each play can destroy one card in hand or in play, including Toss itself. Recycle remains in the Guild pile.

Future forest encounters may offer different monsters within the same terrain tier. Some victories will reward Energy and others will not, so a route through uncleared forests should not guarantee an Energy refund.

### Online playtest infrastructure

Online multiplayer uses the same rules engine and shared public board; no
mechanical rule changes. The authoritative service validates all actions,
resolves random events, and persists room state. Player-specific projections
redact other hands, hidden draw order and unrevealed terrain. Participants
can privately plan during other turns, with public scouting reports shared
across devices. Each room begins with 2–4 human seats. A temporary Delver
can play for an absent participant until the owner reclaims their seat.
Presence, adaptive polling and seat recovery are digital playtest conveniences.
See MULTIPLAYER.md for deployment and version compatibility.

## Future playtesting analytics (parked)

Add optional anonymous human-playtest statistics once online multiplayer is
stable. Candidate aggregate metrics: game duration (separate active play from
idle/reconnect time), rounds and individual turns to victory, final Standing,
card acquisition/play/conversion/destruction rates by source and card, paths and
flower discovery, resource-site visits, guardian attempts and outcomes, Scout
and Fighter ownership changes, and inferred strategy outcomes. Compare human
playtests against bot simulations to identify balance and pacing problems.
Avoid collecting real names, room credentials, IP addresses, private plans,
or identifying account data in the analytics dataset; prefer aggregated,
opt-in reporting with a clear retention period. Do not implement collection
yet.

## Standard board and resource access

Shuffle all 18 wilderness flowers face down around the central encampment. Rotate each independently. Use the same printed layout for every copy of a flower. Read each ring counterclockwise from the rightmost hex before rotation. The third entry is the upper-left hex.

| Flower | Count | Center | Six outer tiles in order |
| --- | ---: | --- | --- |
| Encampment | 1 | Marketplace | Six huts |
| Foraging | 7 | Dark Forest | Forest, Foraging Site, Grassland, Forest, Foraging Site, Grassland |
| Training Camp | 2 | Training Camp | Forest, Grassland, Foraging Site, Forest, Grassland, Grassland |
| Recruitment Site | 2 | Recruitment Site | Forest, Grassland, Foraging Site, Forest, Grassland, Grassland |
| Guild | 3 | Guild | Grassland, Mountain, Dark Forest, Mountain, Dark Forest, Mountain |
| Mine | 3 | Mine | Grassland, Mountain, Dark Forest, Mountain, Dark Forest, Mountain |
| Ruins | 1 | Ruins | Six Black Forests |

There are 25 resource tiles, including 18 Foraging Sites. Mark each independently. A player can harvest both sites on a Foraging flower and can pioneer both. The board has 32 Grasslands, 18 Mountains and 47 guardians (22 ordinary, 19 Dark and 6 Black).

Grassland has no encounter or reward. Mountains and all forests block shared edges when both tiles are blocking terrain. Thin gray lines show these edges and Mountain borders. Mountains cannot be entered. A cleared forest permits passage through its center, but shared edges remain blocked. A Guild or Mine can be entered via its Grassland approach if the surrounding flowers allow access. Reaching the Ruins requires a Black Forest to have been cleared. Once a route opens, anyone can use it.

Aim for about one resource gain per player turn early on. Test how often the finite Foraging pile runs out, how often a Mine pays out 10 Standing close to home, and how much time later visitors save when another player clears the way to the Ruins.

### Tectonic Shift (Marketplace proposal)

Only troops inside tiles move with their flowers. All troops on vertices stay in place, including on shared edges. Occupied vertices are eligible. Preserve rotation and markers. The encampment stays fixed.

### Digital presentation — resource choice and mobile camera

Whenever a harvest offers multiple cards, selecting a card is the
only legal game action until the pending choice is resolved. Escape or Hide
temporarily closes the digital reward dialog without changing the game state,
and a persistent Choose resource card control restores the same choice.
Movement and End turn remain unavailable. Recruitment and Training Camp
claims are still optional. The phone camera begins at 133% of whole-map fit,
centered on the player's troop. Use the slider for zoom, scroll freely in both
directions, and use Fit map or Find troop to recover the view.
Reset the initial camera only for a new game, loaded save, or online session.
These conveniences are presentation-only and do not modify tabletop rules.

## Hut selection and opening scouting — implemented

The standard game starts with the entire wilderness face-down. Roll a d6 per
player, reroll tied groups, and rank players from highest to lowest roll. The
roll winner chooses first or last hut selection; if last, the remaining
players select in dice-ranking order before the winner. The first actual hut
selector flips any two distinct wilderness flowers, anywhere on the map,
publicly and permanently, before choosing their hut. No site types or
locations are guaranteed. Each player in placement order selects one of the
six unclaimed encampment huts. Players draw their starting hands after all
huts are chosen, and the last hut selector plays first. Subsequent turns
follow clockwise around the occupied huts of the encampment, skipping empty
huts; a round advances when that order wraps.
Opening flower reveals grant no rewards and do not count as harvesting or toward Pathfinder. The shared resource display and Crown Commissions are visible throughout setup.

The website automates the dice and highlights eligible flowers/huts; only the
current selector may act, and online reveals are public. New games and online
rooms use this setup; older saves/rooms retain their existing hut positions
and turn order. Save v18 supports interrupted setup. Simulations complete
these same actions with simple bots (winner prefers first turn; scout two
nearby flowers; choose huts near visible accessible sites). Programmatic
test fixtures may bypass setup to isolate unrelated mechanics.

## Card redesign notes for playtesting

The current Marketplace prices were introduced in ruleset 3. The following resource, terrain and equipment concepts remain proposals.

| Source | What a player goes there to do |
| --- | --- |
| Foraging | Travel, navigate difficult terrain, improvise and permanently remove unwanted cards. |
| Guilds | Select and draw cards, set up combinations, transform effects and teleport. |
| Mines | Acquire treasure, equipment and combat power. Keep routine mobility elsewhere. |
| Marketplace | Spend carried treasure on exceptional single-use effects. Prices vary from 2 to 7 treasure. |

A card can replace itself in any pile. Reserve sustained hand growth, deliberate selection and stronger effects paired with a draw for Guilds. Count the cost of playing and discarding cards when evaluating hand growth. Keep permanent destruction of other cards in Foraging for the first redesign.

### Proposed designs

These cards have no effect on games or simulations. Prices and conversion values here are suggestions. A question mark means undecided. The interactive catalog shows possible relocations alongside the existing cards.

<!-- proposed-cards -->

| Source | Name | Copies | Cost | Value | Effect |
| --- | --- | ---: | ---: | ---: | --- |
| Foraging | Mountaineer | ? | — | 1 | +1 Energy. Cross one blocked edge involving a Mountain this turn, including a Mountain beside a Forest. Pay the normal travel cost. |
| Foraging | Climbing Gear | ? | — | 1 | Enter and exit Mountains as though they were Grassland this turn. |
| Foraging | Rope Bridge | ? | — | 1 | Permanently open one blocked Mountain edge to all players. Destroy this card after use. |
| Foraging | Quiet Footsteps | ? | — | 1 | Enter and exit one Forest this turn without fighting its guardian. Pay normal Energy costs and gain no loot. |
| Foraging | Camouflage | ? | — | 1 | Discard another card. Cross an adjacent Forest to an unoccupied vertex without spending Energy, fighting or gaining loot. |
| Guild | Echo | ? | — | 2 | Resolve the next card you play this turn twice. |
| Guild | Arcane Momentum | ? | — | 2 | Draw 1 card. If you drew at least two other cards this turn, gain 2 Energy. |
| Guild | Confluence | ? | — | 2 | Draw 3 cards if you played both a Foraging card and a Mine card this turn. Otherwise draw 1. |
| Guild | Gathering Storm | ? | — | 2 | Gain 1 Power for each other card played this turn. |
| Guild | Preservation | ? | — | 2 | Set aside a card from your hand. Add it to your next hand after drawing. |
| Guild | Prophecy | ? | — | 2 | Look at your top 3 cards. Put one in your hand and return the others in any order. |
| Guild | Transfiguration | ? | — | 2 | Discard another card. Choose +2 Energy or +2 Power and +2 Health. Draw 1 card. |
| Guild | Blood Magic | ? | — | 2 | Requires at least 3 Health. Lose 2 Health this turn. Draw 3 cards. |
| Guild | Forbidden Knowledge | ? | — | 2 | Spend 3 carried treasure. Draw 3 cards. |
| Guild | Faustian Bargain | ? | — | 2 | Lose 2 Standing. Draw 4 cards. |
| Guild | Reckless Ambition | ? | — | 2 | Draw 3 cards. At turn end, lose 2 Standing unless you completed a Crown Commission this turn. |
| Mine | Prospector | ? | — | 10 | Gain 1 carried treasure plus 1 per distinct resource type explored this turn. Draw 1 card. |
| Mine | Gemstone | ? | — | 10 | Gain 4 carried treasure. Gain 2 more if you already carried at least 10. |
| Mine | Smelter | ? | — | 10 | Discard another card. Gain its conversion value in carried treasure, up to 4. Draw 1 card. |
| Guild or Mine | Royal Shipment | ? | — | 2 | Convert up to 5 carried treasure into Standing from anywhere. |
| Mine or Guild | Refined Gold | ? | — | 10 | Gain 3 carried treasure. You may buy a Marketplace card from anywhere this turn. |
| Mine | Iron Sword | ? | — | ? | Weapon · +2 Power |
| Mine | Battleaxe | ? | — | ? | Weapon · +3 Power, −1 Speed |
| Mine | Rapier | ? | — | ? | Weapon · +1 Power, +2 Speed |
| Mine | Longbow | ? | — | ? | Weapon · +1 Power. Gain 2 more Power when attacking first. |
| Mine | Plate Armor | ? | — | ? | Armor · +4 Health, −1 Speed |
| Mine | Leather Armor | ? | — | ? | Armor · +2 Health, +1 Speed |
| Mine | Spiked Armor | ? | — | ? | Armor · +2 Health. Deal 1 damage each time you are struck. |
| Mine | Enchanted Cloak | ? | — | ? | Armor · +1 Health. Once per combat, prevent 2 damage. |
| Ruins | Forgotten Crown | ? | — | 15 | No play effect. Bring it home for conversion. |
| Ruins | Ancient Map | ? | — | ? | Reveal up to 3 uncharted flowers. Draw 2 cards. |
| Ruins | Philosopher’s Stone | ? | — | ? | Convert up to 10 carried treasure from anywhere. Destroy this card after use. |
| Ruins | Legendary Armament | ? | — | ? | Equipment · Occupies a normal equipment slot. Combat bonuses undecided. |
| Marketplace | Tectonic Shift | ? | 5 | 5 | Swap two revealed wilderness flowers without rotating them. Move their markers and troops inside tiles with them. Troops on vertices stay in place. Destroy this card after use. |

<!-- /proposed-cards -->

### Open playtest questions

- How should Echo handle additional costs, targeting, single-use effects, Time Lord and another Echo?
- Test forest bypasses without clearing the guardian or earning loot. Decide which tiers are eligible. Mountaineer incorporates Secret Passage.
- Try a face-up weapon and armor per player, separate from the deck. Decide how equipment replacement and conversion work, and how it interacts with Scout and Fighter.
- Compare the new Mine routes with the reward for converting Mine cards. Test how often remote conversion and purchases replace the journey home.
- Grow the finite supplies as designs are added. Check whether each pile lasts long enough in four-player games.
