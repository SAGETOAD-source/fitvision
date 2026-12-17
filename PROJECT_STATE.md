# PROJECT_STATE.md — FitVision living status file

> Every AI agent: read this first. Update it at the end of every session (see AGENTS.md section 9).
> Progress percentages are rough estimates, not measurements. Update honestly.

**Last updated:** 2026-12-18 | **Session #:** 52
**Updated by:** Codex (GPT-6) on fix/guided-squat-main
**Repo:** https://github.com/SAGETOAD-source/fitvision (branch `main`)
**Owner:** Krishnendu | **Dev environment:** Windows, Antigravity IDE

### Guided squat integration candidate · 2026-12-18

- Integrated the guided squat changes from draft PR #12 onto `main` at `47d161d`. The integration preserves the current non-squat HUD and feedback reducer behavior. The models, classifier thresholds, count direction, and saved-workout API shapes are unchanged.
- Local strict lint, TypeScript, production build, and 242 frontend tests passed. Backend tests passed before and after with 133 passed and one skipped in each run. Playwright used a simulated camera and the shipped pose model at 1440 and 390 px to verify consent, Start set gating, upright recovery at zero, and track cleanup. Deterministic tests cover recovery from one completed rep to two.
- The owner reported that the physical phone checklist passed on the private preview of `8ff82e8`, including the `1 → 1 → 2` sequence and camera shutdown on exit. [PR #16](https://github.com/SAGETOAD-source/fitvision/pull/16) merged at `ddfb838` after all checks passed. The public frontend and Render deployments were verified on the same deployment IDs after the merge.

### Homepage published · 2026-12-18

- Vercel production at https://fitvision-sagetoad.vercel.app serves the approved frontend tree from `b13d689`. Deployment `dpl_C9DmWT5MUQN9rpi2ynYt7CJPsQTi` is Ready. The previous deployment was `dpl_EDQYsU5ZuQcbj5hJdSmvgdv3G4bV`.
- Playwright passed on the public URL at 1440 and 390 px in Day and Night. Verified the homepage and grouped footer, scroll-to-hide, menu and focus restoration, theme switching, privacy anchor, routines and the guest squat setup. No camera request or browser error was observed. Screenshots use the `FitVision-live-{home,menu,footer}-*` names in the Codex visualizations folder.
- Published the reviewed frontend from a committed source archive. The temporary Vercel CLI protection bypass for the staged smoke check was revoked after promotion. No backend deployment, database migration, or branch merge was performed.

### Homepage navigation preview · 2026-12-18

- Local follow-up to `47e57cf`. One header row aligns with the photo-led hero. The compact header puts account and theme in the menu. The footer groups training and FitVision links and preserves the short privacy line.
- Homepage-only component variants preserve the existing shell on other routes. The scroll header, modal keyboard navigation, privacy anchor, account destinations and theme work on the local production build. Checked 320, 390, 768, 959, 960, 1024, and 1440 px, including Day and Night at 390 and 1440 px. Desktop and mobile screenshots are ready for review.
- Frontend strict lint, TypeScript, build, and 236 tests passed. Backend passed before and after with 133 tests and one skip in each run.

### Photo-led landing preview · 2026-12-18

- Local preview based on production `092a314`. The hero uses the approved squat photo and a single guest-workout button. The recorded rep sits below the hero with details available on demand. The camera privacy section keeps its framing examples.
- Frontend build, TypeScript, strict lint, and 235 tests passed. Backend suite passed with 133 tests and one skip. Verified the layout, replay count, focus, and camera-off behavior at 390, 1290, and 1440 px in Day and Night. Browser checks used simulated viewport sizes. The new hero uses the existing 1200 px source at a smaller display width.
- The coach and gear draft `a0f3958` diverged from production at `0b350a9`. Each side has five unique commits. Only `PROJECT_STATE.md`, `WorkoutExerciseRunner.tsx`, and `workout_reducer.ts` changed on both sides. Review the framing behavior and state updates before integrating that draft. The physical phone pilot remains pending.

### FitVision Field Test stage · landing release (2026-12-17)

The homepage opens on a single instrument: the recorded squat sits inside the same surface as the training entry and is now the focal point. The frame-by-frame evidence, privacy, permission gate, Day/Night preference, and release hardware limits are unchanged. This release does not include the revised guided camera flow, coach, chat, or gear.

### Recorded squat breakdown · review candidate (2026-12-17)

The homepage replay now explains three recorded checkpoints. The count starts at zero and advances on the selected, logged rep completion; it is not a form grade or an accuracy benchmark. The anonymized recording, workout camera flow, backend, and permissions remain unchanged.

### Landing-only public release candidate · 2026-12-17

- The homepage leads with FitVision's own recorded squat, labeled as a demo with the camera off. The real workout still starts from the same explicit permission screen, without an account requirement.
- Day and Night themes follow the device until a choice is saved. Playback pauses when the player leaves the viewport or the tab is hidden; it never resumes automatically. The timing and recorded media remain unchanged.
- This release retains the production workout source, backend and database contract. Coach, chat, gear and the revised live camera flow stay on separate draft branches until a private phone pilot.

### Field Test 01 · homepage review candidate (2026-12-16)

- Production homepage remains on `25c5a141`; this candidate is an isolated follow-up to draft PR #10 (`eae7d5c`). Do not deploy without separate approval.
- The homepage pairs the authentic counted-rep replay with a separate, explicitly labeled tracking-recovery test. It keeps the guest camera setup, two reduced-motion-aware heading reveals, six exercise routes, routines, and dashboard links.
- The homepage uses ivory Day and charcoal Night palettes with a persistent toggle; first visit follows device preference. No theme overrides are applied to account or workout pages.
- See [design brief and review checklist](design/first-rep/FIELD-TEST-DESIGN.md). Real-device camera reliability remains unverified; this pass does not change the runtime tracker, model, APIs or backend.

---

## 1. What FitVision is

Browser-based AI fitness coach: counts exercise reps live and gives form feedback using only a camera.
Implemented flow from sign-up through goal and focus, recommendations, workout, saved history, dashboard and profile.
The browser counts reps locally. Signed-in saves send exercise, rep count and timestamps. The optional prediction API accepts joint angles.

Exercises with a trained model (6): squat, pushup, situp, pullup, jumpingjack, latpulldown.
(`raw_videos/Biceps_curl.mp4` exists but there is no biceps curl config or model yet.)

---

## 2. Architecture (current)

```
Camera -> MediaPipe Pose -> joint angles -> Random Forest (state) -> debounced RepCounter -> reps + feedback
```

- **ML pipeline (Python, local CLI):** `src/` — data prep, training, `live_predict.py` (webcam/video driver),
  `pose_utils.py` (angles), `exercises_config.py` (single place for landmarks/thresholds/model paths).
- **Backend (FastAPI):** `Backend/app/`
  - `routers/`: health (no prefix), auth (`/v1`), exercises (`/v1`), sessions (`/v1`), predict (`/v1`), profile (`/v1`), routines (`/v1`), workouts (`/v1`), stats (`/v1`)
  - `services/`: prediction_service, rep_counter, model_registry, session_manager, profile_service, routine_service, workout_service
  - `routines_data.py`: static rules-based routine workout plans keyed by `(body_goal, focus_area)` using exclusively configured exercises from `EXERCISES`
  - `auth/`: bcrypt hashing + JWT (python-jose), `get_current_user` dependency (tokenUrl="/v1/auth/login")
  - `db/` contains User, UserProfile, WorkoutSession and WorkoutSaveKey. SQLite creates missing tables locally. PostgreSQL uses Alembic.
  - `models/schemas.py`: request/response models with email format validation/normalization, full exercise config schema, EndSessionRequest JSON schema, [0, 360] angle validation, ProfileResponse/UpdateProfileRequest, RoutineResponse, WorkoutResponse/WorkoutListResponse, StatsResponse
  - `exercises_config.py`: pure-data config without mediapipe or opencv dependencies (landmarks as strings, rotate_frame as string/null)
  - cross-cutting: config (pydantic-settings), middleware (request ID), exceptions (uniform error JSON with RequestValidationError handling avoiding NaN/inf crash), rate_limit (slowapi), logging
- **Sessions:** in-memory per process (thread-safe, TTL sweep). Keyed by `user_id:session_id`.
- **Frontend** uses Next.js 16, React 19, a local MediaPipe runtime, JSON classifiers and the TypeScript rep counter. The Next.js server forwards authenticated saves to FastAPI.
- **Deployment** remains local. The root build context includes Alembic and six trained models. The GitHub Actions workflow has yet to run.

### API endpoints (current)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | /health, /health/ready | no | liveness / readiness |
| GET | /v1/exercises | no | full exercise config (signals with landmark strings, thresholds, extra_signals with torso) |
| POST | /v1/auth/signup, /v1/auth/login | no | returns bearer token (email validated & lowercased) |
| GET | /v1/auth/me | yes | current user |
| GET | /v1/profile | yes | get onboarding profile (`body_goal`, `focus_area`, `onboarding_completed`), defaults without row creation |
| PUT | /v1/profile | yes | upsert profile (`body_goal`: slim/muscular/bulk, `focus_area`: legs/upper_body/core/null) |
| GET | /v1/routines?goal=&focus= | no | rules-based routine plan recommendation (public, 422 on invalid goal/focus) |
| POST | /v1/session/start | yes | start live rep-counting session |
| POST | /v1/predict | yes | send angle signals -> state, rep_count, feedback (session-bound exercise, validates [0, 360]) |
| POST | /v1/session/end | yes | end live session via JSON body `{"session_id": "..."}`, saves `WorkoutSession` row |
| POST | /v1/workouts | yes | Save a completed workout. An optional UUID v4 Idempotency-Key deduplicates retries per account. |
| GET | /v1/workouts?limit=&offset= | yes | paginated workout history for current user (newest first, default limit 20, max 100) |
| GET | /v1/stats | yes | personal stats: total workouts & reps, reps per exercise, UTC calendar streak, 7-day breakdown |

### Key contracts (do not break silently)
- Classifier features = values of `config["signals"]` in insertion order.
- Count on "up": squat, pushup. Count on "down": situp, pullup, jumpingjack, latpulldown.
- `STABLE_FRAMES_REQUIRED = 4` in both RepCounter copies.
- Latpulldown extra signal `torso` (lean) is NOT a classifier feature; it drives the "Avoid leaning back" warning (ceiling 18.0) and is exposed in `/v1/exercises` under `extra_signals`.
- Models trained with scikit-learn 1.9.0. Backend requirements match (1.9.0).
- Incoming `postgresql://` and `postgres://` URLs are normalized to `postgresql+psycopg://` in `database.py`.
- Postgres schema is managed strictly via Alembic (`alembic upgrade head`); startup DDL is gated to SQLite only.
- Emails on `SignupRequest` and `LoginRequest` are automatically trimmed, validated, and normalized to lowercase.
- All database timestamps are configured as timezone-aware (`sa.DateTime(timezone=True)` / `TIMESTAMPTZ`).
- `/v1/predict` strictly binds to the session's stored exercise. If request body specifies a different exercise, returns 400 `ExerciseMismatchError`.
- All angles sent to `/v1/predict` must be finite numbers in `[0.0, 360.0]`; `NaN`, `inf`, or out-of-range values return 422 `RequestValidationError`.
- Routine exercises in `routines_data.py` must strictly map to existing configured exercises in `EXERCISES`.
- History and stats endpoints strictly isolate user data (`WorkoutSession.user_id == current_user.id`), and stats dates/streaks are aggregated on UTC calendar days.

---

## 3. Progress (rough estimates)

| Area | Est. done | Notes |
|---|---|---|
| ML pipeline (6 exercises) | ~90% | Trained, exported to JSON (`models_json/` & `frontend/public/models/`), golden test passes 100%. |
| Backend core | ~95% | 131 tests passed. History, statistics and save retries checked with disposable users. |
| Backend production hardening | ~88% | Model and database checks, uniform failed login work, response headers. Dependency upgrades need review. |
| Database | ~84% | Revision 0003 adds workout save keys. Disposable SQLite upgrade and downgrade passed. Live PostgreSQL smoke test pending. |
| Auth | ~90% | Signed-in journey, secure cookies, request origins and local auth limits verified. Review token strategy and deployed proxy settings. |
| Frontend | ~98% | 211 tests passed. Production browser flows at 1440 and 390 px. Camera hardware and full rep accuracy validation pending. |
| Deployment / CI | ~68% | Root Docker context, readiness checks and CI defined. Image build, hosted workflow and infrastructure verification pending. |
| **Overall** | **~88%** | Local release candidate. Public launch remains on hold. |

---

## 4. Done

### Session 46 release consolidation

User authorized merging the checked current release into main. Consolidation PR https://github.com/SAGETOAD-source/fitvision/pull/8 brings feat/scroll-header, including the release branch, into main. Main was an ancestor of the tested head, so no conflicting main changes required resolution. The source tree matches the deployed code apart from this documentation update. No application files, dependencies, trained models or database schemas changed during consolidation.

Both recent source-head GitHub Actions runs passed. The Vercel project has no Git link and therefore does not automatically deploy a merge. Render automatic deployment is off and its source remains release/fitvision-20261214. Keep both deployment branches. The live URLs remain https://fitvision-sagetoad.vercel.app and https://fitvision-api-5bbp.onrender.com.

PR #6 from feat/frontend-development is an earlier, conflicting implementation and is intentionally excluded. Personal ProgressAccordion.tsx formatting and FITVISION_DESIGN_SPEC.md remain uncommitted. Relevant deployment guidance informed revision and hosting checks. PROJECT_STATE.md is the only local file changed by this task.

### Session 45 header scrolling

The user approved a shared header that hides on downward scroll and returns when scrolling upward, near the top or when a header control receives focus. The header stays visible while the navigation menu is open. A 12 px movement threshold prevents small scroll fluctuations from toggling it. Only transform is animated and reduced-motion preferences disable the transition.

Files changed are frontend/src/components/landing/LandingNavbar.tsx, frontend/tests/navbar_scroll.test.tsx and PROJECT_STATE.md. The 214 frontend tests, strict lint, TypeScript and production build passed in the isolated frontend copy. Backend tests were not rerun for this frontend-only change. Browser checks and frontend deployment are complete.

User preference from this session is to always use relevant skills. React best practices informed passive listeners, requestAnimationFrame updates and listener cleanup. Web design guidance informed focus visibility and reduced motion. Playwright guidance informed desktop and mobile browser checks and scoped header locators.

### Session 44 deployment

- Website https://fitvision-sagetoad.vercel.app is deployed on Vercel. API https://fitvision-api-5bbp.onrender.com is live on Render free in Singapore. Both health probes returned 200 and all six trained models loaded. Existing unrelated hosted services and data were preserved.
- Neon free project FitVision (soft-shadow-24753556), production branch br-holy-sunset-biut2zql, database fitvision. No existing FitVision project matched. Alembic 0001 through 0003 were generated from repository migrations, tested on a temporary branch, then applied to the fresh production branch. Temporary migration branch was cleaned up.
- Limited fitvision_app login has no superuser, role creation or database creation rights. Credentials were transferred directly through connectors. Request server secrets match between Vercel and Render.
- Local baseline 131 backend tests passed with one PostgreSQL skip. Upgraded backend passed 133 with one local skip. Latest GitHub Actions passed backend including real disposable PostgreSQL, frontend, localhost-only ZAP passive baseline, image build and readiness smoke test.
- Frontend strict lint, TypeScript, 212 tests and production build passed using an isolated release copy. Only the approved reduced-motion accordion change was committed. Personal accordion formatting and FITVISION_DESIGN_SPEC.md remain outside the release.
- Physical desktop camera started after Motion Lab and ended when the test closed, with no recording. Pagehide cleanup was subsequently fixed and verified using simulated media. Real-phone camera behavior and all-exercise rep accuracy remain untested.
- Production npm audit and the upgraded isolated Python environment audit reported no known vulnerabilities. PyJWT replaces python-jose. FastAPI and Starlette were upgraded together. Existing HS256 token compatibility was tested.
- The generated replacement hero was 1672 x 941 and did not meet the requested native 2400 px width. Retained the approved existing hero, as authorized. Its size remains below that original target.
- Cold tracking asset loading exceeded the first hosted test's 42-second timeout. Mobile and desktop sign-in, onboarding, two counted reps, lost-confirmation retry, exactly two saved history entries, dashboard, profile change and logout passed at 390 and 1440 px with actual hosted MediaPipe and simulated video. The three synthetic QA accounts and their test data were removed after verification.
- Initial Render start failed with exit 127 because the shell override was interpreted as a single executable. The current Blueprint starts Uvicorn directly. The Neon schema is migrated before release. Runtime error log query since the live deployment returned no entries.
- Hosting uses free plans. Render's free API sleeps after inactivity, so cold starts apply. The earlier Railway trial project remains provisioned and was not deleted. No paid upgrade was requested.

Files added or updated for this release include render.yaml, .github/workflows/ci.yml, Backend/requirements.txt, Backend/requirements-dev.txt, Backend/app/auth/security.py, Backend/app/main.py, Backend/app/db/provision.py, Backend/tests/test_token_compatibility.py, frontend/package.json, frontend/package-lock.json, frontend/src/proxy.ts, frontend/src/app/layout.tsx, frontend/next.config.mjs, frontend/vitest.setup.ts, frontend/tests/api_bff_routes.test.ts, frontend/tests/useWorkoutEngine_strictmode.test.tsx, frontend/src/hooks/useWorkoutEngine.ts, the approved reduced-motion accordion change, routine and account copy changes, README.md, Backend/BACKEND_README.md and this state file. Earlier approved FitVision changes were included in the release branch.

The Neon workflow guided temporary-branch migration testing, direct migration connections and limited application access. Render deployment and environment guidance informed the Blueprint, secret transfer and live health checks. React and Playwright guidance informed the nonce rendering, cleanup and hosted browser tests. No merge or push to main occurred.

### Session 43 · Local release report

**NOT READY for public launch.** The approved local implementation is complete on `feat/release-readiness`. No package installation, real account changes, existing database migration, commit, push, merge or deployment. The only new model download was the approved Pose Landmarker Lite file. The six trained classifiers, feature order and count directions stayed unchanged.

| Check | Result | Evidence |
|---|---|---|
| Backend | PASS | Initial baseline 123 passed, 1 skipped. First changes 127 passed, 1 skipped. Final 131 passed, 1 skipped, 96 warnings. |
| Frontend | PASS | Strict ESLint, TypeScript, 211 Vitest tests across 18 files and the production build passed. |
| Workout assets | PASS | All six exercise screens loaded their JSON model and simulated video. After Motion Lab the same-origin loader, WASM and pose model returned 200. A squat counted. |
| Signed-in flow | PASS | Edge via Playwright at 1440 and 390 px. Guest guard, signup, preferences, recommendation, two-exercise routine, summary, dashboard, history, profile change and logout. Desktop also repeated login. |
| Saving and cleanup | PASS | One simulated rep each for squat and jumping jack. Tracks ended on switch and finish. The initial save failure before delivery retried correctly. Losing the response after a successful delivery previously created three rows. The fixed build retained two rows and two reps. Conflicts and cross-user isolation passed. |
| Navigation | PASS | Mobile motion on and desktop reduced motion. Menu to routines, browser Back and Escape passed. The browser checks reported no script policy violations. |
| Security controls | PASS locally | Secure, HttpOnly and SameSite=Lax session cookie. Configured CORS preflight 200, unrelated origin 400. Cross-origin write 403. Sixth isolated signup 429. Home and login returned all six checked headers. API HSTS verified on the HTTPS test client and omitted on loopback HTTP. |
| Migration | PASS locally | Revision 0003 upgrade and downgrade on disposable SQLite. Offline PostgreSQL SQL included the per-user primary key and cascade. No live PostgreSQL migrations. |
| Deployment | NOT TESTED | Workflow YAML parsed. Actual GitHub Actions runner, Docker image, live PostgreSQL, TLS terminator and production proxy not tested. |
| Real hardware | NOT TESTED | No physical camera. Four exercises had startup checks only. Full sets, six-exercise accuracy and interruption recovery on phones remain unverified. |
| ZAP | NOT TESTED | No scan was approved or run. For a future passive check, scope a fresh ZAP Desktop session to `http://localhost:3000` only, use Safe mode and browse the local site through ZAP. Review passive alerts. Do not run an active scan. See [ZAP modes](https://www.zaproxy.org/docs/desktop/start/features/modes/) and [passive scanning](https://www.zaproxy.org/docs/desktop/start/features/pscan/). |

#### Release findings

- **MUST FIX · Backend dependencies.** `Backend/requirements.txt:11` pins python-jose 3.3.0. The 14-pin pip-audit check flagged PYSEC-2024-232, PYSEC-2024-233, PYSEC-2025-185 and PYSEC-2026-4298. Some advisory identifiers overlap. The [critical algorithm advisory](https://osv.dev/vulnerability/PYSEC-2026-4298) concerns asymmetric key material. [JWE processing](https://osv.dev/vulnerability/PYSEC-2025-185) also has advisories. FitVision defaults to HS256 and restricts the decoder to the configured algorithm (`Backend/app/config.py:81`, `Backend/app/auth/security.py:43`). No JWE or P-256 signing path was found. This reduces direct exposure, including to the [high-severity ECDSA advisory](https://osv.dev/vulnerability/PYSEC-2026-1325) affecting transitive ecdsa 0.19.2. Resolve or explicitly review these before release.
- **MUST FIX · Web framework review.** pip-audit's PyPI service also checked all 48 packages in the installed Windows runtime dependency graph. FastAPI at `Backend/requirements.txt:1` brings Starlette 0.38.6. [URL reconstruction](https://osv.dev/vulnerability/PYSEC-2026-161) and [host handling](https://osv.dev/vulnerability/PYSEC-2026-248) warrant review at the ingress. The middleware uses ASGI scope values. Authentication depends on the signed token. The [high](https://osv.dev/vulnerability/PYSEC-2026-249) and [medium](https://osv.dev/vulnerability/PYSEC-2026-1941) form parser findings, [multipart issue](https://osv.dev/vulnerability/PYSEC-2026-1943), [Windows static files](https://osv.dev/vulnerability/PYSEC-2026-2281) and [endpoint dispatch](https://osv.dev/vulnerability/PYSEC-2026-2280) do not match the current JSON routes. Recheck the actual Linux image after an approved compatible upgrade.
- **MUST FIX · Production verification.** Run `.github/workflows/ci.yml:1`, verify the packaged API with PostgreSQL, rehearse rollback and confirm the real device and TLS behavior. Complete the existing database credential rotation and limited-role checklist in section 6.
- **LATER · Developer tools.** Production npm audit returned zero. Full audit returned six development packages. In `frontend/package-lock.json` the critical entries are tinypool (8384) and vitest (8866), high is vite (8783), and moderate entries are @vitest/mocker (3288), esbuild (4668) and vite-node (8843). These affect test workers or developer tooling. This site uses Next.js in production and `vitest run` for tests. Keep tool servers private and update the test stack separately.
- **LATER · Browser policy and copy.** `frontend/next.config.mjs:8` still allows inline scripts for Next bootstrap. Evaluate nonces with rendering and camera checks. The routine screen still has technical training labels and some one-rep displays use a plural noun. The existing hero remains below the 2400 px target.
- **Review scope.** The local secret-pattern scan covered 218 working-tree text files and 604 reachable historical text blobs. It skipped real environment files, ignored files, datasets, binaries and files at least 8 MB. No high-specificity pattern matched. Broader candidates below require review. This was a pattern check with no dedicated scanner available.
  - Working tree — `Backend/.env.example`, `Backend/tests/test_auth.py`, `Backend/tests/test_auth_hardening.py`, `Backend/tests/test_postgres_smoke.py`, `Backend/tests/test_rate_limit_bff.py`, `Backend/tests/test_rate_limit_proxy.py`, `Backend/tests/test_release_readiness.py`, `frontend/src/components/auth/AuthForm.tsx`, `frontend/src/lib/auth_contracts.ts`, `frontend/tests/api_bff_routes.test.ts`.
  - Additional history paths — `.env.production.example`, `Backend/BACKEND_README.md`, `Backend/check_db.ps1`, `Backend/start_backend.ps1`, `Backend/tests/test_deployment_config.py`, `Backend/tests/test_jwt_security.py`, `frontend/src/lib/auth/auth_context.tsx`, `frontend/tests/auth_api.test.ts`, `frontend/tests/auth_context.test.tsx`, `frontend/tests/auth_flow.test.ts`.

#### Approved files and skills

- Tracking and tests — `frontend/package.json`, `frontend/.gitignore`, `frontend/src/hooks/useWorkoutEngine.ts`, `frontend/src/app/m0/page.tsx`, `frontend/tests/useWorkoutEngine_strictmode.test.tsx`, `frontend/scripts/prepare-vision-assets.mjs`, `frontend/src/lib/vision_assets.ts`, `frontend/tests/vision_assets.test.ts`. Generated ignored files in `frontend/public/vision/` include two JS loaders, two WASM builds, model and license.
- Saving and response policies — `frontend/src/components/WorkoutScreen.tsx`, `frontend/src/app/api/workouts/route.ts`, `Backend/app/routers/workouts.py`, `Backend/app/services/workout_service.py`, `Backend/app/db/models.py`, `Backend/alembic/versions/0003_workout_save_keys.py`, `frontend/next.config.mjs`, `Backend/app/middleware.py`, `frontend/tests/api_bff_routes.test.ts`.
- API checks, build and handoff — `Backend/Dockerfile`, `Backend/app/routers/health.py`, `Backend/app/routers/auth.py`, `.dockerignore`, `Backend/tests/test_release_readiness.py`, `.github/workflows/ci.yml`, `README.md`, `Backend/BACKEND_README.md`, `PROJECT_STATE.md`.
- React best practices informed per-session retry state and tracking cleanup. Playwright covered mobile, desktop, failures and navigation. FastAPI and PostgreSQL design informed validated save keys, transactions, ownership and migrations. API, web and security review informed auth, headers and exposure assessment. Secrets scan guided filename-only reporting. Deployment patterns and Docker build strategies informed health probes, the image allowlist and CI.

### Earlier work

- [x] Session 42. Added five approved AI-generated exercise photographs to the homepage. Each WebP is 1774 × 887 without upscaling, 338,690 bytes combined. Preserved the original squat photo and guide. Titles sit below the photos. All six images have pose descriptions and a matching workout link.
- [x] Verified six decoded images, title and button clearance, aligned actions and no horizontal page overflow across 11 widths from 320 to 1920 px. Reviewed desktop and mobile cards. FitVision-photos-cards-* and FitVision-photos-full-* screenshots are in the chat outputs.

- [x] Session 41. Replaced technical landing copy with setup steps, exercise cues and routine choices. The mannequin and pipeline sections are off the homepage. The menu, header and footer link to the standalone /motion-lab route. The privacy promise appears once with one short footer reminder. Used typography for the five movements without approved photos and capped the small setup image. The moving headline fits when centered and stays still with reduced motion.
- [x] Checked 13 widths from 320 through 1920 px. At 1440 and 390, Playwright passed hero, header, menu, exercise, footer, keyboard, Back, reduced motion, anchors, touch on mobile, scrolling text and guest navigation checks. The 22 FitVision-training-* screenshots in the chat outputs cover the homepage, individual sections and transitions. Signed-in header widths used mock account data.
- [x] In an isolated desktop Edge session using the physical camera, Motion Lab → Back → Squat started live video. Stopping the first track simulated a disconnect. Reconnect produced a new live track and Stop Workout ended it and showed the summary. No audio, recording, screenshots of camera video or video uploads. Model assets were fetched before this check and held in memory.

- [x] Session 40. Updated the hero, navigation styling, shared buttons, cards and section labels. The squat guide uses the same coordinates as the approved photo. Start training and How it works stay together from 320 to 1920 px at the tested widths. Checked menu, header, hero, exercise, footer, Back, keyboard, touch, reduced motion, guest screens and controlled video recovery at 1440 and 390 px. Mocked a long account name for tablet sizing. Screenshots are in the chat outputs.

- [x] Session 39. A lost camera after Motion Lab pauses the workout. Reconnect continues the set with completed reps, and Finish includes those reps in the summary. A pending camera prompt blocks duplicate requests. Cleanup releases the probe in Motion Lab and the workout track, detector, animation loop and wake lock on interruption.

- [x] Phase 2. Migrated middleware to Next.js proxy, updated route guard tests, fixed all 33 lint errors and 3 warnings, shared reduced-motion handling and added cancellation for stale requests.

- [x] Next.js 16.5.1, React 19.2.9 and Fiber 9.8.2 upgrade. Kept camera behavior unchanged and updated three nullable ref types.

- [x] Session 36: original frontend restored from fb484ff, including photos, HUD, pipeline, motion lab and tests.

- [x] Session 35: restored split hero, marquee, privacy panel, accordion, asymmetric cards, interactive squat and progress cards. No pipeline or uncleared photos.

- [x] Session 34: section 4 landing page with sample set dial, privacy panel, waves, scroll text, six typographic exercise cards and revised navigation. Removed homepage mannequin and pipeline.

- [x] Data prep + training scripts for 6 exercises; models saved in `models/` (63-150 KB each)
- [x] Unified config-driven live prediction (`src/live_predict.py`)
- [x] Debounced RepCounter with range checks, depth feedback, form-warning ceiling, dual-signal jumping jack
- [x] FastAPI backend: layered structure, uniform errors, request IDs, rate limit on /predict
- [x] JWT auth (signup/login/me), per-user session isolation
- [x] `WorkoutSession` saved on /session/end
- [x] Thread-safe TTL session manager
- [x] Dockerfile, .env.example, pytest suite
- [x] Project docs: README, BACKEND_README
- [x] Review of auth/backend/DB readiness (session 1)
- [x] AGENTS.md + PROJECT_STATE.md created (session 1)
- [x] Fix sklearn version mismatch: bumped Backend/requirements.txt from 1.5.2 → 1.9.0 (session 2)
- [x] Added `test_real_models.py`: loads all 6 models, checks type, runs dummy predict, asserts no version warnings (session 2)
- [x] Repaired `test_real_models.py` (session 3): replaced vacuous version warning check with real `issubclass(w.category, InconsistentVersionWarning)` check; resolved `models_dir` via `Path(__file__).resolve().parents[2] / "models"`; loaded models once via module-scoped fixture (62 tests pass under pinned 1.9.0).
- [x] Dockerfile single worker fix (session 4): set uvicorn `--workers 1` in Dockerfile and updated main.py docstring.
- [x] Neon PostgreSQL & Alembic migration support (session 5): added `psycopg[binary]==3.3.7` and `alembic==1.20.1`; implemented URL normalization (`postgresql://` -> `postgresql+psycopg://`) and Neon pool settings (`pool_pre_ping=True`, `pool_recycle=300`); created initial migration `0001_initial_schema.py`; verified 6-minute idle connection revival.
- [x] Database correctness & Docker packaging (session 6): updated datetime fields in `Backend/app/db/models.py` with `sa_type=sa.DateTime(timezone=True)`; added migration `0002_timezone_aware_datetimes` with explicit `USING <column> AT TIME ZONE 'UTC'` on upgrade and downgrade (verified reversible on TEST DB); added RFC-compliant email validation and whitespace-stripping/lowercasing in `Backend/app/models/schemas.py`; updated `Backend/Dockerfile` to copy `alembic/` and `alembic.ini`; added 3 new auth unit tests and 2 new Postgres smoke assertions (68 tests passing).
- [x] Review findings added to Known issues & roadmap structured (session 7).
- [x] Frontend-ready backend & contract fixes (session 8):
  - Pure-data `Backend/app/exercises_config.py` with string landmarks and string/null `rotate_frame`; removed `mediapipe` and `opencv-python-headless` from `Backend/requirements.txt`.
  - Full `GET /v1/exercises` response returning signals, landmarks, thresholds, and `latpulldown` extra_signals ("torso").
  - `/v1` prefix added to all application routers; `tokenUrl` updated to `/v1/auth/login`.
  - `POST /v1/session/end` accepts `{"session_id": "..."}` in the JSON body.
  - `/v1/predict` bound to session's exercise (returns 400 `ExerciseMismatchError` on body mismatch) and validates signals for `NaN`, `inf`, and `[0.0, 360.0]` range.
  - Registered `RequestValidationError` handler in `Backend/app/exceptions.py` returning uniform 422 `{error, detail, request_id}` and omitting `input`/`ctx` to prevent `json.dumps()` crash on `NaN`/`inf`.
  - Updated `README.md` with correct run commands, 6 exercises, 76 test count, Neon/Alembic setup, endpoints table, and known limitations.
  - Merged `feat/frontend-ready-backend` into `main` (`bcc358e`).
- [x] Profile, onboarding, routines, workout history, and personal stats (session 9):
  - Task E: `GET /v1/profile` (auth; returns defaults without writing a row) and `PUT /v1/profile` (auth; upsert with body_goal `slim`/`muscular`/`bulk`, focus_area `legs`/`upper_body`/`core`/`null`, sets `onboarding_completed=true` and updates `updated_at`).
  - Task F: Static rules-based workout routines in `Backend/app/routines_data.py`, `GET /v1/routines?goal=&focus=` (public, returns 422 on invalid goal/focus), and contract test verifying all routine exercises exist in `EXERCISES`.
  - Task G: `POST /v1/workouts` (auth; validates exercise existence, 0-1000 reps, ended_at >= started_at, duration <= 3h, server UUID `session_id`, saves `WorkoutSession`) and `GET /v1/workouts?limit=&offset=` (auth; paginated history, newest first, user-isolated).
  - Task H: `GET /v1/stats` (auth; total workouts & reps, reps per exercise breakdown, consecutive day streak in UTC, and 7-day rolling UTC breakdown).
  - Added 29 new tests across `test_profile.py`, `test_routines.py`, `test_workouts.py`, `test_stats.py`; 105 tests passing (100% pass rate).
- [x] Milestone 0 (M0) Frontend Parity Prototype (session 10):
  - Exported all 6 trained Random Forest models to JSON format (`src/export_models_json.py`) into `models_json/` and `frontend/public/models/`.
  - Generated golden test dataset (250 feature vectors per exercise, 1500 total).
  - Built TypeScript tree walker and argmax classifier (`frontend/src/lib/classifier.ts`) using `Math.fround` float32 comparisons; passed golden test with 100% identical predictions to scikit-learn.
  - Ported `RepCounter` state machine to TypeScript (`frontend/src/lib/rep_counter.ts`); ported all unit tests from `Backend/tests/test_rep_counter.py`.
  - Generated API snapshot from `/v1/exercises` (`src/save_exercises_snapshot.py`); added snapshot contract test verifying TypeScript types against real backend response.
  - Ported angle and signal extraction utilities (`frontend/src/lib/pose_utils.ts`).
  - Implemented Next.js `/m0` squat parity prototype with webcam feed, skeleton rendering, rep counter, real-time feedback, and video parity benchmark.
  - Verified `raw_videos/squat.mp4` parity between Python baseline (6 reps, 126.33° avg angle) and MediaPipe Tasks-Vision `pose_landmarker_lite.task` (6 reps, 126.81° avg angle): rep count matches 100% on the exact same frames, mean angle delta is 0.48° (well below the < 5.0° exit threshold).
  - Vitest: 29 passed (100% pass rate); Pytest: 105 passed; Next.js `npm run build`: successful.
- [x] Mobile-first live workout screen (session 11):
  - Created `frontend/src/lib/workout_reducer.ts` pure state reducer (states: loading, active, permission_denied, body_not_visible, error, stopped) and `frontend/src/hooks/useWorkoutEngine.ts` custom hook encapsulating camera stream, MediaPipe pose detection, RF classifier, RepCounter loop, Wake Lock API, and pure `cleanupWorkoutEngine` teardown function taking resources as arguments.
  - Render-only `WorkoutScreen.tsx` full-screen mobile camera view (`100dvh`) with mirrored video and aligned skeleton canvas overlay.
  - Giant top HUD: 2-meter readable rep counter (font-black text-8xl/9xl) with minimal exercise name and confirmed state badge ("SQUAT • DOWN").
  - Dynamic feedback pill below counter: green for good reps ("Good depth!"), amber for corrective warnings ("Go lower", "Avoid leaning back").
  - Touch-friendly bottom Stop Workout button displaying final rep count and Back button when stopped (transition to `stopped` state).
  - Dedicated states: camera loading with pulsing spinner, camera permission denied with recovery instructions & retry button, non-blocking amber body visibility warning, and stopped state with summary & back navigation.
  - Exposing route `/workout?exercise=squat` (with Suspense wrapper).
  - 17 unit tests in `workout_screen.test.ts` for reducer transitions, query validation, and real `cleanupWorkoutEngine` resource teardown (46 Vitest tests pass).
- [x] Hygiene + auth hardening batch (session 12): minimal root requirements.txt, .gitignore (.pytest_cache/, .venv/), untracked 19 log CSVs, 5/min rate limit on auth endpoints via settings, signup race IntegrityError -> 409 with rollback, 72-byte UTF-8 password limit, production startup guard, request_id filter on root log handler, 12 new tests in `test_auth_hardening.py` (merged to `main`).
- [x] Rate limiter test isolation fix (session 13): converted `limiter.reset()` in `Backend/tests/conftest.py` into an `autouse=True` fixture `_reset_rate_limiter` so independent TestClient instances (e.g. in `test_postgres_smoke.py`) do not inherit rate limit counters from earlier tests; 117 tests pass.
- [x] Proxy-aware rate limiter key (session 14): added `TRUSTED_PROXY_COUNT` setting in `Backend/app/config.py` and `get_client_ip` key_func in `Backend/app/rate_limit.py` to safely extract `parts[-n]` from `X-Forwarded-For` when `n > 0` (falls back to socket IP if missing/too short); prevents IP spoofing and avoids shared limits behind Render/Railway; 6 new tests in `test_rate_limit_proxy.py`; 123 tests pass.
- [x] Production Product Landing Page (session 22):
  - Created isolated task branch `feat/product-landing-page` from `feat/motion-lab-prototype`.
  - Replaced temporary root route with full modular production landing page (`frontend/src/app/page.tsx`).
  - Configured `Montserrat`, `Inter`, and `Lora` fonts via `next/font/google` and brand design tokens in `tailwind.config.ts` and `globals.css`.
  - Copied approved asset `design/hero-athlete.png` to `frontend/public/images/hero-athlete.png`.
  - Implemented `LandingNavbar.tsx` (sticky backdrop-blur bar with `FITVISION®` mark, navigation anchors, mobile menu toggle, and workout CTA).
  - Implemented `HeroSection.tsx` (athletic campaign hero, status pill, exact headline `YOUR BODY. / YOUR DATA. / YOUR EVOLUTION.` with Lora serif italic, dual CTAs linking to `/workout?exercise=squat` and `#workflow`, telemetry chips, and HUD visual showcase with `hero-athlete.png`).
  - Implemented `PrivacySection.tsx` (client-side privacy guarantee, distinguishing local on-device camera processing from backend workout session sync under "NO VIDEO FRAMES TRANSMITTED").
  - Implemented `WorkflowSection.tsx` (3-step workflow: Camera setup -> Natural movement -> Instant feedback).
  - Implemented `ExercisesSection.tsx` (6 supported exercise bento cards using verified `VALID_EXERCISE_KEYS` with direct `/workout?exercise=<key>` links).
  - Implemented `MotionLabSection.tsx` (section embedding existing `MotionLabClient`, reusing its dynamic loading, WebGL detection, and IntersectionObserver frameloop gating with zero duplicate lifecycles).
  - Implemented `TechPipelineSection.tsx` (exact 5-stage architecture pipeline: Camera -> MediaPipe Pose -> Joint Angles -> Classifier -> Rep Counter, with zero unverified performance/latency metrics).
  - Implemented `CtaSection.tsx` (high-contrast conversion banner leading directly to `/workout?exercise=squat`).
  - Implemented `LandingFooter.tsx` (brand mark, documentation links, and copyright `© 2026 FitVision`).
  - Added 13 automated contract and unit tests in `frontend/tests/landing_page.test.ts` (all 74 Vitest tests pass; 123 backend pytest tests pass; Next.js build succeeds).
  - Verified responsive desktop (1440px) and mobile (390px) layouts with zero horizontal scroll overflow (`scrollWidth <= innerWidth`), verified tab key focus navigation and prefers-reduced-motion, and captured review screenshots (`design/landing-page-desktop.png` and `design/landing-page-mobile.png`).
- [x] Site Foundation Step 1 (session 25):
  - Merged `origin/main` (`4dd68d3`, PR #5 `useWorkoutEngine.ts` Strict Mode cancellation/cleanup fix, 36 cancellation tests, 9 Strict Mode tests, and `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` devDependencies) into `feat/site-complete`; regenerated `package-lock.json` and verified `npm ci` passes.
  - Fixed `TS2722` in `frontend/tests/landing_page.test.ts` (optional call on `element.props.onActivate?.()`).
  - Added `Unbounded` wide extended display font (`--font-display` / `font-display`) in `frontend/src/app/layout.tsx`, named palette tokens (`bg-base`, `surface`, `surface-elevated`, `brand`, `brand-hover`, `accent`, `text-muted`, `border-subtle`) in `frontend/tailwind.config.ts`, `@media (prefers-reduced-motion: reduce)` animation overrides in `frontend/src/app/globals.css`, and app icon `frontend/src/app/icon.svg`.
  - Created `frontend/src/components/ui/` primitives (`Button.tsx` two-cell outlined shape with double chevron `»`, sweep/slide hover, 2px press, `primary`/`secondary`/`ghost` variants, reduced-motion color fallback; `Card.tsx`; `LoadingSpinner.tsx` in burgundy/accent tokens; `index.ts` barrel) and unit tests in `frontend/tests/ui_button.test.tsx` (132 Vitest tests passing across 10 files; `npx tsc --noEmit` and `npm run build` exit 0).
- [x] Site Shell & Landing Restyle Step 2 (session 26):
  - Created reusable site shell & landing components in `frontend/src/components/ui/` (`SectionLabel.tsx`, `Marquee.tsx`, `ProgressAccordion.tsx` with pure `accordionReducer`, `BigScrollText.tsx`) and `frontend/src/components/layout/MenuOverlay.tsx` (full-viewport black dialog with Escape close, Tab focus trap, focus return, and reserved Phase 3 Account slot); re-exported from `frontend/src/components/ui/index.ts`; added marquee keyframes and reduced-motion wrap rules to `frontend/src/app/globals.css`.
  - Restyled all 9 landing components (`LandingNavbar.tsx`, `HeroSection.tsx`, `PrivacySection.tsx`, `WorkflowSection.tsx`, `ExercisesSection.tsx`, `MotionLabSection.tsx`, `TechPipelineSection.tsx`, `CtaSection.tsx`, `LandingFooter.tsx`) and `frontend/src/app/page.tsx` using named Tailwind tokens (zero hard-coded hex, zero emerald, zero `®`), shared `Button`/`Card`, two-tier sticky header with circular `MENU` trigger, mobile-safe hero HUD stacking below photo at 390px, 6s `ProgressAccordion` workflow, asymmetric 6-exercise bento grid with women-only `TODO` placeholders, full-width burgundy CTA band, and structured footer with `My account` Phase 3 slot and `Back to top`. Kept `MotionLabSection` lazy `IntersectionObserver` and all protected workout/camera/ML/Motion Lab WebGL files untouched.
  - Added 10 unit/interaction tests in `frontend/tests/site_shell.test.tsx` and updated CTA button assertion in `frontend/tests/landing_page.test.ts` (142 Vitest tests passing across 11 files; `npx tsc --noEmit` and `npm run build` exit 0).
- [x] Account Flow Step 3 (session 27):
  - Added HttpOnly-cookie BFF auth & proxy routes in `frontend/src/lib/auth_contracts.ts` (RFC-ish email & 8–72 UTF-8 byte password validation, hardened `safeReturnPath()` rejecting protocol-relative/backslash/scheme/encoded bypasses), `frontend/src/lib/server/backend_api.ts` (`BACKEND_URL`, HttpOnly/SameSite=Lax/Secure-in-prod cookie aligned to JWT `exp`, 415 non-JSON Content-Type & 403 cross-origin guards, `no-store`), and `frontend/src/app/api/{auth/signup,auth/login,auth/logout,auth/me,profile,routines}/route.ts` (`GET /api/auth/me` returns 200 `{user: null}` for guests and clears cookie only on backend 401).
  - Added server-side route guard `frontend/src/middleware.ts` protecting `/onboarding`, `/routines`, `/dashboard`, `/history`, `/profile` (leaving `/` and `/workout` public; redirects on missing cookie or backend 401 while clearing cookie; passes through without clearing cookie on backend 5xx/unreachable so pages show a clear retryable error).
  - Added client `AuthProvider`, `AuthForm`, `OnboardingWizard` (2-step: goal -> focus including `balanced -> null`), and `RoutinesView` (reusing `exercises_snapshot.json` and `VALID_EXERCISE_KEYS`, inline goal/focus switcher, Phase 4 Routine Mode note slot, shared `Button` `START` -> `/workout?exercise=<key>`), pages `/login`, `/signup`, `/onboarding`, `/routines`, and wired `layout.tsx`, `LandingNavbar`, `MenuOverlay`, and `LandingFooter` auth links (only linking to existing routes).
  - Added 24 new Vitest tests across `frontend/tests/api_bff_routes.test.ts` (16) and `frontend/tests/account_flow.test.tsx` (8); all 166 Vitest tests across 13 files pass, `npx tsc --noEmit` and `npm run build` exit 0, and live end-to-end flow verified against FastAPI backend + Chrome CDP at 390px and 1440px.
- [x] Workout Runner Step 4 (session 28):
  - Created pure session reducer `frontend/src/lib/workout_session.ts` (`free`/`routine` modes, routine queue, per-exercise segments with at-most-once save guard and retryable failure, `SWITCH`/`NEXT`/`PREVIOUS`/`SKIP`/`REPS_UPDATE`/`SAVE_START`/`SAVE_OK`/`SAVE_FAIL`/`END`).
  - Added BFF workout handlers `frontend/src/app/api/workouts/route.ts` (`POST` and `GET` proxying `/v1/workouts` with HttpOnly cookie, 415 non-JSON, 403 Origin check, 401 cookie clear, schema validation).
  - Refactored `WorkoutScreen.tsx` into a session wrapper mounting inner `WorkoutExerciseRunner.tsx` with `key={activeExercise}` (zero edits to protected `useWorkoutEngine.ts`), adding `ExercisePicker.tsx` (desktop tabs + slide-over / mobile bottom sheet), Routine Mode progress header & Next/Previous/Skip/Finish controls, 10s slow-camera hint + `retry()`, `window.history.replaceState` URL sync (`?exercise=` & `?routine=1&goal=&focus=`), and `WorkoutSummary.tsx` (per-exercise reps, duration, save status + Retry for logged-in users; honest not-saved notice + Log In/Sign Up `?next=` for guests).
  - Updated `frontend/src/app/workout/page.tsx` and upgraded `RoutinesView.tsx` with `START FULL ROUTINE` linking to `/workout?routine=1&goal=...&focus=...`; updated the single Phase 3 placeholder test assertion in `frontend/tests/account_flow.test.tsx` and added 10 new tests in `frontend/tests/workout_session.test.ts` (6) and `frontend/tests/workout_runner.test.tsx` (4) (176 Vitest tests across 15 files passing; `tsc` & `next build` exit 0).
- [x] Public Recommendation Hub + Account Pages & Page Transition Step 5 (session 29):
  - Opened `/routines` as a public recommendation hub (removed `/routines` from `middleware.ts`, added non-blocking guest preview banner in `RoutinesView.tsx`, pointed landing/header/CTA/menu/footer `START TRAINING` CTAs to `/routines` while preserving all 6 direct `/workout?exercise=<key>` cards and `Live Workout` link).
  - Added BFF `GET /api/stats` (`frontend/src/app/api/stats/route.ts`) and stats/workout types in `frontend/src/lib/auth_contracts.ts`.
  - Built `/dashboard` (`DashboardView.tsx`: 4 KPI cards, pure CSS 7-day UTC bar chart, 6-exercise rep breakdown via `exercises_snapshot.json`, prescribed circuit preview, recent workouts), `/history` (`HistoryView.tsx`: paginated `/api/workouts`, exercise filters, empty state), and `/profile` (`ProfileView.tsx`: account identity, live `PUT /api/profile` goal/focus editor, log out), wired into logged-in `LandingNavbar`, `MenuOverlay`, and `LandingFooter` ("My account" -> `/dashboard`).
  - Added non-blocking rounded burgundy+black `PageTransition.tsx` (`globals.css` `@keyframes fv-page-sweep`, mounted in `layout.tsx`), strictly skipped under `prefers-reduced-motion` and bypassed on entering or leaving `/workout`.
  - Added 8 new tests in `frontend/tests/phase5_pages.test.tsx` and updated CTA/middleware/nav assertions in `landing_page.test.ts`, `api_bff_routes.test.ts`, and `account_flow.test.tsx` (184 Vitest tests across 16 files passing; `tsc` & `next build` exit 0).

- [x] Storytelling UI, Smooth Scroll, Editorial Assets & Cross-Page Audit Step 6 (session 30):
  - Replaced all visible `TODO: PHOTO` / `WOMEN-ONLY ASSET SLOT` placeholders across `WorkflowSection`/`ProgressAccordion`, `ExercisesSection`, and `CtaSection` with original un-watermarked dark-studio female editorial photography (`frontend/public/images/editorial/*.png`, cross-fading smoothly in `ProgressAccordion`) and precision inline-SVG biomechanical plates for Pull-up & Lat Pulldown.
  - Added smooth storytelling motion & scroll polish: `ScrollReveal.tsx` (one-shot `IntersectionObserver` cubic-bezier rise), `TaglineReveal.tsx` (rAF-throttled scroll-lit manifesto), `ReturnLoopSection.tsx` (3-step daily comeback loop linking `/routines` -> `/workout?routine=1&goal=muscular` -> `/dashboard`), faded-outline `BigScrollText`, 2px reading-progress hairline & active-route highlight in `LandingNavbar`, staggered `MenuOverlay` link entrance with `overscroll-contain`, `color-scheme: dark`, `scroll-behavior: smooth` (reduced-motion gated), `scroll-margin-top` on all anchor targets, Skip-to-Content link in `layout.tsx`, `touch-manipulation` on `Button`, 390px non-truncating `SQUAT · DESCENT` hero readout, and branded `not-found.tsx` (404).
  - Added 5 unit tests in `frontend/tests/storytelling_ux.test.tsx` (17 files, 189 Vitest tests passing; `tsc` & `next build` exit 0; `useWorkoutEngine.ts` & `Backend/` untouched). Verified all routes + 404 live in headless Chrome at 1440px and 390px with 0 console/HTTP errors, 0 broken images, and `overflowX: false`.
- [x] UI Requirements Sections 2 & 3 — PageTransition & Unified Interactive Buttons (session 32):
  - Rebuilt `PageTransition.tsx` (`PageTransitionProvider`, `usePageTransition`, `PageTransition`) with 3 rounded sweep layers (`bg-bg-base` dark -> `bg-white` -> `bg-brand` burgundy + `.fv-dot-matrix-bg`), readable dot-matrix destination headline (`ROUTINES`, `WORKOUT`, `DASHBOARD`, etc.) throughout peak cover, WAAPI `finished` + `getBoundingClientRect()` / `getComputedStyle()` cover verification prior to `router.push`, `/workout` entry/exit transition support, `150ms` opacity fade under `prefers-reduced-motion`, double-click lock, `popstate`/`pageshow` immediate reset, `#`/external/`Ctrl`+click bypass, failure/logout-error cover clearing, `MenuOverlay` cover-synchronized close (`deferUntilCovered`), and programmatic navigation integration in `AuthForm.tsx`, `OnboardingWizard.tsx`, `workout/page.tsx`, `LandingNavbar.tsx`, `MenuOverlay.tsx`, and `ProfileView.tsx`.
  - Added unified `.fv-btn-interactive` state utility in `globals.css` (hover brightness, active `scale(0.95)` + fill tint, `:focus-visible` ring, disabled opacity/pointer-events, reduced-motion fallback), updated `Button.tsx` with `data-tap-active="true"` touch-tap sweep & staggered chevron slide (`<= 95ms` overlap before cover starts), and applied `.fv-btn-interactive` across interactive buttons (`LandingNavbar`, `MenuOverlay`, `OnboardingWizard`, `ProfileView`, `HistoryView`, `RoutinesView`, `WorkoutScreen`, `ExercisePicker`, `WorkoutSummary`, `MotionLabControls`, `StaticFallback`, `ProgressAccordion` button only — unrelated formatting hunk kept unstaged). `app/m0/page.tsx` and `useWorkoutEngine.ts` left untouched.
  - Updated `tests/ui_button.test.tsx`, `tests/phase5_pages.test.tsx`, `tests/storytelling_ux.test.tsx`, and `tests/site_shell.test.tsx` (17 files, 193 Vitest tests pass; `tsc --noEmit` & `npm run build` exit 0; staged awaiting user review before committing).
- **Session 33 (Deployment Hardening for Vercel + Render + Neon on `fix/deploy-hardening`)**:
  - Removed hardcoded `http://localhost:8000/v1/exercises` fetches from `frontend/src/hooks/useWorkoutEngine.ts` and `frontend/src/app/m0/page.tsx`, loading static `/exercises_snapshot.json` directly (verified live `/v1/exercises` matches `/exercises_snapshot.json`).
  - Hardened `frontend/src/lib/server/backend_api.ts` for Vercel production (`VERCEL_ENV=production` requires public `https://` `BACKEND_URL`, `verifySameOrigin` validates scheme+host against `APP_ORIGIN` / `x-forwarded-proto` + `x-forwarded-host`, `bffAuthHeaders` forwards validated `x-vercel-forwarded-for` via `X-FitVision-Client-IP` + `X-FitVision-Proxy-Secret` when `VERCEL=1`, Edge-compatible with no `node:*` imports) and wired `login` + `signup` BFF routes; documented env vars in `frontend/.env.example` and `Backend/.env.example`.
  - Updated `Backend/app/config.py`, `Backend/app/rate_limit.py`, and `Backend/app/main.py` so `get_client_ip()` trusts `X-FitVision-Client-IP` only after constant-time `X-FitVision-Proxy-Secret` verification (`bff:<ip>`), `cors_origin_list` normalizes trailing slashes, and production startup rejects empty/`*` CORS lists and warns if `BFF_PROXY_SECRET` is unset.
  - Added tests in `frontend/tests/api_bff_routes.test.ts` (18 tests total) and `Backend/tests/test_rate_limit_bff.py` (3 tests); post-edit `npm test` (17 files, 195 passed), `npx tsc --noEmit`, `npm run build` (0 `localhost:8000`/secret hits in `.next/static`), and Backend `pytest` (123 passed, 1 skipped `TEST_DATABASE_URL`) all pass.

## 5. In progress

- [x] Guided squat candidate passed local checks, GitHub checks, and the owner’s physical phone checks. Merged into main. Production remains on the homepage release.

- [x] User approved the header, mobile menu and footer screenshots and authorized production publication of `feat/landing-navigation-preview`.

- [x] Photo-led landing preview published together with homepage navigation after user approval.

- [x] Scroll-header deployed to Vercel, deployment dpl_G22ZRuuiV24RgJ4NzzydzwJ47EGy, commit 417a759. Hosted 390 and 1440 px checks passed with motion on and reduced motion. Verified downward hiding, upward reveal, menu use, keyboard focus and return to the top. Render API and Neon settings were unchanged. Screenshots are FitVision-live-scroll-hidden-390.jpg, FitVision-live-scroll-revealed-390.jpg and corresponding 1440 images in the existing Codex visualizations folder.

- [x] Session 45 on feat/scroll-header. Header behavior passed browser checks at 390 and 1440 px with reduced motion on and off. Frontend deployment is next.

- [ ] User review of the deployed site. Deployment and automated hosted checks are complete. Real-phone tracking and real-movement accuracy across all six exercises remain to be validated.

- [ ] Awaiting user review of design/landing-polish-review/ on feat/landing-polish.

- [ ] Awaiting user review of `fix/deploy-hardening` before deploying to Vercel + Render + Neon (configure production env vars including matching `BFF_PROXY_SECRET` on Vercel & Render).

## 6. Next (recommended order)

- If the coach and gear draft proceeds, use an isolated integration branch from the live landing base and verify the guided squat and draft migrations with disposable data.

- Review the deployed site, verify real-phone camera behavior and all six exercises with real movements, then decide whether to replace the original hero and upgrade hosting. Keep future database migrations separate from the limited app login. Review unused Railway trial resources before deleting them.

- Resolve the dependency review below, then exercise the actual image and PostgreSQL migration chain in isolation. Test cold startup, permissions, interruption and real rep accuracy on phones and desktop.
- Review desktop and mobile photos. Replacing the hero requires an approved native image at least 2400 px wide and a matching guide.

Review original-* captures. A realistic athlete requires separate model selection and rights confirmation. Stop until feedback. No push or merge.

### Done
1. [x] ~~Fix sklearn version mismatch and real-model tests~~ — DONE (sessions 2 & 3)
2. [x] ~~Dockerfile: run 1 worker (sessions are in-memory per process)~~ — DONE (session 4)
3. [x] ~~DB: add psycopg, Alembic, engine pool settings (pool_pre_ping), smoke tests~~ — DONE (session 5)
4. [x] ~~DB correctness: TIMESTAMPTZ datetimes, email lowercasing/validation, Dockerfile alembic packaging~~ — DONE (session 6)
5. [x] ~~Exercise config as pure data + API~~ — DONE (session 8)
6. [x] ~~Contract and session fixes: items 1, 10, 11, 12~~ — DONE (session 8)
7. [x] ~~Profile, onboarding, history, stats, routines endpoints (item 6)~~ — DONE (session 9)
8. [x] ~~M0 Parity Prototype: TS classifier, RepCounter port, golden test, /m0 squat page, squat.mp4 parity verification~~ — DONE (session 10)

### Frontend Milestones Roadmap
1. [x] **M1 - Auth + onboarding:** Signup, login, route guard, profile screen (goal & focus selection) — DONE (sessions 27 & 29).
2. [x] **M2 - Workout:** All 6 exercises, camera permission handling, exercise switcher, Routine Mode, summary screen, save to `/v1/workouts` — DONE (sessions 11 & 28).
3. [x] **M3 - Routine, history, stats:** Public `/routines` recommendation hub, `/dashboard` stats, `/history` list, `/profile` editor — DONE (sessions 27 & 29).
4. [ ] **M4** — Complete dependency review, Docker and PostgreSQL verification, physical camera testing and release review. Six approved exercise cards are already present.

### Before launch
- [ ] Rotate the Neon `neondb_owner` password and create a limited app DB role.

---

## 7. Known issues

- Session 43. The 3001 server can have stale asset references. Automatic approval review blocked a restart and a persistent 3002 preview with only “blocked by policy”. Browser checks used short-lived production servers. No persistent new preview was left running.
- Session 42. The squat hero candidates were 1448 × 1086 and 2172 × 724. Both fell short of the 2400 px minimum. Kept the existing 1200 × 896 hero capped at its original size. The 512 × 382 feedback image remains capped at 510 CSS px wide.
- Browser tracking now uses verified local assets. Software-rendered startup after Motion Lab took about 11.4 seconds in one run. Measure ordinary hardware before making latency claims.

- Session 38. ESLint 9 is deprecated and several plugins require it. Source lint now passes with zero warnings.
- Session 39. Controlled video passed 10/10 Motion Lab → Back → squat checks at 1440 and 390 px, including track loss with and without an ended event. Keyboard/reconnect checks also passed on both widths after the final UI adjustment. Headless Edge’s own fake device remains unreliable. The last unmodified simulated-device run lost capture at both widths with “Detected crash of video capture service”. FitVision paused both times. Switching WebGL to default in a browser-only test still reproduced a crash. On desktop no video input remained and reconnect could not restore it. The underlying cause is unconfirmed. See session 41 for the subsequent physical desktop camera result.

- Session 34: Backend pytest baseline 123 passed, 1 skipped. Rerun 122 passed, 1 skipped, 1 failed. test_get_stats_streak_alive_from_yesterday reproduced around 00:00 UTC. Fixture subtracts ten minutes from end time, shifting starts to prior days. Service groups by start date. Backend untouched.

| # | Severity | Issue |
|---|---|---|
| 1 | Resolved | scikit-learn pinned to 1.9.0. Repaired test_real_models.py in session 3 now rigorously verifies absence of InconsistentVersionWarning. |
| 2 | Resolved | Dockerfile previously used `--workers 2`. Fixed in session 4 by setting workers to 1 in Backend/Dockerfile. Multi-worker scaling deferred until sessions migrate to Redis/DB. |
| 3 | Limited to legacy API | Browser tracking is local. External clients of /v1/predict still need to respect the configured quota. |
| 4 | Resolved | `/v1/exercises` returns full config with landmark strings, signal ordering, thresholds, and extra_signals (resolved in session 8). |
| 5 | Resolved | History, stats, profile, onboarding, and routine endpoints implemented under `/v1`; UserProfile table utilized (resolved in session 9). |
| 6 | Med | Timed-out sessions are deleted, not saved (docstring in models.py claims otherwise). |
| 7 | Resolved | `/v1/auth/signup` and `/v1/auth/login` limited to `RATE_LIMIT_AUTH` (default `5/minute`) per client IP via slowapi (resolved in session 12). Caveat: see #27, the key is the client IP. |
| 8 | Resolved | App raises RuntimeError at startup when `ENVIRONMENT=production` and the JWT secret is the dev default (resolved in session 12). |
| 9 | High | Review python-jose, Starlette, ECDSA and affected transitive dependencies before launch. See session 43. |
| 10 | Resolved | Email normalized to lowercase and validated on SignupRequest & LoginRequest in session 6; rejects invalid formats with 422; duplicate signup with differing case rejected with 409. |
| 11 | Resolved | Added psycopg[binary]==3.3.7, Alembic migrations with reversible initial schema, and connection pooling settings (pool_pre_ping=True, pool_recycle=300) for Neon idle compute suspension. |
| 12 | Med | CORS `*` with credentials (TODO already in main.py). Partly resolved in session 12: production now refuses to start with `CORS_ORIGINS=*`; dev still allows it. Set exact frontend origin(s) before deploy. |
| 13 | Resolved | `RequestIdFilter` now attached to the log handler, so uvicorn/third-party records format correctly (resolved in session 12). |
| 14 | Low | `RATE_LIMIT_DEFAULT` defined but unused. |
| 15 | Low | Duplicated `exercises_config.py` and `RepCounter` (src vs Backend) — drift risk. |
| 16 | Resolved | Backend config uses string landmarks; `mediapipe` and `opencv-python-headless` removed from Backend/requirements.txt (resolved in session 8). |
| 17 | Resolved | README updated with `app.main:app`, 6 exercises, 76 tests, Neon/Alembic setup, endpoints table (resolved in session 8). |
| 18 | ML | latpulldown trained/tested on only 2 videos (same ones) -> accuracy not reliable. Session logs show 0 reps for jumping jack and 1 for push-up; verify vs the real videos. "Avoid leaning back" fired on 5 of 7 early reps (ceiling 18 may be too strict). |
| 19 | ML | Models trained on Python MediaPipe 0.10.14; MediaPipe.js may give slightly different angles. |
| 20 | Low | UserWarning on prediction: "X does not have valid feature names, but RandomForestClassifier was fitted with feature names". Backend calls model.predict with a plain 2D feature list without column names; decision on pandas/DataFrame named columns vs warning filtering deferred. |
| 21 | Awaiting runtime test | Root Docker context copies all six trained models to /models. Image build still needs a Docker runner. |
| 22 | Low | Squat model classes in `models/rf_squat_model.pkl` are `squat_down` and `squat_up` only; config in `exercises_config.py` lists "standing" as an extra up state that the model never predicts. |
| 23 | Resolved | Dockerfile copies `alembic/` and `alembic.ini` into runtime image (resolved in session 6). |
| 24 | Resolved | All datetime columns converted to TIMESTAMPTZ (`timestamp with time zone`) via migration 0002 with explicit `USING <col> AT TIME ZONE 'UTC'` on upgrade and downgrade (resolved in session 6). |
| 25 | Resolved | Case-sensitive email comparison on Postgres eliminated through Pydantic email validation and normalization on both signup and login (resolved in session 6). |
| 26 (Review #1) | Resolved | /v1/predict strictly uses the exercise from the session. Body exercise is optional; mismatch returns 400 ExerciseMismatchError (resolved in session 8). |
| 27 (Review #2) | Resolved | Custom key_func in Backend/app/rate_limit.py reads X-Forwarded-For using TRUSTED_PROXY_COUNT setting (default 0); when n > 0, safely extracts parts[-n] from right to prevent IP spoofing and avoid shared limits behind Render/Railway (resolved in session 14). |
| 28 (Review #3) | Awaiting runtime test | See #21. Use the repository root as the context. |
| 29 (Review #4) | Resolved | Readiness now tests database connectivity and the configured exercise set. |
| 30 (Review #5) | High | The session TTL sweep deletes timed-out sessions without saving the workout (the models.py docstring says otherwise). (found in review, not yet verified by running) |
| 31 (Review #6) | Resolved | No history, stats, profile, onboarding or routine endpoints resolved in session 9; UserProfile table utilized. |
| 32 (Review #7) | Resolved | Signup catches `IntegrityError`, rolls back the session, returns 409 (resolved in session 12, tested with a simulated race). |
| 33 (Review #8) | Resolved | Signup rejects passwords over 72 UTF-8 bytes with 422; `hash_password` also guards. Login is not limited, so older accounts with truncated long passwords can still log in (resolved in session 12). |
| 34 (Review #9) | Mitigated | Both login failures perform one bcrypt verification and return the same 401. Exact timing equivalence has not been measured. |
| 35 (Review #10) | Resolved | NaN, inf and angles outside [0.0, 360.0] rejected with 422 RequestValidationError; exceptions handler prevents json.dumps crash (resolved in session 8). |
| 36 (Review #11) | Resolved | POST /v1/session/end accepts session_id in JSON body via EndSessionRequest (resolved in session 8). |
| 37 (Review #12) | Resolved | Added /v1 prefix to auth, exercises, sessions, predict routes (resolved in session 8). |
| 38 (Review #13) | Med | /docs and /health are public in production. (found in review, not yet verified by running) |
| 39 (Review #14) | Resolved | Same fix as #8 (session 12). |
| 40 (Review #15) | Resolved | Same fix as #13 (session 12). |
| 41 (Review #16) | Resolved | 19 log CSVs untracked with `git rm --cached` (files kept on disk); `logs/` stays in .gitignore (resolved in session 12). |
| 42 (Review #17) | Pending run | CI workflow added for frontend, PostgreSQL-backed tests and Docker smoke check. |
| 43 (Review #18) | Low | python-jose is stale and passlib is unmaintained. (found in review, not yet verified by running) |
| 44 (Review #19) | Resolved | README updated with `app.main:app`, 6 exercises, 105 test count, endpoints table (resolved in sessions 8 & 9). |
| 45 | Resolved | Root `requirements.txt` was a 323-line machine freeze (torch, comfyui, etc.). Replaced with 6 packages for `src/` (mediapipe 0.10.14, opencv-python 4.10.0.84, numpy 1.26.4, pandas, scikit-learn 1.9.0, joblib). `.gitignore` now also ignores `.pytest_cache/` and `.venv/` (resolved in session 12). |
| 46 | Low | `mediapipe==0.10.14` has no wheels for Python 3.13+. Use Python 3.10-3.12 for the root venv (verified: installs cleanly on 3.12; not installable on 3.13). |
| 47 | Resolved | README now documents verification commands without fixed test totals. |

---

## 8. Decisions

### Made

- Session 43. Resolve runtime loaders from the installed MediaPipe package and verify a pinned model during asset preparation. Keep generated assets out of Git. Use a per-user retry key and a separate table to preserve earlier workout rows. Keep the old API valid for callers without keys. Use additive migration 0003 before rolling out the client.

- Session 42. Use built-in ImageGen for original adult women’s exercise photos. Keep the existing Next.js image component and local assets. Do not upscale or change the hero guide to accommodate undersized images.
- Image prompts for the five approved cards used a shared studio brief and one pose per photograph. The shared brief specified a 2:1 editorial sports photograph, one adult woman, matte black training clothes, dark concrete gym, right skylight, muted burgundy rim light, clear anatomy, dark space to the left and no text or logos. The pose prompts specified a low side-view push-up on a mat, a side-view sit-up with bent knees and folded arms, chin above a fixed pull-up bar, an airborne front-view jumping jack with a burgundy top, and a seated wide-grip lat pulldown with a visible overhead cable.

- Session 41. Keep Motion Lab as a separate destination and leave its files and workout code untouched. Use the existing assets and motion effects with no new packages. Keep the device check temporary and separate from screenshots.

- Session 40. Keep the approved headline, fonts, burgundy and existing interaction states. Pair the main action with an anchor. Use consistent movement numbers and graphic panels for movements without approved photos. No new dependencies or repository assets.

- Session 39. Reconnect only on user action. Carry forward completed reps and start the next movement fresh. Keep the existing pose model and camera constraints. Let React Three Fiber dispose its renderer and explicitly release only the temporary WebGL capability check.

- Session 38. Keep existing public and protected route boundaries and camera behavior. No lint suppressions, dependency changes or changes to the owner’s accordion styling.

- Session 36: owner approved restoring the original photographs and complete previous design.

- Session 35: retained the existing 3D mannequin and used a squat set preview instead of an uncleared photo.

- Session 34: no cleared photos. Use finished typography throughout. No GSAP or new dependencies.
- Auth = own email+password JWT (not third-party).
- Video never leaves the browser.
- One config file drives all exercises; adding an exercise = add a config entry + model.
- DB: PostgreSQL via Neon (frontend must NOT talk to DB directly; all through FastAPI).
- Tables on Postgres are not auto-created on startup (managed via Alembic); SQLite keeps auto-create for local dev / test suite.
- Engine uses psycopg 3 (psycopg[binary]) with transparent URL normalization (`postgresql://` -> `postgresql+psycopg://`) and pool_pre_ping=True / pool_recycle=300 for Neon idle compute suspension.
- Datetime columns in PostgreSQL use `TIMESTAMPTZ` (`timestamp with time zone`) with explicit UTC conversion during migrations.
- Emails are validated and normalized to lowercase on both signup and login.
- Application routes use `/v1` prefix (`/v1/auth`, `/v1/exercises`, `/v1/session`, `/v1/predict`, `/v1/profile`, `/v1/routines`, `/v1/workouts`, `/v1/stats`); health routes remain un-prefixed (`/health`, `/health/ready`).
- Exercise config in backend is pure data: string landmarks, string/null rotate_frame, zero mediapipe/cv2 imports.
- Validation errors return uniform `{error, detail, request_id}` 422 JSON shape without including input/ctx, preventing JSON serialization crashes on NaN/inf.
- Profile `GET /v1/profile` returns defaults without inserting an unneeded DB row until onboarding completion.
- Routine plans are static, rules-based, and only reference the 6 verified exercises in `EXERCISES`.
- History and stats calculations are strictly user-isolated and evaluate dates and streaks using UTC calendar days.
- In-browser model execution: Random Forest models exported to JSON (`models_json/`, `frontend/public/models/`), evaluated in TypeScript via `Math.fround` float32 comparisons; RepCounter ported line-by-line to TS. Video never leaves device, and per-frame backend requests are eliminated.
- Frontend stack: Next.js 16.5.1 App Router, TypeScript, Tailwind CSS, `@mediapipe/tasks-vision`.
- Dev in Antigravity; AI agents follow `AGENTS.md`.

### Open (user must decide)
1. Token strategy: short access token + httpOnly refresh cookie, or keep a long bearer token?
2. Add biceps curl as a 7th exercise now or later?

---

## 9. How to run / test

Follow the [Windows setup](README.md#local-web-app-on-windows) and [backend release guide](Backend/BACKEND_README.md). Use separate terminals for the API and site. Keep real credentials and production database URLs out of local tests.

- Backend in `Backend/` with the virtual environment active — `python -m pytest -q`. Set `TEST_DATABASE_URL` only for a disposable PostgreSQL instance.
- Website in `frontend/` — `npm.cmd run lint -- --max-warnings=0`, `npx.cmd --no-install tsc --noEmit`, `npm.cmd test`, `npm.cmd audit --omit=dev`, `npm.cmd run build`.
- Docker from the repository root — `docker build -f Backend/Dockerfile -t fitvision-api .`. Check both health endpoints before use.
- Camera demos in `src/` require explicit hardware permission. Models resolve from `../models/`.

---

## 10. Session log (append one row per session; newest at bottom)

Session 46 on 2026-12-15 with Codex. Reviewed current release against main, verified passing source checks and manual hosting settings, and prepared PR #8 for consolidation. No application changes. Only PROJECT_STATE.md changed locally. Check PR #8 for the authoritative merge result.

Session 45 on 2026-12-15 with Codex. Added scroll-responsive shared header and two tests. All 214 frontend tests and production build passed. Four browser scenarios passed. Files changed are LandingNavbar.tsx, navbar_scroll.test.tsx and PROJECT_STATE.md.

Session 44 completed on 2026-12-15 with Codex. Deployed Vercel, Render and new Neon. All GitHub checks passed. Hosted mobile and desktop workflows passed with actual MediaPipe and simulated video. See section 4 for files, limits and URLs.

| # | Date | Tool / model | What was done | Files changed |
|---|---|---|---|---|
| 1 | 2026-10-27 | Claude (Sonnet 5.5) | Read-only review of repo (auth, backend, DB, Neon advice); created AGENTS.md and PROJECT_STATE.md | none in repo yet (the two new files are to be added by the user) |
| 2 | 2026-10-27 | Antigravity (Claude Opus 4.6) | Bumped scikit-learn 1.5.2→1.9.0 in Backend/requirements.txt; created Backend/tests/test_real_models.py (14 new tests); all 50 tests pass, 0 version warnings | Backend/requirements.txt, Backend/tests/test_real_models.py, PROJECT_STATE.md |
| 3 | 2026-10-29 | Antigravity (Gemini 3.8 Flash) | Repaired Backend/tests/test_real_models.py (fixed vacuous version warning check, resolved models_dir from test file location, scoped get_settings patch, contract assertions for feature order and classes, valid-state predict check, module-scoped fixture). Verified failure under scikit-learn 1.5.2 and passing suite (62 tests) under 1.9.0. | Backend/tests/test_real_models.py, PROJECT_STATE.md |
| 4 | 2026-10-29 | Antigravity (Gemini 3.8 Flash) | Set uvicorn workers to 1 in Backend/Dockerfile with explanatory comment; updated Backend/app/main.py docstring guidance; reproduced and verified fix for multi-worker 404 session bug locally; verified /health/ready 503 behavior on missing models; 62 tests pass. | Backend/Dockerfile, Backend/app/main.py, PROJECT_STATE.md |
| 5 | 2026-11-04 | Antigravity (Gemini 3.8 Flash) | Added PostgreSQL (Neon) support, psycopg[binary]==3.3.7, Alembic migrations (reversible initial schema), pool pre-ping/recycle for Neon 5-min idle suspension, masked DB URL logging, Backend/tests/test_postgres_smoke.py, verified live Neon test and real DB | Backend/requirements.txt, Backend/app/db/database.py, Backend/app/main.py, Backend/alembic.ini, Backend/alembic/*, Backend/tests/test_postgres_smoke.py, Backend/.env.example, Backend/BACKEND_README.md, PROJECT_STATE.md |
| 6 | 2026-11-04 | Antigravity (Gemini 3.8 Flash) | Database correctness: TIMESTAMPTZ datetimes (migration 0002 with explicit UTC USING clauses), email lowercasing & validation, Dockerfile Alembic packaging, added 3 auth unit tests and 2 Postgres smoke assertions (68 tests pass) | Backend/app/db/models.py, Backend/alembic/versions/0002_timezone_aware_datetimes.py, Backend/app/models/schemas.py, Backend/Dockerfile, Backend/tests/test_auth.py, Backend/tests/test_postgres_smoke.py, PROJECT_STATE.md |
| 7 | 2026-11-04 | Antigravity (Gemini 3.8 Flash) | Added 19 code review findings (items 1–19) to Known issues, restructured Next list into 7-phase roadmap, added Before launch section (Neon password rotation/app role), and refined browser-vs-server open decision | PROJECT_STATE.md |
| 8 | 2026-11-07 | Antigravity (Gemini 3.8 Flash) | Pure-data exercise config (string landmarks, rotate_frame string/null, mediapipe/cv2 removed from Backend), full GET /v1/exercises response with torso extra_signal, /v1 API route prefix, session-bound /predict with 400 mismatch error, JSON body /session/end, [0, 360] angle validation, RequestValidationError handler preventing json.dumps crash on NaN/inf, updated README and test suite (76 tests pass) | Backend/app/exercises_config.py, Backend/requirements.txt, Backend/app/models/schemas.py, Backend/app/routers/exercises.py, Backend/app/routers/sessions.py, Backend/app/services/prediction_service.py, Backend/app/exceptions.py, Backend/app/auth/dependencies.py, Backend/app/main.py, Backend/tests/conftest.py, Backend/tests/test_auth.py, Backend/tests/test_sessions.py, Backend/tests/test_predict.py, Backend/tests/test_postgres_smoke.py, README.md, PROJECT_STATE.md |
| 9 | 2026-11-07 | Antigravity (Gemini 3.8 Flash) | Profile & onboarding (GET/PUT /v1/profile), static rules-based routines (GET /v1/routines, routines_data.py, exercise contract validation), workout history (POST/GET /v1/workouts with pagination & server UUID), personal stats (GET /v1/stats with UTC calendar streak and 7-day breakdown), 29 new tests (105 tests pass) | Backend/app/models/schemas.py, Backend/app/routines_data.py, Backend/app/services/profile_service.py, Backend/app/services/routine_service.py, Backend/app/services/workout_service.py, Backend/app/routers/profile.py, Backend/app/routers/routines.py, Backend/app/routers/workouts.py, Backend/app/routers/stats.py, Backend/app/main.py, Backend/tests/test_profile.py, Backend/tests/test_routines.py, Backend/tests/test_workouts.py, Backend/tests/test_stats.py, README.md, PROJECT_STATE.md |
| 10 | 2026-11-07 | Antigravity (Gemini 3.8 Flash) | Milestone 0 (M0) Parity Prototype: exported 6 RF models to JSON (`models_json/`, `frontend/public/models/`), TypeScript classifier with `Math.fround` (100% golden parity on 1500 vectors), TS RepCounter port + tests, /v1/exercises snapshot contract test, pose geometry utils, Next.js /m0 squat prototype with webcam & video benchmark. Verified squat.mp4 parity (6 reps, 0.48° angle delta vs Python baseline). 29 Vitest tests pass, 105 Pytest pass. | src/export_models_json.py, src/save_exercises_snapshot.py, models_json/*, frontend/*, PROJECT_STATE.md |
| 11 | 2026-11-07 | Antigravity (Gemini 3.8 Flash) | Mobile-first live workout screen: decoupled pure workout reducer (loading, active, permission_denied, body_not_visible, error, stopped with final reps display), useWorkoutEngine hook with pure cleanupWorkoutEngine resource teardown, render-only WorkoutScreen (100dvh full-screen camera, pose skeleton overlay, 2m-readable top HUD, dynamic green/amber feedback line, big Stop button), /workout route. 17 unit tests in workout_screen.test.ts (46 Vitest tests pass, 105 Pytest pass, Next.js build succeeds). | frontend/src/lib/workout_reducer.ts, frontend/src/hooks/useWorkoutEngine.ts, frontend/src/components/WorkoutScreen.tsx, frontend/src/app/workout/page.tsx, frontend/src/app/page.tsx, frontend/tests/workout_screen.test.ts, PROJECT_STATE.md |
| 12 | 2026-11-11 | Claude (Sonnet 5.5) | Hygiene + auth hardening on chore/hygiene-auth-hardening (merged to main): minimal root requirements (numpy<2 for mediapipe), .gitignore, untracked 19 log CSVs, 5/min auth rate limit, signup IntegrityError -> 409 with rollback, 72-byte password guard, production startup guard (default JWT secret / CORS `*`), request_id filter on log handler, limiter reset in test fixture, 12 new tests. Pytest 102 passed + 1 skipped before, 114 passed + 1 skipped after; Vitest 46 pass; squat.mp4 CLI run gives 6 reps on a fresh Python 3.12 venv. Skipped from plan: EmailStr/email-validator (email normalization already existed, see #10). | requirements.txt, .gitignore, Backend/app/config.py, Backend/app/models/schemas.py, Backend/app/auth/security.py, Backend/app/routers/auth.py, Backend/app/main.py, Backend/app/logging_config.py, Backend/tests/conftest.py, Backend/tests/test_auth_hardening.py, PROJECT_STATE.md |
| 13 | 2026-11-11 | Antigravity (Gemini 3.8 Flash) | Fixed rate limiter counter leak into independent TestClient instances in Backend/tests/test_postgres_smoke.py by converting limiter.reset() in Backend/tests/conftest.py into an autouse=True fixture (_reset_rate_limiter). Pytest: 117 passed (0 failed). | Backend/tests/conftest.py, PROJECT_STATE.md |
| 14 | 2026-11-11 | Antigravity (Gemini 3.8 Flash) | Fixed Known issue #27: added trusted_proxy_count setting to config.py and .env.example, replaced key_func in rate_limit.py with get_client_ip reading parts[-n] from X-Forwarded-For when n > 0 with fallback to socket IP. Added 6 unit/integration tests in test_rate_limit_proxy.py. Pytest: 123 passed (0 failed). | Backend/app/config.py, Backend/app/rate_limit.py, Backend/.env.example, Backend/tests/test_rate_limit_proxy.py, PROJECT_STATE.md |
| 15 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Refined FitVision landing page design system across design/hero-01.html, design/landing-desktop.html, design/landing-mobile.html: exact uppercase headline (YOUR BODY. YOUR DATA. YOUR EVOLUTION.) with Lora Italic, unified brand mark FITVISION® and CTAs (START TRAINING ↗, GET STARTED, LOG IN, EXPLORE THE EXPERIENCE), updated HUD status badge with #FF4D6D rose pip on dark surface, labeled ILLUSTRATIVE WORKOUT PREVIEW, 5-stage horizontal architecture pipeline on desktop verified at 1024px/1280px/1440px with zero overflow, audited marketing copy/claims, switched to local hero-athlete.png asset, and captured review screenshots (hero-01-review.png, landing-desktop-review.png, landing-mobile-review.png). | design/hero-01.html, design/landing-desktop.html, design/landing-mobile.html, design/*-review.png, PROJECT_STATE.md |
| 16 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Authored complete Motion Design & Interactive 3D technical specification (design/FITVISION_MOTION_3D_SPEC.md): procedural articulated biomechanical mannequin evaluation, 5-phase kinematic squat cycle with vector-calculated angles, matte carbon & #FF4D6D visual direction, GSAP ScrollTrigger choreography without scroll hijacking, performance & mobile GPU budget, reduced-motion/a11y/teardown protocol, and React 18 / Next.js 14 stack verification (R3F v8). Zero application code modified or dependencies installed. | design/FITVISION_MOTION_3D_SPEC.md, PROJECT_STATE.md |
| 17 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Refined FITVISION_MOTION_3D_SPEC.md for technical accuracy: replaced 60 FPS guarantee with desktop/mobile benchmark targets, clarified payload semantics (no external GLTF download, bundle costs noted, gzip marked unverified), stated phase angles describe synthetic keyframe geometry only without form scoring, aligned resource cleanup with R3F standard Canvas ownership, replaced manual looping with declarative frameloop gating, removed global Space/K key interception in favor of focused buttons, and defined empirical acceptance criteria. Updated handoff for isolated /motion-lab procedural squat prototype. | design/FITVISION_MOTION_3D_SPEC.md, PROJECT_STATE.md |
| 18 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Built isolated procedural 3D squat demonstrator prototype at /motion-lab: added three (^0.169.0) and @react-three/fiber (^8.18.0) while omitting Drei to prevent MediaPipe peer conflicts; implemented two-segment analytical planar IK mannequin with forward-bending knee branch and planted feet (y=0); pure vector angle math (calculateInteriorKneeAngle with clamping and degenerate handling; 9 Vitest tests); Next.js 16.5.1 App Router server page + client coordinator with ssr:false dynamic import, IntersectionObserver frameloop gating, native OrbitControls with pan disabled and clamped zoom/polar angles, accessible camera view buttons (Profile default, 45°, Front), play/pause toggle, throttled 10Hz angle HUD, and static SVG fallback. All 55 frontend tests and 123 backend tests pass; Next.js production build succeeds; verified WebGL 2.0 initialization and kinematic progression in browser. | frontend/package.json, frontend/package-lock.json, frontend/src/app/motion-lab/page.tsx, frontend/src/components/motion-lab/*, frontend/tests/motion_lab_math.test.ts, design/motion-lab-preview.png, PROJECT_STATE.md |
| 19 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Reconciled standing hip height from 0.92m to 0.9331m producing near-extended, non-singular 165.5° interior knee angle with 5.4cm forward knee flexion and 6.9mm extension headroom; preserved 68.9° bottom parallel depth; verified C0/C1 continuity, no branch flipping, and absence of NaNs across 100 trajectory steps; verified live HUD dynamic evaluation (165° lockout -> 69° depth); captured fresh standing profile screenshot (design/motion-lab-preview.png). 57 Vitest tests and 123 Pytest tests pass; Next.js production build succeeds. | frontend/src/components/motion-lab/ProceduralMannequin.tsx, frontend/tests/motion_lab_math.test.ts, design/motion-lab-preview.png, PROJECT_STATE.md |
| 20 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Milestone 2 Refinements: Refined studio lighting (neutral key + restrained burgundy rim #851630) and matte non-metallic materials (metalness: 0, roughness 0.72–0.82); decoupled OrbitControls pointer drag from camera preset lerp via 'start' interaction listener; removed hardcoded initial angle state in favor of nullable initial placeholder ('—°'); expanded joint_math unit tests to verify C1 velocity continuity across 5 phase boundaries (finite-difference tolerance < 0.005 m/s, < 0.5°/s), exact singular collinear configuration (D = 0.86m, 180°), near-singular reach (D = 0.8599m, 178.25°), and unreachable over/under-extensions; captured multi-angle review screenshots. 61 Vitest tests + 123 Pytest tests pass; Next.js production build succeeds. | frontend/src/components/motion-lab/*, frontend/tests/motion_lab_math.test.ts, design/motion-lab-*.png, PROJECT_STATE.md |
| 21 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Milestone 2.1 Refinements: Substantially elevated matte non-metallic mannequin material brightness (#666A78 technical slate, #565A68 torso, #4A4E5C pelvis, metalness: 0, roughness 0.72–0.82) and rebalanced studio lighting (key 2.2, dedicated front-left fill 1.0, contour rim 1.8, hemisphere 0.85); corrected unreachable IK metadata to compute true geometric Euclidean distances from clamped coordinates; updated unit tests verifying both unreachable cases independently; captured fresh high-visibility review screenshots (motion-lab-*.png). All 61 Vitest tests pass; Next.js production build succeeds. | frontend/src/components/motion-lab/*, frontend/tests/motion_lab_math.test.ts, design/motion-lab-*.png, PROJECT_STATE.md |
| 22 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Production Product Landing Page & A11y Fixes: Created isolated branch `feat/product-landing-page`; conducted forensic network & privacy audit across all frontend call sites (verified zero camera/pixel/video blob transmission; accurately distinguished client MediaPipe WASM asset downloads and pure TypeScript decision-tree classifier; removed unverified workout summary profile sync claims); implemented modular root route (`frontend/src/app/page.tsx`) with Montserrat/Inter/Lora Google fonts, LandingNavbar (accessible mobile toggle), HeroSection (athletic campaign aesthetic, exact headline `YOUR BODY. / YOUR DATA. / YOUR EVOLUTION.` with Lora serif italic, dual CTAs to `/workout?exercise=squat` and `#workflow`, telemetry chips, HUD showcase with `hero-athlete.png`), PrivacySection (strict on-device camera processing under "NO VIDEO FRAMES TRANSMITTED"), WorkflowSection (3-step), ExercisesSection (6 bento cards mapped to verified `VALID_EXERCISE_KEYS` with direct `/workout?exercise=<key>` routes), genuinely deferred MotionLabSection (next/dynamic import, one-shot 250px IntersectionObserver that disconnects immediately upon trigger to eliminate duplicate observers, StaticFallback with normal semantic div, SVG-scoped role="img" and title, operable keyboard-accessible activation button with aria-label, and dynamic "2D BIOMECHANICAL PREVIEW" status badge), TechPipelineSection (5-stage architecture pipeline without unverified performance claims), CtaSection, and LandingFooter (copyright © 2026). Added Next.js viewport export in `layout.tsx`. Verified 0 Three.js/WebGL chunk requests on initial mount via CDP network tracking, followed by clean proximity mount; verified exact desktop (1440x900) and mobile (390x844) viewports with zero horizontal scroll overflow (`scrollWidth <= innerWidth`), verified mobile menu toggle and tab focus navigation; captured review screenshots (`design/landing-page-desktop.png`, `design/landing-page-mobile.png`). 78 Vitest tests pass, 123 pytest tests pass, Next.js build succeeds. | frontend/src/app/*, frontend/src/components/landing/*, frontend/src/components/motion-lab/StaticFallback.tsx, frontend/tailwind.config.ts, frontend/public/images/hero-athlete.png, frontend/tests/landing_page.test.ts, design/landing-page-*.png, PROJECT_STATE.md |
| 23 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Hero copy accuracy & responsive audit: Captured full-page mobile screenshot with menu closed (design/landing-page-mobile-closed.png, commit 450719a); updated HeroSection subhead ("Real-time computer vision rep counting and movement feedback directly in your browser."), replaced "LIVE CAMERA (LOCAL ONLY)" with "WORKOUT HUD · SIMULATED" and removed pulsing live-camera dot; updated knee node to visitor-friendly presentation (Label: MOVEMENT STATE, Value: SQUAT · DESCENT); updated feedback badge to verbatim squat counter feedback ("Feedback: \"Good depth!\" (Simulated)"); improved HUD footer strip with responsive flex-col sm:flex-row wrapping verified at 320px, 360px, 375px, 390px, and 1440px with zero horizontal scroll overflow. 79 Vitest tests pass, 123 Pytest tests pass; Next.js production build succeeds. | frontend/src/components/landing/HeroSection.tsx, frontend/tests/landing_page.test.ts, design/landing-page-mobile-closed.png, PROJECT_STATE.md |
| 24 | 2026-11-12 | Antigravity (Gemini 3.8 Flash) | Motion Lab Female Mannequin Redesign: Replaced robotic primitive geometry with human-looking adult female fitness demonstrator (referencing frontend/public/images/workout.jpg) while strictly preserving analytical IK mathematics (L1=0.44m, L2=0.42m, hip=0.28m), squat trajectory (standing 0.9331m -> parallel depth 0.54m, 165.5° -> 68.9° knee angle), 5-phase timings (7.0s cycle), camera presets, and controls. Replaced rigid boxes/cylinders with compound anatomical geometry: sculpted pelvic girdle & gluteal curves, tapered waist, fitted sports bra with natural anatomical chest contours, rounded deltoid shoulder caps, slender neck & cranium with athletic ponytail plume, natural counterbalancing arms, tapered femurs with anterior quad sweep bulge and posterior hamstring curves, tapered tibias with gastrocnemius calf bulges, and athletic training shoes. Retained #FF4D6D spherical joint nodes. Updated StaticFallback.tsx 2D SVG schematic with matching athletic female silhouette. Zero mesh intersections at bottom depth (>12cm clearance). Captured multi-angle review screenshots (design/female-mannequin-*.png). 79 Vitest tests pass, 123 Pytest tests pass; Next.js production build succeeds. | frontend/src/components/motion-lab/ProceduralMannequin.tsx, frontend/src/components/motion-lab/StaticFallback.tsx, design/female-mannequin-*.png, PROJECT_STATE.md |
| 25 | 2026-11-22 | Antigravity (Gemini 4 Argon) | Step 1 Foundation on `feat/site-complete`: Merged `origin/main` (`4dd68d3`, PR #5 `useWorkoutEngine.ts` Strict Mode cancellation/cleanup fix + 45 tests + testing devDependencies), verified `npm ci`, fixed `TS2722` in `landing_page.test.ts`, added `Unbounded` wide display font (`--font-display`), added named Tailwind palette tokens, added `@media (prefers-reduced-motion: reduce)` overrides in `globals.css`, created `src/app/icon.svg`, created `src/components/ui/{Button,Card,LoadingSpinner,index}.ts(x)` and `tests/ui_button.test.tsx`. Verified `tsc --noEmit` (0 errors), `vitest run` (10 files, 132 tests pass), and `npm run build` (8/8 pages). | frontend/package.json, frontend/package-lock.json, frontend/src/hooks/useWorkoutEngine.ts, frontend/tests/useWorkoutEngine_*.test.*, frontend/vitest.config.ts, frontend/vitest.setup.ts, frontend/tests/landing_page.test.ts, frontend/src/app/layout.tsx, frontend/src/app/globals.css, frontend/src/app/icon.svg, frontend/tailwind.config.ts, frontend/src/components/ui/*, frontend/tests/ui_button.test.tsx, PROJECT_STATE.md |
| 26 | 2026-11-22 | Antigravity (Gemini 4 Argon) | Step 2 Site Shell & Landing Restyle on `feat/site-complete`: Created `SectionLabel`, `Marquee`, `ProgressAccordion` (with pure `accordionReducer` & angled visual placeholder), `BigScrollText`, and `MenuOverlay`; restyled all 9 landing components and `src/app/page.tsx` using named palette tokens, shared `Button`/`Card`, two-tier sticky header + circular `MENU` button, asymmetric 6-exercise bento grid, full-width burgundy CTA band, and spec footer (zero hex, zero emerald, zero `®`, women-only `TODO` photo placeholders, protected files untouched); added 10 tests in `tests/site_shell.test.tsx`. Verified `tsc --noEmit` (0 errors), `vitest run` (11 files, 142 tests pass), `npm run build` (8/8 pages), 390px/1440px zero-overflow visual captures, reduced-motion static behavior, and `/workout?exercise=squat` camera sanity check. | frontend/src/components/ui/{SectionLabel,Marquee,ProgressAccordion,BigScrollText}.tsx, frontend/src/components/ui/index.ts, frontend/src/components/layout/MenuOverlay.tsx, frontend/src/components/landing/*.tsx, frontend/src/app/{page.tsx,globals.css}, frontend/tests/{site_shell.test.tsx,landing_page.test.ts}, PROJECT_STATE.md |
| 27 | 2026-11-22 | Antigravity (Gemini 4 Argon) | Step 3 Account Flow on `feat/site-complete`: Added HttpOnly-cookie BFF handlers (`/api/auth/{signup,login,logout,me}`, `/api/profile`, `/api/routines`), `lib/auth_contracts.ts` (email, 8-72 UTF-8 byte password, hardened `safeReturnPath`), `lib/server/backend_api.ts` (415 non-JSON & 403 cross-origin checks, JWT-exp cookie flags), `middleware.ts` guarding `/onboarding`, `/routines`, `/dashboard`, `/history`, `/profile` (leaving `/` and `/workout` public; non-destructive on 5xx/unreachable), `AuthProvider`, restyled `/login`, `/signup`, `/onboarding` (2-step wizard), `/routines` (reusing `exercises_snapshot.json` & `VALID_EXERCISE_KEYS`, inline switcher, Phase 4 Routine Mode note), and auth-aware `LandingNavbar`/`MenuOverlay`/`LandingFooter` (existing links only). Added 24 tests in `tests/api_bff_routes.test.ts` and `tests/account_flow.test.tsx` (13 files, 166 tests pass; `tsc --noEmit` & `npm run build` exit 0; backend pytest 120 passed, 1 skipped). Verified live E2E signup -> onboarding -> routines -> reload persistence -> logout -> `/dashboard` guard redirect against uvicorn backend + 390px/1440px screenshots. | frontend/src/lib/auth_contracts.ts, frontend/src/lib/server/backend_api.ts, frontend/src/middleware.ts, frontend/src/app/api/**, frontend/src/app/{layout,login/page,signup/page,onboarding/page,routines/page}.tsx, frontend/src/components/auth/*, frontend/src/components/routines/RoutinesView.tsx, frontend/src/components/landing/{LandingNavbar,LandingFooter}.tsx, frontend/src/components/layout/MenuOverlay.tsx, frontend/tests/{api_bff_routes.test.ts,account_flow.test.tsx}, PROJECT_STATE.md |
| 28 | 2026-11-22 | Antigravity (Gemini 4 Argon) | Step 4 Workout Runner on `feat/site-complete`: Built pure `lib/workout_session.ts` reducer, BFF `/api/workouts` (POST/GET), remount-on-switch `WorkoutScreen` wrapper + `WorkoutExerciseRunner` (`key={activeExercise}`, zero edits to `useWorkoutEngine.ts`), responsive `ExercisePicker` (tabs + sheet/drawer), Routine Mode controls & URL `replaceState`, 10s slow-camera hint with `retry()`, `WorkoutSummary` (logged-in save/retry + guest notice), `START FULL ROUTINE` on `/routines`, and 10 new tests across `tests/workout_session.test.ts` & `tests/workout_runner.test.tsx` (15 files, 176 tests pass; `tsc` & `next build` exit 0). Verified 390px/1440px screenshots across loading/running/picker/routine/summary, 3-switch camera leak check (1 live stream, all tracks ended on stop), and live `POST /v1/workouts` backend logs. | frontend/src/lib/workout_session.ts, frontend/src/app/api/workouts/route.ts, frontend/src/app/workout/page.tsx, frontend/src/components/WorkoutScreen.tsx, frontend/src/components/workout/{WorkoutExerciseRunner,ExercisePicker,WorkoutSummary}.tsx, frontend/src/components/routines/RoutinesView.tsx, frontend/tests/{workout_session.test.ts,workout_runner.test.tsx,account_flow.test.tsx}, PROJECT_STATE.md |
| 29 | 2026-11-22 | Antigravity (Gemini 4 Argon) | Step 5 Public Recommendation Hub + Dashboard/History/Profile + Page Transition on `feat/site-complete`: Opened `/routines` publicly and pointed landing/shell `START TRAINING` CTAs to `/routines`; added `/api/stats`, `/dashboard` (`DashboardView`: KPIs, 7-day UTC bar chart, 6-exercise breakdown, recent sessions), `/history` (`HistoryView`: paginated `/api/workouts` + exercise filter), `/profile` (`ProfileView`: email, goal/focus editor, logout), full logged-in nav links, and non-blocking `PageTransition` sweep (skipped on `/workout` and under `prefers-reduced-motion`). Added 8 tests in `tests/phase5_pages.test.tsx` (16 files, 184 tests pass; `tsc` & `next build` exit 0; `useWorkoutEngine.ts` untouched). Verified 390px/1440px screenshots and live backend E2E logs for `/v1/stats`, `/v1/workouts`, and `/v1/profile`. | frontend/src/lib/auth_contracts.ts, frontend/src/middleware.ts, frontend/src/app/api/stats/route.ts, frontend/src/app/{layout.tsx,globals.css,dashboard/page.tsx,history/page.tsx,profile/page.tsx}, frontend/src/components/account/{DashboardView,HistoryView,ProfileView}.tsx, frontend/src/components/layout/{PageTransition,MenuOverlay}.tsx, frontend/src/components/routines/RoutinesView.tsx, frontend/src/components/landing/{LandingNavbar,HeroSection,CtaSection,LandingFooter}.tsx, frontend/tests/{phase5_pages.test.tsx,landing_page.test.ts,api_bff_routes.test.ts,account_flow.test.tsx}, PROJECT_STATE.md |
| 30 | 2026-11-22 | Antigravity (Gemini 4 Argon) | Step 6 Storytelling Polish, Smooth Scroll, Editorial Assets & Cross-Page Audit on `feat/site-complete`: Replaced all `TODO: PHOTO` slots with original un-watermarked dark-studio female editorial photography (`public/images/editorial/*.png`) + biomechanical SVG plates; added `ScrollReveal`, scroll-lit `TaglineReveal`, `ReturnLoopSection` daily comeback loop, faded-outline `BigScrollText`, header scroll-progress hairline & active route highlight, `color-scheme: dark`, reduced-motion-safe smooth scroll, anchor `scroll-mt`, Skip-to-Content, staggered `MenuOverlay`, 390px hero telemetry fix, and branded `not-found.tsx`. Added 5 tests in `tests/storytelling_ux.test.tsx` (17 files, 189 tests pass; `tsc` & `next build` exit 0). Verified live Chrome cross-page audit across all routes + 404 at 1440px & 390px with 0 errors, 0 broken images, and `overflowX: false`. | frontend/public/images/editorial/*.png, frontend/src/app/{globals.css,layout.tsx,page.tsx,not-found.tsx}, frontend/src/components/ui/{ScrollReveal,Button,BigScrollText,ProgressAccordion,index}.ts(x), frontend/src/components/layout/MenuOverlay.tsx, frontend/src/components/landing/{TaglineReveal,ReturnLoopSection,LandingNavbar,HeroSection,PrivacySection,WorkflowSection,ExercisesSection,MotionLabSection,TechPipelineSection,CtaSection}.tsx, frontend/tests/storytelling_ux.test.tsx, PROJECT_STATE.md |
| 31 | 2026-11-22 | Antigravity (Gemini 4 Argon) | Upgraded `PageTransition.tsx` & `globals.css` into a choreographed 3-layer FitLab-style burgundy/crimson/surface rounded curtain (~860ms) with subtle centered `FITVISION` flash that defers non-`/workout` internal link navigation until peak curtain coverage (~290ms) so the route swaps underneath while keeping `/workout` and `prefers-reduced-motion` completely bypassed. Added unit test in `tests/storytelling_ux.test.tsx` (17 files, 190 tests pass; `tsc` & `next build` exit 0) and verified mid-sweep screenshot live in Chrome. | frontend/src/components/layout/PageTransition.tsx, frontend/src/app/globals.css, frontend/tests/storytelling_ux.test.tsx, PROJECT_STATE.md |
| 32 | 2026-11-27 | Antigravity (Gemini 4 Argon) | Implemented UI Requirements Sections 2 & 3 on `feat/site-complete`: 3-layer (dark/white/burgundy) ~450ms sweep transition with dot-matrix destination headline across all routes including `/workout`, `150ms` opacity fade under `prefers-reduced-motion`, computed cover verification before swap, `popstate`/double-click/logout-failure safety, `MenuOverlay` cover-sync close, unified `.fv-btn-interactive` state system + `Button` touch tap sweep overlapping sweep-in (`<= 95ms` lead, `<= 1.1s` total). 17 files / 193 Vitest tests pass, `tsc` & `next build` exit 0; verified at 1440px & 390px in headless Chrome (staged awaiting review of `ProgressAccordion.tsx` diff before commit). | frontend/src/app/{globals.css,layout.tsx,workout/page.tsx}, frontend/src/components/{WorkoutScreen,ui/Button,ui/ProgressAccordion,layout/PageTransition,layout/MenuOverlay,auth/AuthForm,auth/OnboardingWizard,landing/LandingNavbar,account/ProfileView,account/HistoryView,routines/RoutinesView,workout/ExercisePicker,workout/WorkoutSummary,motion-lab/MotionLabControls,motion-lab/StaticFallback}.tsx, frontend/tests/{ui_button,phase5_pages,storytelling_ux,site_shell}.test.*, PROJECT_STATE.md |
| 33 | 2026-11-28 | Antigravity (Gemini 4 Argon) | Hardened `feat/site-complete` for Vercel + Render + Neon on `fix/deploy-hardening`: removed client `localhost:8000` fetches in `useWorkoutEngine.ts` and `m0/page.tsx`, enforced public `https://` `BACKEND_URL` and strict scheme+host `APP_ORIGIN` check in `backend_api.ts`, added Vercel `x-vercel-forwarded-for` + `BFF_PROXY_SECRET` shared-secret visitor rate-limit key across BFF and FastAPI, normalized CORS origins + hardened production startup guard, added `api_bff_routes.test.ts` and `test_rate_limit_bff.py`. Verified `npm test` (17 files, 195 passed), `tsc`, `next build`, and Backend `pytest` (123 passed, 1 skipped). | PROJECT_STATE.md, frontend/.env.example, frontend/src/hooks/useWorkoutEngine.ts, frontend/src/app/m0/page.tsx, frontend/src/lib/server/backend_api.ts, frontend/src/app/api/auth/{login,signup}/route.ts, frontend/tests/api_bff_routes.test.ts, Backend/.env.example, Backend/app/{config.py,rate_limit.py,main.py}, Backend/tests/test_rate_limit_bff.py |
| 34 | 2026-12-13 | Codex (GPT-6) | Landing polish. 192 Vitest passed, tsc and production build passed. Verified 1440/390 navigation, back/forward, reduced motion and overflow. See known issues for backend rerun. | PROJECT_STATE.md, frontend/src/app/page.tsx, components/landing/{HeroSection,LandingNavbar,PrivacySection,WorkflowSection,TaglineReveal,ExercisesSection,ReturnLoopSection,CtaSection,LandingFooter,WaveDivider}.tsx and landing.module.css, layout/MenuOverlay.tsx, ui/BigScrollText.tsx, tests/{landing_page,storytelling_ux,site_shell}.test.*, design/landing-polish-review/ |
| 35 | 2026-12-13 | Codex (GPT-6) | Restored previous composition and squat demo. 192 Vitest passed, tsc/build passed, backend before and after 123 passed 1 skipped. Verified accordion, pause and camera view at 1440 and 390. | PROJECT_STATE.md, frontend/src/app/page.tsx, landing/{Hero,Workflow,Privacy,MotionLab,Exercises,ReturnLoop}Section.tsx, tests/{landing_page,storytelling_ux}.test.*, design/landing-polish-review/restored-*.png |
| 36 | 2026-12-13 | Codex (GPT-6) | Restored original frontend from fb484ff. 195 Vitest passed, tsc and build passed, backend 123 passed 1 skipped before and after. Six images decoded at 1440 and 390 with no page overflow. | PROJECT_STATE.md, frontend/src/app/page.tsx, landing components and styles, MenuOverlay, BigScrollText, landing_page/site_shell/storytelling_ux tests, design/landing-polish-review/original-*.png |
| 37 | 2026-12-13 | Codex | Upgrade passed build, tsc, 195 frontend tests and 123 backend tests with 1 skip. Production npm audit zero. Edge 1440 and 390 verified layout, guest redirect, Motion Lab canvas and synthetic camera startup and shutdown. Lint failed. | PROJECT_STATE.md, frontend/package.json, frontend/package-lock.json, frontend/tsconfig.json, frontend/src/hooks/useWorkoutEngine.ts, frontend/tests/useWorkoutEngine_strictmode.test.tsx |
| 38 | 2026-12-14 | Codex | Phase 2. ESLint 0 errors, 0 warnings. TypeScript and production build passed, 195 frontend tests passed. Backend before and after 123 passed and 1 skipped. Edge at 1440 and 390 passed anchors, menu, Back, motion modes, guest redirects, mock routine retries and rapid changes. Combined camera issue recorded above. | PROJECT_STATE.md and under frontend/ src/app/m0/page.tsx, src/app/workout/page.tsx, src/hooks/useWorkoutEngine.ts, src/middleware.ts → src/proxy.ts, tests/api_bff_routes.test.ts, src/components/account/DashboardView.tsx, src/components/account/HistoryView.tsx, src/components/account/ProfileView.tsx, src/components/auth/AuthProvider.tsx, src/components/auth/OnboardingWizard.tsx, src/components/landing/LandingFooter.tsx, src/components/landing/LandingNavbar.tsx, src/components/landing/TaglineReveal.tsx, src/components/layout/PageTransition.tsx, src/components/motion-lab/MotionLabClient.tsx, src/components/routines/RoutinesView.tsx, src/components/ui/BigScrollText.tsx, src/components/ui/ProgressAccordion.tsx, src/components/ui/ScrollReveal.tsx, src/components/workout/WorkoutExerciseRunner.tsx, src/hooks/useReducedMotion.ts |
| 39 | 2026-12-14 | Codex | Recover interrupted workouts, retain completed reps, release camera and WebGL resources, avoid duplicate prompts and keep hidden controls out of keyboard navigation. 205 frontend tests, strict lint, TypeScript and production build passed. Backend before and after 123 passed, 1 skipped, 86 warnings. Controlled browser checks passed. Edge capture service crashes remain open. | PROJECT_STATE.md, frontend/src/hooks/useWorkoutEngine.ts, frontend/src/lib/workout_reducer.ts, frontend/src/components/workout/WorkoutExerciseRunner.tsx, frontend/src/components/motion-lab/MotionLabClient.tsx, frontend/tests/useWorkoutEngine_strictmode.test.tsx, frontend/tests/workout_runner.test.tsx |
| 40 | 2026-12-14 | Codex | Homepage and controls polish. Verified 13 widths and checked navigation with Playwright. 207 frontend tests, lint, TypeScript and build passed. Backend before and after 123 passed, 1 skipped, 86 warnings. | PROJECT_STATE.md, frontend/src/app/globals.css, frontend/tailwind.config.ts, frontend/src/components/ui/Button.tsx, frontend/src/components/ui/Card.tsx, frontend/src/components/ui/SectionLabel.tsx, frontend/src/components/landing/HeroSection.tsx, frontend/tests/ui_button.test.tsx, frontend/tests/landing_page.test.ts |
| 41 | 2026-12-14 | Codex | Simplified homepage, navigation, exercise choices and privacy message. Production build, strict lint, type check and 208 frontend tests passed. Backend before and after 123 passed, 1 skipped, 86 warnings. Physical desktop webcam reconnected after a simulated track interruption. | frontend/src/app/page.tsx, frontend/src/app/globals.css, frontend/src/components/landing/PrivacySection.tsx, frontend/src/components/landing/TaglineReveal.tsx, frontend/src/components/landing/WorkflowSection.tsx, frontend/src/components/landing/ExercisesSection.tsx, frontend/src/components/landing/ReturnLoopSection.tsx, frontend/src/components/landing/CtaSection.tsx, frontend/src/components/landing/LandingNavbar.tsx, frontend/src/components/landing/LandingFooter.tsx, frontend/src/components/layout/MenuOverlay.tsx, frontend/tests/landing_page.test.ts, frontend/tests/storytelling_ux.test.tsx, PROJECT_STATE.md |
| 42 | 2026-12-14 | Codex | Added five approved WebP exercise photos and responsive image sizing. Checked 11 widths. Build, lint, TypeScript and 209 frontend tests passed. Backend before and after 123 passed, 1 skipped, 86 warnings. | frontend/src/app/globals.css, frontend/src/components/landing/ExercisesSection.tsx, frontend/tests/landing_page.test.ts, PROJECT_STATE.md, frontend/public/images/editorial/exercise-pushup.webp, frontend/public/images/editorial/exercise-situp.webp, frontend/public/images/editorial/exercise-pullup.webp, frontend/public/images/editorial/exercise-jumpingjack.webp, frontend/public/images/editorial/exercise-latpulldown.webp |
| 43 | 2026-12-14 | Codex | Local pose assets, retry deduplication, database readiness, login and headers, deployment checks and signed-in browser verification. No commit or deployment. | See session 43 file list in section 4. |
| 47 | 2026-12-18 | Codex | Prepared the photo-led landing preview and compared the public and draft histories. Captured desktop and mobile screenshots for review before publication. | PROJECT_STATE.md, frontend/src/app/globals.css, frontend/src/components/landing/{HeroSection,RecoveryReadout,RepEvidenceSection,SquatProof}.tsx, frontend/src/components/landing/RepEvidenceSection.module.css, frontend/tests/{landing_page.test.ts,squat_proof.test.tsx} |
| 48 | 2026-12-18 | Codex | Simplified the homepage header, menu and footer, then verified and captured desktop and mobile local previews. | PROJECT_STATE.md, frontend/src/app/{page.tsx,fitvision-edition.css}, frontend/src/components/landing/{LandingNavbar,LandingFooter}.tsx, frontend/src/components/layout/MenuOverlay.tsx, frontend/tests/{landing_page.test.ts,site_shell.test.tsx} |
| 49 | 2026-12-18 | Codex | Published approved frontend commit b13d689 to Vercel. Public desktop and mobile checks passed in Day and Night. | PROJECT_STATE.md |
| 51 | 2026-12-18 | Codex | Integrated PR #12's guided squat against current main. Local frontend, backend, and simulated-camera checks passed. Physical phone checks are pending. | PROJECT_STATE.md, design/first-rep/{FRAMING-CHECK-RELEASE,LIVE-FRAME-CHECK}.md, frontend/src/app/workout/page.tsx, frontend/src/components/{WorkoutScreen,workout/WorkoutExerciseRunner}.tsx, frontend/src/hooks/useWorkoutEngine.ts, frontend/src/lib/{rep_counter,squat_framing,workout_reducer,workout_session}.ts, frontend/tests/{squat_framing.test.ts,useWorkoutEngine_strictmode.test.tsx,workout_runner.test.tsx} |
| 52 | 2026-12-18 | Codex | Recorded the owner’s private-preview phone verification, merged PR #16, and confirmed the public frontend and API were still on their previous deployments. | PROJECT_STATE.md |

---

## 11. Handoff prompt (rewrite at end of each session; paste into the next AI)

Work only in C:/fv-site. Read PROJECT_STATE.md and AGENTS.md. GitHub main at ddfb838 contains guided squat PR #16. The owner verified the physical phone workflow on the private preview. Production still serves the homepage release from b13d689. Keep personal ProgressAccordion.tsx formatting and FITVISION_DESIGN_SPEC.md uncommitted. The coach and gear draft a0f3958 is a separate history and requires a separate plan. Use the relevant skills and never print credentials.
