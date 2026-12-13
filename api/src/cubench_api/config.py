"""Load and validate Cubench runtime configuration."""

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request


class ConfigError(RuntimeError):
    """Raised when runtime configuration is invalid."""

    pass


@dataclass(frozen=True)
class RuntimeConfig:
    """Settings required by the API for its process lifetime."""

    db_path: Path
    firebase_project_id: str
    firebase_api_key: str
    firebase_auth_domain: str


def load_runtime_config() -> RuntimeConfig:
    """Read environment settings and fail closed in production."""

    environment = os.getenv("CUBENCH_ENV", "development").strip().lower()
    if environment not in {"development", "test", "production"}:
        raise ConfigError(
            "CUBENCH_ENV must be development, test, or production"
        )

    configured_path = os.getenv("CUBENCH_DB_PATH")
    if configured_path is not None and not configured_path.strip():
        raise ConfigError("CUBENCH_DB_PATH must not be blank")
    db_path = (
        Path(configured_path).expanduser()
        if configured_path is not None
        else Path(__file__).resolve().parents[2] / "data" / "cubench.db"
    )

    if environment == "production":
        if configured_path is None:
            raise ConfigError("CUBENCH_DB_PATH must be set in production")
        if not db_path.is_absolute():
            raise ConfigError("CUBENCH_DB_PATH must be absolute in production")

    # The Admin SDK would accept unsigned tokens if this variable were set.
    if os.getenv("FIREBASE_AUTH_EMULATOR_HOST"):
        raise ConfigError("FIREBASE_AUTH_EMULATOR_HOST must not be set")

    project_id = os.getenv("CUBENCH_FIREBASE_PROJECT_ID", "").strip()
    api_key = os.getenv("CUBENCH_FIREBASE_API_KEY", "").strip()
    auth_domain = os.getenv("CUBENCH_FIREBASE_AUTH_DOMAIN", "").strip()
    if not project_id or not api_key:
        raise ConfigError("Set CUBENCH_FIREBASE_PROJECT_ID and CUBENCH_FIREBASE_API_KEY")

    return RuntimeConfig(
        db_path=db_path,
        firebase_project_id=project_id,
        firebase_api_key=api_key,
        firebase_auth_domain=auth_domain or f"{project_id}.firebaseapp.com",
    )


def get_runtime_config(request: Request) -> RuntimeConfig:
    config = getattr(request.app.state, "runtime_config", None)
    if not isinstance(config, RuntimeConfig):
        raise RuntimeError("Runtime configuration is unavailable")
    return config


ConfigDependency = Annotated[RuntimeConfig, Depends(get_runtime_config)]
