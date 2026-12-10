"""Optional MongoDB connection and scan-history access."""
import logging
from datetime import datetime, timezone

from app.config import MONGODB_DATABASE, MONGODB_URI

logger = logging.getLogger("threat_analyzer.database")

try:
    from pymongo import MongoClient, DESCENDING
    from pymongo.errors import PyMongoError
except ImportError:
    MongoClient = None
    DESCENDING = -1
    PyMongoError = Exception

client = None
collection = None
database_available = False


def connect():
    global client, collection, database_available
    if not MONGODB_URI:
        logger.warning("MongoDB URI is not configured (MONGODB_URI is empty)")
        database_available = False
        return False
    if MongoClient is None:
        logger.error("PyMongo is not installed in this Python environment")
        database_available = False
        return False
    try:
        client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000, connectTimeoutMS=5000)
        client.admin.command("ping")
        db = client[MONGODB_DATABASE]
        collection = db["scan_history"]
        collection.create_index([("created_at", DESCENDING)])
        collection.create_index("scan_id", unique=True)
        database_available = True
        logger.info("MongoDB connection established")
    except Exception as exc:
        logger.error("MongoDB connection failed (%s)", type(exc).__name__)
        database_available = False
        client = None
        collection = None
    return database_available


def save_scan(record):
    if not database_available or collection is None:
        return False
    try:
        collection.insert_one(record)
        return True
    except PyMongoError as exc:
        logger.error("MongoDB scan insert failed (%s)", type(exc).__name__)
        return False


def get_history(limit=50):
    if not database_available or collection is None:
        return None
    try:
        return list(collection.find({}, {"_id": 0}).sort("created_at", DESCENDING).limit(limit))
    except PyMongoError as exc:
        logger.error("MongoDB history query failed (%s)", type(exc).__name__)
        return None


def get_scan(scan_id):
    if not database_available or collection is None:
        return None
    try:
        return collection.find_one({"scan_id": scan_id}, {"_id": 0})
    except PyMongoError as exc:
        logger.error("MongoDB scan lookup failed (%s)", type(exc).__name__)
        return None


def delete_scan(scan_id):
    if not database_available or collection is None:
        return None
    try:
        return collection.delete_one({"scan_id": scan_id}).deleted_count > 0
    except PyMongoError as exc:
        logger.error("MongoDB scan deletion failed (%s)", type(exc).__name__)
        return None


def dashboard_stats():
    if not database_available or collection is None:
        return None
    try:
        result = {"total_scans": collection.count_documents({}), "by_risk_level": {}}
        for level in ("Safe", "Low", "Medium", "High", "Critical"):
            result["by_risk_level"][level] = collection.count_documents({"risk_level": level})
        return result
    except PyMongoError as exc:
        logger.error("MongoDB dashboard query failed (%s)", type(exc).__name__)
        return None
