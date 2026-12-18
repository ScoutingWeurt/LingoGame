# Functional requirements

The authoritative gameplay specification is [game-rules.md](game-rules.md). The initial feature set is implemented; see the [release checklist](release-checklist.md) for acceptance rather than treating this document as test evidence.

## Game

Three teams, 3–10 configurable rounds, three scheduled normal words per round (4–7 letters, repeated lengths allowed), fixed or rotating team order, five guesses and 180 seconds per normal word. The first letter is provided. Score by attempt, permit one steal per other eligible team, register physical ball draws, and offer a long anagram after every normal turn until the independent pool is exhausted. The big-word timer is 30 seconds or 60 seconds at the operator's choice. Keep exclusions, inventory, scores and timer state on the server. Resolve tied leaders using separate reserve words and separate tiebreaker scores.

## Game preparation

An authenticated operator can manage normal, Big Lingo and reserve word pools in the lobby; validate capacity and save settings; and start an immutable randomly selected normal plan without repeated answers. Big Lingo uses its configured order. Settings persist across reset and restart. The backend rejects configuration writes outside the lobby. One active game per deployment; multiple independent lobbies are planned, not implemented.

## Screens

- `/`: screen selection.
- `/beamer`: public read-only 16:9 display, Scouting Weurt blue #001a82, permanent three-team scoreboard, active-team outline, clear letters, phase-specific results and fullscreen option. No private answers before their permitted disclosure.
- `/presentatie`: PIN-protected operator interface, current answers, guesses, start/pause/resume/stop, phase advancement, physical buzzer and ball registration, big-word assessment, tiebreaker, score corrections, undo and confirmed reset.

- `/presentatie/instellingen`: authenticated configuration with round schedule, team order, word pools, editing, search, bulk input, validation and save controls. The presenter link is available in the lobby; the API is authoritative for write locking.

The interface is Dutch. The operator controls phase advancement; the server handles timer expiry. No physical hardware integration or external runtime assets are required.
