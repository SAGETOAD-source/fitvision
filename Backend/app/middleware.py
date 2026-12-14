"""
middleware.py

Cross-cutting behavior for every request

1. A unique request ID, generated per request and echoed back in the
   `X-Request-ID` response header - lets a frontend or client log a
   failing request ID and you can grep it straight out of backend logs.
2. Timing + structured access logging (method, path, status, duration).
3. Browser response protections, including for CORS preflight.
"""

import time
import uuid
from contextvars import ContextVar

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from app.logging_config import get_logger

logger = get_logger("fitvision.access")

_request_id_ctx: ContextVar[str] = ContextVar("request_id", default="-")


def get_current_request_id() -> str:
    return _request_id_ctx.get()


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID", str(uuid.uuid4())[:8])
        token = _request_id_ctx.set(request_id)
        start = time.perf_counter()

        try:
            response = await call_next(request)
        except Exception:
            duration_ms = (time.perf_counter() - start) * 1000
            logger.error(
                f"{request.method} {request.scope['path']} -> UNHANDLED EXCEPTION ({duration_ms:.1f}ms)",
                extra={"request_id": request_id},
            )
            raise
        finally:
            _request_id_ctx.reset(token)

        duration_ms = (time.perf_counter() - start) * 1000
        logger.info(
            f"{request.method} {request.scope['path']} -> {response.status_code} ({duration_ms:.1f}ms)",
            extra={"request_id": request_id},
        )
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        # Interactive API docs render HTML with their own scripts and styles.
        policy = "frame-ancestors 'none'; base-uri 'none'; object-src 'none'"
        if not response.headers.get("content-type", "").startswith("text/html"):
            policy += "; default-src 'none'; form-action 'none'"
        response.headers["Content-Security-Policy"] = policy
        if request.scope["scheme"] == "https":
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
        return response
