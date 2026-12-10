"""Deterministic phishing and URL analysis. User supplied URLs are never fetched."""
import ipaddress
import re
from urllib.parse import urlparse

RISK_BANDS = [(20, "Low"), (40, "Medium"), (60, "High"), (80, "Critical"), (101, "Critical")]

PATTERNS = [
    ("urgency", re.compile(r"\b(immediately|urgent|act now|within 24 hours|expires today|final warning|right away|asap)\b", re.I), 12, "Urgency pressure", "The message creates pressure to act before you can verify it."),
    ("account_threat", re.compile(r"\b(account (?:will be|has been|is) (?:suspended|locked|disabled)|unusual (?:activity|sign.?in)|security alert|verify your account)\b", re.I), 16, "Account security alert", "A sudden account warning can be used to push you toward a fake sign-in page."),
    ("credential_request", re.compile(r"\b(enter|confirm|verify|submit|update|reset) (?:your )?(?:password|login|credentials|account|pin|otp|one.?time code)\b|\bshare (?:the )?(?:otp|one.?time code|verification code)\b", re.I), 24, "Credential or code request", "The content asks for sensitive sign-in details or a verification code."),
    ("financial_pressure", re.compile(r"\b(transfer|wire|payment|pay now|processing fee|bank details|gift card|crypto(?:currency)?|wallet address)\b", re.I), 16, "Financial pressure", "The message introduces an unexpected payment or financial action."),
    ("prize_claim", re.compile(r"\b(you (?:have )?won|winner|prize|lottery|claim your reward|free gift|selected to receive)\b", re.I), 16, "Prize or reward claim", "Unexpected prizes are commonly used to collect fees or personal information."),
    ("fear_language", re.compile(r"\b(legal action|police|arrest|permanent deletion|lose access|account will be closed|penalty)\b", re.I), 12, "Fear-based language", "Threats of loss or punishment can be used to rush a decision."),
    ("attachment", re.compile(r"\b(attachment|attached file|open the file|enable macros|invoice\.\w+|document\.\w+)\b", re.I), 10, "Attachment prompt", "The message encourages opening a file; unexpected attachments can carry malware."),
    ("impersonation", re.compile(r"\b(ceo|payroll|it support|help desk|tax department|bank security|customer support)\b", re.I), 7, "Possible impersonation", "The message claims an authority or trusted organization without independent verification."),
    ("secrecy", re.compile(r"\b(keep this (?:confidential|secret)|do not tell|don't tell|only you can|bypass normal)\b", re.I), 12, "Secrecy or process bypass", "Requests for secrecy or bypassing normal checks are common social-engineering tactics."),
]
BRANDS = ("paypal", "google", "microsoft", "apple", "amazon", "netflix", "facebook", "instagram", "whatsapp", "sbi", "hdfc", "icici", "fedex", "dhl")
SHORTENERS = {"bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "buff.ly", "ow.ly", "rebrand.ly"}
URL_RE = re.compile(r"(?i)\b(?:https?://|www\.)[^\s<>\"']+")


def risk_level(score):
    if score < 20: return "Safe"
    if score < 40: return "Low"
    if score < 60: return "Medium"
    if score < 80: return "High"
    return "Critical"


def inspect_url(value):
    raw = value.strip().rstrip(".,);!?")
    candidate = raw if re.match(r"(?i)^https?://", raw) else "http://" + raw
    parsed = urlparse(candidate)
    host = (parsed.hostname or "").lower().rstrip(".")
    signals = []
    reasons = []
    points = 0
    def add(label, reason, weight):
        nonlocal points
        signals.append({"title": label, "evidence": reason})
        reasons.append(reason)
        points += weight
    if parsed.scheme.lower() not in ("http", "https"):
        add("Unsupported URL scheme", "Only HTTP and HTTPS URLs are recognized.", 15)
    if not host:
        add("Invalid URL host", "The URL does not contain a recognizable hostname.", 18)
    if parsed.username or parsed.password or "@" in parsed.netloc:
        add("Embedded user information", "An @ sign or user credentials appear in the URL authority.", 24)
    try:
        ipaddress.ip_address(host.strip("[]"))
        add("IP address host", "The link uses a raw IP address instead of a domain name.", 22)
    except ValueError:
        pass
    if host.startswith("xn--") or ".xn--" in host:
        add("Internationalized domain", "The hostname uses punycode, which can conceal lookalike characters.", 22)
    if parsed.scheme.lower() != "https":
        add("No HTTPS", "The link does not use HTTPS encryption.", 8)
    labels = host.split(".")
    if len(labels) >= 5:
        add("Deeply nested hostname", "The hostname contains many subdomain levels.", 10)
    if len(host) > 55 or host.count("-") >= 3:
        add("Unusual hostname structure", "The hostname is unusually long or uses several hyphens.", 9)
    if host in SHORTENERS:
        add("Link shortener", "The destination is hidden behind a URL shortener.", 12)
    whole = (host + parsed.path + parsed.query).lower()
    if re.search(r"\b(login|verify|secure|account|update|password|signin|wallet|payment|confirm)\b", whole):
        add("Sensitive-action URL", "The URL includes sign-in, verification, payment, or account terms.", 9)
    if re.search(r"%[0-9a-f]{2}|%25|\\\\|//[^/]+@", raw, re.I):
        add("Encoded or obfuscated URL", "The URL includes encoding or separators that can obscure its destination.", 12)
    for brand in BRANDS:
        if brand in host and not (host == brand + ".com" or host.endswith("." + brand + ".com") or host == brand + ".co.uk"):
            add("Brand name in non-official hostname", "A familiar brand name appears in a hostname that does not match its common official domain.", 20)
            break
    return {"url": raw[:500], "host": host, "https": parsed.scheme.lower() == "https", "indicators": signals, "score": min(points, 55), "reason": " ".join(reasons)}


def analyze_rules(content, input_type):
    indicators = []
    patterns = []
    score = 0
    for key, regex, weight, title, explanation in PATTERNS:
        matches = list(regex.finditer(content))
        if matches:
            evidence = ", ".join(dict.fromkeys(m.group(0) for m in matches[:3]))[:180]
            signal = {"title": title, "evidence": evidence}
            indicators.append(signal)
            patterns.append(title)
            score += weight
    urls = []
    for match in URL_RE.finditer(content):
        inspected = inspect_url(match.group(0))
        urls.append(inspected)
        if inspected["indicators"]:
            indicators.extend(inspected["indicators"])
            score += min(25, inspected["score"] // 2)
    if input_type == "url" and not urls:
        inspected = inspect_url(content)
        urls.append(inspected)
        indicators.extend(inspected["indicators"])
        score += inspected["score"]
    elif input_type == "url" and urls:
        score += urls[0]["score"]
    if len(URL_RE.findall(content)) > 2:
        indicators.append({"title": "Multiple links", "evidence": "The content contains several URLs."})
        score += 8
    score = min(score, 100)
    if score == 0:
        explanation = "No strong phishing signals were detected by the current checks. This does not guarantee that the content is safe."
        recommendations = ["Verify unexpected requests through the sender's official website or a known phone number.", "Do not share passwords, payment details, or one-time codes in response to an unsolicited message."]
    else:
        explanations = list(dict.fromkeys(x["evidence"] for x in indicators))
        explanation = "Detected signals: " + " ".join(explanations[:4])
        recommendations = ["Do not click links, open unexpected attachments, or share passwords or verification codes.", "Contact the organization using its official website or a known phone number to verify the request."]
        if urls and any(x["indicators"] for x in urls):
            recommendations.append("Avoid visiting the flagged URL; navigate to the organization’s official site manually instead.")
        if any("payment" in p.lower() or "financial" in p.lower() for p in patterns):
            recommendations.append("Do not send money or gift cards until the request is independently confirmed.")
    preview = re.sub(r"\s+", " ", content).strip()[:180]
    return {"risk_score": score, "risk_level": risk_level(score), "phishing_indicators": indicators, "social_engineering_patterns": patterns, "suspicious_urls": urls, "explanation": explanation, "recommendations": recommendations, "url_analysis": urls[0] if input_type == "url" and urls else None, "input_preview": preview}
