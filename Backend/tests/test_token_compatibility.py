"""Exercise the existing HS256 wire format without a second JWT library."""

import base64
import hashlib
import hmac
import json
import secrets
import time

import pytest

from app.auth import security


@pytest.fixture
def signing_key(monkeypatch):
    key = secrets.token_urlsafe(48)
    monkeypatch.setattr(security.settings, "jwt_secret_key", key)
    monkeypatch.setattr(security.settings, "jwt_algorithm", "HS256")
    return key


def _encode(value):
    return base64.urlsafe_b64encode(value).rstrip(b"=")


def _legacy_token(key, claims):
    header = _encode(b'{"alg":"HS256","typ":"JWT"}')
    payload = _encode(json.dumps(claims).encode())
    signed = header + b"." + payload
    signature = hmac.new(key.encode(), signed, hashlib.sha256).digest()
    return (signed + b"." + _encode(signature)).decode()


def test_compatible_tokens(signing_key):
    claims = {"sub": "42", "exp": int(time.time()) + 300}
    assert security.decode_access_token(_legacy_token(signing_key, claims)) == "42"
    assert security.decode_access_token(security.create_access_token("42")) == "42"


def test_expiration_signature_and_subject_required(signing_key):
    future = int(time.time()) + 300
    for claims in ({"sub": "42"}, {"exp": future}, {"sub": "", "exp": future},
                   {"sub": "42", "exp": 1}, {"sub": 42, "exp": future}):
        assert security.decode_access_token(_legacy_token(signing_key, claims)) is None
    other = _legacy_token(secrets.token_urlsafe(48), {"sub": "42", "exp": future})
    assert security.decode_access_token(other) is None
