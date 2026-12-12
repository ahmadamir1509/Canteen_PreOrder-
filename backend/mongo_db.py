"""MongoDB helper utilities for the food_feedback collection."""

from datetime import datetime
from pymongo import MongoClient

from backend.config import Config

_client = None


def get_mongo_db():
    """Return a cached PyMongo database handle for canteen_db."""
    global _client
    if _client is None:
        _client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=3000)
    return _client[Config.MONGO_DB_NAME]


def serialize_feedback(doc):
    """Convert a MongoDB food_feedback document to a JSON-serializable dict."""
    if not doc:
        return None
    out = dict(doc)
    out["_id"] = str(out.get("_id", ""))
    created = out.get("created_at")
    if isinstance(created, datetime):
        out["created_at"] = created.isoformat()
    return out
