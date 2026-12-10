import importlib.util
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch

from cubench_api.database import initialize_database

SPEC = importlib.util.spec_from_file_location("restore", Path(__file__).parents[1] / "restore.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class RestoreTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.source = self.root / "source.db"
        self.destination = self.root / "data" / "cubench.db"
        initialize_database(self.source)
        with sqlite3.connect(self.source) as db:
            db.execute("INSERT INTO accounts VALUES (1, 'test-user', 'synthetic-hash', 'Test', '', '2026-01-01')")
            db.execute("INSERT INTO auth_sessions VALUES ('synthetic-token-hash', 1, 2000000000)")
            db.execute("INSERT INTO solves VALUES (1, 'solve-id', 12345, 'none', 'R U', '2026-01-01', '2026-01-01')")

    def test_preserves_accounts_sessions_and_solves(self):
        with patch.object(MODULE.os, "chown") as chown:
            MODULE.restore(self.source, self.destination)
        with sqlite3.connect(self.source) as source, sqlite3.connect(self.destination) as restored:
            for table in ("accounts", "auth_sessions", "solves"):
                self.assertEqual(source.execute(f"SELECT * FROM {table}").fetchall(), restored.execute(f"SELECT * FROM {table}").fetchall())
        self.assertEqual(self.destination.stat().st_mode & 0o777, 0o600)
        self.assertEqual(self.destination.parent.stat().st_mode & 0o777, 0o700)
        chown.assert_any_call(self.destination, 10001, 10001)
        chown.assert_any_call(self.destination.parent, 10001, 10001)

    def test_refuses_existing_data(self):
        self.destination.parent.mkdir()
        self.destination.write_bytes(b"do not overwrite")
        with self.assertRaisesRegex(ValueError, "must be empty"):
            MODULE.restore(self.source, self.destination)
        self.assertEqual(self.destination.read_bytes(), b"do not overwrite")

    def test_refuses_leftover_wal_files(self):
        self.destination.parent.mkdir()
        (self.destination.parent / "cubench.db-wal").touch()
        with self.assertRaisesRegex(ValueError, "must be empty"):
            MODULE.restore(self.source, self.destination)

    def test_refuses_old_schema_without_creating_destination(self):
        with sqlite3.connect(self.source) as db:
            db.execute("PRAGMA user_version=0")
        with self.assertRaisesRegex(ValueError, "Unsupported schema"):
            MODULE.restore(self.source, self.destination)
        self.assertFalse(self.destination.parent.exists())

    def test_refuses_broken_foreign_keys(self):
        with sqlite3.connect(self.source) as db:
            db.execute("UPDATE solves SET account_id=999")
        with self.assertRaisesRegex(ValueError, "foreign-key"):
            MODULE.restore(self.source, self.destination)
        self.assertFalse(self.destination.parent.exists())

    def test_missing_source_is_not_created(self):
        source = self.root / "missing.db"
        with self.assertRaisesRegex(ValueError, "Source must"):
            MODULE.restore(source, self.destination)
        self.assertFalse(source.exists())


if __name__ == "__main__":
    unittest.main()
