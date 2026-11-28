"""Check the local Compose stack; leaves a test account and solve in its volume."""

import getpass
import json
import os
import secrets
import subprocess
from datetime import UTC, datetime
from http.cookiejar import CookieJar
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import HTTPCookieProcessor, Request, build_opener
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
COMPOSE = ["docker", "compose", "-f", "compose.yaml", "-f", "compose.local.yaml"]
BASE_URL = f"http://localhost:{os.getenv('CUBENCH_PORT', '8080')}"


def request(client, path, method="GET", body=None, expected=200):
    data = None if body is None else json.dumps(body).encode()
    req = Request(
        BASE_URL + path, data=data, method=method,
        headers={"Content-Type": "application/json"},
    )
    try:
        response = client.open(req, timeout=10)
    except HTTPError as error:
        response = error
    with response:
        raw = response.read()
        assert response.status == expected, (path, response.status, raw)
        if raw and "application/json" in response.headers.get("Content-Type", ""):
            return json.loads(raw)
        return raw


def main():
    invite = os.getenv("CUBENCH_SMOKE_INVITE_CODE") or getpass.getpass("Invite code: ")
    cookies = CookieJar()
    client = build_opener(HTTPCookieProcessor(cookies))
    anonymous = build_opener()
    credentials = {
        "username": f"smoke-{secrets.token_hex(6)}",
        "password": secrets.token_urlsafe(24),
    }
    for route in ("/", "/login", "/account"):
        assert b'<div id="root">' in request(client, route)
    assert request(client, "/api/health/ready") == {"status": "ok"}
    request(client, "/api/not-a-route", expected=404)
    request(anonymous, "/api/solves", expected=401)
    request(client, "/api/auth/register", "POST", {
        **credentials, "invite_code": secrets.token_urlsafe(32),
    }, expected=403)
    account = request(client, "/api/auth/register", "POST", {
        **credentials, "invite_code": invite,
    }, expected=201)
    cookie = next(iter(cookies))
    assert cookie.name == "cubench_session" and not cookie.secure
    assert cookie.has_nonstandard_attr("HttpOnly")
    assert cookie.get_nonstandard_attr("SameSite") == "lax"
    request(client, "/api/auth/logout", "POST", expected=204)
    request(client, "/api/auth/session", expected=401)
    request(client, "/api/auth/login", "POST", {
        **credentials, "password": "wrong-password",
    }, expected=401)
    request(client, "/api/auth/login", "POST", credentials)
    solve = request(client, "/api/solves", "POST", {
        "id": str(uuid4()), "duration_ms": 12345, "penalty": "none",
        "scramble": "R U R' U'", "recorded_at": datetime.now(UTC).isoformat(),
    }, expected=201)
    assert request(client, "/api/solves") == [solve]
    request(anonymous, "/api/solves", expected=401)

    before = subprocess.check_output(COMPOSE + ["ps", "-q"], cwd=ROOT)
    subprocess.run(
        COMPOSE + ["up", "-d", "--force-recreate", "--wait", "--wait-timeout", "60"],
        cwd=ROOT, check=True,
    )
    after = subprocess.check_output(COMPOSE + ["ps", "-q"], cwd=ROOT)
    assert before.strip() and after.strip() and before != after
    # The same session cookie and solve must survive replacement of both containers.
    assert request(client, "/api/auth/session")["id"] == account["id"]
    assert request(client, "/api/solves") == [solve]
    request(client, "/api/auth/logout", "POST", expected=204)
    request(client, "/api/auth/session", expected=401)
    request(client, "/api/auth/login", "POST", credentials)
    assert request(client, "/api/solves") == [solve]
    request(client, "/api/auth/logout", "POST", expected=204)
    print("PASS: routing, authentication, SQLite solve/session persistence, container recreation")
    print(f"Retained test account: {credentials['username']}; solve: {solve['id']}")


if __name__ == "__main__":
    main()
