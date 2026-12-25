<p align="center">
  <img src="assets/joblog-banner.png" alt="JobLog - Job Application Manager" width="100%" />
</p>

# JobLog

![Tests](https://github.com/pradeepv777/Job-Application-Tracker/actions/workflows/test.yml/badge.svg)

A private, full-stack job application manager for tracking applications, interview rounds, tailored PDF resumes, ATS keyword checks, and pipeline analytics in one place.

**Live App:** [Open JobLog](https://job-application-tracker-frontend-tjrm.onrender.com) · [Swagger API Docs](https://job-application-tracker-tpb0.onrender.com/docs)

## Introduction

Job hunting usually splits across spreadsheets, calendar reminders, folders of PDF resumes, and guesswork about which roles are converting. JobLog brings the entire workflow into one clean, private workspace so you can track every role from first application to final offer.

## Features

- **Track applications two ways:** Manage roles in a searchable, sortable **Table view** or drag them across stages on a **Kanban board**.
- **Tailor resumes per role:** Attach a dedicated PDF resume (up to 5 MB) to each application and run an **ATS keyword match** against the job description.
- **Manage a master resume:** Upload, preview inline, download, and replace your primary PDF resume anytime.
- **Stay on top of interviews:** Schedule rounds, record interviewers and notes, and filter by `Scheduled`, `Completed`, or `Cancelled`.
- **See your progress at a glance:** Browse grouped **Company** summaries, salary benchmarks, offer conversion rate, stage funnel charts, and export your data to CSV.
- **Move fast across the workspace:** Switch between **Light and Dark mode**, format salaries in `INR`, `USD`, `EUR`, or `GBP`, and jump anywhere with the `Ctrl+K` command palette.

## Tech Stack

- **Backend:** Python 3.13, FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL 17, Uvicorn, SlowAPI
- **Frontend:** React 19, TypeScript, Vite, React Router 7, Lucide Icons
- **Security:** JWT authentication, bcrypt password hashing, strict per-user data isolation, security headers, and login rate limiting (5/min)
- **Infra and Testing:** Docker, Docker Compose, pytest, GitHub Actions

## Getting Started

### With Docker (Backend + Database)

```bash
git clone https://github.com/pradeepv777/Job-Application-Tracker.git
cd Job-Application-Tracker
cp .env.example .env
# Generate a 32+ char SECRET_KEY and paste it into .env:
python -c "import secrets; print(secrets.token_hex(32))"
docker compose up --build
```

The backend starts at `http://localhost:8000` (migrations run automatically, interactive API docs at `/docs`).

### Without Docker (Full Stack)

**Backend:**
```bash
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Tests

```bash
# Backend (uses dedicated test_tracker PostgreSQL database)
pytest tests/ -v

# Frontend
cd frontend
npm run lint
npm run build
```

## Project Structure

```text
Job-Application-Tracker/
├── app/                # FastAPI backend
├── alembic/            # Database migrations
├── assets/             # README banner assets
├── frontend/           # React 19 + TypeScript + Vite web app
├── tests/              # pytest test suite
├── docker-compose.yml
├── Dockerfile
└── requirements.txt
```

## License

MIT - [pradeepv777](https://github.com/pradeepv777)
