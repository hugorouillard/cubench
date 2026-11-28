# Production deployment and migration

These are operator instructions, **not a script to run unattended**. Nothing here
has been applied to Ariandel. First cutover requires a short maintenance window.
Do not use `compose.local.yaml`, `down -v`, or a fresh empty database in production.

## 1. Publish a release (local / GitHub)

Merge the reviewed changes into `master`. Run **Publish container release** from
GitHub Actions, or push a `v*` tag at the reviewed commit. It runs the normal checks,
builds and smoke-tests the images, and publishes:

- `ghcr.io/hugorouillard/cubench-web:sha-FULL_COMMIT`
- `ghcr.io/hugorouillard/cubench-api:sha-FULL_COMMIT`
- An Actions artifact named `cubench-FULL_COMMIT`, containing a production
  `compose.yaml` pinned to image digests, `REVISION`, `restore.py`, and this guide.

No VPS SSH secret is required: publishing does not deploy. The workflow uses the
repository's `GITHUB_TOKEN` with package-write permission. First publication can
require configuring Actions/package permissions. For this public repository,
public GHCR packages are simplest; **new packages may initially be private**.
Either explicitly make both packages public or authenticate on the VPS with
`sudo docker login ghcr.io` using a read-only package credential. Never put a
registry credential in Compose, Git, command arguments, or the HTML report.

Download the artifact using its successful run ID and full commit SHA:

```sh
gh run download RUN_ID --name cubench-FULL_COMMIT --dir /tmp/cubench-release
tar -C /tmp/cubench-release -czf /tmp/cubench-release.tar.gz .
scp /tmp/cubench-release.tar.gz ariandel:~/cubench-release.tar.gz
```

Use a new/empty local download directory for each release. Keep the artifact:
GitHub's uploaded copy expires after 90 days; server release files are retained.

## 2. Prepare the host (local, infrastructure repository)

```sh
cd /home/hugo/code/projects/ariandel-infra
uv run --frozen ansible-playbook site.yml --tags base,docker --check --diff
uv run --frozen ansible-playbook site.yml --tags base,docker --diff
```

This installs Docker/Buildx/Compose without switching Cubench routing or backups.
Docker-published ports can bypass UFW; application ports must bind to loopback.
The full playbook is reserved for after the database import and readiness checks.

## 3. Install and pull the release (VPS)

Run the remaining VPS commands as `ubuntu` with sudo, in the same Bash session
(sections 3–4 share variables). Halt on any failed command. Use a fresh
`~/cubench-release` directory when unpacking another artifact.

```sh
set -euo pipefail
mkdir ~/cubench-release
tar -xzf ~/cubench-release.tar.gz -C ~/cubench-release
read -r REVISION < ~/cubench-release/REVISION
[[ "$REVISION" =~ ^[0-9a-f]{40}$ ]] || exit 1
RELEASE="/opt/cubench/deployments/$REVISION"
# Secure the deployment parents before running Compose with root privileges.
sudo install -d -o root -g root -m 0755 /opt/cubench /opt/cubench/deployments "$RELEASE"
sudo install -o root -g root -m 0644 ~/cubench-release/{compose.yaml,restore.py,REVISION} "$RELEASE/"
sudo docker compose -p cubench -f "$RELEASE/compose.yaml" config --quiet
sudo docker compose -p cubench -f "$RELEASE/compose.yaml" pull
API_IMAGE=$(sudo docker compose -p cubench -f "$RELEASE/compose.yaml" config --format json | python3 -c 'import json,sys; print(json.load(sys.stdin)["services"]["api"]["image"])')
```

Pulling first keeps registry failures outside the maintenance window. The API
image must be the digest in this release, not a guessed `latest` tag.

## 4. First migration only (VPS; maintenance starts here)

Before stopping anything, confirm port 8080 is free and no destination volume or
container deployment already exists. If `cubench_data` exists, **stop and inspect
it**; do not delete it to make these instructions work. The restore helper refuses
nonempty destinations, including leftover WAL/SHM files.

The read-only inspection on 2026-11-28 found schema version 1 and a clean integrity
check on production. Recheck at cutover; metadata from that inspection is not a
backup and does not prove later compatibility.

```sh
sudo ss -ltnp 'sport = :8080'
sudo docker volume ls --filter name='^cubench_data$'
sudo systemctl stop cubench-backup.timer cubench-backup.service cubench.service
MIGRATION="/var/backups/cubench/migration-$(date -u +%Y%m%dT%H%M%SZ)"
sudo install -d -o root -g root -m 0700 "$MIGRATION"
sudo sqlite3 /var/lib/cubench/cubench.db ".backup '$MIGRATION/cubench.db'"
sudo chmod 0600 "$MIGRATION/cubench.db"
sudo sqlite3 "$MIGRATION/cubench.db" 'PRAGMA integrity_check; PRAGMA foreign_key_check; PRAGMA user_version;'
sudo cp -a /etc/caddy/sites/cubench.caddy "$MIGRATION/cubench.caddy"
sudo cp -a /usr/local/bin/cubench-backup /etc/systemd/system/cubench-backup.service "$MIGRATION/"
```

Expect `ok`, no foreign-key errors, and version `1`. Record the snapshot directory.
Keep the old `/var/lib/cubench`, release symlink, Python runtime, environment, and
native unit in place for now. If anything fails here, restart the native service
and backup timer; do not proceed without a valid snapshot.

Create the Compose-managed volume without starting the API, then restore:

```sh
sudo docker compose -p cubench -f "$RELEASE/compose.yaml" create --no-build api
test -z "$(sudo docker ps -q --filter volume=cubench_data)" || exit 1
sudo docker run --rm -i --network none --user 0:0 \
  --mount type=volume,src=cubench_data,dst=/data \
  --mount "type=bind,src=$MIGRATION/cubench.db,dst=/snapshot.db,readonly" \
  --mount "type=bind,src=$RELEASE/restore.py,dst=/restore.py,readonly" \
  --entrypoint python "$API_IMAGE" /restore.py /snapshot.db /data/cubench.db
sudo docker compose -p cubench -f "$RELEASE/compose.yaml" up -d --no-build --wait --wait-timeout 90
curl --fail http://127.0.0.1:8080/api/health/ready
```

Restoring preserves account/password/session/solve rows and sets the database
and directory to UID/GID 10001. It does not reset accounts, convert old schemas,
or overwrite an existing database. On failure, retain the source snapshot and
investigate; do not repeatedly start the API against a partial destination.

Before switching traffic, compare account/session/solve counts with the snapshot
and inspect container logs. Do not run `ops/smoke.py` on production: it is a local
HTTP test that creates data and recreates containers using the local override.

```sh
sudo sqlite3 "$MIGRATION/cubench.db" 'SELECT count(*) FROM accounts; SELECT count(*) FROM auth_sessions; SELECT count(*) FROM solves;'
sudo docker compose -p cubench -f "$RELEASE/compose.yaml" exec -T api python -c "import sqlite3; db=sqlite3.connect('file:/data/cubench.db?mode=ro',uri=True); print(*(db.execute('SELECT count(*) FROM '+table).fetchone()[0] for table in ('accounts','auth_sessions','solves')),sep='\n')"
sudo docker compose -p cubench -f "$RELEASE/compose.yaml" logs --tail=100
sudo ln -s "$RELEASE/compose.yaml" /opt/cubench/compose.yaml
```

The final command deliberately does not overwrite an existing deployment pointer.

## 5. Switch routing and backups (local, infrastructure repository)

```sh
uv run --frozen ansible-playbook site.yml --check --diff
uv run --frozen ansible-playbook site.yml --diff
```

Full apply requires the container API to be ready. It routes HTTPS to port 8080,
installs container-aware backups, and makes deployment/backup directories
root-owned. It does not disable the old native service automatically.

Verify the public `/`, `/login`, `/account`, `/api/health/ready`, and a missing asset
(404). Use the existing account in a browser to check login/logout and account
details over HTTPS. Check that the session cookie is Secure and HttpOnly.
**Signed-in timer results are currently in-memory; deployment does not fix that.**

On the VPS, run and inspect a real backup:

```sh
sudo systemctl start cubench-backup.service
sudo journalctl -u cubench-backup.service --since '10 minutes ago' --no-pager
sudo systemctl list-timers cubench-backup.timer
```

Rehearse restoring that archive into a **separate disposable volume** with no
publicly published port; do not test restoration on `cubench_data`. Verify schema,
integrity, row counts, and permissions. Then rerun the full Ansible playbook: an
unchanged second apply should report zero changes. Only after verification,
disable the old native service (`sudo systemctl disable cubench.service`). Cleanup
of old units/sudoers/runtime/environment/data is a separate, reviewed action.

## Subsequent releases

Install/pull a new artifact as in section 3. Save the old deployment path with
`PREVIOUS=$(readlink -f /opt/cubench/compose.yaml)`, run a backup, then start the new
manifest with `docker compose -p cubench -f "$RELEASE/compose.yaml" up -d --no-build
--wait --wait-timeout 90`. Check readiness and public behavior before updating
`/opt/cubench/compose.yaml` using `sudo ln -sfn "$RELEASE/compose.yaml"
/opt/cubench/compose.yaml`. No Ansible run is normally needed for an app release.
Keep the previous manifest, its images, and the backup. Do not prune old images
or release directories until their rollback value is understood.

## Rollback is not the same as resetting the database

- **Failed container update, compatible schema:** use the previous digest-pinned
  manifest with the same project/volume, verify it, then restore the deployment
  pointer. There is no automatic rollback that hides a failed deployment.
- **First cutover, before accepting new writes:** stop containers (without `-v`),
  restore the saved native Caddy configuration, backup script and backup unit,
  restore `/var/backups/cubench` ownership to `cubench:cubench`, reload systemd,
  start the native service and backup timer, validate/reload Caddy. The original
  database was never moved or overwritten. Keep the container volume for diagnosis.
- **After accepting new writes:** the old host database is stale. Stop ingress
  (stop `web`), take a container backup while `api` is still running, then stop
  `api`. Preserve both datasets. Prefer fixing forward; returning to native
  hosting requires a separately checked copy-back of the latest database.
  Blindly restarting the old service would lose new accounts/solves/sessions.

Local backups do not cover disk loss or VPS loss. An off-server backup destination
and retention policy still need an explicit decision; no storage account is
created or selected by these changes.
