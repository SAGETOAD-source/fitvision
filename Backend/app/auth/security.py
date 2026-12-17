"""
security.py

Password hashing (bcrypt via passlib) and JWT creation/verification.
Kept separate from route/dependency code so it's pure, easily unit-
tested, and has zero FastAPI imports.
"""

from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from passlib.context import CryptContext

from app.config import get_settings

settings = get_settings()
_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    # bcrypt silently ignores bytes past 72; refuse instead of truncating.
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Password must be at most 72 bytes in UTF-8")
    return _pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return _pwd_context.verify(plain_password, hashed_password)


def create_access_token(subject: str, expires_minutes: Optional[int] = None) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes if expires_minutes is not None else settings.access_token_expire_minutes
    )
    payload = {"sub": subject, "exp": expire}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> Optional[str]:
    """Returns the subject (user id, as a string) if valid, else None."""
    try:
        payload = jwt.decode(
            token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "exp"]},
        )
        subject = payload.get("sub")
        return subject if isinstance(subject, str) and subject else None
    except jwt.InvalidTokenError:
        return None
