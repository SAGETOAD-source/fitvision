"""Public gear catalogue, plus account-bound seller controls. No payment or URL fetch."""
import ipaddress
import re
import unicodedata
from typing import Annotated, Literal
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request, Response
from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, model_validator
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.auth.dependencies import get_current_user
from app.config import get_settings
from app.db.database import get_session
from app.db.gear_models import GearListing, GearReport, GearSeller, lock_listing
from app.db.models import User
from app.rate_limit import limiter
from app.routers.gear_moderation import router as moderation_router

router = APIRouter(prefix="/gear", tags=["gear"])
CATEGORIES = Literal["weights", "bands", "mats", "accessories", "other"]
CURRENCIES = Literal["INR", "USD", "EUR", "GBP"]
MAX_LISTINGS = 20
Auth = Annotated[User, Depends(get_current_user)]
DB = Annotated[Session, Depends(get_session)]
ListingID = Annotated[int, Path(gt=0, le=2147483647)]
Price = Annotated[int, Field(strict=True, ge=1, le=100000000)]


def plain_text(text: str, *, multiline: bool = False) -> str:
    # Store plain, render escaped; reject hidden control/direction override characters.
    if any(unicodedata.category(char).startswith("C") and not (multiline and char in "\n\r") for char in text):
        raise ValueError("Use ordinary text without control characters.")
    return text


def public_checkout_url(value: str) -> str:
    # This is syntactic outbound-link validation, not merchant or DNS verification.
    # Never fetch, preview or resolve a seller-provided address on the server.
    if chr(92) in value or any(ch.isspace() or unicodedata.category(ch).startswith("C") for ch in value):
        raise ValueError("Enter a plain HTTPS merchant URL.")
    try:
        parts = urlsplit(value)
        host = parts.hostname or ""
        port = parts.port
    except ValueError as exc:
        raise ValueError("Enter a valid HTTPS merchant URL.") from exc
    if parts.scheme != "https" or parts.username is not None or parts.password is not None or port not in (None, 443):
        raise ValueError("Use a public HTTPS merchant URL without sign-in credentials or a custom port.")
    try:
        ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        raise ValueError("Use a public merchant domain, not an IP address.")
    labels = host.split(".")
    if (len(host) > 253 or len(labels) < 2 or
        not re.fullmatch(r"[a-z]{2,63}", labels[-1]) or
        labels[-1] in {"local", "localhost", "internal", "test", "invalid", "onion", "example", "lan", "home", "corp"} or
        any(not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label) or label.startswith("xn--") for label in labels) or
        parts.netloc.lower() not in {host, host + ":443"}):
        raise ValueError("Use a publicly recognizable ASCII merchant domain.")
    return value


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=64), AfterValidator(plain_text)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100), AfterValidator(plain_text)]
Description = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=8, max_length=600),
    AfterValidator(lambda text: plain_text(text, multiline=True)),
]
MerchantURL = Annotated[str, StringConstraints(strip_whitespace=True, min_length=9, max_length=500), AfterValidator(public_checkout_url)]


class SellerInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    display_name: Name


class ListingInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: Title
    category: CATEGORIES
    description: Description
    price_minor: Price
    currency: CURRENCIES
    merchant_url: MerchantURL


class ListingPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: Title | None = None
    category: CATEGORIES | None = None
    description: Description | None = None
    price_minor: Price | None = None
    currency: CURRENCIES | None = None
    merchant_url: MerchantURL | None = None
    active: Annotated[bool, Field(strict=True)] | None = None

    @model_validator(mode="after")
    def require_nonnull_changes(self):
        if not self.model_fields_set or any(getattr(self, key) is None for key in self.model_fields_set):
            raise ValueError("Provide at least one non-null listing field to change.")
        return self


class PublicListing(BaseModel):
    id: int
    title: str
    category: CATEGORIES
    description: str
    price_minor: int
    currency: CURRENCIES
    merchant_url: str
    seller_name: str


class SellerListing(PublicListing):
    active: bool
    moderation_held: bool


class CatalogueResponse(BaseModel):
    listings: list[PublicListing]


class SellerResponse(BaseModel):
    enabled: bool
    enrollment_open: bool
    display_name: str | None
    listings: list[SellerListing]


def _public(row: GearListing, display_name: str) -> PublicListing:
    return PublicListing(
        id=row.id, title=row.title, category=row.category, description=row.description,
        price_minor=row.price_minor, currency=row.currency, merchant_url=row.merchant_url,
        seller_name=display_name,
    )


def _private(row: GearListing, display_name: str) -> SellerListing:
    return SellerListing(**_public(row, display_name).model_dump(), active=row.active, moderation_held=row.moderation_held)


def _require_seller(db: Session, user: User) -> GearSeller:
    seller = db.get(GearSeller, user.id)
    if not seller:
        raise HTTPException(status_code=403, detail="Enable your seller profile first.")
    return seller


def _own_listing(db: Session, seller: GearSeller, listing_id: int) -> GearListing:
    row = lock_listing(db, listing_id, seller_id=seller.user_id)
    if not row:
        raise HTTPException(status_code=404, detail="Listing not found.")
    return row


def _seller_view(db: Session, user: User) -> SellerResponse:
    seller = db.get(GearSeller, user.id)
    if not seller:
        return SellerResponse(
            enabled=False, enrollment_open=get_settings().gear_seller_enrollment_open,
            display_name=None, listings=[],
        )
    rows = db.exec(
        select(GearListing)
        .where(GearListing.seller_id == seller.user_id)
        .order_by(GearListing.id.desc())
        .limit(MAX_LISTINGS)
    ).all()
    return SellerResponse(
        enabled=True, enrollment_open=get_settings().gear_seller_enrollment_open, display_name=seller.display_name,
        listings=[_private(row, seller.display_name) for row in rows],
    )


@router.get("", response_model=CatalogueResponse)
@limiter.limit("120/minute")
def catalogue(
    request: Request,
    db: DB,
    category: CATEGORIES | None = None,
    limit: int = Query(24, ge=1, le=48),
    offset: int = Query(0, ge=0, le=10000),
):
    statement = (
        select(GearListing, GearSeller.display_name)
        .join(GearSeller, GearSeller.user_id == GearListing.seller_id)
        .join(User, User.id == GearSeller.user_id)
        .where(GearListing.active.is_(True), GearListing.moderation_held.is_(False), User.is_active.is_(True))
    )
    if category:
        statement = statement.where(GearListing.category == category)
    rows = db.exec(statement.order_by(GearListing.id.desc()).offset(offset).limit(limit)).all()
    return CatalogueResponse(listings=[_public(row, name) for row, name in rows])


@router.get("/seller", response_model=SellerResponse)
@limiter.limit("60/minute")
def seller_dashboard(request: Request, user: Auth, db: DB):
    return _seller_view(db, user)


@router.post("/seller", response_model=SellerResponse)
@limiter.limit("8/hour")
def enable_or_rename_seller(request: Request, values: SellerInput, user: Auth, db: DB):
    seller = db.get(GearSeller, user.id)
    if seller:
        seller.display_name = values.display_name
    else:
        if not get_settings().gear_seller_enrollment_open:
            raise HTTPException(status_code=403, detail="New seller enrollment is closed.")
        seller = GearSeller(user_id=user.id, display_name=values.display_name)
    db.add(seller)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Seller profile changed. Reload and try again.") from exc
    return _seller_view(db, user)


@router.post("/seller/listings", response_model=SellerListing, status_code=201)
@limiter.limit("24/hour")
def create_listing(request: Request, values: ListingInput, user: Auth, db: DB):
    seller = _require_seller(db, user)
    used = set(db.exec(select(GearListing.slot).where(GearListing.seller_id == seller.user_id)).all())
    slot = next((i for i in range(MAX_LISTINGS) if i not in used), None)
    if slot is None:
        raise HTTPException(status_code=409, detail="A seller can have up to 20 listings. Remove one to create another.")
    row = GearListing(seller_id=seller.user_id, slot=slot, **values.model_dump())
    db.add(row)
    try:
        db.commit()
    except IntegrityError as exc:
        # The unique seller+slot index makes the cap race-safe.
        db.rollback()
        raise HTTPException(status_code=409, detail="Listings changed. Refresh and try again.") from exc
    db.refresh(row)
    return _private(row, seller.display_name)


@router.patch("/seller/listings/{listing_id}", response_model=SellerListing)
@limiter.limit("30/minute")
def edit_listing(request: Request, listing_id: ListingID, values: ListingPatch, user: Auth, db: DB):
    seller = _require_seller(db, user)
    row = _own_listing(db, seller, listing_id)
    row.sqlmodel_update(values.model_dump(exclude_unset=True))
    db.add(row)
    db.commit()
    db.refresh(row)
    return _private(row, seller.display_name)


@router.delete("/seller/listings/{listing_id}", status_code=204)
@limiter.limit("30/minute")
def remove_listing(request: Request, listing_id: ListingID, user: Auth, db: DB):
    seller = _require_seller(db, user)
    listing = _own_listing(db, seller, listing_id)
    # Keep historical snapshots even on local databases with FK enforcement disabled.
    db.exec(sa.update(GearReport).where(GearReport.listing_id == listing.id).values(listing_id=None))
    db.delete(listing)
    db.commit()
    return Response(status_code=204)


router.include_router(moderation_router)
