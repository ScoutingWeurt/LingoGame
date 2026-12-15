# Presenter interface

`/presentatie` is a mobile-first Dutch controller. It restores a valid session after refresh, subscribes to public Socket.IO updates and refreshes the private controller snapshot after each command or conflict. Commands contain a UUID and the latest revision; the server remains authoritative for attempts, timers, scoring, inventory and phase transitions.

The presenter shows team scores and scheduled team throughout the game. Phase controls cover lobby start, normal guesses and timer control, steals, ball registration, big-word durations and answer assessment, and results. Authenticated answers are only shown in the private controller snapshot. Presenter controls are disabled by disconnecting from Socket.IO; commands rejected with a stale revision trigger a refresh rather than a silent retry.

Physical buzzers and balls remain manually registered by the presenter. The public beamer remains a read-only placeholder for M04.
