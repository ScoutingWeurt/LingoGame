# M02 validation — 2026-12-14

> Historical milestone evidence. Statements about pending work describe that milestone at the time of testing; see [M05 release validation](M05-EVIDENCE.md) and the [current release checklist](release-checklist.md) for subsequent results.

Local validation used the fictional example config, an isolated Compose project named m02-validation on HTTP port 18092, and no production services.

| Command / check | Observed result |
|---|---|
| npm ci, npm run lint, npm run typecheck, npm test, npm run build in clean Node 24 Alpine containers for backend and frontend | Both locked installs, lint, type checks and production builds passed. Frontend: 1 Vitest test passed. Backend: 13 passed in the clean run; after adding snapshot coverage, the final backend Vitest run passed 14. |
| docker compose -p m02-validation config -q; docker compose -p m02-validation -f compose.yaml -f compose.dev.yaml config -q | Both passed. |
| docker compose -p m02-validation up -d --wait --build | Both production images built; both containers became healthy. |
| Authenticated POSTs through Nginx: advance, start; docker compose -p m02-validation restart backend; GET /api/game | Recovered WORD_PLAYING with identical absolute deadline and revision on the named volume. |
| BASE_URL=http://localhost:18092 npm run e2e in Playwright Chromium container | 5 passed: three route renders, proxied live/ready and WebSocket handshake, public snapshot and unauthenticated access denial with unchanged revision. |
| git diff --check | Passed. |

The deterministic backend tests cover a complete nine-word game with a repeated tiebreak, illegal transitions, scoring, steals, bag and anagram changes, expired versus submitted commands, paused restart, command deduplication, undo, public projection, and rejection of corrupt storage. The first implementation type-check found a feedback-array inference error; it was corrected before the successful runs. Biome required parameter-decorator parsing for Nest handlers.

Limits: tested locally, not against production TLS or physical hardware. The journal is single-writer. PIN sessions and finished screens remain future milestones. No image was published and no production deployment was performed.

## Pre-merge corrections — 2026-12-15

| Locally executed validation | Result |
|---|---|
| npm run lint, npm run typecheck, npm test, npm run build in both Docker development stages | Passed. Backend: 15 Vitest tests; frontend: 1. |
| docker compose config -q and docker compose -f compose.yaml -f compose.dev.yaml config -q | Both passed. |
| docker compose -p m02check up -d --build --wait; docker compose -p m02check restart backend; docker compose -p m02check up -d --wait | Both production images built; both services healthy after startup and restart. |
| npm run e2e against the isolated stack through Nginx | 5 Playwright tests passed, including denial of a well-formed confirmed reset without authorization and no revision change. |
| Authenticated advance, start and confirmed reset via Nginx; restart backend and compare public snapshots | Full snapshot, including lobby phase, stopped timer and revision, identical before and after restart. |
| git diff --check | Passed. |

Backend regressions exercised ready, playing, answering, deadline expiry before and after the expiry commit, unsuccessful and solved result projections, final-draw retention, reset confirmation, duplicate reset receipts, replayed permutations and the undo boundary. Validation was local; no production deployment or image publication.
