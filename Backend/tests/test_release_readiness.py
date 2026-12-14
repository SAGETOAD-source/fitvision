"""Release checks using isolated test credentials, models and SQLite."""

from pathlib import Path
import runpy
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, inspect
from sqlalchemy.exc import OperationalError

from app.auth.security import verify_password
from app.db.database import get_session
from app.db.models import User, WorkoutSession
from app.dependencies import get_model_registry
from app.exercises_config import EXERCISES
from app.routers import auth


@pytest.fixture
def ready_client(client):
    registry = SimpleNamespace(loaded=list(EXERCISES), missing=[])
    client.app.dependency_overrides[get_model_registry] = lambda: registry
    return client


def test_ready_with_models_and_db(ready_client):
    response = ready_client.get("/health/ready")
    assert response.status_code == 200
    assert response.json() == {"ready": True, "missing_models": []}


def test_not_ready_with_partial_model_set(client, stub_registry):
    response = client.get("/health/ready")
    assert response.status_code == 503
    assert response.json() == {
        "ready": False,
        "missing_models": sorted(set(EXERCISES) - set(stub_registry.loaded)),
    }


def test_db_failure_affects_readiness_only(ready_client):
    class OfflineSession:
        def exec(self, statement):
            raise OperationalError("SELECT 1", {}, RuntimeError("private diagnostics"))

    ready_client.app.dependency_overrides[get_session] = OfflineSession
    response = ready_client.get("/health/ready")
    assert response.status_code == 503
    assert response.json() == {"ready": False, "missing_models": []}
    assert ready_client.get("/health").status_code == 200


def test_failed_logins_each_verify_once_and_return_the_same_error(client):
    email = "member@example.test"
    assert client.post("/v1/auth/signup", json={
        "email": email, "password": "sample-test-login",
    }).status_code in (200, 201)
    errors = []
    for candidate in (email, "absent@example.test"):
        with patch.object(auth, "verify_password", wraps=verify_password) as verify:
            response = client.post("/v1/auth/login", json={
                "email": candidate, "password": "another-test-input",
            })
            verify.assert_called_once()
        assert response.status_code == 401
        errors.append(response.json()["detail"])
    assert errors[0] == errors[1]


def test_save_retry_is_atomic_and_scoped_to_the_user(auth_client, auth_client_2):
    payload = {
        "exercise": "squat", "rep_count": 1,
        "started_at": "2026-12-12T09:00:00Z",
        "ended_at": "2026-12-12T09:00:10Z",
    }
    headers = {"Idempotency-Key": "bc8997f9-444a-4b53-9aa4-85aec183d052"}

    def save(client, **changes):
        return client.post("/v1/workouts", json={**payload, **changes}, headers=headers)

    first = save(auth_client)
    assert first.status_code == 200
    replay = save(auth_client)
    assert replay.status_code == 200
    assert replay.json() == first.json()
    assert save(auth_client, rep_count=2).status_code == 409

    other = save(auth_client_2)
    assert other.status_code == 200
    assert other.json()["id"] != first.json()["id"]
    for client in (auth_client, auth_client_2):
        assert client.get("/v1/workouts").json()["total"] == 1
        assert client.get("/v1/stats").json()["total_reps"] == 1


def test_invalid_save_key_is_rejected_before_writing(auth_client):
    response = auth_client.post("/v1/workouts", headers={"Idempotency-Key": "invalid"}, json={
        "exercise": "squat", "rep_count": 2,
        "started_at": "2026-12-12T09:00:00Z",
        "ended_at": "2026-12-12T09:00:10Z",
    })
    assert response.status_code == 422
    assert auth_client.get("/v1/workouts").json()["total"] == 0


def test_save_key_migration_round_trip_on_disposable_schema():
    path = Path(__file__).resolve().parents[1] / "alembic/versions/0003_workout_save_keys.py"
    migration = runpy.run_path(str(path))
    engine = create_engine("sqlite://")
    with engine.begin() as connection:
        User.__table__.create(connection)
        WorkoutSession.__table__.create(connection)
        with Operations.context(MigrationContext.configure(connection)):
            migration["upgrade"]()
            schema = inspect(connection)
            assert schema.get_pk_constraint("workoutsavekey")["constrained_columns"] == [
                "user_id", "save_key",
            ]
            assert {fk["referred_table"] for fk in schema.get_foreign_keys("workoutsavekey")} == {
                "user", "workoutsession",
            }
            migration["downgrade"]()
            assert set(inspect(connection).get_table_names()) == {"user", "workoutsession"}


def test_response_policies_cover_api_errors_and_https(client):
    response = client.get("https://testserver/v1/workouts")
    assert response.status_code == 401
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert "default-src 'none'" in response.headers["Content-Security-Policy"]
    assert response.headers["Referrer-Policy"] == "no-referrer"
    assert "camera=()" in response.headers["Permissions-Policy"]
    assert response.headers["Strict-Transport-Security"] == "max-age=31536000"
    assert "Strict-Transport-Security" not in client.get("/health").headers
