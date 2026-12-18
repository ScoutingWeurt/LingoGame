# Roadmap

LingoGame was developed for a Scouting Weurt Christmas event. GitHub issues track features; implementation progress is separate from release tags and deployment acceptance.

| Version | Scope | Status |
|---|---|---|
| v1.0.0 | Core game, presenter, beamer, Docker, release validation and gameplay corrections | Implemented; PRs #6–#10 and gameplay-flow PR #18 ([#17](https://github.com/ScoutingWeurt/LingoGame/issues/17)) merged |
| v1.1.0 | Configurable rounds, word lengths, team order and web-managed private word pools | Implemented; PR #19 ([#15](https://github.com/ScoutingWeurt/LingoGame/issues/15)) merged |
| v1.2.0 | Multiple isolated concurrent game lobbies | Planned; [#16](https://github.com/ScoutingWeurt/LingoGame/issues/16), open |

The initial implementation milestones are historical:

| Milestone | Scope | PR |
|---|---|---|
| M01 | Angular/NestJS foundation, Compose, health checks and CI | #6 |
| M02 | Authoritative game engine, scoring, timers, bag, persistence | #7 |
| M03 | PIN-protected presenter, live controls, corrections and undo | #8 |
| M04 | Public beamer, permanent scoreboard and synchronized phase views | #9 |
| M05 | Complete game simulation, tiebreaker, authentication and recovery validation, release runbooks | #10 |

See [release checklist](release-checklist.md) for current evidence and [M05 evidence](M05-EVIDENCE.md) for the initial release history.

v1.2.0 is a future enhancement: this version still uses one game per backend instance and a single-writer JSON volume. Database selection and multi-lobby architecture are not implemented or committed decisions.
