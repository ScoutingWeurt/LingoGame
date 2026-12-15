# Release checklist v1.0.0

## Automated gates

- [ ] Locked dependency installation, lint, typecheck, unit tests and builds.
- [ ] Production and development Compose validation.
- [ ] Healthy non-root containers with persistent state.
- [ ] Foundation, presenter, beamer and complete-game Playwright suites.
- [ ] Authentication, restart, persistence and reconnect suites.
- [ ] Hosted GitHub Actions green for the release commit.

## Manual gates

- [ ] Practical projector and physical-control rehearsal completed; see
      [rehearsal-checklist](./rehearsal-checklist.md).
- [ ] Final private event configuration validated and backed up.
- [ ] HTTPS reverse proxy and WebSocket upgrade verified.
- [ ] Operator manual reviewed and emergency rollback practiced.

Do not create the `v1.0.0` tag, publish images or deploy until every applicable
gate is checked and the pull request is merged.
