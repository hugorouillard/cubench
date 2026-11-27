# Application releases

Server configuration lives in the **`ariandel-infra`** repository (local checkout:
`../ariandel-infra` from the Cubench repository root). It owns packages, users,
firewall rules, Caddy sites, systemd units, and database backup installation.
Change those through Ansible, not through Cubench's release workflow.

This directory retains application release tooling:

| File | Purpose |
| --- | --- |
| `release.sh` | Create and push the next release tag from a clean, synchronized `master`. |
| `deploy.sh` | Install and activate a release; restore the previous release if readiness fails. |

## Release flow

```sh
just release         # next patch release
just release minor   # next minor release
```

Pushing the tag triggers `.github/workflows/deploy.yml`. It checks the tagged
commit, runs tests and builds the frontend, packages the API and frontend,
uploads the archive, and runs `deploy.sh` as the restricted `cubench` user.

No server configuration is deployed by that workflow. Coordinate changes to the
installation contract below with `ariandel-infra` before releasing dependent
application code.

## Installation contract

The existing release script expects infrastructure to provide:

- The `cubench` SSH account, with the CI deployment public key authorized.
- `/opt/cubench/releases` and `/opt/cubench/python`, writable by `cubench`.
- `uv` and a preinstalled Python 3.12 runtime; deployment disables Python downloads.
- `/usr/local/bin/cubench-backup`, callable by `cubench` before activation.
- `cubench.service`, running the API from `/opt/cubench/current/api` on
  `127.0.0.1:8000`, and permission to restart only that service through sudo.
- Caddy serving `/opt/cubench/current/web/dist` and proxying `/api/*` to the API.
- Persistent database and backup directories outside application releases.

The API's production environment must set `CUBENCH_ENV=production`, an absolute
`CUBENCH_DB_PATH`, a private `CUBENCH_INVITE_CODE`, and
`CUBENCH_COOKIE_SECURE=true`. Infrastructure supplies these through
`/etc/cubench/cubench.env`; never commit its contents here.

The GitHub `production` environment supplies `DEPLOY_HOST`, `DEPLOY_USER`,
`DEPLOY_SSH_KEY`, and `DEPLOY_KNOWN_HOSTS` secrets, plus optional `DEPLOY_PORT`.

## Activation and rollback

Deployment takes a database backup, prepares a commit-specific release, switches
`/opt/cubench/current`, restarts the API, and checks `/api/health/ready` locally.
If readiness fails and a previous release exists, it switches back and restarts.

This is **code rollback**, not database or infrastructure rollback. The readiness
check also does not verify public HTTPS or frontend routing.
