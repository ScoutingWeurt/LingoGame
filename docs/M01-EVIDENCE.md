# M01 validation — 2026-12-14

> Historical milestone evidence. Statements about pending work describe that milestone at the time of testing; see [M05 release validation](M05-EVIDENCE.md) and the [current release checklist](release-checklist.md) for subsequent results.

Local Docker Desktop 4.100.1, Engine 29.9.3, Compose 5.7.1. Initialized the private game config from the example. No production deployment or registry publication.

| Check | Observed result |
|---|---|
| docker compose config -q | Passed |
| docker compose -f compose.yaml -f compose.dev.yaml config -q | Passed; dev stack also started healthy on port 18089, and curl through Angular returned {"status":"ready"}. Live source edits not exercised. |
| docker compose up -d --build --wait | Production builds completed; both services healthy |
| npm ci in each Docker build | Passed |
| npm run lint and npm run typecheck in development stages | Passed for both apps after correcting Nest ESM/Node typings |
| npm test | Backend: 1 passed. Frontend: 1 passed. |
| npm run e2e against the published Nginx port | Playwright Chromium: 4 passed; rendered Dutch headings at all three direct URLs, live and ready JSON responses, WebSocket-only Socket.IO handshake |
| docker compose exec -T SERVICE id -u | Backend 1000, frontend 101 |
| touch /data/.probe followed by removal inside backend | Passed as runtime user |
| docker inspect backend HostConfig.PortBindings | Empty object; only frontend publishes 8080 |
| git check-ignore | Private game config and .env excluded |

The first public image pull hit a Docker Desktop credential-helper error. Anonymous pulls with an empty temporary Docker client configuration worked. A host-side Playwright bootstrap attempt failed; the successful browser run used the matching Playwright container instead. External TLS and production DNS were not tested.
