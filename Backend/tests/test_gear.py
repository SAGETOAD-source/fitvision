from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlmodel import Session, SQLModel
from sqlmodel.pool import StaticPool

from app.db.database import get_session
from app.main import create_app
from app.routers import gear

ROOT = "/v1/gear"
SAMPLE = {
    "title": "Adjustable resistance band",
    "category": "bands",
    "description": "<b>Seller-listed equipment</b>. Check the merchant’s current stock.",
    "price_minor": 49900,
    "currency": "INR",
    "merchant_url": "https://merchant.example.com/band",
}


@pytest.fixture
def marketplace():
    app = create_app()
    app.include_router(gear.router, prefix="/v1")
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    SQLModel.metadata.create_all(engine)

    def session():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_session] = session
    client = TestClient(app)
    yield client
    client.close()
    engine.dispose()


def signup(client, nickname):
    res = client.post("/v1/auth/signup", json={"email": f"{nickname}@example.com", "password": "GearQA-only-01!"})
    assert res.status_code == 200
    return {"Authorization": "Bearer " + res.json()["access_token"]}


def enroll(client, user, name="Training Shop"):
    return client.post(ROOT + "/seller", json={"display_name": name}, headers=user)


@pytest.fixture
def owner(marketplace):
    user = signup(marketplace, "one")
    assert enroll(marketplace, user).status_code == 200
    return user


def new_listing(client, user, **changes):
    res = client.post(ROOT + "/seller/listings", headers=user, json={**SAMPLE, **changes})
    assert res.status_code == 201, res.text
    return res.json()


def test_public_empty_and_authentication(marketplace):
    assert marketplace.get(ROOT).json() == {"listings": []}
    for method, path, content in [
        ("GET", "/seller", None), ("POST", "/seller", {"display_name": "Shop"}),
        ("POST", "/seller/listings", SAMPLE), ("PATCH", "/seller/listings/1", {"active": False}),
        ("DELETE", "/seller/listings/1", None),
    ]:
        assert marketplace.request(method, ROOT + path, json=content).status_code == 401
    nonseller = signup(marketplace, "regular")
    assert marketplace.get(ROOT + "/seller", headers=nonseller).json() == {
        "enabled": False, "enrollment_open": True, "display_name": None, "listings": [],
    }
    assert marketplace.post(ROOT + "/seller/listings", headers=nonseller, json=SAMPLE).status_code == 403


def test_own_create_visibility_edit_delete_and_privacy(marketplace, owner):
    created = new_listing(marketplace, owner)
    assert created["active"] is True
    assert created["description"] == SAMPLE["description"]
    listed = marketplace.get(ROOT).json()["listings"][0]
    assert set(listed) == {"id", "title", "category", "description", "price_minor", "currency", "merchant_url", "seller_name"}
    assert listed["seller_name"] == "Training Shop"
    path = ROOT + f"/seller/listings/{created['id']}"
    assert marketplace.patch(path, headers=owner, json={"active": False, "price_minor": 59900}).status_code == 200
    assert marketplace.get(ROOT).json()["listings"] == []
    seller = marketplace.get(ROOT + "/seller", headers=owner).json()
    assert seller["listings"][0]["price_minor"] == 59900
    assert seller["listings"][0]["active"] is False
    assert enroll(marketplace, owner, "Updated merchant").status_code == 200
    assert marketplace.patch(path, headers=owner, json={"active": True}).status_code == 200
    assert marketplace.get(ROOT).json()["listings"][0]["seller_name"] == "Updated merchant"
    assert marketplace.delete(path, headers=owner).status_code == 204
    assert marketplace.get(ROOT).json()["listings"] == []


def test_other_seller_cannot_read_owner_dashboard_or_mutate_listing(marketplace, owner):
    other = signup(marketplace, "other")
    assert enroll(marketplace, other, "Other Shop").status_code == 200
    listing = new_listing(marketplace, owner)
    path = ROOT + f"/seller/listings/{listing['id']}"
    assert marketplace.get(ROOT + "/seller", headers=other).json()["listings"] == []
    assert marketplace.patch(path, headers=other, json={"active": False}).status_code == 404
    assert marketplace.delete(path, headers=other).status_code == 404
    assert marketplace.get(ROOT).json()["listings"][0]["id"] == listing["id"]


@pytest.mark.parametrize("bad", [
    {"merchant_url": "http://merchant.example.com/band"},
    {"merchant_url": "javascript:alert(1)"},
    {"merchant_url": "https://merchant.example.com@unrelated.example.com/"},
    {"merchant_url": "https://127.0.0.1/item"},
    {"merchant_url": "https://0x7f000001/item"},
    {"merchant_url": "https://merchant.internal/item"},
    {"merchant_url": "https://merchant.example.com:8443/item"},
    {"merchant_url": "https://merchant.example.com\\@another.example.com/"},
    {"description": "x" * 601},
    {"description": "abc\u202eevil"},
    {"price_minor": "100"},
    {"price_minor": True},
    {"price_minor": 100000001},
    {"price_minor": 0},
    {"currency": "BTC"},
    {"category": "unknown"},
    {"seller_id": 999},
    {"active": False},
])
def test_rejects_outbound_address_and_payload_shapes(marketplace, owner, bad):
    assert marketplace.post(ROOT + "/seller/listings", headers=owner, json={**SAMPLE, **bad}).status_code == 422
    assert marketplace.get(ROOT).json()["listings"] == []


def test_seller_name_bounds_and_owned_patch_contract(marketplace, owner):
    assert enroll(marketplace, owner, "  ").status_code == 422
    assert enroll(marketplace, owner, "x" * 65).status_code == 422
    path = ROOT + f"/seller/listings/{new_listing(marketplace, owner)['id']}"
    for payload in ({}, {"title": None}, {"active": 1}, {"seller_id": 2}):
        assert marketplace.patch(path, headers=owner, json=payload).status_code == 422


def test_bounded_catalogue_and_seller_limits(marketplace, owner):
    first = new_listing(marketplace, owner, title="Band A")
    new_listing(marketplace, owner, title="Mat B", category="mats")
    filtered = marketplace.get(ROOT, params={"category": "bands", "limit": 1}).json()
    assert [listing["id"] for listing in filtered["listings"]] == [first["id"]]
    assert marketplace.get(ROOT, params={"limit": 49}).status_code == 422
    assert marketplace.get(ROOT, params={"offset": -1}).status_code == 422
    for i in range(18):
        new_listing(marketplace, owner, title=f"Additional {i}")
    assert marketplace.post(ROOT + "/seller/listings", headers=owner, json=SAMPLE).status_code == 409
    assert marketplace.delete(ROOT + f"/seller/listings/{first['id']}", headers=owner).status_code == 204
    new_listing(marketplace, owner)


def test_limits_repeated_seller_enrollment(marketplace, owner):
    for i in range(7):
        assert enroll(marketplace, owner, f"Training Shop {i}").status_code == 200
    assert enroll(marketplace, owner, "Too many changes").status_code == 429
