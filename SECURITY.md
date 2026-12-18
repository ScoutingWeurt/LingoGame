# Security and responsible reporting

LingoGame is a self-hosted, single-game application. The audience display is public by design; the presenter and editable settings require authentication. Do not expose a live game to unnecessary network access.

## Report a security issue

Please contact the Scouting Weurt repository maintainers privately. If the repository offers GitHub private vulnerability reporting, use its Security tab; otherwise ask a maintainer for an appropriate private contact channel. Do not post exploit details, real answers, credentials or private data in a public issue or pull request. Include the affected commit, expected versus actual behavior, and a minimal reproduction using fictional test data. No response-time commitment is implied by this guide.

## Deployment and private data

- Use HTTPS and secure cookies. Choose a private random PIN and session secret, not examples.
- Keep the backend port private and restrict direct access to the frontend host port.
- Use isolated rehearsal configurations and volumes for testing.
- Treat `.env`, the private bootstrap, both files in the `state` volume, backups and private controller responses as confidential. JSON files are not encrypted by the app.
- If a real secret was ever committed, rotate it; deleting it from the latest revision alone does not remove Git history.
- Update dependencies and deploy reviewed commits. Back up the data before changes.

See [authentication](docs/authentication.md), [deployment](docs/deployment.md) and [API](docs/api.md). The current system has one shared presenter role and process-local sessions; it is not a multi-tenant identity or authorization platform.
