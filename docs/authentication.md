# Presenter authentication

The presenter uses a backend-only PIN and a server-managed session. Set `PRESENTER_PIN` to a 4–12 digit value and `SESSION_SECRET` to at least 32 random characters. Neither value belongs in the frontend, game configuration or Git. Missing values fail closed: login and private endpoints return 403.

Successful login sets an HttpOnly, SameSite=Strict `lingo_session` cookie and a non-HttpOnly CSRF cookie. State-changing requests must echo the CSRF value in `X-CSRF-Token`; the PIN is never stored in browser storage. Sessions expire after eight hours or logout. Five failed attempts from one server-observed client address in a 15-minute window are rate limited. `AUTH_RATE_LIMIT_WINDOW_MS` is configurable for deterministic isolated tests but remains 900000 by default. The backend does not trust arbitrary forwarding headers. Set `COOKIE_SECURE=true` when TLS is terminated directly for this service; an external reverse proxy should preserve same-origin cookies and WebSocket upgrades.

The session map is intentionally process-local for the single-container deployment. A backend restart logs presenters out, while game state remains in the persistent volume. M03 does not expose the temporary bearer token from M02. Public game snapshots, `/beamer` and Socket.IO public updates remain unauthenticated.
