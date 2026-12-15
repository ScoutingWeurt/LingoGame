# Roadmap — v1.0.0

LingoGame was developed for a Scouting Weurt Christmas event. The initial implementation is complete; production acceptance remains a separate activity.

| Milestone | Scope | Implementation |
|---|---|---|
| M01 | Angular/NestJS foundation, Compose, health checks and CI | Merged in PR #6 |
| M02 | Authoritative game engine, scoring, timers, bag, persistence | Merged in PR #7 |
| M03 | PIN-protected presenter, live controls, corrections and undo | Merged in PR #8 |
| M04 | Public 16:9 beamer, permanent scoreboard and synchronized phase views | Merged in PR #9 |
| M05 | Complete game simulation, tiebreaker, authentication and recovery validation, release runbooks | Merged in PR #10 |

The final M05 PR head passed [hosted CI](https://github.com/ScoutingWeurt/LingoGame/actions/runs/49560485824). Historical milestone evidence records the tests available at each stage; [M05 evidence](M05-EVIDENCE.md) records the later validation.

## Remaining release work

- Prepare and validate the private event configuration outside Git.
- Deploy an isolated rehearsal stack and verify the actual HTTPS reverse proxy and WebSocket connection.
- Complete a full practical rehearsal with the projector, physical buzzers and balls.
- Obtain operator signoff and complete the [release checklist](release-checklist.md).
- Publish a release tag and images only when authorized; a merged PR is not itself a published release.

No additional features or future milestones are committed. Any follow-up defects can be tracked separately.
