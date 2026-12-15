# Development
Initialize configuration as described in [Deployment](deployment.md). Start the watch servers with:

    docker compose -f compose.yaml -f compose.dev.yaml up --build

Open http://localhost:8080. Source directories are bind-mounted; rebuild after changing dependencies. Development proxies API and Socket.IO through Angular rather than Nginx.

Both apps use Node 24, npm and strict TypeScript. Exact tool and library versions are in their respective package manifests; npm ci installs the locked trees. Angular uses its application builder, Material and Tailwind's PostCSS plugin. Nest uses its default Express adapter and Socket.IO gateway.

In each application run npm ci, npm run lint, npm run typecheck, npm test and npm run build. Validate a private configuration with `npm run validate-config -- /config/game.json` from the backend. Against the production Compose stack, use the matching `mcr.microsoft.com/playwright:v1.66.0-noble` container, set `BASE_URL=http://frontend:8080` on the isolated web network, and run `npm run e2e` (override `PRESENTER_PIN` for the test stack).

The frontend remains a placeholder. See [Game engine](game-engine.md), [Phase diagram](game-state-machine.md), and [API](api.md) for backend development. Run backend tests from the repository checkout so the fictional configuration fixture is available.

Version selection: Angular framework, Material and CDK 22.3.3 with CLI/build 22.3.1; compiler-cli requires TypeScript >=6.0 and <6.1, so both apps use 6.0.3 rather than 7.x. Both applications use Vitest 5.1.2, supported by the Angular builder. Nest packages are aligned at 12.6.3, client/server Socket.IO at 4.8.4 and Tailwind/PostCSS integration at 4.3.5.
