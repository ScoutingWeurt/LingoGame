# Presenter interface

`/presentatie` is the Dutch, PIN-protected operator interface. It restores a valid session after refresh, listens to public Socket.IO updates and refreshes the authenticated controller snapshot on change, reconnect or conflict. Mutations use UUIDs and the latest revision; the server owns all attempts, timers, scores, inventory and phase transitions.

The presenter shows team scores and scheduled team, private answers, phase-dependent controls for starting and stopping, guesses, steals, physical ball registration, Big Lingo timer and assessment, round results, tiebreaker and winner. Pending commands and connection loss prevent new gameplay mutations. A stale revision triggers a refresh rather than silently replaying the action in a different phase.

Manual score corrections require a reason. Undo and reset are explicit actions; confirmed reset returns to the lobby, keeps saved settings and does not select words until the next explicit start. Reset cannot be undone into the previous game.

Before starting, open **Spelinstellingen** from the lobby. Configure 3–10 rounds, lengths of 4–7 letters and fixed or rotating team order; manage and save private word pools. The backend locks configuration writes outside the lobby. The private settings route itself is not a separate administrator role. See [configuration](configuration.md).

Physical buzzers and balls are manually registered, not electronically connected. Open the independent public [beamer](beamer.md) in another browser window or device. See the [Dutch operator manual](handleiding-leiding.md) for operation and [authentication](authentication.md) for session behavior. If the backend restarts, log in again and verify the restored state before continuing.
