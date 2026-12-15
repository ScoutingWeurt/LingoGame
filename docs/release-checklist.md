# Release checklist v1.0.0

## Recorded implementation validation

PR #10 is merged (merge commit `8f54d84`). The PR head passed [hosted CI](https://github.com/ScoutingWeurt/LingoGame/actions/runs/49560485824). These checks record implementation evidence, not a fresh run against every future release commit.

- [x] Locked installation, lint, typecheck, unit tests and builds.
- [x] Production and development Compose validation.
- [x] Healthy non-root containers and writable persistent state.
- [x] Foundation, presenter, beamer and complete-game browser scenarios.
- [x] Authentication, dedicated restart recovery and secure-cookie validation.
- [x] Hosted CI passed for the final implementation PR.

## Final release gates (not yet verified here)

- [ ] Hosted CI green on the chosen release revision.
- [ ] Private event configuration validated and backed up; no real answers in Git.
- [ ] HTTPS rehearsal deployment and WebSocket upgrade verified.
- [ ] Practical projector, physical controls and complete game rehearsal; see [rehearsal checklist](rehearsal-checklist.md).
- [ ] Operator manual reviewed, recovery and rollback checked.
- [ ] Production acceptance and release signoff.
- [ ] Publish tag/release and images if authorized.

Use an isolated rehearsal configuration and volume before live use. Record the actual chosen revision and results. Do not publish production credentials, private answers, journals or backups. A merged implementation is not proof of a live deployment or published release.
