# Web-managed game configuration

The authenticated presenter can prepare a rehearsal or event game at
`/presentatie/instellingen` before starting play. Settings are stored in the
persistent `/data` volume and are independent of the read-only bootstrap file.

## Configuration workflow

1. Log in to the presenter and open **Spelinstellingen**.
2. Select fixed or rotating team order and configure 3–10 rounds. Each round
   has three normal words and can use 4–7 letters.
3. Add normal words to the length-specific pools. Bulk input accepts one word
   per line and normalizes whitespace and case. Search the pools, edit existing
   words in their inputs, or delete entries.
4. Add, edit or remove Big Lingo words (12–20 letters); use the arrow buttons to reorder them. Manage the separate reserve pool in the same way, without reordering.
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

Capacity is calculated as three normal words for every configured round. A
four-round schedule therefore needs twelve selected normal words (with each
length pool satisfying its own count). Big Lingo recommends `rounds × 3`
entries, but a smaller non-empty ordered pool is allowed and is exhausted
safely. Reserve words must be distinct and use one common supported length.

## Capacity and validation

For a 5/5/6/7 schedule, provide at least six five-letter, three six-letter and three seven-letter normal words. More words increase the variety between games. The Big Lingo recommendation is twelve words (three opportunities per round); a smaller non-empty pool is allowed. All normal answers use uppercase ASCII A–Z, without spaces, digits or punctuation. Reserve words may be 4–7 letters and must all have the same length. Prepare at least three, preferably six or more, to cover repeated tiebreakers. Avoid duplicates across pools. The app validates structure and capacity, not dictionary membership.

Fixed order is red → green → gold each round. Rotating order starts with red, green, then gold in successive rounds and repeats regardless of score. Real answers belong in private word pools, not the public repository.

## Storage and clean installation

On a clean v1.1.0 installation, schema-v2 `GAME_CONFIG` is imported into the
editable model.
Subsequent startups use `/data/game-config.json` (editable configuration and its revision), with `/data/game-state.json` storing the selected plan, permutations and journal; changing the read-only JSON
does not overwrite web-managed settings. Back up both the editable file and
the game journal before replacing a rehearsal configuration. If a journal was
created with an incompatible ruleset, the backend fails safely and requires an
explicit new state directory; it never deletes the old data automatically.
Pre-v1.1.0 journals are not a supported migration source; preserve them as a
backup and initialize a clean v1.1.0 data volume explicitly.

See [deployment and backups](deployment.md#backup-and-restore) for operational recovery. A reset does not reselect words; the next explicit start does.
