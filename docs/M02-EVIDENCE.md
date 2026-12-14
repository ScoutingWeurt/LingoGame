# M02 validation — 2026-12-14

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
