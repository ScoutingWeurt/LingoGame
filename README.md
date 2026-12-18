# LingoGame — Kerstballen Lingo

[![CI](https://github.com/ScoutingWeurt/LingoGame/actions/workflows/foundation.yml/badge.svg?branch=main)](https://github.com/ScoutingWeurt/LingoGame/actions/workflows/foundation.yml)

A self-hosted, real-time Christmas-themed Lingo gameshow developed by Scouting Weurt. Three teams compete across configurable rounds of normal words and an independent ordered pool of long anagrams, with physical buzzer and Christmas-ball rounds. The game operator controls the show from a separate PIN-protected screen; the audience sees a synchronized, read-only projector display.

The application interface and operator guide are in Dutch.

## Project status

The core game (v1.0.0 scope) and web-managed game configuration (v1.1.0 scope, [#15](https://github.com/ScoutingWeurt/LingoGame/issues/15)) are implemented on main. The configuration PR [#19](https://github.com/ScoutingWeurt/LingoGame/pull/19) was merged as `6f99b8b`; [Foundation CI on that merge commit](https://github.com/ScoutingWeurt/LingoGame/actions/runs/50073578626) passed. The package manifests still declare 1.0.0; this is implementation status, not a claim that a versioned GitHub release or container image has been published.

One game per deployment is supported. Independent concurrent games are planned for [v1.2.0 (#16)](https://github.com/ScoutingWeurt/LingoGame/issues/16). See the [roadmap](docs/roadmap.md) and [release checklist](docs/release-checklist.md).

## Features

- Three teams, permanent scores, 3–10 rounds, three normal words per round, configurable 4–7-letter lengths (including repeated lengths), fixed or rotating team order, five attempts per word and position-based feedback.
- Authenticated web settings to add, edit, search and remove reusable word pools and reorder Big Lingo words. Normal words are randomly selected without replacement at game start.
- Word stealing, physical green/red/gold ball registration and timed 12–20-letter Big Lingo anagrams. Big Lingo follows its own pool and is offered after every normal word, including the third word and unsuccessful normal words.
- Separate tiebreaker scores, final winner, score corrections, undo and confirmed reset.
- Public 16:9 projector view and responsive private presenter interface.
- Projector layout fills the viewport at common 16:9 resolutions without page
  scrolling and includes a five-row normal Lingo board.
- Server-authoritative timers, scores and game state; real-time Socket.IO updates and durable single-instance JSON settings and event journal.
- PIN authentication, session cookies, CSRF protection and a separate public data projection.

Physical buzzers and balls are registered manually; no hardware integration is required.

## Quick start (local rehearsal)

Requires Docker Engine with Compose v2 and Git. Use a fresh project name and the fictional configuration included in this repository.

```sh
git clone https://github.com/ScoutingWeurt/LingoGame.git
cd LingoGame
cp config/game.example.json config/game.json
cp .env.example .env
chmod 600 .env config/game.json
openssl rand -hex 32
```

Edit `.env`: choose a private 4–12 digit `PRESENTER_PIN`, set `SESSION_SECRET` to the generated value and set `COOKIE_SECURE=false` **only** for isolated local HTTP rehearsal. Do not expose this rehearsal stack to an untrusted network.

```sh
docker compose -p lingo-rehearsal up -d --build --wait
docker compose -p lingo-rehearsal ps
```

| Screen | Local address |
|---|---|
| Screen selection | http://localhost:8080/ |
| Presenter | http://localhost:8080/presentatie |
| Game settings (authenticated) | http://localhost:8080/presentatie/instellingen |
| Public beamer | http://localhost:8080/beamer |

Use the PIN you configured, open **Spelinstellingen** from the presenter lobby, configure the schedule and private word pools, save and resolve validation errors before **Start spel**. The example words are test fixtures, not a curated event list. If you change the host port, update the URLs accordingly. Stop with `docker compose -p lingo-rehearsal down`; omit `-v` to preserve game state.

For an HTTPS deployment, use the [deployment runbook](docs/deployment.md), secure cookies and a separate bootstrap configuration and state volume. Never commit actual game answers, credentials, backups or the private journal.

## Storage and recovery

The read-only `/config/game.json` is the bootstrap input. On a clean install the backend initializes `/data/game-config.json`; later web saves update that file, not the bootstrap. `/data/game-state.json` stores selected words, permutations and the event journal. Both writable files live in the Compose `state` named volume. Reset preserves saved settings; an explicit start selects a new plan. Restart retains the game but requires presenter login again. Never run `docker compose down -v` on data you want to keep. See [backup and recovery](docs/deployment.md#backup-and-restore).

## Architecture

Angular, Angular Material and Tailwind CSS frontend; NestJS and TypeScript backend; Socket.IO for live updates; Nginx and Docker Compose for deployment. Node 24 and locked npm dependencies are used for development. Only the frontend publishes a host port. No external database, Redis or external runtime assets are required.

## Documentation

| Topic | Guide |
|---|---|
| Game rules (Dutch) | [Game rules](docs/game-rules.md) |
| Functional scope | [Requirements](docs/requirements.md) |
| Technical architecture | [Architecture](docs/architecture.md) |
| Engine and state transitions | [Game engine](docs/game-engine.md) · [State machine](docs/game-state-machine.md) |
| HTTP and WebSocket interface | [API](docs/api.md) |
| Presenter and projector | [Presenter](docs/presenter.md) · [Beamer](docs/beamer.md) |
| Game preparation | [Web-managed configuration](docs/configuration.md) |
| Security | [Authentication](docs/authentication.md) |
| Installation and development | [Deployment](docs/deployment.md) · [Development](docs/development.md) |
| Event operation (Dutch) | [Operator manual](docs/handleiding-leiding.md) · [Rehearsal](docs/rehearsal-checklist.md) |
| Release history and acceptance | [Roadmap](docs/roadmap.md) · [Changelog](CHANGELOG.md) · [Release checklist](docs/release-checklist.md) · [M05 evidence](docs/M05-EVIDENCE.md) |

## Contributing and licensing

Use GitHub issues and pull requests for proposed fixes; see [contributing](CONTRIBUTING.md) and [security reporting](SECURITY.md). Use fictional words and isolated test environments in examples, screenshots and reports. Do not include production credentials, real answers or private journals in issues or PRs. Report security-sensitive findings privately to the maintainers rather than publishing exploit details in an issue.

A public repository is not in itself an open-source licence. No project licence has been selected; contact Scouting Weurt before assuming permission to redistribute or reuse the code or branding.
