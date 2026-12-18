# Game API
GET /api/game returns the public snapshot. Socket.IO emits the same payload as game:update on connection and after each committed mutation. Reconnect or GET to resynchronize; order by revision. Round and scheduled word numbers are one-based; team IDs are zero-based. Fields include `round`, `roundsTotal`, `wordNumber`, phase, teams and scores, active scheduled team, winner, deadline and remainingMs. Normal phases add hints and guesses with position colors; results reveal the completed word. The independent Big Lingo pool is represented only by `bigIndex`, `bigTotal`, `bigSolvedCount` and `bigRemaining`; the full pool and future answers are never included. Only BIG_WORD_PLAYING (before expiry) and BIG_WORD_ANSWERING include anagram positions. BIG_WORD_READY and BIG_WORD_RESULT omit the arrangement. A successful big result includes answer; an unsuccessful one does not. Tiebreak phases add participants, separate points and reserve shortage status.

GET /api/game/controller adds currentAnswer, bigAnswer, full state and the event journal. POST /api/game/commands takes a JSON envelope with id (UUID), revision (last observed integer) and action. Success returns the private snapshot. An exact retry is acknowledged without repeating effects; conflicting ID reuse, stale revision and illegal commands return 409. Invalid command envelopes and rule violations currently return 409 from the command handler; malformed HTTP/JSON requests may be rejected earlier by the HTTP framework. Errors use Nest HTTP error envelopes. Socket clients cannot mutate state.

Private controller snapshots and commands require an authenticated presenter session. Login with `POST /api/auth/login` using the configured PIN; the server issues an HttpOnly `lingo_session` cookie and a CSRF cookie/token. State-changing requests must send `X-CSRF-Token`. The former M02 bearer-token mechanism is removed.

| action.type | Additional fields | Use |
|---|---|---|
| advance | none | Advance results, end steals or draws, or leave lobby (validate and select a fresh plan) |
| start | seconds optionally 30 or 60 for big only | Start ready word |
| pause / resume / stop | none | Control playing timer |
| guess | word: string | Normal, selected steal, or reserve answer |
| buzz | team: 0–2 | Select eligible steal or big-word team |
| assess | correct: boolean | Explicitly judge big-word answer |
| draw | color: green, red or gold | Record physical ball |
| adjust | team, signed integer points, nonempty reason | Manual score transaction |
| undo | none | Restore preceding undoable transition |
| reset | confirm: true | Return to lobby, preserve saved settings |
| resolve | team | Resolve reserve shortage |

The server alone emits expire journal actions. Each journal entry adds at (Unix ms) to the command envelope; its resulting revision is the entry revision plus one.

Presentation fields are shared by HTTP and Socket.IO. Team references are zero-based. buzzerTeam identifies the pending respondent; successfulTeam identifies the successful normal, steal or reserve guess. Word and big result phases report pointsAwarded (zero on failure). Big phases include bigSolved, bigWinner and excludedTeams. eligibleTeams lists teams not disqualified from the current big display or steal, not permission to buzz outside a playing/steal phase. timerStatus is running, paused, stopped, or expired while the expiry transition is pending. Tiebreaks include one-based tieRound and participantNumber.

During draws, drawHistory contains only the current word’s registered colors, teams and effects (stop, none, letters_corrected, already_aligned). latestDraw is null before the first registration. remainingDraws becomes zero when the phase ends. The same summary remains available during the following big display or round result, including when a final red or second ball caused that transition. It does not disclose letter positions.

To reset, send the usual authenticated command envelope with action **{"type":"reset","confirm":true}**. Missing or false confirmation is invalid. No separate public or socket reset endpoint exists. Reset does not select a new plan.

Presenter authentication uses `POST /api/auth/login` with `{pin}`. It sets an HttpOnly `lingo_session` and readable `lingo_csrf` cookie. `GET /api/auth/session` restores a session after refresh; `POST /api/auth/logout` clears it. Add `X-CSRF-Token` to logout and command requests. Five failed PIN attempts per server-observed client address within the default 15-minute window are rate limited. Sessions expire after eight hours by default and are invalidated on backend restart; see [authentication](authentication.md). Private snapshots and mutations do not accept the former bearer token.


## Configuration API (v1.1.0 scope)

All endpoints require the authenticated presenter session. POST and PUT require the session CSRF header.

| Method and path | Request | Response |
|---|---|---|
| GET /api/config | none | `{revision, config, validation}` |
| POST /api/config/validate | editable config object | `{config, validation}` (normalized; no save) |
| PUT /api/config | `{revision, config}` | updated snapshot |

The configuration revision is independent of the game command revision. The editable object has `schemaVersion: 1`, three `teams` (name/color), `teamOrder` (fixed or rotating), `rounds` (array of objects with integer length 4–7, 3–10 entries), `normalWords` (length-keyed arrays of uppercase ASCII words), `bigWords` (ordered 12–20-letter pool) and `reserves` (same-length 4–7-letter words). See [configuration guide](configuration.md).

Validation returns `valid`, `issues` (path, message, blocking), `required`, `available` and `recommendedBig`. Structurally valid drafts with insufficient capacity can be saved but cannot start a game. Invalid schema and stale revisions return 409; a save outside LOBBY or a missing/invalid CSRF token returns 403. Missing/expired sessions return 401 when authentication is configured. Configuration changes are serialized with game start and do not expose pools through public game updates. Reload the configuration after a conflict; do not retry an obsolete full-object write automatically.

## Health

GET /api/health/live returns liveness; GET /api/health/ready checks the bootstrap config and data directory. A failed readiness check returns 503.
