"""REST API for security analysis."""
import hashlib
import logging
import os
import re
import time
import uuid
from collections import defaultdict, deque
from datetime import datetime, timezone
from threading import Lock

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, validator

from app.config import CORS_ORIGINS, RATE_LIMIT_PER_MINUTE
from app.ai.provider import analyze_with_llm
from app.database import connect, dashboard_stats, delete_scan, get_history, get_scan, save_scan
from app.services.analyzer import analyze_rules, risk_level

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("threat_analyzer")
app = FastAPI(title="AI Phishing, Scam & URL Threat Analyzer", description="Explainable analysis for suspicious messages and URLs.", version="0.2.0")
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_credentials=False, allow_methods=["GET", "POST", "DELETE"], allow_headers=["Content-Type"])
request_times = defaultdict(deque)
rate_lock = Lock()

@app.middleware("http")
async def analysis_rate_limit(request, call_next):
    if request.url.path.startswith("/api/analyze/"):
        client_ip = request.client.host if request.client else "unknown"
        now = time.time()
        with rate_lock:
            recent = request_times[client_ip]
            while recent and now - recent[0] >= 60:
                recent.popleft()
            if len(recent) >= RATE_LIMIT_PER_MINUTE:
                return JSONResponse(status_code=429, content={"detail": "Rate limit reached. Please wait before submitting another analysis."})
            recent.append(now)
    return await call_next(request)

class AnalysisRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=20000)

    @validator("content")
    def content_not_blank(cls, value):
        if not value.strip():
            raise ValueError("Content cannot be blank")
        return value.strip()


@app.on_event("startup")
def startup():
    if connect():
        logger.info("MongoDB connected")
    else:
        logger.warning("MongoDB unavailable; scan history is disabled")


@app.get("/api/health")
def health():
    return {"status": "ok", "database": "available" if os.getenv("MONGODB_URI") and get_history(1) is not None else "unavailable"}


def run_analysis(content, input_type):
    result = analyze_rules(content, input_type)
    rule_score = result["risk_score"]
    ai, ai_status = analyze_with_llm(content, input_type)
    if ai:
        result["risk_score"] = max(result["risk_score"], ai["risk_score"])
        if ai["risk_score"] > rule_score:
            result["score_breakdown"].append({"signal": "AI assessment adjustment", "points": ai["risk_score"] - rule_score, "evidence": ai["explanation"][:240], "source": "ai"})
        result["risk_level"] = risk_level(result["risk_score"])
        result["phishing_indicators"] = result["phishing_indicators"] + [{"title": str(x)[:160], "evidence": "Additional language-model finding"} for x in ai["phishing_indicators"][:8] if str(x)[:160] not in [i["title"] for i in result["phishing_indicators"]]]
        result["social_engineering_patterns"] = list(dict.fromkeys(result["social_engineering_patterns"] + [str(x)[:120] for x in ai["social_engineering_patterns"][:8]]))
        if ai["explanation"]:
            result["explanation"] += " AI review: " + ai["explanation"][:600]
        result["recommendations"] = list(dict.fromkeys(result["recommendations"] + [str(x)[:240] for x in ai["recommendations"][:6]]))[:8]
        result["analysis_mode"] = "llm+rules"
    else:
        result["analysis_mode"] = "rule_based"
    result["ai_status"] = ai_status
    scan_id = str(uuid.uuid4())
    record = {"scan_id": scan_id, "input_type": input_type, "input_preview": result.pop("input_preview"), "input_sha256": hashlib.sha256(content.encode("utf-8")).hexdigest(), "risk_score": result["risk_score"], "risk_level": result["risk_level"], "phishing_indicators": result["phishing_indicators"], "social_engineering_patterns": result["social_engineering_patterns"], "score_breakdown": result["score_breakdown"], "detected_languages": result["detected_languages"], "suspicious_urls": result["suspicious_urls"], "url_analysis": result["url_analysis"], "explanation": result["explanation"], "recommendations": result["recommendations"], "analysis_mode": result["analysis_mode"], "ai_status": result["ai_status"], "created_at": datetime.now(timezone.utc).isoformat()}
    result.update({k: record[k] for k in ("scan_id", "input_type", "created_at")})
    result["saved"] = save_scan(record)
    return result


@app.post("/api/analyze/email")
def analyze_email(payload: AnalysisRequest):
    return run_analysis(payload.content, "email")


@app.post("/api/analyze/sms")
def analyze_sms(payload: AnalysisRequest):
    return run_analysis(payload.content, "sms")


@app.post("/api/analyze/url")
def analyze_url(payload: AnalysisRequest):
    explicit_scheme = re.match(r"(?i)^([a-z][a-z0-9+.-]*):", payload.content)
    if explicit_scheme and explicit_scheme.group(1).lower() not in ("http", "https"):
        raise HTTPException(status_code=422, detail="Only HTTP and HTTPS URLs can be analyzed")
    if not re.match(r"(?i)^(https?://)?[^\s]+$", payload.content):
        raise HTTPException(status_code=422, detail="Enter one valid HTTP or HTTPS URL without spaces")
    return run_analysis(payload.content, "url")


@app.get("/api/history")
def history(limit: int = Query(50, ge=1, le=100)):
    items = get_history(limit)
    if items is None:
        raise HTTPException(status_code=503, detail="Scan history is unavailable. Configure MongoDB to enable persistence.")
    return {"items": items, "count": len(items)}


@app.get("/api/history/{scan_id}")
def history_item(scan_id: str):
    item = get_scan(scan_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Scan not found or history is unavailable")
    return item


@app.delete("/api/history/{scan_id}")
def remove_history_item(scan_id: str):
    deleted = delete_scan(scan_id)
    if deleted is None:
        raise HTTPException(status_code=503, detail="Scan history is unavailable")
    if not deleted:
        raise HTTPException(status_code=404, detail="Scan not found")
    return {"deleted": True, "scan_id": scan_id}


@app.get("/api/dashboard/stats")
def stats():
    data = dashboard_stats()
    if data is None:
        raise HTTPException(status_code=503, detail="Dashboard statistics require an available MongoDB connection")
    return data




