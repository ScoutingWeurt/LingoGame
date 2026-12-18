# Presenter authentication

The presenter uses a backend-only PIN and a process-local server-managed session. Configure `PRESENTER_PIN` (4–12 digits; prefer a longer random PIN) and `SESSION_SECRET` (at least 32 random characters). Neither belongs in the frontend, game configuration or Git. Invalid environment values can prevent startup; without valid authentication configuration, private endpoints fail closed. The secret is required by the current configuration; session identifiers are independently generated using cryptographic randomness.

Successful login issues an HttpOnly `lingo_session` cookie and a readable `lingo_csrf` cookie, both SameSite=Strict. Commands, configuration saves/validation and logout must echo the session CSRF token in `X-CSRF-Token`. The PIN is not stored in browser storage. Sessions expire after eight hours by default (`SESSION_TTL_MS=28800000`) or logout. A restart invalidates all sessions while preserving game state.

Five failed attempts from a server-observed client address within the default 15-minute window are rate limited (`AUTH_RATE_LIMIT_WINDOW_MS=900000`). Arbitrary forwarded client-IP headers are not trusted. Behind a shared proxy, clients can share the same observed address and rate-limit bucket; this is not a distributed authentication system.

Production **Compose** defaults to `COOKIE_SECURE=true`. Keep it enabled behind HTTPS even if TLS terminates at an external reverse proxy. The bare backend environment schema defaults to false, so explicitly configure secure cookies if running outside Compose. Only isolated HTTP tests should disable secure cookies or shorten session/rate-limit windows.

The `/api/config` endpoints require a presenter session; writes additionally require the lobby phase. Public snapshots, the beamer and public Socket.IO updates are unauthenticated by design. They must not be used to carry secrets. There is no bearer-token or socket mutation mechanism. Treat the presenter device, private configuration, journal, backups and logs as sensitive. Do not expose the backend port directly. Restrict network exposure to the intended audience where possible.

For deployment see [deployment](deployment.md); for observed validation see [release checklist](release-checklist.md). This is a single-event system, not a general-purpose multi-user identity platform.
