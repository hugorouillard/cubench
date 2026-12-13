from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from firebase_admin import auth

from cubench_api.main import app


def sign_in(client: TestClient, uid: str) -> None:
    client.headers["Authorization"] = f"Bearer {uid}"


def provision(client: TestClient, uid: str) -> None:
    sign_in(client, uid)
    assert client.post("/api/auth/profile", json={"username": uid}).status_code == 201


@pytest.fixture
def verify_token(monkeypatch) -> dict:
    tokens = {
        uid: {"uid": uid, "email_verified": True, "firebase": {"sign_in_provider": "password"}}
        for uid in ("user-a", "user-b")
    }

    def verify(token, *, app):
        if token not in tokens:
            raise auth.InvalidIdTokenError("Invalid token")
        return tokens[token]

    monkeypatch.setattr(auth, "verify_id_token", verify)
    return tokens


@pytest.fixture
def client(tmp_path, monkeypatch, verify_token) -> Iterator[TestClient]:
    monkeypatch.setenv("CUBENCH_DB_PATH", str(tmp_path / "test.db"))
    monkeypatch.setenv("CUBENCH_ENV", "test")
    monkeypatch.setenv("CUBENCH_FIREBASE_PROJECT_ID", "cubench-test")
    monkeypatch.setenv("CUBENCH_FIREBASE_API_KEY", "test-web-key")
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def account_client(client: TestClient) -> TestClient:
    provision(client, "user-a")
    return client
