# HAVRS — Home Services App with AI Problem Finder

A full-stack internship demo that helps a customer describe a home issue, identifies the most relevant service professional, shows local sample providers, and creates a booking request. Providers can manage their own jobs and availability.

> This repository is prepared against the supplied HAVRS internship brief. It uses demo providers and sample data only; it does not process payments, provide live location tracking, place phone calls, or connect to real service professionals.

## Features

### Customer
- Register or sign in as a customer.
- Describe a home problem in natural language and optionally attach a JPG, PNG, or WEBP photo (up to 5 MB).
- Get a suggested service (plumber, electrician, carpenter, cleaner, or painter), urgency, reason, safety tip, and clarification question when the classifier is unsure.
- Emergency keyword screening for `gas`, `fire`, and `shock` runs in the Node API before the Python AI service is called.
- If the AI service is unavailable, choose a service manually and continue.
- View matching demo professionals with service area, estimated visit price, and rating.
- See available dates and time slots and submit a booking request.
- Track booking status and rate a job only after it is marked completed.

### Service provider
- Sign in with a provider account or register as a provider.
- View only jobs assigned to their provider account.
- Accept or reject a pending request and mark an accepted job as completed.
- Select the recurring daily time slots customers can request.

### Booking integrity
- SQLite stores users, providers, problems, bookings, and ratings.
- A partial unique database index prevents the same provider from having two active bookings at the same date and time. The API also checks provider availability before insert.
- Rejected/cancelled requests release the slot; pending, accepted, and completed bookings reserve it.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, plain CSS, Lucide icons |
| Backend API | Node.js, Express |
| AI service | Python, FastAPI, scikit-learn (TF-IDF + Logistic Regression) |
| Database | SQLite via `better-sqlite3` |
| Authentication | JWT + bcrypt password hashing |
| Photo storage | Local `server/uploads` folder |

The classifier is trained locally from the included `ai-service/data/training_examples.json`; it does not require a paid AI API key or internet access at runtime. This is a lightweight text-classification model, not a general-purpose conversational LLM.

## Project structure

```text
havrs-home-services-app/
├── client/                 # React customer/provider interface
├── server/                 # Express API, authentication, SQLite, uploads
├── ai-service/             # FastAPI classifier and 50-problem evaluation
└── docs/                   # Short project report and API notes
```

## Demo accounts

All seeded demo accounts use password `Demo@123`.

| Role | Email |
|---|---|
| Customer | `customer@havrs.demo` |
| Plumber | `plumber@havrs.demo` |
| Plumber (second profile) | `plumber2@havrs.demo` |
| Electrician | `electrician@havrs.demo` |
| Electrician (second profile) | `electrician2@havrs.demo` |
| Carpenter | `carpenter@havrs.demo` |
| Carpenter (second profile) | `carpenter2@havrs.demo` |
| Cleaner | `cleaner@havrs.demo` |
| Cleaner (second profile) | `cleaner2@havrs.demo` |
| Painter | `painter@havrs.demo` |
| Painter (second profile) | `painter2@havrs.demo` |

The second provider for each service is a listing profile; the first provider account is the convenient account to use when demonstrating provider job actions.

## Run locally in VS Code

Use three separate VS Code terminals: one for the AI service, one for the API, and one for the React app. Python 3.10+ and Node.js 20+ are recommended. Node.js 22 LTS/current is suitable.

### 1. Open the project

Extract the project ZIP and open the `havrs-home-services-app` folder in VS Code.

### 2. Start the Python AI service

**Windows PowerShell:**

```powershell
cd ai-service
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**macOS/Linux:**

```bash
cd ai-service
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The service health endpoint is `http://127.0.0.1:8000/health` and interactive API docs are at `http://127.0.0.1:8000/docs`.

### 3. Start the Node.js API

Open a second terminal at the project root.

**Windows PowerShell:**

```powershell
cd server
Copy-Item .env.example .env
npm install
npm run dev
```

**macOS/Linux:**

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Before any public deployment, change `JWT_SECRET` in `server/.env` to a long random secret. The default is only for local development. The SQLite database is created automatically in `server/data/havrs.sqlite` and demo accounts are seeded on first run.

### 4. Start the React frontend

Open a third terminal at the project root.

**Windows PowerShell:**

```powershell
cd client
Copy-Item .env.example .env
npm install
npm run dev
```

**macOS/Linux:**

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. The frontend calls the API at `http://localhost:5000/api` by default.

## AI evaluation (50 sample problems)

With the Python dependencies installed, open a terminal in `ai-service` and run:

```bash
python evaluate.py
```

This evaluates the trained classifier against the separate 50-row sample set in `data/evaluation_samples.json` and writes detailed predictions to `evaluation_results.json`.

Current result from the included sample set: **50/50 correct (100.00%)**. This is a result on a small, curated sample dataset created for the internship demonstration. It should not be presented as a guarantee of real-world accuracy; a larger independently collected test dataset would be needed for that claim.

## Suggested demo flow

1. Sign in as `customer@havrs.demo`.
2. Describe a clear issue, such as: `Water is dripping from the kitchen ceiling near the sink.`
3. Review the suggested service, urgency, reason, and safety tip.
4. Choose a listed professional and book an available date/time.
5. Sign out and sign in as the matching provider (for example, `plumber@havrs.demo`).
6. Accept the request, then mark it completed.
7. Sign in as the customer again and submit a rating.
8. Demonstrate the emergency screen with a test description containing `gas`, `fire`, or `shock`. Do not use the app to request help for an actual emergency.

To demonstrate the no-double-booking rule, create a second customer account and attempt to reserve the same provider/date/time after the first request has been created. The second request should be rejected.

## Important implementation notes

- Emergency detection is intentionally performed in the Express API before calling FastAPI. The AI service has its own emergency guard as a second layer.
- The demo's keyword rule screens any description containing `gas`, `fire`, or `shock`, matching the internship brief's stated emergency-word requirement. In production, the gas/fire/shock rules should be refined with careful testing to reduce false positives while retaining a fail-safe design.
- The AI service uses a small supervised ML text classifier with a clarification threshold. It returns JSON fields for service, urgency, reason, safety tip, follow-up question, confidence, and emergency status.
- Uploaded photos are stored locally in `server/uploads`; this demo does not run computer vision on the image.
- Ratings are accepted only for completed bookings and only once per booking. The API enforces this even if a client-side control is bypassed.
- Providers can access only their own jobs because job queries and status changes are scoped to the authenticated provider profile.

## Before GitHub submission

- Do not commit `.env`, SQLite runtime data, uploaded photos, virtual environments, or `node_modules`.
- Change the local JWT secret before deploying anywhere public.
- Confirm the team contribution split in `docs/project-report.md` rather than claiming work that a team member did not perform.
- Replace demo data with clearly labelled sample data only; do not add real customer or provider personal information.
