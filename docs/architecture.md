# Architecture

## Frontend
A React and Vite single-page application under `frontend/` will provide the landing page, dashboard, analyzer, result view, history, and project information. API calls belong in `src/services`; views should use live backend responses and clearly communicate loading and failure states.

## Backend
FastAPI under `backend/app/` exposes validated REST endpoints. Routes delegate to services for deterministic content checks, URL parsing, optional AI enrichment, risk scoring, and persistence. Pydantic schemas define the API boundary.

## Analysis and AI
Deterministic checks inspect text and URL structure without opening submitted URLs. An optional provider adapter may return structured analysis, validated before combining its findings with deterministic signals. If the provider is absent or unavailable, report the rule-based mode explicitly.

## MongoDB
PyMongo stores scan history and supports dashboard aggregates when configured. The application should remain able to analyze content when MongoDB is unavailable, while disclosing that history was not saved.

## Trust boundaries
All user input and model output are untrusted. The backend never executes URLs or downloads attachments. API keys remain server-side; the browser receives only public configuration such as the API base URL.
