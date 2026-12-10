# AI Phishing, Scam & URL Threat Analyzer

## Problem statement
People receive emails, SMS messages, and URLs designed to steal credentials, money, or personal information. This project analyzes submitted content for phishing indicators, social-engineering patterns, and risky URL characteristics, then explains its findings in plain English.

## Objectives
- Provide an accessible tool to assess suspicious messages and URLs.
- Combine explainable deterministic checks with optional, configurable LLM analysis.
- Present evidence-based risk scores and practical security recommendations.
- Protect submitted data and prevent unsafe network access during URL analysis.

## Main features
- Email, SMS, and URL analysis.
- Explainable risk classification from Safe through Critical.
- Detection indicators, plain-language explanations, and recommended actions.
- Scan history and dashboard statistics backed by MongoDB when configured.
- Rule-based fallback when an LLM provider is not configured; fallback results are clearly labeled.

## Technology stack
- Frontend: React, Vite, JavaScript, Tailwind CSS, Lucide React, Axios, React Router.
- Backend: Python, FastAPI, Pydantic, Uvicorn, PyMongo.
- Data: MongoDB.
- AI: configurable LLM provider plus deterministic security checks.

## Team
| Member | Role |
| --- | --- |
| [Name to be supplied] | [Role to be supplied] |
| [Name to be supplied] | [Role to be supplied] |

## Architecture overview
The React single-page application calls the FastAPI REST API. The API validates requests, runs deterministic URL and content checks, optionally enriches the result through a configured LLM, combines signals into a risk assessment, and stores scan records in MongoDB when available. See [architecture](docs/architecture.md) and [API documentation](docs/api-documentation.md).

## Requirements
- Node.js and npm.
- Python 3.8 or newer (use Python 3.10+ for new environments).
- MongoDB (optional for local analysis; required for persistent history and dashboard totals).
- An LLM API key is optional; without it, analysis uses a labeled deterministic fallback.

## Local setup
1. Copy `.env.example` to `.env` and fill in the settings you need. Never commit `.env`.
2. Start the backend:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```
3. In a second terminal, start the frontend:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. Open the Vite URL shown in the terminal. The backend API defaults to `http://localhost:8000`; interactive API documentation is at `/docs`.

## Environment configuration
See `.env.example`. Set `VITE_API_BASE_URL` for the frontend API address, MongoDB connection/database values for persistence, and provider/model/API key values to enable optional LLM analysis. Keep credentials on the backend; never prefix secrets with `VITE_`.

## API documentation
Endpoints and example request/response formats are documented in [docs/api-documentation.md](docs/api-documentation.md). FastAPI's generated OpenAPI UI is available at `/docs` while the backend runs.

## Live application
[Deployment URL to be supplied]

## Screenshots
_To be added after the frontend phase is implemented._

