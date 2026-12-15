# M04 validation evidence

> Historical milestone evidence. Statements about pending work describe that milestone at the time of testing; see [M05 release validation](M05-EVIDENCE.md) and the [current release checklist](release-checklist.md) for subsequent results.

Implementation commit: `1b6baba` (rebased directly onto `origin/main`).

The beamer is implemented as a public Angular service/component with revision-
aware REST and Socket.IO synchronization, permanent scoreboard, phase-specific
Dutch presentation, server-deadline countdown rendering and safe big-word
visibility.

Fresh isolated Docker Compose run completed with both containers healthy and a
new frontend image. The matching Microsoft Playwright v1.66.0 container ran
the complete browser suite: **13 discovered, 13 passed, 0 failed, 0 skipped**
(5 foundation, 4 presenter, 3 beamer and 1 two-context integration test).
Beamer viewport checks passed at 1920×1080 and 1280×720, with screenshots
retained under Playwright `test-results`.

Backend validation passed: lint, typecheck, build and **15/15 Vitest tests**.
Frontend validation passed: typecheck, build and **1/1 Vitest test**. Frontend
Biome lint completed with 9 existing warnings and no errors.

Historical M03 failures are not reused as M04 evidence. The two-context full
three-round simulation and phase-by-phase public visibility assertions remain
future release gates and were not claimed as passed.

Known limitations: the complete nine-word, three-round presenter-driven
simulation and exhaustive phase-specific public visibility matrix remain M05
release gates and were not claimed as passed.
