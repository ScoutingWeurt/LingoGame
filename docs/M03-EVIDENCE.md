# M03 validation

> Historical milestone evidence. Statements about pending work describe that milestone at the time of testing; see [M05 release validation](M05-EVIDENCE.md) and the [current release checklist](release-checklist.md) for subsequent results.

Validation run 2026-12-15: backend lint, typecheck, 15 Vitest tests and production build passed in Docker; frontend typecheck, 1 Vitest test and production build passed. Compose production build and health checks passed with a fictional config, `PRESENTER_PIN=1234`, an ephemeral-format `SESSION_SECRET` and port 18096. Through Nginx, wrong PIN returned 401, correct PIN returned 201 with HttpOnly/SameSite session and CSRF cookies, session restoration returned authenticated state, and logout returned `authenticated:false`. Backend/frontend ran healthy as non-root containers and the backend data volume was writable without a published backend port. Existing Playwright smoke tests: 5 passed (three routes, health, Socket.IO and anonymous private-state denial). The new browser-driven presenter tests are checked in but were not executed locally because the host lacks the Playwright CLI.

## CI correction

Hosted run 49513802646 failed because the Compose test stack had no presenter PIN or session secret. The PIN schema also contained a double-escaped `\\d` pattern, rejecting the valid test PIN. The workflow now writes an isolated `1234` PIN and a fresh 32-byte secret to `GITHUB_ENV`, sets `COOKIE_SECURE=false` only for HTTP tests, and makes the PIN available to Playwright. Production Compose defaults keep secure cookies enabled.

The new `frontend/e2e/presenter.spec.ts` covers invalid/valid PINs, reload/session restoration, logout, starting a game and word, and a 390x844 viewport screenshot. The complete three-round simulation, restart/session-expiry matrix and hosted CI rerun remain pending. No production deployment or image publication was performed.

## Latest correction run

The matching `mcr.microsoft.com/playwright:v1.66.0-noble` container installed
dependencies with `npm ci` and executed all nine tests through the Compose web
network. Foundation tests passed (5/5); presenter tests passed 3/4. The
remaining failure is the browser click on `Start woord`: the backend accepts
the equivalent authenticated command through its API, but the rendered
presenter remains in `WORD_READY`. This is an outstanding frontend command
synchronization defect, not a passing validation result.

## Current functional correction

The failing browser environment is plain HTTP (`http://frontend:8080`). The
presenter previously called `crypto.randomUUID()` directly for command IDs;
the instrumented run identified this as the browser-side failure point when
the API command was attempted. Command IDs now use a UUID v4 helper backed by
`crypto.getRandomValues`, with no `Math.random()` fallback.

The Angular service now keeps public and authenticated snapshots separate,
uses public Socket.IO messages only as refresh triggers, guards refreshes and
command responses by revision/request epoch, blocks duplicate commands while
pending, refreshes after reconnect/success, and clears private state on logout
or session expiry. The presenter also has a server-deadline-based visual
countdown and active-team highlighting by team index.

The full-game simulation and remaining authentication/gameplay scenarios are
still outstanding and are not claimed as passed.

## Final functional correction run

With a fresh isolated Compose project and newly built frontend, the matching
Playwright container executed the full existing browser suite: **9/9 passed**
(5 foundation tests and 4 presenter tests). This verifies the UUID fix and the
presenter start-word path. It does not constitute the required nine-word,
three-round game simulation; that scenario remains a limitation.
