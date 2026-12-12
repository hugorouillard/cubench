import pytest

from cubench_api.config import ConfigError, load_runtime_config


@pytest.fixture(autouse=True)
def firebase_config(monkeypatch) -> None:
    monkeypatch.setenv("CUBENCH_FIREBASE_PROJECT_ID", "cubench-test")
    monkeypatch.setenv("CUBENCH_FIREBASE_API_KEY", "test-web-key")
    monkeypatch.delenv("CUBENCH_FIREBASE_AUTH_DOMAIN", raising=False)


def test_local_configuration_defaults(monkeypatch) -> None:
    monkeypatch.delenv("CUBENCH_ENV", raising=False)
    monkeypatch.delenv("CUBENCH_DB_PATH", raising=False)
    config = load_runtime_config()
    assert config.firebase_auth_domain == "cubench-test.firebaseapp.com"
    assert config.db_path.name == "cubench.db"


@pytest.mark.parametrize("name", ["CUBENCH_FIREBASE_PROJECT_ID", "CUBENCH_FIREBASE_API_KEY"])
def test_firebase_config_is_required(monkeypatch, name: str) -> None:
    monkeypatch.setenv("CUBENCH_ENV", "development")
    monkeypatch.delenv(name)
    with pytest.raises(ConfigError, match=name):
        load_runtime_config()


def test_blank_database_path_is_rejected(monkeypatch) -> None:
    monkeypatch.setenv("CUBENCH_DB_PATH", "  ")
    with pytest.raises(ConfigError, match="must not be blank"):
        load_runtime_config()


def test_production_requires_absolute_database_path(monkeypatch) -> None:
    monkeypatch.setenv("CUBENCH_ENV", "production")
    monkeypatch.setenv("CUBENCH_DB_PATH", "cubench.db")
    with pytest.raises(ConfigError, match="DB_PATH must be absolute"):
        load_runtime_config()


def test_unsigned_auth_mode_is_rejected(monkeypatch) -> None:
    monkeypatch.setenv("CUBENCH_ENV", "development")
    monkeypatch.setenv("FIREBASE_AUTH_EMULATOR_HOST", "127.0.0.1:9099")
    with pytest.raises(ConfigError, match="FIREBASE_AUTH_EMULATOR_HOST must not be set"):
        load_runtime_config()
