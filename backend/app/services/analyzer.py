"""Deterministic phishing and URL analysis. User supplied URLs are never fetched."""
import ipaddress
import re
from urllib.parse import urlparse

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

# Indic scripts and common transliterations catch mixed-language scam cues without external translation.
MULTILINGUAL_PATTERNS = [
    ("urgency", re.compile(r"तुरंत|अभी|आज ही|शीघ्र|अंतिम चेतावनी|turant|abhi|aaj hi|jaldi karein|urgent hai|এখনই|জরুরি|உடனே|அவசரம்|వెంటనే|అత్యవసరం", re.I), 12, "Urgency pressure", "Urgent language in the message pressures the reader to act before checking the request."),
    ("account_threat", re.compile(r"खाता (?:बंद|ब्लॉक|निलंबित)|असामान्य गतिविधि|खाता सत्यापित|khata band|account (?:band|block|suspend)|kyc (?:update|verify)|অ্যাকাউন্ট বন্ধ|கணக்கு முடக்கம்|ఖాతా బ్లాక్", re.I), 16, "Account security alert", "The message warns about an account in a way that may push the reader to a fake sign-in page."),
    ("credential_request", re.compile(r"पासवर्ड|ओ\s?टी\s?पी|वन टाइम पासवर्ड|सत्यापन कोड|पिन साझा|otp (?:batao|bhejo|share|do)|password (?:bhejo|batao|share)|pin batao|ওটিপি|পাসওয়ার্ড|கடவுச்சொல்|ஓடிபி|పాస్‌వర్డ్|ఓటీపీ", re.I), 24, "Credential or code request", "The message asks for a password, PIN, or one-time code."),
    ("financial_pressure", re.compile(r"पैसे भेजें|राशि जमा|भुगतान करें|बैंक विवरण|शुल्क जमा|रिफंड|paise bhej|paisa bhej|payment kare|bank details|refund ke liye|টাকা পাঠান|ব্যাংক বিবরণ|பணம் அனுப்பு|డబ్బు పంపండి", re.I), 16, "Financial pressure", "The message requests money, a payment, or bank details."),
    ("prize_claim", re.compile(r"इनाम|लॉटरी|पुरस्कार|जीत गए|आपने जीता|inaam|lottery jeet|aap jeete|পুরস্কার|লটারি|பரிசு|బహుమతి", re.I), 16, "Prize or reward claim", "The message uses a prize or reward claim, a common way to solicit fees or personal details."),
    ("fear_language", re.compile(r"गिरफ्तार|पुलिस कार्रवाई|जुर्माना|कानूनी कार्रवाई|खाता बंद कर दिया जाएगा|giraftari|jurmana|police case|legal action|জরিমানা|গ্রেপ্তার|கைது|జరిమానా", re.I), 12, "Fear-based language", "Threatening consequences can pressure the reader into acting without verification."),
]

BRANDS = ("paypal", "google", "microsoft", "apple", "amazon", "netflix", "facebook", "instagram", "whatsapp", "sbi", "hdfc", "icici", "fedex", "dhl")
SHORTENERS = {"bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "buff.ly", "ow.ly", "rebrand.ly"}
URL_RE = re.compile(r"(?i)\b(?:https?://|www\.)[^\s<>\"']+")
LATIN_HINT_RE = re.compile(r"(?i)\b(turanta?|abhi|aaj|khata|paise|paisa|bhejo|bhej|inaam|jeet|jurmana|giraftari|batao|kar dein|kar do|band ho jayega)\b")


def risk_level(score):
    if score < 20: return "Safe"
    if score < 40: return "Low"
    if score < 60: return "Medium"
    if score < 80: return "High"
    return "Critical"


def detect_languages(content):
    detected = []
    script_checks = [
        ("Hindi / Marathi", r"[\u0900-\u097f]"),
        ("Bengali", r"[\u0980-\u09ff]"),
        ("Tamil", r"[\u0b80-\u0bff]"),
        ("Telugu", r"[\u0c00-\u0c7f]"),
    ]
    for label, pattern in script_checks:
        if re.search(pattern, content):
            detected.append(label)
    if LATIN_HINT_RE.search(content):
        detected.append("Hindi / Hinglish (Latin script)")
    if detected and re.search(r"[A-Za-z]{3,}", content) and not LATIN_HINT_RE.search(content):
        detected.append("English (mixed)")
    return list(dict.fromkeys(detected))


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
        signals.append({"title": label, "evidence": reason, "points": weight})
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


def _url_contributions(inspected, applied_points, input_type):
    rows = []
    source_signals = inspected["indicators"]
    if not source_signals or applied_points <= 0:
        return rows
    total_raw = sum(signal.get("points", 0) for signal in source_signals)
    capped_raw = min(total_raw, 55)
    remaining = min(applied_points, 25) if input_type != "url" else min(applied_points, 55)
    raw_seen = 0
    for signal in source_signals:
        raw_seen += signal.get("points", 0)
        capped_value = min(raw_seen, capped_raw)
        previous_capped = min(raw_seen - signal.get("points", 0), capped_raw)
        raw_share = max(0, capped_value - previous_capped)
        if input_type != "url":
            current_share = capped_value // 2
            previous_share = previous_capped // 2
            points = current_share - previous_share
        else:
            points = raw_share
        points = min(points, remaining)
        if points > 0:
            rows.append({"signal": signal["title"], "points": points, "evidence": signal["evidence"], "source": "url_rule"})
            remaining -= points
        if remaining <= 0:
            break
    return rows


def _cap_breakdown(rows, score):
    capped = []
    remaining = score
    for row in rows:
        points = min(row["points"], remaining)
        if points > 0:
            capped.append(dict(row, points=points))
            remaining -= points
        if remaining <= 0:
            break
    return capped


def analyze_rules(content, input_type):
    indicators = []
    patterns = []
    breakdown = []
    matched_categories = set()
    score = 0

    for key, regex, weight, title, explanation in PATTERNS:
        matches = list(regex.finditer(content))
        if matches:
            evidence = ", ".join(dict.fromkeys(match.group(0) for match in matches[:3]))[:180]
            indicators.append({"title": title, "evidence": evidence})
            patterns.append(title)
            matched_categories.add(key)
            score += weight
            breakdown.append({"signal": title, "points": weight, "evidence": evidence, "source": "rule"})

    for key, regex, weight, title, explanation in MULTILINGUAL_PATTERNS:
        if key in matched_categories:
            continue
        match = regex.search(content)
        if match:
            evidence = match.group(0)[:180]
            indicators.append({"title": title, "evidence": evidence, "language_signal": True})
            patterns.append(title)
            matched_categories.add(key)
            score += weight
            breakdown.append({"signal": title, "points": weight, "evidence": evidence, "source": "multilingual_rule"})

    urls = []
    for match in URL_RE.finditer(content):
        inspected = inspect_url(match.group(0))
        urls.append(inspected)
        if inspected["indicators"]:
            indicators.extend(inspected["indicators"])
            applied = min(25, inspected["score"] // 2)
            score += applied
            breakdown.extend(_url_contributions(inspected, applied, "message"))

    if input_type == "url" and not urls:
        inspected = inspect_url(content)
        urls.append(inspected)
        indicators.extend(inspected["indicators"])
        score += inspected["score"]
        breakdown.extend(_url_contributions(inspected, inspected["score"], "url"))
    elif input_type == "url" and urls:
        score += urls[0]["score"]
        breakdown.extend(_url_contributions(urls[0], urls[0]["score"], "url"))

    if len(URL_RE.findall(content)) > 2:
        indicators.append({"title": "Multiple links", "evidence": "The content contains several URLs."})
        score += 8
        breakdown.append({"signal": "Multiple links", "points": 8, "evidence": "The content contains several URLs.", "source": "rule"})

    score = min(score, 100)
    breakdown = _cap_breakdown(breakdown, score)
    if score == 0:
        explanation = "No strong phishing signals were detected by the current checks. This does not guarantee that the content is safe."
        recommendations = ["Verify unexpected requests through the sender's official website or a known phone number.", "Do not share passwords, payment details, or one-time codes in response to an unsolicited message."]
    else:
        explanations = list(dict.fromkeys(item["evidence"] for item in indicators))
        explanation = "Detected signals: " + " ".join(explanations[:4])
        recommendations = ["Do not click links, open unexpected attachments, or share passwords or verification codes.", "Contact the organization using its official website or a known phone number to verify the request."]
        if urls and any(url["indicators"] for url in urls):
            recommendations.append("Avoid visiting the flagged URL; navigate to the organization’s official site manually instead.")
        if any("payment" in pattern.lower() or "financial" in pattern.lower() for pattern in patterns):
            recommendations.append("Do not send money or gift cards until the request is independently confirmed.")
    preview = re.sub(r"\s+", " ", content).strip()[:180]
    return {
        "risk_score": score,
        "risk_level": risk_level(score),
        "phishing_indicators": indicators,
        "social_engineering_patterns": patterns,
        "suspicious_urls": urls,
        "explanation": explanation,
        "recommendations": recommendations,
        "url_analysis": urls[0] if input_type == "url" and urls else None,
        "input_preview": preview,
        "score_breakdown": breakdown,
        "detected_languages": detect_languages(content),
    }
