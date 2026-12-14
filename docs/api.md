# Game API
GET /api/game returns the public snapshot. Socket.IO emits the same payload as game:update on connection and after each committed mutation. Reconnect or GET to resynchronize; order by revision. Round and scheduled word numbers are one-based; team IDs are zero-based. Fields include phase, teams and scores, active scheduled team, winner, deadline and remainingMs. Normal phases add hints and guesses with position colors; results reveal the completed word. Only big-word phases include anagram positions. Tiebreak phases add participants, separate points and reserve shortage status.

GET /api/game/controller adds currentAnswer, bigAnswer, full state and the event journal. POST /api/game/commands takes a JSON envelope with id (UUID), revision (last observed integer) and action. Success returns the private snapshot. An exact retry is acknowledged without repeating effects; conflicting ID reuse, stale revision and illegal commands return 409. Malformed commands return 400. Errors use Nest HTTP error envelopes. Socket clients cannot mutate state.

Both private endpoints require Authorization: Bearer TOKEN. Set CONTROLLER_TOKEN to a random secret of at least 32 characters on the backend, never in the frontend or configuration example. If unset or short, all private requests return 403. Use TLS outside localhost. This boundary is for trusted operators until M03 adds PIN sessions.

| action.type | Additional fields | Use |
|---|---|---|
| advance | none | Advance results, end steals or draws, or leave lobby |
| start | seconds optionally 30 or 60 for big only | Start ready word |
| pause / resume / stop | none | Control playing timer |
| guess | word: string | Normal, selected steal, or reserve answer |
| buzz | team: 0–2 | Select eligible steal or big-word team |
| assess | correct: boolean | Explicitly judge big-word answer |
| draw | color: green, red or gold | Record physical ball |
| adjust | team, signed integer points, nonempty reason | Manual score transaction |
| undo | none | Restore preceding undoable transition |
| resolve | team | Resolve reserve shortage |

The server alone emits expire journal actions. Each journal entry adds at (Unix ms) to the command envelope; its resulting revision is the entry revision plus one.
