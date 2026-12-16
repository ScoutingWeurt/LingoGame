# Changelog

## Unreleased — configurable game preparation

- Added authenticated Dutch **Spelinstellingen** for rounds, team order,
  reusable normal-word pools, ordered Big Lingo words and tiebreaker reserves.
- Starting a game validates the saved draft, selects normal words without
  replacement and persists the immutable plan and Big Lingo layouts.
- Editable settings and word pools survive reset and backend/container restart;
  active-game edits are rejected by the backend.

## Unreleased — gameplay flow correction

- Big Lingo now uses an independent ordered `bigWords` pool and remains active
  until solved; opportunities occur after every normal word.
- Corrected grab-bag progression: green and red first balls end drawing, while
  only gold as the first ball permits one second draw.
- Big Lingo exclusions reset per opportunity and persistence journals record the
  new ruleset and independent arrangements.

## 1.0.0 — release candidate

Initial implementation merged in PRs #6–#10.

### Unreleased projector fix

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

The final implementation PR passed hosted CI. Application metadata is 1.0.0; the final tag, image publication, deployment and real event acceptance are not asserted here. See [release checklist](docs/release-checklist.md).
