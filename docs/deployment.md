# Deployment runbook

This runbook describes a self-hosted installation behind an existing HTTPS reverse proxy. Replace `lingo.example.org` with your own hostname; the application does not hardcode a deployment address.

## Prerequisites

- Docker Engine with Compose v2.
- A checkout of the reviewed release commit.
- An HTTPS reverse proxy forwarding `/`, `/api/` and `/socket.io/` to the
  frontend port and supporting WebSocket upgrades.
- A private schema-v2 game configuration supplied by the event team.

## Prepare a separate game

```sh
git clone https://github.com/ScoutingWeurt/LingoGame.git
cd LingoGame
cp config/game.example.json config/game.production.json
docker run --rm -v "$PWD/backend:/work" -v "$PWD/config:/config:ro" \\
  -w /work node:24-alpine sh -lc \\
  'npm ci --ignore-scripts && npm run validate-config -- /config/game.production.json'
```

Edit the private event file before running the validator above (or rerun the validator after every edit). Schema v2 requires three unique team names with hex colors, three normal words per round (4/5/6 uppercase ASCII letters), and an independent `bigWords` pool of at least nine unique 12–20-letter words. Legacy files without `bigWords` fall back to `rounds[].big`. Reserve words remain distinct and equal length (4–6 letters). All answers must be unique. Timer, scoring and inventory values must match the example schema. The validator does not check whether an answer is a real Dutch word. Keep the final configuration outside Git and mount
it read-only with `GAME_CONFIG_HOST=./config/game.production.json`. Use a new
Compose project and named volume for production; never reuse rehearsal state
with a different configuration fingerprint. Do not delete an old volume
automatically. Back it up before changing configuration.

## Environment and startup

```sh
cp .env.example .env
openssl rand -hex 32                # SESSION_SECRET
chmod 600 .env config/game.production.json
```

Set `PRESENTER_PIN`, `SESSION_SECRET` (at least 32 characters),
`COOKIE_SECURE=true`, `HTTP_PORT` and `GAME_CONFIG_HOST` in `.env`. Keep the default eight-hour session TTL and 15-minute rate-limit window unless deliberately changing policy. Replace every example credential; never expose a rehearsal configuration. Then:

```sh
docker compose -p lingo-production up -d --build --wait
docker compose -p lingo-production ps
curl -fsS http://127.0.0.1:${HTTP_PORT:-8080}/api/health/live
curl -fsS http://127.0.0.1:${HTTP_PORT:-8080}/api/health/ready
```

Only the frontend publishes a host port. Backend port 3000 is reachable only
on the internal Docker network. Containers run as non-root users. The named
`state` volume contains the journal and must survive upgrades (`down`, never
`down -v`).

## Reverse proxy

Terminate HTTPS at the existing proxy and forward the original request path.
For `/socket.io/`, pass `Upgrade` and `Connection: upgrade` and use HTTP/1.1.
Forward cookies and `X-Forwarded-Proto: https`; do not expose backend:3000.
Secure cookies require HTTPS in production, including when TLS terminates at the external proxy. Limit access to the frontend host port to the proxy or trusted network using firewall rules; the Compose port mapping is not loopback-only by default. Do not cache authenticated API responses. Verify both URLs in a browser:

- `https://lingo.example.org/presentatie` — presenter PIN login.
- `https://lingo.example.org/beamer` — unauthenticated public screen.

## Operations

```sh
docker compose -p lingo-production logs --tail=100 backend frontend
docker compose -p lingo-production restart backend
docker compose -p lingo-production up -d --build
```

After a backend restart, the journal is replayed, the configuration fingerprint
is checked, and the presenter session map is intentionally empty; operators
must log in again. Game scores, guesses, inventory and arrangements persist.

Back up state and the matching private configuration together. Stop the game before taking an operational backup, create a protected backup directory, and treat archives as confidential because they contain game answers and history:

```sh
mkdir -p backups
chmod 700 backups
docker compose -p lingo-production stop
cp config/game.production.json backups/game.production.json
chmod 600 backups/game.production.json
```

```sh
docker run --rm -v lingo-production_state:/data -v "$PWD/backups:/backup" \\
  alpine tar czf /backup/lingo-state-$(date +%Y%m%d-%H%M).tgz -C /data .
```

Restart the stack after the backup with `docker compose -p lingo-production up -d --wait`. Keep the archive and config outside Git, preferably in protected backup storage.

For restore, stop the stack, preserve the current volume before replacing anything, restore the matching archive into the intended named volume, verify the matching private configuration, and start again. Do not overlay an unknown journal or use `down -v` on a live game. If the
fingerprint or journal is incompatible, keep the stack stopped and investigate;
never silently reset or delete state. Roll back by checking out the previous
reviewed commit and rebuilding with the same configuration and volume.
