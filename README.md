# 🏋️ FitVision

**Real-time rep counting and form feedback in your browser.**

FitVision uses computer vision and machine learning to count your exercise reps in real time and give you live form feedback, right from a webcam. Pick a body goal, get a workout routine, and let the model watch your form while you train.

---

## ✨ What it does

- 🎯 **Onboarding** — choose a body goal (Slim / Muscular / Bulk) and get a predefined, customizable workout routine
- 📹 **Live rep counting** — real-time pose detection counts reps as you perform them
- 💬 **Form feedback** — instant cues like *"Good depth!"* or *"Go lower next time"*
- 🏃 **6 supported exercises** — Squat, Push-up, Sit-up, Pull-up, Jumping Jack, Lat Pulldown
- 🔒 **Privacy-first design** — video is analyzed client-side and never uploaded to a server

---

## 🧠 How it works

```
Camera Feed → MediaPipe Pose Estimation → Joint Angle Calculation → Random Forest Classifier → Rep Counter + Feedback
```

1. **Pose estimation** — [MediaPipe](https://developers.google.com/mediapipe) detects 33 body landmarks per frame
2. **Feature engineering** — the browser computes joint angles with `Math.atan2` in the order expected by the classifier
3. **Classification** — a per-exercise **Random Forest model** predicts the current pose state (e.g. `squat_up` / `squat_down`)
4. **Rep counting** — a debounced state machine confirms genuine reps and filters out noise
5. **Feedback** — depth/range checks generate real-time coaching cues

The browser uses the exercise snapshot and exported JSON classifiers. Keep the two Python exercise configurations in sync and preserve feature order when exporting models.

---

## 🏗️ Architecture

FitVision is built in three layers:

| Layer | Status | Details |
|---|---|---|
| **ML Pipeline** | ✅ Complete | MediaPipe + Random Forest, trained on Kaggle data, unified config-driven live prediction |
| **Backend API** | Implemented | FastAPI, JWT auth, sessions, SQLModel, Alembic and Docker build definition |
| **Frontend** | Implemented | Next.js, React and local MediaPipe tracking |
| **Cloud deployment** | Pending | Verify the release checklist and provide production settings |

> The browser performs pose estimation, classification and rep counting locally. Signed-in workouts send the exercise, rep count and start and end times for history. The separate prediction API accepts joint angles. Camera frames stay on the device.

### API Endpoints

All application routes use the `/v1` prefix, except health checks:

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health`, `/health/ready` | No | Liveness and readiness health checks |
| `GET` | `/v1/exercises` | No | Full exercise config (signals, landmarks as strings, thresholds, states) |
| `POST` | `/v1/auth/signup` | No | Register new user (email validated and normalized to lowercase) |
| `POST` | `/v1/auth/login` | No | Authenticate and obtain JWT access token |
| `GET` | `/v1/auth/me` | Yes | Get profile of currently authenticated user |
| `GET` | `/v1/profile` | Yes | Get onboarding profile (`body_goal`, `focus_area`, `onboarding_completed`) |
| `PUT` | `/v1/profile` | Yes | Upsert onboarding profile (`slim`/`muscular`/`bulk`, `legs`/`upper_body`/`core`) |
| `GET` | `/v1/routines` | No | Rules-based routine recommendation by `goal` and optional `focus` |
| `POST` | `/v1/session/start` | Yes | Start a rep-counting session for an exercise |
| `POST` | `/v1/predict` | Yes | Send joint angles -> get state prediction, rep count, and feedback |
| `POST` | `/v1/session/end` | Yes | End session via JSON body `{"session_id": "..."}` and save workout summary |
| `POST` | `/v1/workouts` | Yes | Save a segment. Repeat its `Idempotency-Key` UUID on retry. |
| `GET` | `/v1/workouts` | Yes | Query paginated workout history (newest first, limit/offset) |
| `GET` | `/v1/stats` | Yes | Personal training stats (totals, reps per exercise, UTC streak, 7-day breakdown) |

---

## ⚙️ Tech Stack

**ML / Computer Vision**
- Python, MediaPipe `0.10.14`, OpenCV, NumPy
- scikit-learn `1.9.0` (Random Forest classifiers)
- Training data: Kaggle multi-exercise dataset + self-recorded video (squat)

**Backend**
- FastAPI (layered: routers / services / schemas)
- SQLModel ORM — SQLite locally, Neon Postgres in production
- Alembic database migrations
- JWT auth with bcrypt password hashing
- Rate limiting (`slowapi`), structured request-ID logging
- Thread-safe TTL-based session management
- Dockerized, with liveness/readiness health checks

**Frontend**
The production release uses request-specific script nonces. Deployment targets are Vercel for the website and Render for the API, with the existing Neon database. The root render.yaml defines the free API service.
- React 19 and Next.js 16 App Router
- Local MediaPipe Tasks Vision and JSON classifiers
- Server routes for cookie-based sign-in and authenticated API calls

---

## 📁 Project Structure

```
fitvision/
├── src/
│   ├── live_predict.py         # Unified live prediction driver (all exercises)
│   ├── exercises_config.py     # Training configuration and feature order
│   ├── pose_utils.py           # Shared angle/landmark math
│   └── train_*.py              # Per-exercise model training scripts
├── data/                       # Prepared training datasets (CSV)
├── models/                     # Trained .pkl Random Forest models
├── Backend/                    # FastAPI backend (routers/services/schemas/alembic)
├── frontend/                   # Next.js site, browser tracking and tests
├── logs/                       # Session CSV logs (auto-generated)
├── raw_videos/                 # Source videos for testing/training
├── ARCHITECTURE.md             # System design + diagrams
├── TECHSTACK.md
└── WORKFLOW.md                 # Phased roadmap + "add a new exercise" guide
```

---

## 🚀 Getting Started

### Local web app on Windows

Use Python 3.12, Node.js 22 and npm. Start two PowerShell terminals in the repository root. Use a local development configuration, and check that your settings point at a disposable database before starting the API. The default SQLite database lives under `Backend/`.

**Terminal 1 · API**

```powershell
Set-Location Backend
py -3.12 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
$env:ENVIRONMENT = "development"
$env:DATABASE_URL = "sqlite:///./fitvision-local.db"
$env:CORS_ORIGINS = "http://127.0.0.1:3003"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
```

Check [API readiness](http://127.0.0.1:8000/health/ready). It requires a database connection and all six classifiers in `models/`.

**Terminal 2 · Website**

```powershell
Set-Location frontend
npm.cmd ci
$env:BACKEND_URL = "http://127.0.0.1:8000"
$env:APP_ORIGIN = "http://127.0.0.1:3003"
npm.cmd run build
npm.cmd run start -- --hostname 127.0.0.1 --port 3003
```

Open [FitVision](http://127.0.0.1:3003). For active development use `npm.cmd run dev -- --hostname 127.0.0.1 --port 3003`. Stop the old frontend before rebuilding in the same folder. A running server can keep references to chunks from its previous build.

Both `predev` and `prebuild` prepare `public/vision/`. The first clean build needs access to Google's versioned Pose Landmarker Lite model. The script verifies SHA-256, reuses a valid copy, and pairs the loaders and WebAssembly from the installed MediaPipe package. Run `npm.cmd run prepare:vision` to prefill the cache. Include the generated public directory with the deployment. Browsers load tracking assets from the app origin.

### Verification

In the activated backend environment run `python -m pytest -q` from `Backend/`. Only set `TEST_DATABASE_URL` to an isolated PostgreSQL test database. See the [backend guide](Backend/BACKEND_README.md) for migrations, Docker, settings and rollback.

From `frontend/` run these checks.

```powershell
npm.cmd run lint -- --max-warnings=0
npx.cmd --no-install tsc --noEmit
npm.cmd test
npm.cmd audit --omit=dev
npm.cmd run build
```

GitHub Actions also defines a PostgreSQL smoke test and an image build with a readiness check. Verify camera permission, interruption, reconnect and rep accuracy on real devices before launch.

### Optional Python camera demo

Use a separate Python 3.12 environment with the root `requirements.txt`. From the project root run the demo for one exercise. Without a video path the script opens your camera.

```powershell
Set-Location src
python live_predict.py squat
```

---

## 🔑 Key Engineering Notes

- **Rep-count direction differs by exercise** — squat/push-up count on reaching *"up"*; sit-up/pull-up/jumping-jack/lat-pulldown count on reaching *"down"*. This is centralized in `exercises_config.py` rather than hardcoded per script.
- **Jumping jack needs dual-signal validation** — both arm range *and* leg range must swing far enough before a rep counts, preventing false positives from partial movement.
- **Debouncing (N=4 stable frames)** and **minimum valid range checks** prevent noise near threshold boundaries from being counted as real reps.
- **Version alignment** — use scikit-learn 1.9.0 for the supplied classifiers and keep each browser MediaPipe runtime paired with its installed JavaScript package.

### ⚠️ Known Limitations

- **Lat Pulldown dataset size:** The Lat Pulldown model was trained and tested on only 2 sample videos; accuracy in diverse conditions may be limited until trained on a broader dataset.
- **Push-up self-occlusion:** Monocular 2D pose estimation experiences landmark self-occlusion during the bottom of the push-up motion, which is a physical constraint of single-camera tracking.

---

## 🗺️ Roadmap

- [x] Local browser tracking for six exercises
- [x] Onboarding, recommendations, workout saving, training history, dashboard and profile
- [ ] Validate the container, PostgreSQL migrations, dependency findings and real-device camera behavior
- [ ] Configure and verify the production services

---

## 📄 Documentation

- `ARCHITECTURE.md` — system design with diagrams
- `TECHSTACK.md` — full technology breakdown
- `WORKFLOW.md` — phased roadmap and SOP for adding a new exercise

---

## 📜 License

No project license has been selected. Review asset rights and third-party notices before distribution.
