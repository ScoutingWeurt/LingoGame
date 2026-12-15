# Deployment runbook

This runbook prepares the application for `lingo.vanrijsbergen.online` behind
an existing HTTPS reverse proxy. The hostname is not configured in the app.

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

Replace the example with the private event file. Keep it outside Git and mount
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
`COOKIE_SECURE=true`, `HTTP_PORT` and `GAME_CONFIG_HOST` in `.env`. Then:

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
Secure cookies require HTTPS in production. Verify both URLs in a browser:

- `https://lingo.vanrijsbergen.online/presentatie` — presenter PIN login.
- `https://lingo.vanrijsbergen.online/beamer` — unauthenticated public screen.

## Operations

```sh
docker compose -p lingo-production logs --tail=100 backend frontend
docker compose -p lingo-production restart backend
docker compose -p lingo-production up -d --build
```

After a backend restart, the journal is replayed, the configuration fingerprint
is checked, and the presenter session map is intentionally empty; operators
must log in again. Game scores, guesses, inventory and arrangements persist.

Back up state and config together:

```sh
docker run --rm -v lingo-production_state:/data -v "$PWD/backups:/backup" \\
  alpine tar czf /backup/lingo-state-$(date +%Y%m%d-%H%M).tgz -C /data .
```

For restore, stop the stack, restore the matching archive into the same named
volume, verify the matching private configuration, and start again. If the
fingerprint or journal is incompatible, keep the stack stopped and investigate;
never silently reset or delete state. Roll back by checking out the previous
reviewed commit and rebuilding with the same configuration and volume.
