# Development

Requires Git, Docker with Compose v2 and (for host-side development) Node 24 and npm. Exact package versions are pinned in the frontend and backend manifests and lockfiles. Angular uses its application builder, Material and Tailwind PostCSS; Nest uses Express and Socket.IO.

## Start a local development stack

From the repository root:

```sh
cp config/game.example.json config/game.json
cp .env.example .env
openssl rand -hex 32
```

Set a private PIN and the generated session secret in `.env`. Set `COOKIE_SECURE=false` only for isolated local HTTP development. Then start:

```sh
docker compose -p lingo-dev -f compose.yaml -f compose.dev.yaml up --build
```

Open http://localhost:8080 (or the configured port). The presenter and beamer are implemented; the dev stack uses Angular's proxy for API and Socket.IO. Source directories are bind-mounted; rebuild when dependencies change. Keep rehearsal, development and live state separate.

Use only fictional words and never share development state with a live stack. Before starting a game, open **Spelinstellingen** at
`/presentatie/instellingen`. Configure the rounds, word lengths and private
pools, save the draft, and resolve blocking validation errors. The saved model is in `/data/game-config.json`; selected plans and command history are in `/data/game-state.json` in the Compose data volume; resetting a game keeps the pools and
settings. Once a game starts, configuration writes are rejected until an
explicit reset returns to the lobby.

## Application checks

Run in each of `frontend/` and `backend/`:

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

Run backend tests from the checkout so the fictional configuration fixture is available. To validate a local private config from the backend directory, run `npm run validate-config -- ../config/game.json`. This prints summary metadata, not the answer list; avoid publishing validator error output from real configurations.

## Browser tests

Use a fresh isolated Compose project with the fictional configuration, test PIN, test session secret and HTTP cookies. Never target a real game: tests mutate and reset state. The canonical full validation procedure is [.github/workflows/foundation.yml](../.github/workflows/foundation.yml).

CI uses the matching `mcr.microsoft.com/playwright:v1.66.0-noble` image on the Compose web network, with `BASE_URL=http://frontend:8080`. It runs the regular browser suite, a separate recovery scenario with an actual backend restart and marker handshake, and a separate secure-cookie stack. Short session/rate-limit windows are test-only overrides. Follow the workflow for orchestration rather than running all tests indiscriminately against a single live stack.

## Related docs

[Engine](game-engine.md) · [Phase diagram](game-state-machine.md) · [API](api.md) · [Presenter](presenter.md) · [Beamer](beamer.md) · [Deployment](deployment.md).
