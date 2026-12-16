"""Exercise actual auth, API responses, moderation transactions and SQLite constraints."""
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlmodel import SQLModel, Session, create_engine, select
from sqlalchemy.exc import IntegrityError

from app.config import Settings, get_settings
from app.db.database import get_session
from app.db.gear_models import GearModerationAction, GearReport
from app.main import create_app

ROOT = "/v1/gear"
SAMPLE = {
    "title": "Training band",
    "category": "bands",
    "description": "An independent merchant offers this product.",
    "price_minor": 49900,
    "currency": "INR",
    "merchant_url": "https://merchant.example.com/band",
}


def signup(client, name):
    response = client.post("/v1/auth/signup", json={"email": f"{name}@example.com", "password": "QA-Only-Gear-2026!"})
    assert response.status_code == 200
    return {"Authorization": "Bearer " + response.json()["access_token"]}


def post_report(client, listing_id, buyer, **body):
    return client.post(
        ROOT + f"/listings/{listing_id}/reports", headers=buyer,
        json=body or {"reason": "unsafe_link", "note": "This goes to the wrong merchant"},
    )


@pytest.fixture
def market(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path / 'moderation.db'}", connect_args={"check_same_thread": False})
    SQLModel.metadata.create_all(engine)
    app = create_app()
    settings = get_settings()
    monkeypatch.setattr(settings, "environment", "development")
    monkeypatch.setattr(settings, "gear_moderator_user_ids", "")
    monkeypatch.setattr(settings, "gear_open_seller_enrollment", "")
    def db():
        with Session(engine) as session:
            yield session
    app.dependency_overrides[get_session] = db
    client = TestClient(app)
    owner = signup(client, "training-seller")
    buyer = signup(client, "catalogue-buyer")
    moderator = signup(client, "staff-moderator")
    moderator_id = client.get("/v1/auth/me", headers=moderator).json()["id"]
    monkeypatch.setattr(settings, "gear_moderator_user_ids", str(moderator_id))
    assert client.post(ROOT + "/seller", headers=owner, json={"display_name": "Trail Store"}).status_code == 200
    added = client.post(ROOT + "/seller/listings", headers=owner, json=SAMPLE)
    assert added.status_code == 201
    yield client, engine, owner, buyer, moderator, moderator_id, added.json()["id"], settings
    client.close()
    engine.dispose()


def moderation(client, moderator, **filters):
    res = client.get(ROOT + "/moderation", headers=moderator, params=filters)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["can_moderate"] is True
    return body["reports"]


def resolve(client, moderator, report_id, action, note=None):
    return client.post(
        ROOT + f"/moderation/reports/{report_id}/resolve",
        headers=moderator, json={"action": action, "note": note},
    )


def restore(client, moderator, listing_id, **body):
    return client.post(ROOT + f"/moderation/listings/{listing_id}/restore", headers=moderator, json=body)


@pytest.mark.parametrize("invalid", ["01", "0", "-1", "1,broken", "1,", "1,,2", "١", "2147483648", "1\n2"])
def test_allowlist_malformed_config_grants_nobody(invalid):
    assert Settings(_env_file=None, gear_moderator_user_ids=invalid).gear_moderator_ids == frozenset()


def test_allowlist_trim_and_strict_production_policy():
    settings = Settings(_env_file=None, environment="production", gear_moderator_user_ids=" 3, 7,3 ")
    assert settings.gear_moderator_ids == frozenset({3, 7})
    assert settings.gear_seller_enrollment_open is False
    settings.gear_open_seller_enrollment = "yes"
    assert settings.gear_seller_enrollment_open is False
    settings.gear_open_seller_enrollment = "true"
    assert settings.gear_seller_enrollment_open is True
    settings.gear_moderator_user_ids = "3,broken"
    assert settings.gear_seller_enrollment_open is False


def test_production_seller_default_closed_but_existing_seller_can_update(market, monkeypatch):
    client, _, owner, buyer, _, _, listing_id, settings = market
    monkeypatch.setattr(settings, "environment", "production")
    assert client.get(ROOT + "/seller", headers=buyer).json()["enrollment_open"] is False
    assert client.post(ROOT + "/seller", headers=buyer, json={"display_name": "New Shop"}).status_code == 403
    assert client.post(ROOT + "/seller", headers=owner, json={"display_name": "Updated shop"}).status_code == 200
    assert client.patch(ROOT + f"/seller/listings/{listing_id}", headers=owner, json={"active": False}).status_code == 200
    monkeypatch.setattr(settings, "gear_open_seller_enrollment", "true")
    assert client.get(ROOT + "/seller", headers=buyer).json()["enrollment_open"] is True
    assert client.post(ROOT + "/seller", headers=buyer, json={"display_name": "New Shop"}).status_code == 200


def test_received_is_idempotent_and_does_not_enumerate_or_auto_hide(market):
    client, _, owner, buyer, moderator, _, listing_id, _ = market
    assert post_report(client, listing_id, {}).status_code == 401
    for user, target in [(owner, listing_id), (buyer, listing_id + 200), (buyer, listing_id), (buyer, listing_id)]:
        response = post_report(client, target, user)
        assert response.status_code == 202
        assert response.json() == {"status": "received"}
    [report] = moderation(client, moderator)
    assert (report["listing_id"], report["reason"], report["status"]) == (listing_id, "unsafe_link", "pending")
    assert report["listing_available"] is True and report["moderation_held"] is False
    assert report["note"] == "This goes to the wrong merchant"
    assert "reporter_id" not in report
    assert len(client.get(ROOT).json()["listings"]) == 1
    assert "note" not in client.get(ROOT + "/seller", headers=owner).json()["listings"][0]


def test_nonstaff_denied_even_when_own_listing_or_they_reported(market, monkeypatch):
    client, _, owner, buyer, moderator, _, listing_id, settings = market
    post_report(client, listing_id, buyer)
    report = moderation(client, moderator)[0]
    for user in [owner, buyer]:
        assert client.get(ROOT + "/moderation", headers=user).status_code == 403
        assert resolve(client, user, report["id"], "hide").status_code == 403
        assert restore(client, user, listing_id).status_code == 403
    assert client.get(ROOT + "/moderation").status_code == 401
    monkeypatch.setattr(settings, "gear_moderator_user_ids", "")
    assert client.get(ROOT + "/moderation", headers=moderator).status_code == 403


def test_hold_survives_seller_edits_restore_and_audit(market):
    client, engine, owner, buyer, moderator, mod_id, listing_id, _ = market
    assert post_report(client, listing_id, buyer).status_code == 202
    [report] = moderation(client, moderator)
    resolved = resolve(client, moderator, report["id"], "hide", "Review confirmed unsafe link.")
    assert (resolved.status_code, resolved.json()) == (200, {"status": "hidden"})
    assert resolve(client, moderator, report["id"], "dismiss").status_code == 409
    assert client.get(ROOT).json()["listings"] == []
    assert moderation(client, moderator) == []
    [hidden] = moderation(client, moderator, status="hidden")
    assert hidden["moderation_held"] is True
    sellpath = ROOT + f"/seller/listings/{listing_id}"
    assert client.patch(sellpath, headers=owner, json={"moderation_held": False}).status_code == 422
    assert post_report(client, listing_id, buyer).json() == {"status": "received"}
    assert moderation(client, moderator) == []
    assert client.patch(sellpath, headers=owner, json={"title": "New title", "active": False}).json()["moderation_held"] is True
    assert client.get(ROOT).json()["listings"] == []
    restored = restore(client, moderator, listing_id, note="Seller has corrected it.")
    assert (restored.status_code, restored.json()) == (200, {"status": "restored"})
    assert restore(client, moderator, listing_id).json() == {"status": "unchanged"}
    assert client.get(ROOT).json()["listings"] == []
    assert client.patch(sellpath, headers=owner, json={"active": True}).json()["moderation_held"] is False
    assert client.get(ROOT).json()["listings"][0]["title"] == "New title"
    with Session(engine) as db:
        actions = db.exec(select(GearModerationAction).order_by(GearModerationAction.id)).all()
        assert [(row.action, row.moderator_id) for row in actions] == [("hide", mod_id), ("restore", mod_id)]
        assert all(row.created_at and row.note for row in actions)


def test_withdrawal_keeps_snapshot_and_cannot_hide_reused_identifier(market):
    client, _, owner, buyer, moderator, _, listing_id, _ = market
    assert post_report(client, listing_id, buyer).status_code == 202
    [report] = moderation(client, moderator)
    sellpath = ROOT + f"/seller/listings/{listing_id}"
    assert client.patch(sellpath, headers=owner, json={"merchant_url": "https://other.example.com/item"}).status_code == 200
    assert moderation(client, moderator)[0]["merchant_url"] == SAMPLE["merchant_url"]
    assert client.delete(sellpath, headers=owner).status_code == 204
    recreated = client.post(ROOT + "/seller/listings", headers=owner, json=SAMPLE)
    assert recreated.status_code == 201
    [withdrawn] = moderation(client, moderator)
    assert withdrawn["listing_available"] is False
    assert resolve(client, moderator, report["id"], "hide").status_code == 409
    assert resolve(client, moderator, report["id"], "dismiss", "Seller removed it.").status_code == 200
    assert len(client.get(ROOT).json()["listings"]) == 1
    [closed] = moderation(client, moderator, status="dismissed")
    assert closed["listing_id"] == listing_id and closed["listing_available"] is False


def test_pending_unique_across_concurrent_http_requests(market):
    client, engine, _, buyer, moderator, _, listing_id, _ = market
    with ThreadPoolExecutor(4) as pool:
        statuses = list(pool.map(lambda _: post_report(client, listing_id, buyer).status_code, range(4)))
    assert statuses == [202] * 4
    assert len(moderation(client, moderator)) == 1
    with Session(engine) as db:
        report = db.exec(select(GearReport)).one()
        db.add(GearReport(**report.model_dump(exclude={"id"})))
        with pytest.raises(IntegrityError):
            db.commit()


def test_bounds_rate_limit_and_dismiss_without_hiding(market):
    client, _, _, buyer, moderator, _, listing_id, _ = market
    assert post_report(client, listing_id, buyer, reason="new_reason").status_code == 422
    assert post_report(client, listing_id, buyer, reason="other", note="X" * 501).status_code == 422
    assert post_report(client, listing_id, buyer, reason="other", note="secret\u202e").status_code == 422
    assert client.get(ROOT + "/moderation?limit=101", headers=moderator).status_code == 422
    for _ in range(12):
        assert post_report(client, listing_id, buyer, reason="other").status_code == 202
    assert post_report(client, listing_id, buyer, reason="other").status_code == 429
    [report] = moderation(client, moderator)
    assert resolve(client, moderator, report["id"], "dismiss").json() == {"status": "dismissed"}
    assert len(client.get(ROOT).json()["listings"]) == 1
