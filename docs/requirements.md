# Functional requirements

The authoritative gameplay specification is [game-rules.md](game-rules.md). The initial feature set is implemented; see the [release checklist](release-checklist.md) for acceptance rather than treating this document as test evidence.

## Game

Three teams, three rounds and nine scheduled normal words (4, 5 and 6 letters), five guesses and 180 seconds per normal word. The first letter is provided. Score by attempt, permit one steal per other eligible team, register physical ball draws, and offer a long anagram between scheduled words only. The big-word timer is 30 seconds or 60 seconds at the operator's choice. Keep exclusions, inventory, scores and timer state on the server. Resolve tied leaders using separate reserve words and separate tiebreaker scores.

## Screens

- `/`: screen selection.
- `/beamer`: public read-only 16:9 display, Scouting Weurt blue #001a82, permanent three-team scoreboard, active-team outline, clear letters, phase-specific results and fullscreen option. No private answers before their permitted disclosure.
- `/presentatie`: PIN-protected operator interface, current answers, guesses, start/pause/resume/stop, phase advancement, physical buzzer and ball registration, big-word assessment, tiebreaker, score corrections, undo and confirmed reset.

The interface is Dutch. The operator controls phase advancement; the server handles timer expiry. No physical hardware integration or external runtime assets are required.
