import sqlite3
from datetime import UTC, datetime
from typing import Annotated

import firebase_admin
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth as firebase_auth
from google.auth.credentials import AnonymousCredentials
from pydantic import BaseModel, Field, field_validator

from cubench_api.config import ConfigDependency, RuntimeConfig
from cubench_api.database import connect

SIGN_IN_PROVIDERS = {"password", "google.com", "github.com"}

router = APIRouter(prefix="/api/auth", tags=["auth"])
bearer = HTTPBearer(auto_error=False)


class Account(BaseModel):
    id: int
    username: str
    display_name: str
    bio: str
    created_at: datetime


class UsernameChoice(BaseModel):
    username: str = Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_-]+$")

    @field_validator("username", mode="before")
    @classmethod
    def normalize_username(cls, value: str) -> str:
        return value.strip().lower() if isinstance(value, str) else value


def initialize_firebase(config: RuntimeConfig) -> firebase_admin.App:
    # Verifying ID tokens only uses Google's public keys, not a service-account key.
    return firebase_admin.initialize_app(
        AnonymousCredentials(), {"projectId": config.firebase_project_id, "httpTimeout": 5}
    )


def require_identity(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> str:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None:
        raise unauthorized
    try:
        claims = firebase_auth.verify_id_token(
            credentials.credentials, app=request.app.state.firebase
        )
    except firebase_auth.CertificateFetchError as error:
        raise HTTPException(503, "Could not verify sign-in right now") from error
    except (firebase_auth.InvalidIdTokenError, ValueError) as error:
        raise unauthorized from error

    uid = claims["uid"]
    provider = claims.get("firebase", {}).get("sign_in_provider")
    if provider not in SIGN_IN_PROVIDERS:
        raise unauthorized
    return uid


IdentityDependency = Annotated[str, Depends(require_identity)]


def _get_account(connection: sqlite3.Connection, uid: str) -> Account | None:
    row = connection.execute(
        """
        SELECT id, username, display_name, bio, created_at
        FROM accounts WHERE firebase_uid = ?
        """,
        (uid,),
    ).fetchone()
    return Account.model_validate(dict(row)) if row is not None else None


@router.get("/config")
def auth_config(config: ConfigDependency) -> dict:
    return {
        "projectId": config.firebase_project_id,
        "apiKey": config.firebase_api_key,
        "authDomain": config.firebase_auth_domain,
    }


@router.get("/profile", response_model=Account | None)
def get_profile(response: Response, uid: IdentityDependency) -> Account | None:
    response.headers["Cache-Control"] = "no-store"
    with connect() as connection:
        return _get_account(connection, uid)


@router.post("/username-availability", status_code=status.HTTP_204_NO_CONTENT)
def check_username(payload: UsernameChoice) -> Response:
    with connect() as connection:
        taken = connection.execute(
            "SELECT 1 FROM accounts WHERE username = ?", (payload.username,)
        ).fetchone()
    if taken is not None:
        raise HTTPException(409, "Username is already taken")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/profile", response_model=Account, status_code=status.HTTP_201_CREATED)
def create_profile(payload: UsernameChoice, uid: IdentityDependency) -> Account:
    with connect() as connection:
        # Serialize provisioning so two requests from the same user get the same profile.
        connection.execute("BEGIN IMMEDIATE")
        account = _get_account(connection, uid)
        if account is not None:
            return account
        with connection:
            row = connection.execute(
                """
                INSERT INTO accounts (firebase_uid, username, display_name, created_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(username) DO NOTHING
                RETURNING id, username, display_name, bio, created_at
                """,
                (uid, payload.username, payload.username, datetime.now(UTC).isoformat()),
            ).fetchone()
            if row is None:
                raise HTTPException(409, "Username is already taken")
            return Account.model_validate(dict(row))


def require_account(uid: IdentityDependency) -> Account:
    with connect() as connection:
        account = _get_account(connection, uid)
    if account is None:
        raise HTTPException(403, "Choose a Cubench username first")
    return account


AccountDependency = Annotated[Account, Depends(require_account)]
