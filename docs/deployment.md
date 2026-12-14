# Deployment
Copy config/game.example.json to config/game.json before starting. The empty rounds array is intentional. Keep real configuration private. Optionally copy .env.example to .env and change HTTP_PORT (default 8080). From the repository root run:

    docker compose up -d --build
    docker compose ps

Point the external HTTPS reverse proxy at the published frontend port. Forward all paths unchanged, including WebSocket upgrades for /socket.io/. No hostname or certificate is needed inside the stack. Only Nginx publishes a port. Backend state belongs in the named state volume; preserve it across upgrades (do not use down -v). The game configuration is mounted read-only. Backend environment defaults: PORT=3000 (internal proxy target), GAME_CONFIG=/config/game.json, DATA_DIR=/data. Readiness checks configuration and storage access.
