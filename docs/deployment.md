# Deployment runbook

Self-host LingoGame with Docker Compose behind an HTTPS reverse proxy. Use your own hostname in place of `lingo.example.org`. This guide describes a clean installation of the v1.1.0 feature set. No pre-v1.1.0 journal migration is supported.

## Prerequisites

- Git, Docker Engine with Compose v2, and an HTTPS reverse proxy with WebSocket support.
- A reviewed checkout (pin the commit you intend to run).
- One persistent `state` volume per deployment. Do not start multiple backends using the same volume.

## First installation

From a suitable parent directory:

```sh
git clone https://github.com/ScoutingWeurt/LingoGame.git
cd LingoGame
cp config/game.example.json config/game.json
cp .env.example .env
chmod 600 .env config/game.json
openssl rand -hex 32
```

Edit `.env` and replace the example values. Do not use the example PIN or secret on a reachable installation.

| Variable | Purpose / default |
|---|---|
| `PRESENTER_PIN` | Private 4–12 digit PIN; prefer a longer random PIN. |
| `SESSION_SECRET` | At least 32 random characters; use the generated value. |
| `COOKIE_SECURE` | `true` for HTTPS; `false` only for isolated HTTP rehearsal. |
| `HTTP_PORT` | Host frontend port; default 8080. |
| `GAME_CONFIG_HOST` | Path to read-only bootstrap file; default `./config/game.json`. |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Default 900000 (15 minutes). |
| `SESSION_TTL_MS` | Default 28800000 (8 hours). |

The included bootstrap is valid fictional test data. After first startup, use the authenticated settings interface to configure actual event words, rather than editing this file. Keep the bootstrap mounted: readiness still parses it. If you choose a custom bootstrap, validate it before starting (from `backend/`, run `npm ci` and `npm run validate-config -- ../config/game.json`, adjusting the path as needed). The validator checks schema and uniqueness, not Dutch dictionary membership.

```sh
docker compose -p lingo-production up -d --build --wait
docker compose -p lingo-production ps
curl -fsS http://127.0.0.1:8080/api/health/live
curl -fsS http://127.0.0.1:8080/api/health/ready
```

Replace 8080 if you configured another host port. Only the frontend publishes a host port. Backend port 3000 is on the internal Docker network. Both production containers run as non-root. Keep the same Compose project name so its volume is reused.

## Reverse proxy

Terminate HTTPS at your proxy and forward the original paths `/`, `/api/` and `/socket.io/` to the frontend. Pass WebSocket Upgrade and Connection headers using HTTP/1.1 for Socket.IO, forward cookies and the HTTPS scheme, and avoid caching authenticated API responses. The published frontend port is not loopback-only by default: restrict direct host-port traffic to the proxy or trusted network. Never publish backend:3000 directly. Secure cookies require HTTPS on the browser-facing connection.

Verify:
- `https://lingo.example.org/` — screen selection.
- `https://lingo.example.org/presentatie` — PIN login.
- `https://lingo.example.org/presentatie/instellingen` — private settings.
- `https://lingo.example.org/beamer` — public projector, no PIN.

Before play, open **Spelinstellingen** from the lobby, configure the schedule and private word pools, save and resolve validation errors. Review the [configuration guide](configuration.md) and [Dutch operator manual](handleiding-leiding.md).

## Persistent storage

| Container path | Contents |
|---|---|
| `/config/game.json` | Read-only initial bootstrap. |
| `/data/game-config.json` | Editable settings, word pools and configuration revision. |
| `/data/game-state.json` | Game journal, selected plans, permutations and command history. |

Both writable files are in the Compose `state` volume (normally `lingo-production_state`). No database server is needed. Changing the bootstrap after initialization does not overwrite the saved editable configuration.

```sh
docker compose -p lingo-production exec backend ls -lh /data
docker volume inspect lingo-production_state
```

A backend restart replays persisted game commands. Sessions are held in memory: log in again and check the phase, scores, timer and board before resuming. Normal deadlines are absolute; a running timer can expire while the backend is offline. A confirmed reset keeps the saved pools and schedule and returns to the lobby. A new Start spel selects a new plan.

## Operations and upgrades

```sh
docker compose -p lingo-production logs --tail=100 backend frontend
docker compose -p lingo-production restart backend
docker compose -p lingo-production up -d --build --wait
```

Back up before changing revision. Stop/upgrade/recreate without removing the volume. Never use `docker compose down -v` or prune a volume holding event data. Use a separate Compose project and port for tests, not the live instance. Check readiness and the operator/beamer on the new revision. Rolling back code alone is not guaranteed to work after a storage schema change; keep the matching data backup as well.

## Backup and restore

The journal and settings contain private answers, including historical data. Keep backups off Git and restrict permissions. Take a consistent backup with the stack stopped, preferably in the lobby; keep the bootstrap and exact application revision with the archive.

Example for the project name above:

```sh
umask 077
backup_dir="backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup_dir"
docker compose -p lingo-production stop
docker compose -p lingo-production cp backend:/data/game-config.json "$backup_dir/"
docker compose -p lingo-production cp backend:/data/game-state.json "$backup_dir/"
cp config/game.json "$backup_dir/bootstrap-game.json"
git rev-parse HEAD > "$backup_dir/revision.txt"
docker compose -p lingo-production up -d --wait
```

Use the actual bootstrap path if overridden. Store environment credentials separately in protected storage. Check the backup contains both files before relying on it. If a copy fails, investigate before proceeding with an upgrade.

For restore: stop the intended stack, preserve its current volume first, and restore the matching two JSON files and bootstrap on the corresponding application revision. Prefer testing recovery with a new isolated volume/project, including correct file ownership and permissions for the non-root backend. Restore the environment configuration separately. Do not overwrite an unknown live journal, and never silently delete a corrupt or incompatible journal. Pre-v1.1.0 data requires a new clean volume; retain old data as a backup. See [engine persistence](game-engine.md).

## Troubleshooting

- Login fails on HTTP: keep Secure cookies enabled for HTTPS; use isolated HTTP rehearsal only with `COOKIE_SECURE=false`.
- Readiness fails: check the bootstrap exists, is valid and readable, and the backend can access its data directory.
- Settings appear unchanged after editing the bootstrap: use Spelinstellingen; the saved editable file is authoritative.
- Restart requires PIN again: expected session behavior.
- Beamer is disconnected: check the reverse proxy WebSocket path and backend health; do not reset game state to fix connectivity.
