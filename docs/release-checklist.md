# Release checklist — v1.1.0 feature set

## Recorded implementation validation

PR [#19](https://github.com/ScoutingWeurt/LingoGame/pull/19) implements [#15](https://github.com/ScoutingWeurt/LingoGame/issues/15) and was squash merged as `6f99b8bc2b48d7b66aa17b759020d9b341d02c6f` on 17 December 2026.

- [x] [PR-head Foundation](https://github.com/ScoutingWeurt/LingoGame/actions/runs/50068563192) and [push Foundation](https://github.com/ScoutingWeurt/LingoGame/actions/runs/50068556699) passed for `8e116f0`.
- [x] [Main merge-commit Foundation](https://github.com/ScoutingWeurt/LingoGame/actions/runs/50073578626) passed.
- [x] Both the PR-head evidence and the main merge-commit logs record 30 backend Vitest tests, 1 frontend Vitest test, 20 regular Playwright tests, 1 dedicated restart recovery test and 1 secure-cookie test; zero failures.
- [x] Lint, typecheck, builds, production/development Compose checks and container health passed.
- [x] Four-round configuration scenario (5/5/6/7), twelve unique normal answers, rotating order, final scores and reset.
- [x] Persistence coverage includes two selected configurations and replay after reopening the store.

These are historical results for the specified revisions, not a fresh validation of every future commit. The original implementation evidence remains in [M05 evidence](M05-EVIDENCE.md).

## Operator / release gates

- [ ] Confirm the chosen deployment revision and green CI.
- [ ] Use private saved word pools and a separate live volume; back up both data files and the bootstrap.
- [ ] Verify configured HTTPS, WebSocket upgrade and actual projector readability.
- [ ] Follow the [rehearsal checklist](rehearsal-checklist.md) with the intended schedule and physical controls.
- [ ] Confirm recovery and rollback using a matching backup.
- [ ] Record event acceptance/signoff privately.
- [ ] If making a versioned release, align package/lockfile versions, create a reviewed tag/release and publish images only if authorized.

Package metadata still declares 1.0.0 at the reviewed revision; the v1.1.0 feature set is implemented. No GitHub Release was listed at the time of this documentation review. A live installation or merged PR does not imply a published tag/image. Do not publish real words, credentials, event journals or backups.
