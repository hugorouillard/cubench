"""Restore a SQLite snapshot into an EMPTY directory inside the API image.

Run as root in a one-off, network-disabled container with the source mounted
read-only. The API must be stopped. Never use this to overwrite a live database.
"""

import argparse
from contextlib import closing
import os
from pathlib import Path
import sqlite3

from cubench_api.database import CURRENT_SCHEMA_VERSION


def restore(source: Path, destination: Path) -> None:
    if not source.is_file():
        raise ValueError("Source must be an uncompressed SQLite snapshot")
    if destination.parent.exists() and any(destination.parent.iterdir()):
        raise ValueError("Destination directory must be empty; existing data is never overwritten")

    with closing(sqlite3.connect(f"{source.resolve().as_uri()}?mode=ro", uri=True)) as original:
        version = original.execute("PRAGMA user_version").fetchone()[0]
        if version != CURRENT_SCHEMA_VERSION:
            raise ValueError(f"Unsupported schema version {version}; expected {CURRENT_SCHEMA_VERSION}")
        if original.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise ValueError("Source failed its SQLite integrity check")
        if original.execute("PRAGMA foreign_key_check").fetchall():
            raise ValueError("Source has broken foreign-key references")
        # Check the app's expected columns, without reading account/session data.
        original.execute("SELECT id, username, password_hash, display_name, bio, created_at FROM accounts LIMIT 0")
        original.execute("SELECT token_hash, account_id, expires_at FROM auth_sessions LIMIT 0")
        original.execute("SELECT account_id, id, duration_ms, penalty, scramble, recorded_at, created_at FROM solves LIMIT 0")

        destination.parent.mkdir(parents=True, exist_ok=True)
        # Exclusive creation also refuses a file created after the directory check.
        with destination.open("xb"):
            pass
        with closing(sqlite3.connect(destination)) as restored:
            original.backup(restored)
            if restored.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise ValueError("Restored database failed its SQLite integrity check")

    # Match the API image's non-root app user; SQLite also needs directory access.
    os.chown(destination.parent, 10001, 10001)
    os.chmod(destination.parent, 0o700)
    os.chown(destination, 10001, 10001)
    os.chmod(destination, 0o600)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    if os.geteuid() != 0:
        parser.error("Run inside the API container as root (--user 0:0)")
    try:
        restore(args.source, args.destination)
    except (OSError, sqlite3.Error, ValueError) as error:
        parser.exit(1, f"Restore refused or failed: {error}\n")
    print(f"Restored schema {CURRENT_SCHEMA_VERSION}; database and directory owned by UID 10001")


if __name__ == "__main__":
    main()
