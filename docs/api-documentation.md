# API documentation

Base path: `/api`. JSON is used for request and response bodies. Analysis endpoints return a structured scan result with a generated ID, input type, risk score and level, indicators, explanation, recommendations, timestamp, and analysis mode. Exact schemas will be added alongside the implemented Pydantic models.

## Health
`GET /api/health` — returns service health without exposing secrets.

## Analyze
`POST /api/analyze/email`, `/api/analyze/sms`, `/api/analyze/url`

Request format:
```json
{"content":"Paste suspicious content here"}
```
The URL endpoint accepts a URL as `content`. The service parses it without making a network request.

Response format (illustrative schema):
```json
{
  "scan_id": "<generated-id>",
  "input_type": "email",
  "risk_score": 0,
  "risk_level": "Safe",
  "phishing_indicators": [],
  "social_engineering_patterns": [],
  "suspicious_urls": [],
  "explanation": "Analysis explanation",
  "recommendations": [],
  "analysis_mode": "rule_based",
  "created_at": "<UTC ISO-8601 timestamp>"
}
```
Values above are format examples, not analysis results.

## History
- `GET /api/history` — list stored scans; supports bounded pagination and optional search/filter parameters when implemented.
- `GET /api/history/{scan_id}` — retrieve one stored scan.
- `DELETE /api/history/{scan_id}` — delete one stored scan.

## Dashboard
`GET /api/dashboard/stats` — returns aggregate scan counts by risk category and recent activity when persistence is available.

## Errors
Errors use sanitized JSON detail and appropriate HTTP status codes. No stack traces, secrets, or internal database details are returned. When MongoDB is not configured, persistence-dependent endpoints report service unavailability rather than fabricated history.
