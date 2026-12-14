# Deployment
Copy config/game.example.json to config/game.json before starting. Use the fictional schema-v2 example for rehearsal; an M01 empty config is no longer valid. Keep real configuration private. Optionally copy .env.example to .env and change HTTP_PORT (default 8080). From the repository root run:

    docker compose up -d --build
    docker compose ps

Point the external HTTPS reverse proxy at the published frontend port. Forward all paths unchanged, including WebSocket upgrades for /socket.io/. No hostname or certificate is needed inside the stack. Only Nginx publishes a port. Backend state belongs in the named state volume; preserve it across upgrades (do not use down -v). The game configuration is mounted read-only. Backend environment defaults: PORT=3000 (internal proxy target), GAME_CONFIG=/config/game.json, DATA_DIR=/data. Readiness checks configuration and storage access.

M02 optionally accepts GAME_CONFIG_HOST to select another read-only config file. For private commands, supply a random CONTROLLER_TOKEN of at least 32 characters outside Git; without it the game is read-only. Back up the state volume and matching private config together before upgrades. See [storage and recovery](game-engine.md).
