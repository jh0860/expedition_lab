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
   Start becomes available when all seats have joined.

Optional: for room-code-only joining without needing to paste a server URL,
open `src/multiplayer-config.js` and set `defaultRoomServer` to your real HTTPS
Worker URL (keep the quotes). Then run `npm run refresh-assets` and commit the
updated configuration and generated index/CSS to GitHub. This URL is public,
not a password or an API key. Invite links already include the endpoint.

No need to install Wrangler globally or put your Cloudflare credentials in
GitHub. Do not share your account password, API tokens or player seat tokens.

## Play and reconnect

- 2–4 people, each on their own device or independent browser tab.
- The host starts a full lobby, then the game follows the ordinary rules.
- Everyone sees shared exploration, market offers, standings, positions, public
  log and turn effects. Only your own card identities and private choices reach
  your browser. Your draw pile is displayed as an unordered inventory.
- The inactive player can inspect their upcoming hand and make private plans;
  actions are disabled until their turn. The active player sees private encounter
  and reward dialogs.
- The room checks for changes about every three seconds while the tab is visible.
  Actions are accepted by the server immediately. Combat playback uses the
  actual server-generated sequence. No player can move out of turn.
- Refresh the same tab to reconnect. Closing that tab or clearing its session
  storage may lose the private seat credential. The room is not a public
  matchmaking system; share invitations only with participants.
- If a guest leaves before starting, another guest can take the slot. Starting
  reserves the seats for that game. Leaving a started game forfeits the local
  credential; there is no seat replacement yet. Keep the tab and use Close
  instead if you just want to hide the room dialog. Rooms expire seven days
  after the last join, start or accepted game action.

## Future updates

Local frontend changes: update your GitHub Pages repository as usual.
Engine/rules/room changes: also run `npx wrangler deploy` from the updated
project folder. It is best to finish active rooms before replacing the engine
with a new rules version. Both the website and worker must be compatible.

## No-account local test (optional)

Open two Command Prompts in the project folder. In one:

```cmd
npm start
```

In the other:

```cmd
npm run rooms:local
```

Open http://127.0.0.1:8080 in two separate new browser tabs (do not duplicate an
existing room tab). In the first, create a 2-player room with server URL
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
