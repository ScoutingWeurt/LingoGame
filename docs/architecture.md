# Technische architectuur

Angular + Angular Material + Tailwind frontend; NestJS TypeScript backend; Socket.IO voor realtime updates. Selecteer stabiele compatibele versies en pin dependencies. Eén repository, frontend/ en backend/. Backend is autoritatief voor spelregels, tijd en score. Expliciete state machine: LOBBY, WORD_READY, WORD_PLAYING, WORD_RESULT, BALL_DRAW, BIG_WORD_READY, BIG_WORD_PLAYING, BIG_WORD_RESULT, ROUND_RESULT, GAME_FINISHED. Pauze is timerstatus.

Persistente JSON-opslag op Docker volume, atomische writes, geserialiseerde mutaties, command-id deduplicatie en revisienummer. Bewaar deadlines en resterende pauzetijd, herstel bij restart. Configuratie read-only mount, valideer bij startup. GameState, Team, Round, LingoWord, BigLingoWord, GrabBag, BallDraw, TimerState, GameEvent, ScoreTransaction. Undo via consistente state-transactie; audit scorecorrecties.

Publieke DTO bevat geen geheime antwoorden, ook niet via sockets of frontend bundle. PIN vanuit secret/config, rate limiting, veilige sessie, autorisatie voor ieder muterend REST/socket-commando. Reconnect haalt snapshot op. Same-origin API en sockets.

## Docker
Frontend multi-stage build met Nginx op 8080, proxy /api en /socket.io naar interne NestJS service op 3000 (WebSocket upgrade); SPA fallback. Backend multi-stage non-root, health endpoint /api/health. Compose netwerk, backend geen publieke poort, restart unless-stopped, persistent volume /data, config/game.json read-only. Frontend eveneens non-root. .env.example zonder geheimen; echte config en .env gitignored. Docker Compose dev en productie; GH Actions CI en GHCR publicatie, handmatige deployment. Start: docker compose up -d --build. Externe reverse proxy verzorgt HTTPS; tijdelijk lingo.vanrijsbergen.online, geen hardcoded host. Lokale toegang mogelijk mits host bereikbaar.

## Tests
Vitest voor letterfeedback (dubbele letters), shuffle, scoring, state machine, timer, bag en undo. Playwright voor beamer/bediening, autorisatie, reconnect en volledig spel. Test herstart met volume en actieve/gepauzeerde timer. Geen definitieve deployment zonder proefspel.

## Aanvullende spelstatus
Ondersteun overnamefase vóór antwoordonthulling, beslissingsronde, uitsluiting per team per ronde voor groot Lingo, persistent anagram inclusief groene-balmutaties en configureerbare voorraad. Rode/gouden ballen terugleggen, groene niet. Volg game-rules.md; open regels niet hardcoderen.

M02 implementation: [game engine](game-engine.md), [state transitions](game-state-machine.md), [HTTP and Socket.IO contracts](api.md).
