import pytest
from fastapi.testclient import TestClient
from firebase_admin import auth

from conftest import sign_in
from cubench_api.database import connect


def test_first_sign_in_needs_a_profile(client: TestClient) -> None:
    sign_in(client, "user-a")
    assert client.get("/api/auth/profile").json() is None
    assert client.get("/api/solves").status_code == 403

    response = client.post("/api/auth/profile", json={"username": " SpeedCuber "})

    assert response.status_code == 201
    assert response.json()["username"] == "speedcuber"
    assert response.json()["display_name"] == "speedcuber"
    assert client.get("/api/auth/profile").json() == response.json()
    assert client.get("/api/solves").json() == []
    with connect() as connection:
        assert connection.execute("SELECT firebase_uid FROM accounts").fetchone()[0] == "user-a"


def test_profile_creation_is_idempotent_for_the_same_firebase_user(client: TestClient) -> None:
    sign_in(client, "user-a")
    original = client.post("/api/auth/profile", json={"username": "speedcuber"})
    repeated = client.post("/api/auth/profile", json={"username": "different"})
    assert repeated.json() == original.json()
    with connect() as connection:
        assert connection.execute("SELECT count(*) FROM accounts").fetchone()[0] == 1


def test_usernames_are_case_insensitive(client: TestClient) -> None:
    sign_in(client, "user-a")
    assert client.post("/api/auth/profile", json={"username": "speedcuber"}).status_code == 201
    sign_in(client, "user-b")
    assert client.post("/api/auth/profile", json={"username": "SpeedCuber"}).status_code == 409
    assert client.get("/api/auth/profile").json() is None
    assert client.post("/api/auth/profile", json={"username": "another"}).status_code == 201


def test_username_availability_before_sign_in(account_client: TestClient) -> None:
    account_client.headers.pop("Authorization")
    check = "/api/auth/username-availability"

    taken = account_client.post(check, json={"username": " User-A "})
    assert taken.status_code == 409
    assert taken.json() == {"detail": "Username is already taken"}
    assert account_client.post(check, json={"username": "another"}).status_code == 204
    assert account_client.post(check, json={"username": "bad name"}).status_code == 422
    with connect() as connection:
        assert connection.execute("SELECT count(*) FROM accounts").fetchone()[0] == 1


@pytest.mark.parametrize("provider", ["google.com", "github.com"])
def test_linked_provider_resolves_the_same_profile(
    account_client: TestClient, verify_token: dict, provider: str
) -> None:
    before = account_client.get("/api/auth/profile").json()
    verify_token["social-token"] = {
        "uid": "user-a", "firebase": {"sign_in_provider": provider},
    }
    sign_in(account_client, "social-token")
    assert account_client.get("/api/auth/profile").json() == before


def test_users_with_the_same_email_are_not_merged(client: TestClient, verify_token: dict) -> None:
    verify_token["user-a"]["email"] = verify_token["user-b"]["email"] = "cuber@example.test"
    sign_in(client, "user-a")
    assert client.post("/api/auth/profile", json={"username": "speedcuber"}).status_code == 201
    sign_in(client, "user-b")
    assert client.get("/api/auth/profile").json() is None


@pytest.mark.parametrize("token", [None, "Basic abc", "Bearer bad-token"])
def test_profile_requires_a_valid_bearer_token(client: TestClient, token: str | None) -> None:
    response = client.get("/api/auth/profile", headers={"Authorization": token} if token else {})
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"


def test_expired_tokens_are_rejected(client: TestClient, monkeypatch) -> None:
    def expired(token, *, app):
        raise auth.ExpiredIdTokenError("Expired token", None)

    monkeypatch.setattr(auth, "verify_id_token", expired)
    sign_in(client, "user-a")
    assert client.get("/api/auth/profile").status_code == 401


def test_certificate_fetch_failure_is_not_an_invalid_login(client: TestClient, monkeypatch) -> None:
    def unavailable(token, *, app):
        raise auth.CertificateFetchError("Unavailable", None)

    monkeypatch.setattr(auth, "verify_id_token", unavailable)
    sign_in(client, "user-a")
    assert client.get("/api/auth/profile").status_code == 503


def test_unsupported_provider_is_rejected(client: TestClient, verify_token: dict) -> None:
    verify_token["user-a"]["firebase"]["sign_in_provider"] = "anonymous"
    sign_in(client, "user-a")
    assert client.get("/api/auth/profile").status_code == 401


def test_auth_config_is_public(client: TestClient) -> None:
    response = client.get("/api/auth/config")
    assert response.status_code == 200
    assert set(response.json()) == {"projectId", "apiKey", "authDomain"}
