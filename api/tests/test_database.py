import sqlite3

import pytest

from cubench_api.database import (
    CURRENT_SCHEMA_VERSION,
    SchemaError,
    connect,
    initialize_database,
)


def test_initialization_creates_the_versioned_schema(tmp_path) -> None:
    path = tmp_path / "cubench.db"

    initialize_database(path)

    with connect(path) as connection:
        tables = {
            row["name"]
            for row in connection.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table'"
            )
        }
        version = connection.execute("PRAGMA user_version").fetchone()[0]
        journal_mode = connection.execute("PRAGMA journal_mode").fetchone()[0]
    assert {"accounts", "solves"} == tables
    assert version == CURRENT_SCHEMA_VERSION
    assert journal_mode == "wal"


def test_initialization_is_idempotent(tmp_path) -> None:
    path = tmp_path / "cubench.db"
    initialize_database(path)

    initialize_database(path)

    with connect(path) as connection:
        assert connection.execute("PRAGMA user_version").fetchone()[0] == CURRENT_SCHEMA_VERSION


def test_initialization_rejects_a_pre_release_database(tmp_path) -> None:
    path = tmp_path / "prototype.db"
    with sqlite3.connect(path) as connection:
        connection.execute("CREATE TABLE solves (id TEXT PRIMARY KEY)")

    with pytest.raises(SchemaError, match="pre-release"):
        initialize_database(path)


@pytest.mark.parametrize("version", [1, CURRENT_SCHEMA_VERSION + 1])
def test_initialization_rejects_an_unsupported_version(tmp_path, version: int) -> None:
    path = tmp_path / "other.db"
    with sqlite3.connect(path) as connection:
        connection.execute(f"PRAGMA user_version = {version}")
        connection.execute("CREATE TABLE retained (id INTEGER PRIMARY KEY)")
        connection.execute("INSERT INTO retained VALUES (42)")

    with pytest.raises(SchemaError, match="not supported"):
        initialize_database(path)
    with sqlite3.connect(path) as connection:
        assert connection.execute("SELECT id FROM retained").fetchone()[0] == 42
