# Technical architecture

LingoGame consists of an Angular frontend (Angular Material and Tailwind CSS) and a NestJS TypeScript backend, with locked npm dependencies. Node 24 is the runtime baseline. See [development](development.md) for tooling.

## Runtime topology

```mermaid
flowchart LR
  P[Presenter browser] --> R[HTTPS reverse proxy]
  B[Public beamer browser] --> R
  R --> N[Nginx frontend :8080]
  N --> A[NestJS backend :3000]
  A --> J[(game-state.json)]
  A --> E[(game-config.json)]
  C[Read-only bootstrap game.json] --> A
```

The reverse proxy is supplied by the deployment operator. Nginx serves the Angular SPA, proxies `/api/` and `/socket.io/` to the internal backend, and supports WebSocket upgrades. Only the frontend publishes a host port. Both production containers run as non-root. Compose provides an internal game network and persistent state volume; no database or Redis is required.

## Game and persistence

The backend is authoritative for [game rules](game-rules.md), scores, time, letter feedback and transitions. The explicit [state machine](game-state-machine.md) includes word stealing, big-word answering and tiebreaker phases. Pause/resume changes timer status rather than inventing a separate phase.

One backend process owns the named volume mounted at `/data`. The read-only `/config/game.json` supplies bootstrap settings; subsequent web edits are persisted to `/data/game-config.json`, separately from `/data/game-state.json`. The latter contains the selected plans and command journal. Configuration updates share the game-command queue; gameplay mutations are serialized, revision-checked, idempotent by command ID, and durably committed by atomic replacement before broadcasting. Replay uses stored selected configurations, permutations, deadlines and configuration fingerprint to restore state. Unknown or incompatible storage fails closed; see [game engine](game-engine.md). Do not run multiple writers against the same volume.

## Security and realtime

The public beamer reads the public REST projection and receives public Socket.IO notifications. The presenter authenticates with a backend PIN and a server-managed session, and requests a separate private snapshot. Commands use authenticated HTTP with CSRF protection, UUID and revision; sockets do not accept mutations. Reconnect refreshes authoritative state. The public projection omits private answers and only exposes big-word arrangements during permitted phases; solved words may be disclosed in result phases. Editable word pools are only available through authenticated configuration endpoints. See [API](api.md) and [authentication](authentication.md).

## Deployment and validation

The actual hostname is deployment configuration, never part of game logic. Private configuration, secrets and state backups must remain outside Git. CI validates locked installs, lint, type checks, unit tests, builds, Compose and Playwright, with dedicated restart and secure-cookie runs. See [deployment](deployment.md), [M05 evidence](M05-EVIDENCE.md) and [release checklist](release-checklist.md). Registry publication and venue acceptance are not implied by CI success.
