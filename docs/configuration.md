# Web-managed game configuration

The authenticated presenter can prepare a rehearsal or event game at
`/presentatie/instellingen` before starting play. Settings are stored in the
persistent `/data` volume and are independent of the read-only bootstrap file.

## Configuration workflow

1. Log in to the presenter and open **Spelinstellingen**.
2. Select fixed or rotating team order and configure 3–10 rounds. Each round
   has three normal words and can use 4–7 letters.
3. Add normal words to the length-specific pools. Bulk input accepts one word
   per line and normalizes whitespace and case.
4. Add the ordered Big Lingo pool (12–20 letters) and private reserve words.
5. Save the draft and resolve blocking validation messages. Warnings (for
   example, a Big Lingo pool smaller than `rounds × 3`) may be saved, but the
   selected pool is exhausted safely during play.
6. Return to the lobby and start the game. Starting performs validation again,
   selects normal words without replacement, and persists the resulting plan.

Configuration writes are authenticated and CSRF-protected. The backend locks
the editable configuration once the game leaves the lobby. A confirmed reset
returns to the lobby without deleting saved pools; the next start creates a
new random normal-word plan. The configuration remains authoritative after a
restart and container recreation.

## Bootstrap migration

On first startup, schema-v2 `GAME_CONFIG` is imported into the editable model.
Subsequent startups use `/data/game-config.json`; changing the read-only JSON
does not overwrite web-managed settings. Back up both the editable file and
the game journal before replacing a rehearsal configuration. If a journal was
created with an incompatible ruleset, the backend fails safely and requires an
explicit new state directory; it never deletes the old data automatically.
