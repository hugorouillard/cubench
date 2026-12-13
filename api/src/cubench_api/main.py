import sqlite3
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from uuid import UUID

import firebase_admin
from fastapi import FastAPI, HTTPException, Response, status
from fastapi.responses import JSONResponse

from cubench_api.auth import AccountDependency, initialize_firebase, router as auth_router
from cubench_api.config import ConfigDependency, load_runtime_config
from cubench_api.database import connect, database_is_ready, initialize_database
from cubench_api.schemas import (
    AccountDetails,
    AccountUpdate,
    ExportData,
    Solve,
    SolveCreate,
    SolveUpdate,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    config = load_runtime_config()
    initialize_database(config.db_path)
    firebase = initialize_firebase(config)
    app.state.runtime_config = config
    app.state.firebase = firebase
    try:
        yield
    finally:
        del app.state.runtime_config
        del app.state.firebase
        firebase_admin.delete_app(firebase)


app = FastAPI(title="Cubench API", lifespan=lifespan)
app.include_router(auth_router)


@app.get("/api/health/live")
def health_live() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/health/ready")
def health_ready(config: ConfigDependency) -> JSONResponse:
    if database_is_ready(config.db_path):
        return JSONResponse(content={"status": "ok"})
    return JSONResponse(status_code=503, content={"status": "unavailable"})


@app.get("/api/account", response_model=AccountDetails)
def get_account(account: AccountDependency) -> dict:
    return account.model_dump()


@app.patch("/api/account", response_model=AccountDetails)
def update_account(payload: AccountUpdate, account: AccountDependency) -> dict:
    with connect() as connection:
        connection.execute(
            "UPDATE accounts SET display_name = ?, bio = ? WHERE id = ?",
            (payload.display_name, payload.bio, account.id),
        )
        row = connection.execute(
            "SELECT id, display_name, bio, created_at FROM accounts WHERE id = ?",
            (account.id,),
        ).fetchone()
        connection.commit()
    return dict(row)


@app.get("/api/solves", response_model=list[Solve])
def list_solves(account: AccountDependency) -> list[dict]:
    with connect() as connection:
        rows = connection.execute(
            """
            SELECT id, duration_ms, penalty, scramble, recorded_at, created_at
            FROM solves WHERE account_id = ?
            ORDER BY recorded_at DESC, id DESC
            """,
            (account.id,),
        ).fetchall()
    return [dict(row) for row in rows]


@app.post(
    "/api/solves", response_model=Solve, status_code=status.HTTP_201_CREATED
)
def create_solve(payload: SolveCreate, account: AccountDependency) -> dict:
    solve = {
        **payload.model_dump(mode="json"),
        "created_at": datetime.now(UTC).isoformat(),
    }
    try:
        with connect() as connection:
            connection.execute(
                """
                INSERT INTO solves (
                    account_id, id, duration_ms, penalty, scramble,
                    recorded_at, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (account.id, *solve.values()),
            )
            connection.commit()
    except sqlite3.IntegrityError as error:
        if "UNIQUE constraint failed" in str(error):
            with connect() as connection:
                row = connection.execute(
                    """
                    SELECT id, duration_ms, penalty, scramble, recorded_at, created_at
                    FROM solves WHERE account_id = ? AND id = ?
                    """,
                    (account.id, str(payload.id)),
                ).fetchone()
            expected = payload.model_dump(mode="json")
            if row and all(row[key] == value for key, value in expected.items()):
                return dict(row)
        raise HTTPException(status_code=409, detail="Solve already exists") from error
    return solve


@app.patch("/api/solves/{solve_id}", response_model=Solve)
def update_solve(
    solve_id: UUID, payload: SolveUpdate, account: AccountDependency
) -> dict:
    with connect() as connection:
        cursor = connection.execute(
            """
            UPDATE solves
            SET duration_ms = COALESCE(?, duration_ms),
                penalty = COALESCE(?, penalty)
            WHERE account_id = ? AND id = ?
            """,
            (payload.duration_ms, payload.penalty, account.id, str(solve_id)),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Solve not found")
        row = connection.execute(
            """
            SELECT id, duration_ms, penalty, scramble, recorded_at, created_at
            FROM solves WHERE account_id = ? AND id = ?
            """,
            (account.id, str(solve_id)),
        ).fetchone()
        connection.commit()
    return dict(row)


@app.delete("/api/solves/{solve_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_solve(solve_id: UUID, account: AccountDependency) -> Response:
    with connect() as connection:
        cursor = connection.execute(
            "DELETE FROM solves WHERE account_id = ? AND id = ?",
            (account.id, str(solve_id)),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Solve not found")
        connection.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.get("/api/export", response_model=ExportData)
def export_data(account: AccountDependency) -> dict:
    with connect() as connection:
        account_details = connection.execute(
            "SELECT id, display_name, bio, created_at FROM accounts WHERE id = ?",
            (account.id,),
        ).fetchone()
        solves = connection.execute(
            """
            SELECT id, duration_ms, penalty, scramble, recorded_at, created_at
            FROM solves WHERE account_id = ? ORDER BY recorded_at, id
            """,
            (account.id,),
        ).fetchall()
    return {
        "version": 4,
        "exported_at": datetime.now(UTC).isoformat(),
        "account": dict(account_details),
        "solves": [dict(row) for row in solves],
    }
