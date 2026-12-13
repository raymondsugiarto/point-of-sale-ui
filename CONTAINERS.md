# Deployment (Portainer)

See `../point-of-sale-api/CONTAINERS.md` for the full flow (network, database,
secrets, seeding, domain). This stack is `brewflow-web` on host port 3060 and joins
the external Docker network `platform`.

- Image: `ghcr.io/<owner>/brewflow-web`, built by `.github/workflows/publish.yml`.
- `API_PROXY_TARGET` is a Docker build arg (default `http://brewflow-api:3061`);
  Next resolves `/api/*` rewrites at build time, so changing the API host means rebuilding.
- Do not set `NEXT_PUBLIC_API_BASE_URL`: the UI calls `/api/v1` on its own origin.
- Deploy the API stack first, then this one.
