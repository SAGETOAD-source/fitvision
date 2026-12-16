"""Authorization, data boundaries and persistence for FitVision's private coaching API."""

from datetime import timedelta

import pytest
from sqlmodel import Session, select

from app.auth.security import create_access_token
from app.db.community_models import CoachInvite, utc_now
from app.db.models import User
from app.routers.community import router

BASE = "/v1/community"


@pytest.fixture
def community_client(client):
    # Remains runnable in the isolated backend patch before main.py is wired.
    if not any(getattr(route, "path", None) == BASE + "/me" for route in client.app.routes):
        client.app.include_router(router, prefix="/v1")
    return client


def account(client, name):
    with Session(client.test_engine) as db:
        person = User(email=f"{name}@example.test", hashed_password="not-used-by-token-tests")
        db.add(person)
        db.commit()
        db.refresh(person)
        token = create_access_token(subject=str(person.id))
    return {"Authorization": f"Bearer {token}"}


def invite(client, coach):
    assert client.post(BASE + "/coach/enable", headers=coach, json={"display_name": "Coach Kim"}).status_code == 200
    response = client.post(BASE + "/coach/invites", headers=coach, json={})
    assert response.status_code == 201, response.text
    assert "no-store" in response.headers["cache-control"]
    return response.json()["code"]


def link(client, coach, trainee):
    response = client.post(
        BASE + "/coach/accept", headers=trainee, json={"code": invite(client, coach), "display_name": "Trainee Pat"}
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


def plan_data(link_id):
    return {
        "relationship_id": link_id,
        "title": "Saturday practice",
        "scheduled_date": (utc_now().date() + timedelta(days=2)).isoformat(),
        "exercises": [{"exercise": "squat", "sets": 2, "reps": 8}, {"exercise": "pushup", "sets": 1, "reps": 6}],
    }


def test_invite_requires_enabled_coach_and_is_private_single_use_and_expiring(community_client):
    client = community_client
    coach, trainee, outsider = [account(client, name) for name in ("coach", "trainee", "outsider")]

    assert client.get(BASE + "/me").status_code == 401
    assert client.post(BASE + "/coach/invites", headers=coach, json={}).status_code == 409
    code = invite(client, coach)
    with Session(client.test_engine) as db:
        row = db.exec(select(CoachInvite)).one()
        assert code != row.code_hash
        assert len(row.code_hash) == 64
    assert client.post(BASE + "/coach/accept", headers=coach, json={"code": code, "display_name": "Self"}).status_code == 404
    accepted = client.post(BASE + "/coach/accept", headers=trainee, json={"code": code, "display_name": "Pat"})
    assert accepted.status_code == 201, accepted.text
    assert accepted.json()["display_name"] == "Coach Kim"
    assert accepted.json()["role"] == "trainee"
    assert client.post(BASE + "/coach/accept", headers=outsider, json={"code": code, "display_name": "Third"}).status_code == 404

    expired_code = invite(client, coach)
    with Session(client.test_engine) as db:
        unused = db.exec(select(CoachInvite).where(CoachInvite.consumed_at.is_(None))).one()
        unused.expires_at = utc_now() - timedelta(seconds=1)
        db.add(unused)
        db.commit()
    assert client.post(
        BASE + "/coach/accept", headers=outsider, json={"code": expired_code, "display_name": "Third"}
    ).status_code == 404
    repeated = client.post(BASE + "/coach/accept", headers=trainee, json={"code": invite(client, coach), "display_name": "Pat"})
    assert repeated.status_code == 409
    assert len(client.get(BASE + "/me", headers=coach).json()["relationships"]) == 1


def test_unlinked_and_revoked_accounts_cannot_read_or_write_either_partys_records(community_client):
    client = community_client
    coach, trainee, outsider = [account(client, name) for name in ("coach", "trainee", "outsider")]
    relationship_id = link(client, coach, trainee)
    messages = f"{BASE}/relationships/{relationship_id}/messages"
    assert client.get(messages, headers=outsider).status_code == 404
    assert client.post(messages, headers=outsider, json={"text": "not a member"}).status_code == 404
    assert client.delete(f"{BASE}/relationships/{relationship_id}", headers=outsider).status_code == 404
    assert client.post(BASE + "/plans", headers=trainee, json=plan_data(relationship_id)).status_code == 404
    assert client.post(BASE + "/checkins", headers=coach, json={
        "relationship_id": relationship_id, "exercise": "squat", "reps": 10, "source": "manual",
    }).status_code == 404

    sent = client.post(messages, headers=coach, json={"text": "Good effort today"})
    assert sent.status_code == 201, sent.text
    assert sent.json()["mine"] is True
    assert client.get(messages, headers=trainee).json()["messages"][0]["mine"] is False
    assert client.post(BASE + "/plans", headers=coach, json=plan_data(relationship_id)).status_code == 201
    assert client.get(BASE + "/me", headers=outsider).json() == {
        "coach_enabled": False, "relationships": [], "plans": [], "checkins": [],
    }

    response = client.delete(f"{BASE}/relationships/{relationship_id}", headers=trainee)
    assert response.status_code == 204, response.text
    assert response.text == ""
    for headers in (coach, trainee):
        assert client.get(messages, headers=headers).status_code == 404
        assert client.post(messages, headers=headers, json={"text": "closed"}).status_code == 404
        assert client.get(BASE + "/me", headers=headers).json()["plans"] == []
    assert client.post(BASE + "/plans", headers=coach, json=plan_data(relationship_id)).status_code == 404
    new_link = link(client, coach, trainee)
    assert new_link != relationship_id
    assert client.get(f"{BASE}/relationships/{new_link}/messages", headers=trainee).json()["messages"] == []


def test_plan_totals_and_checkins_never_claim_device_counts_are_verified(community_client):
    client = community_client
    coach = account(client, "coach")
    trainee, other = [account(client, name) for name in ("trainee", "other")]
    relationship_id = link(client, coach, trainee)
    other_link = link(client, coach, other)
    created = client.post(BASE + "/plans", headers=coach, json=plan_data(relationship_id))
    plan_id = created.json()["id"]
    assert created.status_code == 201, created.text
    assert created.json()["completed"] is False
    for bad_body in (
        {"relationship_id": other_link, "plan_id": plan_id, "exercise": "squat"},
        {"relationship_id": relationship_id, "plan_id": plan_id, "exercise": "situp"},
    ):
        response = client.post(
            BASE + "/checkins", headers=other if bad_body["relationship_id"] == other_link else trainee,
            json={**bad_body, "reps": 2, "source": "manual"},
        )
        assert response.status_code in (404, 422)
    for exercise, actual, source in [("squat", 11, "tracked"), ("pushup", 0, "manual"), ("pushup", 5, "manual")]:
        logged = client.post(BASE + "/checkins", headers=trainee, json={
            "relationship_id": relationship_id, "plan_id": plan_id, "exercise": exercise,
            "reps": actual, "planned_reps": 1, "difficulty": 3, "note": "Slow practice", "source": source,
        })
        assert logged.status_code == 201, logged.text
        assert logged.json()["reps"] == actual
        assert logged.json()["planned_reps"] == (16 if exercise == "squat" else 6)
        assert logged.json()["source"] == source
        assert "verified" not in logged.json()
        coach_view = client.get(BASE + "/me", headers=coach).json()
        assert coach_view["plans"][0]["completed"] == (exercise == "pushup" and actual > 0)
    assert client.get(BASE + "/me", headers=other).json()["checkins"] == []


def test_strict_coach_inputs_reject_invalid_dates_exercises_and_camera_fields(community_client):
    client = community_client
    coach, trainee = [account(client, name) for name in ("coach", "trainee")]
    relationship_id = link(client, coach, trainee)
    base = plan_data(relationship_id)
    for field, value in (
        ("scheduled_date", "2026-12-17T00:00:00Z"),
        ("scheduled_date", "2027-02-30"),
        ("exercises", [{"exercise": "unknown", "sets": 1, "reps": 10}]),
        ("exercises", [{"exercise": "squat", "sets": 21, "reps": 10}]),
        ("exercises", [{"exercise": "squat", "sets": 2, "reps": 0}]),
        ("exercises", [base["exercises"][0], base["exercises"][0]]),
    ):
        assert client.post(BASE + "/plans", headers=coach, json={**base, field: value}).status_code == 422
    payload = {"relationship_id": relationship_id, "source": "tracked", "exercise": "squat", "reps": 4}
    for field, value in (
        ("difficulty", 6), ("reps", 20001), ("reps", True), ("note", "\x00"),
        ("camera_video", "secret-fixture-marker"), ("landmarks", ["secret-fixture-marker"]),
    ):
        result = client.post(BASE + "/checkins", headers=trainee, json={**payload, field: value})
        assert result.status_code == 422, result.text
        assert "secret-fixture-marker" not in result.text
    assert client.get(BASE + "/me", headers=coach).json()["checkins"] == []


def test_chat_pagination_and_mutation_rate_limit(community_client):
    client = community_client
    coach, trainee, outsider = [account(client, name) for name in ("coach", "trainee", "outsider")]
    relationship_id = link(client, coach, trainee)
    messages = f"{BASE}/relationships/{relationship_id}/messages"
    assert client.post(messages, headers=coach, json={"text": " "}).status_code == 422
    assert client.post(messages, headers=coach, json={"text": "a" * 2001}).status_code == 422
    for index in range(30):
        result = client.post(messages, headers=coach, json={"text": f"Message {index}"})
        assert result.status_code == 201, result.text
    assert client.post(messages, headers=coach, json={"text": "too many"}).status_code == 429
    assert client.post(messages, headers=trainee, json={"text": "Mine"}).status_code == 201
    page = client.get(messages, headers=trainee, params={"limit": 2})
    assert "no-store" in page.headers["cache-control"]
    last_messages = page.json()["messages"]
    assert [item["text"] for item in last_messages] == ["Message 29", "Mine"]
    assert [item["mine"] for item in last_messages] == [False, True]
    older = client.get(messages, headers=trainee, params={"limit": 2, "before_id": last_messages[0]["id"]})
    assert [item["text"] for item in older.json()["messages"]] == ["Message 27", "Message 28"]
    assert client.get(messages, headers=trainee, params={"limit": 101}).status_code == 422
    assert client.get(BASE + "/me", headers=coach, params={"limit": 101}).status_code == 422
    assert client.get(messages, headers=outsider).status_code == 404
