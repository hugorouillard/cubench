from fastapi.testclient import TestClient

import cubench_api.auth as auth
from cubench_api.auth import SESSION_COOKIE, SESSION_MAX_AGE
from cubench_api.database import connect
from cubench_api.main import app


def registration_payload(**overrides) -> dict:
    return {
        "username": "speedcuber",
        "password": "correct horse battery staple",
        **overrides,
    }


def test_registration_creates_account_and_session(client: TestClient) -> None:
    response = client.post("/api/auth/register", json=registration_payload())

    assert response.status_code == 201
    assert response.json()["username"] == "speedcuber"
    assert response.json()["display_name"] == "speedcuber"
    assert response.cookies[SESSION_COOKIE]
    assert client.get("/api/auth/session").json() == response.json()

    with connect() as connection:
        row = connection.execute(
            "SELECT username, password_hash FROM accounts"
        ).fetchone()
        stored_token = connection.execute(
            "SELECT token_hash FROM auth_sessions"
        ).fetchone()["token_hash"]
    assert row["username"] == "speedcuber"
    assert "correct horse battery staple" not in row["password_hash"]
    assert response.cookies[SESSION_COOKIE] not in stored_token

    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "samesite=lax" in cookie
    assert f"max-age={SESSION_MAX_AGE}" in cookie


def test_usernames_are_case_insensitive(client: TestClient) -> None:
    response = client.post("/api/auth/register", json=registration_payload())
    assert response.status_code == 201
    response = client.post(
        "/api/auth/register", json=registration_payload(username="SpeedCuber")
    )

    assert response.status_code == 409


def test_login_accepts_valid_credentials(client: TestClient) -> None:
    client.post("/api/auth/register", json=registration_payload())
    client.cookies.clear()

    response = client.post(
        "/api/auth/login",
        json={"username": "SpeedCuber", "password": "correct horse battery staple"},
    )

    assert response.status_code == 200
    assert response.cookies[SESSION_COOKIE]
    assert client.get("/api/auth/session").status_code == 200


def test_login_rejects_invalid_credentials(client: TestClient) -> None:
    client.post("/api/auth/register", json=registration_payload())
    client.cookies.clear()

    response = client.post(
        "/api/auth/login", json={"username": "speedcuber", "password": "wrong"}
    )

    assert response.status_code == 401


def test_tampered_session_is_rejected(client: TestClient) -> None:
    client.cookies.set(SESSION_COOKIE, "tampered.session")

    assert client.get("/api/auth/session").status_code == 401


def test_expired_session_is_rejected(client: TestClient, monkeypatch) -> None:
    monkeypatch.setattr(auth.time, "time", lambda: 1_000)
    client.post("/api/auth/register", json=registration_payload())
    monkeypatch.setattr(auth.time, "time", lambda: 1_000 + SESSION_MAX_AGE + 1)

    assert client.get("/api/auth/session").status_code == 401


def test_logout_clears_session(client: TestClient) -> None:
    client.post("/api/auth/register", json=registration_payload())
    session = client.cookies[SESSION_COOKIE]

    response = client.post("/api/auth/logout")

    assert response.status_code == 204
    assert client.get("/api/auth/session").status_code == 401
    client.cookies.set(SESSION_COOKIE, session)
    assert client.get("/api/auth/session").status_code == 401


def test_production_registration_sets_secure_cookie(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("CUBENCH_DB_PATH", str(tmp_path / "test.db"))
    monkeypatch.setenv("CUBENCH_ENV", "production")
    monkeypatch.setenv("CUBENCH_COOKIE_SECURE", "true")

    with TestClient(app, base_url="https://cubench.test") as client:
        response = client.post("/api/auth/register", json=registration_payload())

        assert response.status_code == 201
        assert "secure" in response.headers["set-cookie"].lower()
        assert client.get("/api/auth/session").status_code == 200
