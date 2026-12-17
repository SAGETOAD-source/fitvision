# FitVision backend

FastAPI handles accounts, preferences, recommendations, workout history and statistics. The web app counts reps in the browser. The separate prediction API accepts joint angles. Both paths keep camera frames on the device.

## Local setup

Use Python 3.12 on Windows. Run the [two-terminal setup](../README.md#local-web-app-on-windows) from the repository root. Run the following commands from `Backend/` in the activated backend environment. Use a disposable local database. SQLite creates missing tables at startup.

```powershell
$env:ENVIRONMENT = "development"
$env:DATABASE_URL = "sqlite:///./fitvision-local.db"
$env:CORS_ORIGINS = "http://127.0.0.1:3003"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
```

The local [interactive docs](http://127.0.0.1:8000/docs) describe the request and response models. The [endpoint list](../README.md#api-endpoints) shows which routes require authentication.

## Responsibilities

- `app/main.py` assembles routers, middleware, exception handlers and application startup.
- `app/db/` contains the database engine, sessions and tables. `alembic/` contains PostgreSQL migrations.
- `app/auth/` verifies passwords and access tokens. Protected routes require `Depends(get_current_user)`. Unknown accounts and wrong passwords both perform a password check and return the same failure.
- `app/routers/` validates HTTP requests. `app/services/` handles exercise prediction, session expiry, workout recording and statistics.
- `app/models/schemas.py` defines API contracts. The browser uses `/api/` on the Next.js server to reach the backend's `/v1/` routes.
- `app/exercises_config.py` must match `../src/exercises_config.py`, including training feature order. Keep the rep counters aligned across Python and TypeScript.

## Reliable workout saves

The browser assigns a UUID v4 to each completed segment and reuses it in the `Idempotency-Key` header if a save needs to be retried. `POST /v1/workouts` writes the key and workout in one transaction. Repeating the key and payload for the same account returns the original workout. A changed payload with that key returns 409. An invalid key returns 422. Without a key, each valid request creates a new workout for compatibility with existing clients.

Keys are scoped to the authenticated user. They persist in the database with the saved workout. Browser retries reuse the key during the current session. Reloading the page does not restore unsaved segments.

## Checks

```powershell
python -m pytest -q
python -m pytest -q tests/test_release_readiness.py
```

The normal suite uses disposable data. Leave `TEST_DATABASE_URL` unset unless it points at a dedicated test database. The PostgreSQL smoke test runs migrations and writes test records. CI provides a disposable PostgreSQL service on a private job network. The local migration test exercises revision `0003_workout_save_keys` on an in-memory schema. Earlier revisions include PostgreSQL-specific SQL.

## Docker

Build from the **repository root** so the image can include all six trained classifiers. The root `.dockerignore` limits the build inputs. Only package trusted model files. The image runs as the `fitvision` user and reads the classifiers from `/models/`.

```powershell
docker build -f Backend/Dockerfile -t fitvision-api .
docker run --rm -p 127.0.0.1:8000:8000 fitvision-api
```

This smoke test uses disposable SQLite storage. From another terminal check both probes.

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
Invoke-RestMethod http://127.0.0.1:8000/health/ready
```

- `/health` checks liveness. A database outage should not cause a restart loop.
- `/health/ready` returns 503 for missing models or a failed database query. Load balancers should route traffic only after a 200. A successful query does not prove that migrations are current.

## Production checklist

Render deployment uses the root render.yaml and repository-root Docker context. Set DATABASE_URL to the FitVision Neon database with TLS and BFF_PROXY_SECRET to match Vercel. Apply and verify Alembic migrations using the owner connection before releasing the API. The service starts Uvicorn directly with the limited application login. Free services sleep when idle.

The current release replaces python-jose with PyJWT and updates FastAPI and Starlette together. HS256 tokens require a subject and expiry. Railway runs `python -m app.db.provision` before serving traffic, using its admin connection only for migrations and role grants. The API uses the separate fitvision_app login for requests.

1. Configure `ENVIRONMENT=production`, an independent random `JWT_SECRET_KEY`, the PostgreSQL `DATABASE_URL` with TLS, and exact HTTPS frontend origins in `CORS_ORIGINS`. Use the hosting provider's secret store. Leave development keys and test URLs out of production.
2. Set server-only `BACKEND_URL` to the HTTPS API and `APP_ORIGIN` to the website origin on Next.js. Use the same independent random `BFF_PROXY_SECRET` on both servers. Set `TRUSTED_PROXY_COUNT` only for a verified proxy chain. Check login and signup limits through the deployed proxy.
3. Back up PostgreSQL and rehearse restoring the backup. Run `python -m alembic upgrade head` once in the release environment from the backend directory, then verify `python -m alembic current` reports the head revision. Upgrade the backend before the frontend so it recognizes save keys. PostgreSQL tables are managed by migrations.
4. Use a single API worker and instance while live sessions and limits are held in process memory. Check both health endpoints and a signed-in save, retry and history lookup. Keep static assets and the Next.js build from the same release.
5. Verify secure cookies, origins, response headers and camera access over HTTPS. The frontend permits same-origin camera access and WebAssembly compilation. Its policy still permits inline bootstrap scripts and styles. The API sends HSTS on HTTPS responses. Verify the actual public responses at the TLS terminator.
6. Before live traffic, verify dependency advisories, release asset rights and the real-device camera matrix. Recheck saved totals after simulated connection loss.

## Rollback

Pause new saves and switch back to the previous application images if a smoke check fails. Revision 0003 adds a separate table and can remain during application rollback. A schema downgrade removes retry information. Only consider it after draining in-flight requests, taking a backup and validating the rollback on a disposable database. Existing workout rows are retained by the 0003 downgrade.
