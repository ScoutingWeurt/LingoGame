# M05 release validation evidence

> Historical evidence for the initial implementation. See the [current release checklist](release-checklist.md) for v1.1.0-scope validation and [configuration guide](configuration.md) for the current preparation workflow.

## Branch and scope

`feature/m05-release` was created directly from `origin/main` after PR #9 was
merged (`aa69712`). No old M04 commits were used as branch ancestry.

Release implementation commit: `0be3d61`.
Application/security correction commit: `d2e3a04`; CI orchestration correction:
`400f308`.

CI orchestration correction: the regular browser suite now excludes the
recovery and secure-cookie tests; recovery runs separately with a 120-second
ready-marker bound and an explicit restart-complete handshake; secure cookies
run against a separate `COOKIE_SECURE=true` Compose stack. Diagnostics are
printed on failure and uploaded as workflow artifacts.

## Fresh validation run

The final stack was started as fresh isolated Compose project `m05final` with the fictional
schema-v2 configuration, an isolated PIN, an ephemeral session secret and
`COOKIE_SECURE=false` for HTTP-only test traffic. Both containers built and
became healthy; the backend remained unpublished and both runtime users were
non-root.

Commands executed:

```text
docker compose -p m05final up -d --build --wait
docker compose config -q
docker compose -f compose.yaml -f compose.dev.yaml config -q
backend: npm ci && npm run lint && npm run typecheck && npm test && npm run validate-config
frontend: npm ci && npm run lint && npm run typecheck && npm test && npm run build
Playwright v1.66.0 container: npx playwright test e2e
```

Results:

- Backend Vitest: **15 passed, 0 failed** (2 files).
- Frontend Vitest: **1 passed, 0 failed** (1 file).
- Playwright: **18 discovered, 18 passed, 0 failed, 0 skipped**.
  - 1 authentication regression test (expiry, CSRF, forwarding-header bypass,
    Socket.IO privacy and logout)
  - 3 beamer tests
  - 1 presenter/beamer realtime integration test
  - 5 foundation tests
  - 4 presenter tests
  - 1 refresh/recovery test
  - 1 complete three-round game
  - 1 production-cookie attribute test
  - 1 repeated tiebreaker and reserve-shortage resolution
- The final split orchestration was also executed independently: regular suite
  **16 discovered, 16 passed, 0 failed, 0 skipped**; dedicated restart recovery
  **1/1 passed**; dedicated secure-cookie validation **1/1 passed**. These are
  separate runs of the current workflow structure, not historical results.
- Backend/frontend lint, type checking and production builds passed. Frontend
  Biome reports 9 non-blocking existing warnings and no errors.
- Production and development Compose configuration validation passed.
- Backend restart orchestration passed: a paused timer and private state were
  recovered after restart; the presenter session was intentionally invalidated
  and required login again.
- The hosted-style orchestration starts the Playwright container in the
  background, waits for a non-secret `restart-check` marker, restarts the
  backend container, waits for readiness, signals restart completion and waits for the dedicated recovery test. The marker is ignored by
  Git and never contains an event answer.
- Secure-cookie behavior was separately executed with `COOKIE_SECURE=true`;
  the session cookie was HttpOnly, SameSite=Strict and Secure.
- Screenshots were captured by the beamer and presenter Playwright tests under
  `frontend/test-results/` (lobby, 1920×1080, 1280×720 and mobile coverage).
- The final score assertion was rerun after the last test-only commit: **1/1
  complete-game test passed**, with final scores `[35, 9, 19]` and the
  authoritative winner selected.

## Release-gate coverage

The complete browser game covers all three rounds, all nine normal words,
rotating teams, incorrect and correct guesses, scoring, timer pause/resume,
successful and unsuccessful stealing, green/red/gold draws, two-draw limits,
30/60-second Big Lingo, exclusion, round transitions, final standings and
winner selection. The separate tiebreaker scenario covers tied participants,
two reserve-word cycles, separate tiebreak scores, unchanged regular scores,
and explicit shortage resolution.

Authentication coverage includes invalid/valid PINs, five-attempt limiting and
expiration, session restoration, logout invalidation, CSRF failures, anonymous
controller/command/reset denial, bearer-token rejection, cookie attributes and
public/private information boundaries.

## Configuration and security

`backend/src/validate-config.ts` validates schema-v2 structure, word lengths,
reserve lengths/uniqueness, duplicate answers, teams/colors, scoring and ball
inventory. Production uses a 15-minute rate-limit window and secure cookies by
default. CI also shortens the session TTL and rate-limit window for isolated authentication tests, and disables Secure only for its HTTP stack. The separate secure-cookie stack enables Secure. Production defaults remain eight hours, 15 minutes and Secure cookies under Compose.

## Remaining manual gates

Automated software cannot verify the real projector viewing distance, physical
buzzer wiring or physical ball inventory. A practical rehearsal using
[docs/rehearsal-checklist.md](./rehearsal-checklist.md), final private event
configuration validation, HTTPS reverse-proxy verification and operator signoff
remain mandatory before final live acceptance and release publication. An isolated rehearsal deployment is required to perform those checks. No release tag, image
publication or production deployment was performed.

## Hosted validation update

The final PR #10 head `e2f1c80` passed [Foundation run 49560485824](https://github.com/ScoutingWeurt/LingoGame/actions/runs/49560485824). The PR was merged into main as `8f54d84`. This verifies the final PR-head workflow, not a separate run against the squash commit or a live deployment. The local counts above remain historical evidence.
