# Containers

Run from the repository root. Requires Docker Engine with Compose v2+; the smoke
check also needs Python 3.11+. No host Node or Python environment is needed to run
the app.

## Local HTTP

```sh
docker compose -f compose.yaml -f compose.local.yaml up -d --build --wait
```

Open **http://localhost:8080** and register with a username and password.
Registration is open to anyone who can reach the app. There is no seeded
development login. Set `CUBENCH_PORT` in your shell to use another port; use the
same value for all commands.

```sh
python3 ops/smoke.py  # recreates both containers

docker compose -f compose.yaml -f compose.local.yaml logs --tail=100
docker compose -f compose.yaml -f compose.local.yaml down
```

The smoke check covers SPA routing, API routing, registration, rejected
credentials, login/logout, authenticated solve creation, and session/solve
persistence after container recreation. It leaves a randomly named test account
and solve. It checks the API through Caddy, not timer UI persistence.

## Layout and configuration

- `compose.yaml` is the production definition: container Caddy serves the built
  SPA and proxies `/api/*` to Uvicorn. Only `127.0.0.1:8080` is published; the API
  has no host port. No CORS or browser API hostname configuration is needed.
- `compose.local.yaml` explicitly selects `test` mode and non-secure cookies for
  local HTTP, without seeding development data. **Do not use it publicly.**
- Production keeps `CUBENCH_ENV=production`, an absolute database path, and secure
  cookies. Use `docker compose up -d --build --wait` behind HTTPS, without the
  local override. Public HTTPS is not configured by this repository yet.
- Ordinary API settings live in Compose. No configured application secret or
  secret file is currently required. Any future secrets must be supplied at
  runtime, never committed or baked into images.
- `CUBENCH_VERSION` optionally labels local images and the frontend build (default
  `local`). Dependencies are installed from committed lockfiles in build stages;
  API runtime runs as UID 10001. Neither image includes local databases or `.env`.
  The web build's allowlisted repository-root context includes the shared
  `api/src/cubench_api/preview_history.json` fixture required by frontend imports.

The API ignores forwarded headers; cookie security comes from explicit runtime
configuration. Future host Caddy should terminate HTTPS and proxy the entire site
to the loopback web port. Container Caddy listens on HTTP only (`:80`), serves SPA
routes, and proxies API requests using Compose DNS. It does not manage certificates
or need persistent TLS storage.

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
host Caddy. Cubench owns these Dockerfiles and Compose definitions.
The app-owned `publish.yml` workflow tests and publishes GHCR images plus a
digest-pinned deployment bundle on `v*` tags or manual dispatch. It does not SSH
to or deploy on the VPS. CI also exercises the local container stack and restore
helper. The old host-Python deployment machinery remains removed.

Follow [deployment.md](deployment.md) for first migration, manual releases,
backup verification, and rollback. `ops/restore.py` runs inside the API image as
a one-off root process; it preserves the snapshot and refuses nonempty target
directories. No production migration or cutover has been performed.
