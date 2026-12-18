# Changelog

## v1.1.0 feature set — merged 2026-12-17 (not a release tag)

- Added authenticated Dutch **Spelinstellingen** for rounds, team order,
  reusable normal-word pools, ordered Big Lingo words and tiebreaker reserves.
- Starting a game validates the saved draft, selects normal words without
  replacement and persists the immutable plan and Big Lingo layouts.
- Editable settings and word pools survive reset and backend/container restart;
  active-game edits are rejected by the backend.
- Reset preserves configuration without sampling new words; settings writes and game starts are serialized.
- Added repeated-length, two-game replay and 5/5/6/7 four-round browser coverage. [PR #19](https://github.com/ScoutingWeurt/LingoGame/pull/19).

## v1.0.0 gameplay flow correction — merged (#18)

- Big Lingo now uses an independent ordered `bigWords` pool and remains active
  until solved; opportunities occur after every normal word.
- Corrected grab-bag progression: green and red first balls end drawing, while
  only gold as the first ball permits one second draw.
- Big Lingo exclusions reset per opportunity and persistence journals record the
  new ruleset and independent arrangements.

## 1.0.0 — release candidate

Initial implementation merged in PRs #6–#10.

### Projector improvements

- The `/beamer` route now uses the complete viewport with compact widescreen
  score cards, bounded stage content and a fullscreen toggle.
- Normal Lingo displays the complete five-row grid with server-authoritative
  feedback and responsive four-, five- and six-letter tiles.
- Added viewport regression coverage and clearer local-HTTP secure-cookie login
  diagnostics for presenter operators.

- Angular presenter and public Dutch Christmas beamer views.
- Server-authoritative normal Lingo, word stealing, physical grab-bag registration, Big Lingo and reserve-word tiebreaker.
- Persistent JSON journal, revision-aware commands, timer recovery, reset, undo and manual score corrections.
- PIN-protected presenter sessions, CSRF protection, rate limiting, secure-cookie production Compose defaults and public/private state separation.
- Docker Compose deployment, read-only schema-v2 game configuration, config validator, health checks and CI.
- Complete nine-word browser game, repeated tiebreaker, authentication, restart and secure-cookie validation.
- Deployment runbook, Dutch operator manual and rehearsal/release checklists.

The original implementation and subsequent configuration merge passed hosted CI. Package metadata is still 1.0.0; entries describe merged implementation scope, not published tags or images. See [release checklist](docs/release-checklist.md).
