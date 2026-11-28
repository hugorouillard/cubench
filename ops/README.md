# Containers

Run from the repository root. Requires Docker Engine with Compose v2+; the smoke
check also needs Python 3.11+. No host Node or Python environment is needed to run
the app.

## Local HTTP

Create the runtime secret **once** (do not overwrite it on each start):

```sh
install -d -m 700 .secrets
(umask 077; printf 'CUBENCH_INVITE_CODE=%s\n' "$(openssl rand -hex 24)" > .secrets/api.env)
docker compose -f compose.yaml -f compose.local.yaml up -d --build --wait
```

Open **http://localhost:8080**. Read `.secrets/api.env` locally to get the invite
code for registration. There is no seeded development login. Set `CUBENCH_PORT`
in your shell to use another port; use the same value for all commands.

```sh
python3 ops/smoke.py  # prompts for the invite code; recreates both containers

docker compose -f compose.yaml -f compose.local.yaml logs --tail=100
docker compose -f compose.yaml -f compose.local.yaml down
```

The smoke check covers SPA routing, API routing, registration, rejected
credentials, login/logout, authenticated solve creation, and session/solve
persistence after container recreation. It leaves a randomly named test account
and solve. It checks the API through Nginx, not timer UI persistence.

## Layout and configuration

- `compose.yaml` is the production definition: Nginx serves the built SPA and
  proxies `/api/*` to Uvicorn. Only `127.0.0.1:8080` is published; the API has no
  host port. No CORS or browser API hostname configuration is needed.
- `compose.local.yaml` explicitly selects `test` mode and non-secure cookies for
  local HTTP, without seeding development data. **Do not use it publicly.**
- Production keeps `CUBENCH_ENV=production`, an absolute database path, and secure
  cookies. Use `docker compose up -d --build --wait` behind HTTPS, without the
  local override. Public HTTPS is not configured by this repository yet.
- Ordinary API settings live in Compose. `.secrets/api.env` contains only
  `CUBENCH_INVITE_CODE=...`; it is ignored by Git and excluded from build contexts.
  Compose injects it at runtime, not during image builds. This is an environment
  file, not an encrypted secret store: Docker administrators and `docker compose
  config` can see it. Use `config --quiet` for validation without printing secrets.
- `CUBENCH_VERSION` optionally labels local images and the frontend build (default
  `local`). Dependencies are installed from committed lockfiles in build stages;
  API runtime runs as UID 10001. Neither image includes local databases or `.env`.
  The web build's allowlisted repository-root context includes the shared
  `api/src/cubench_api/preview_history.json` fixture required by frontend imports.

The API ignores forwarded headers; cookie security comes from explicit runtime
configuration. Future host Caddy should terminate HTTPS and proxy the entire site
to the loopback web port. Nginx handles internal API routing, including DNS
re-resolution when the API container is replaced.

## Data and existing access

The `cubench_data` named volume holds `/data/cubench.db` and SQLite's WAL/SHM files.
It survives container recreation, image rebuilds, and `docker compose down`.
**`docker compose down -v` deletes it.** A volume is persistence, not a backup.
Changing the Compose project name selects a different volume.

This setup starts a fresh database. Existing `api/data/` files and VPS data are
untouched. Before migrating existing users, take a consistent SQLite backup and
check its schema: the current API accepts schema version 1 and rejects older
pre-release databases. Do not reset valuable data to work around that rejection.
For a compatible database, preserve the entire database (accounts, password
hashes, sessions, and solves), stop the destination API before restoring it, and
ensure UID 10001 can write the database **and its directory**. Use SQLite's backup
API or a cleanly stopped source, not a live copy of just the `.db` file. An actual
data import and backup/restore rehearsal remain separate work before cutover.

## Current product gaps

`web/src/app/routes/root.tsx` always uses `guestSolveStore`, so timer results are
in-memory even after login and disappear on reload. The backend solve endpoints
work, but are disconnected from the current timer. `/account` renders basic
account details rather than the older statistics page; the preview button has no
handler. Containerization does not reconnect these unfinished features.

## Ownership and deployment

`ariandel-infra` owns server provisioning through Ansible, including Docker and
host Caddy. Cubench owns these Dockerfiles and Compose definitions. App-owned CI
image publishing and release deployment are future work; nothing here changes
the VPS or the infrastructure repository.

The old archive deployment workflow, host-Python/systemd deployment script, and
release-tag helper have been removed. Existing CI checks remain; tags no longer
deploy this app. No remote data migration or cutover has been performed.
