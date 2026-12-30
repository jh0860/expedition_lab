# Online Expedition Lab — setup guide

The game stays at your existing GitHub Pages address. Cloudflare runs a small
JavaScript room service. The server holds the authoritative board, cards,
turns, random results and seat credentials. You do not need a separate database,
a domain, an always-running computer, or a Node server on the internet.

## First deployment (one-time account setup)

1. Install the latest **Node.js LTS** from https://nodejs.org/ if it isn't
   already installed. In a fresh Command Prompt, run `node -v` and `npm -v`.
2. Create a free Cloudflare account: https://dash.cloudflare.com/sign-up.
   Verify your email; keep the Workers Free plan. No domain is necessary.
3. Extract the updated project ZIP. Open the extracted folder containing
   `package.json`, `index.html`, and `wrangler.jsonc`. In Windows File
   Explorer, click the address bar, type `cmd` and press Enter.
4. Run these commands, one at a time:

   ```cmd
   npx wrangler login
   npx wrangler deploy
   ```

   If npx asks permission to install Wrangler, answer y. The first command opens
   your browser so you can authorize your own Cloudflare account. The second
   deploys the already-configured Worker and its SQLite Durable Object.
   If asked to create a free workers.dev subdomain, follow the prompt.
5. Copy the deployed HTTPS URL printed in the terminal. It will resemble
   `https://expedition-lab-rooms.YOUR-SUBDOMAIN.workers.dev`. Open that URL;
   it should return a short JSON service identification with protocol 1.
6. Update your existing GitHub repository with the extracted project files,
   preserving the normal root layout. Wait for GitHub Pages to redeploy.
7. Open Expedition Lab, click **Online room**, and paste the Worker URL. Pick
   the player count, enter an optional name, then Create room. Copy the invite
   link and send it to friends. Each opens it, enters a name and joins.
   Start becomes available when all seats have joined. The room code alone
   does not identify the Worker: guests must open the full invitation link
   or enter the same exact HTTPS server URL. On phones, tap Join room or
   press Go/Enter in the code field. Connection errors appear next to Join.
   The laptop can host the room via the deployed Worker even if the phone
   uses cellular data; localhost URLs only work on the originating device.

The default public room server is now
`https://expedition-lab-rooms.jh0860.workers.dev`; guests can enter only the
room code and click Join. To use another backend, edit the room server field
or open its invitation link. The default can be changed in
`src/multiplayer-config.js`, followed by `npm run refresh-assets`. The URL
is public, not a password or an API key.

No need to install Wrangler globally or put your Cloudflare credentials in
GitHub. Do not share your account password, API tokens or player seat tokens.

## Play and reconnect

- 2–4 people, each using a separate device or browser profile.
- The host starts a full lobby, then the game follows the ordinary rules.
- Everyone sees shared exploration, market offers, standings, positions, public
  log and turn effects. Only your own card identities and private choices reach
  your browser. Your draw pile is displayed as an unordered inventory.
- The inactive player can inspect their upcoming hand and make private plans;
  actions are disabled until their turn. The active player sees private encounter
  and reward dialogs.
### Returning to your seat

Reloading the original tab reconnects automatically. After closing a tab or
restarting the browser, visit the same site and choose **Online room → Resume**
for your room. Entering that code on the same server also resumes your seat.
On a phone, tap **Room** or the connection status at the top of the table.
Keep the original tab open until you have refreshed it with this release if
you are upgrading a game started under the old tab-only system.

- **Close** hides the room controls. Play and syncing continue.
- **Step away** stops this tab's requests, marks you Inactive if reachable and
  saves your seat for later. Everyone can step away to pause a match.
- **Leave lobby** frees a guest slot before setup begins.
- **End room** permanently deletes the entire lobby or match after host confirmation.
- **Forget** clears this browser's saved access. It does not free a seat or
  remove a room from the server.

The private seat key stays in the browser profile. Anyone using that profile
can resume your seat. Clearing site data or closing a private browsing session
can lose the key. If storage is blocked, keep your tab open. The invitation
and room code cannot recover an occupied seat on another device.
Rooms expire seven days after the last room change. Polling never renews them.

### Presence and substitute players

The roster shows **Online** (green) or **Inactive** (grey). After five
minutes without contact, the server marks the seat Inactive. Other players
see the change on their next room update. A successful check-in restores
Online, even if no game action occurred. **Step away** explicitly signals
inactivity immediately. Check with the player before substituting.

Once the match starts, the host can choose **Assign bot** next to an inactive
player. Any guest can cover the inactive host, who keeps exclusive room deletion
rights. The Delver bot continues from the exact current choice, including setup
and combat. A connected human client requests one server-selected action at
a time. Simultaneous requests cannot apply the same revision twice. No hidden
hand is sent to the substitute's controller. A returning owner selects
**Reclaim my seat** to stop future bot moves. Completed moves stand.

### Idle requests

Visible rooms poll every 3 seconds for the first two minutes without a room
change, every 10 seconds until five minutes, then every 30 seconds. After
15 minutes updates stop until a tap, key, wheel or return to the tab.
An entirely idle visible tab makes about 77 periodic checks before stopping.
Presence changes alone do not reset this timer. Hidden tabs and completed
games stop periodic checks. An active bot turn uses a shorter 1.5-second
interval while a human client is watching. Bots never run on a server timer.

## Future updates

For each new project release, extract the ZIP into a new folder (or copy
its contents into your local repository). Keep your existing GitHub repository
and Cloudflare account/subdomain; neither needs to be recreated. If you
previously set your public Worker URL in `src/multiplayer-config.js`, restore
that line in the new release and run `npm run refresh-assets`.

1. Finish active online rooms before updating game rules.
2. For engine/rules/room changes, open Command Prompt in the updated folder
   containing `wrangler.jsonc` and run `npx wrangler deploy`. It updates the
   existing Worker, retaining its address. Only run `npx wrangler login` again
   if asked to authenticate.
3. Copy the updated project contents into the existing GitHub repository
   root, commit/push (or upload through GitHub as before), and wait for
   GitHub Pages to deploy. No Cloudflare credentials, `.wrangler` directory
   or `node_modules` belong in GitHub.
4. Open the site in a fresh tab, create a new online room, and check both
   devices. Existing rooms retain their old board geometry.

For this room management update, **deploy the Worker and update GitHub Pages**.
The configured Worker URL is already included. The room version file is
`src/room-version.js`. Change interfaceVersion for visual releases, ruleset
for incompatible rules or state changes and protocol for incompatible
request formats. Run `npm run refresh-assets` after edits. The Worker checks
declared versions before processing game actions. Legacy rooms default to
ruleset 1. A mismatch stops automatic syncing and preserves the stored
game. Reload the updated client or restore the matching release. The server
does not run multiple rules engines and cannot detect unmarked rules edits.


The Worker records public actions in each accepted turn. Clients receive the
latest six turn records (up to 80 events each) in the normal room snapshot,
so updates are visible on the next poll, roughly every three seconds. No extra
requests or database migration are required. Previously unrecorded actions
cannot be reconstructed from older rooms. An older Worker can supply the
active stats and the cards still in play, but cannot provide the full history.

On either device, tap the active player's stats to read recent actions and
changes. Draws show counts only. Phones keep your own cards visible while
waiting. The colored stats above the board always belong to the active player.

## No-account local test (optional)

Open two Command Prompts in the project folder. In one:

```cmd
npm start
```

In the other:

```cmd
npm run rooms:local
```

Open http://127.0.0.1:8080 in two separate browser profiles (for example, a normal window and a private window). In the first, create a 2-player room with server URL
http://127.0.0.1:8787. In the second, open the invite, join, then start in
the first. This local test uses the same HTTP and game protocol, but stores state
in memory and disappears when the terminal closes. It is not available on
other devices, and a public HTTPS page must use the deployed HTTPS backend.

## Free plan and current scope

Cloudflare Workers Free currently includes 100,000 requests per day, with
separate Durable Object computation and storage allowances. The configuration
uses the SQLite Durable Object class required on the free tier. Four players
in a two-hour session generate roughly 9,600 periodic checks, plus actions and
any CORS preflight requests. Free-tier limits stop affected operations rather
than automatically billing for excess use. Do not upgrade without deciding to
pay. This is intended for small private playtests, not unrestricted public
matchmaking; rate limiting, durable player accounts, spectator view and joining
a game already in progress are future work.

Official references:
- https://developers.cloudflare.com/durable-objects/get-started/
- https://developers.cloudflare.com/durable-objects/platform/pricing/
- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/workers/wrangler/commands/general/

## Flower layouts and shared resource display · Ruleset 4

Finish older rooms before updating to ruleset 4. The new layout, fourth resource pile and automatic Mine gains change how turns resolve. Deploy the Worker with `npm run rooms:deploy` and publish the matching GitHub Pages files. Refresh each device and create a new room. Existing ruleset 1, 2 and 3 rooms require the earlier release. Local JSON saves migrate separately.

Each seat receives the public resource rows, including a pioneer's temporary third option, plus the two public Crown Commissions and current progress. Only the active player can submit a resource choice. The Worker hides all future resource draws and the Commission deck. It awards Standing, checks victory and handles replacements during normal actions without additional polling.
