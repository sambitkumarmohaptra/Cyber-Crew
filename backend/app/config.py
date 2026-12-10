"""Environment-backed application configuration."""
import os

try:
    from dotenv import find_dotenv, load_dotenv
    env_file = find_dotenv()
    if env_file:
        # Empty inherited variables should not mask values saved in the project .env.
        for name in ("MONGODB_URI", "MONGODB_DATABASE", "AI_PROVIDER", "AI_API_KEY", "AI_BASE_URL", "AI_MODEL"):
            if os.environ.get(name) == "":
                os.environ.pop(name, None)
        load_dotenv(env_file, override=False, encoding="utf-8-sig")
except ImportError:
    pass

APP_ENV = os.getenv("APP_ENV", "development")
CORS_ORIGINS = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if origin.strip()]
MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", "20000"))
RATE_LIMIT_PER_MINUTE = int(os.getenv("RATE_LIMIT_PER_MINUTE", "30"))
MONGODB_URI = os.getenv("MONGODB_URI", "").strip()
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "cyber_crew").strip() or "cyber_crew"
