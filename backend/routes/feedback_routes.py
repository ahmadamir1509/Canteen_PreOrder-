"""MongoDB customer feedback and review routes."""

from datetime import datetime
import uuid
from flask import Blueprint, g, jsonify, request

from backend.auth import token_required
from backend.mongo_db import get_mongo_db, serialize_feedback
from backend.oracle_db import query_all, query_one

feedback_bp = Blueprint("feedback", __name__)


def _user_name_lookup():
    """Best-effort map of Oracle user_id -> full_name for displaying reviewer names."""
    try:
        rows = query_all("SELECT user_id, full_name FROM APP_USERS")
        return {int(r["user_id"]): r["full_name"] for r in rows}
    except Exception:
        return {}


@feedback_bp.get("/api/feedback")
def get_all_feedback():
    """Retrieve all customer reviews from MongoDB food_feedback."""
    try:
        mongo_db = get_mongo_db()
        docs = list(
            mongo_db["food_feedback"].find().sort("created_at", -1)
        )
    except Exception as exc:
        return jsonify({"error": f"Unable to fetch feedback: {exc}"}), 500

    names = _user_name_lookup()
    result = []
    for doc in docs:
        item = serialize_feedback(doc)
        if not item.get("user_name") and item.get("user_id") is not None:
            item["user_name"] = names.get(int(item["user_id"]), f"User #{item['user_id']}")
        result.append(item)

    return jsonify({"feedback": result}), 200


@feedback_bp.get("/api/feedback/item/<int:item_id>")
def get_item_feedback(item_id):
    """Retrieve MongoDB reviews for a specific food item."""
    item_row = None
    try:
        item_row = query_one(
            "SELECT item_id, item_name FROM FOOD_ITEMS WHERE item_id = :item_id",
            {"item_id": item_id},
        )
    except Exception:
        pass

    criteria = [{"item_id": item_id}]
    if item_row and item_row.get("item_name"):
        criteria.append({"food_item": item_row["item_name"]})

    try:
        mongo_db = get_mongo_db()
        docs = list(
            mongo_db["food_feedback"]
            .find({"$or": criteria})
            .sort("created_at", -1)
        )
    except Exception as exc:
        return jsonify({"error": f"Unable to fetch item feedback: {exc}"}), 500

    names = _user_name_lookup()
    result = []
    for doc in docs:
        item = serialize_feedback(doc)
        if not item.get("user_name") and item.get("user_id") is not None:
            item["user_name"] = names.get(int(item["user_id"]), f"User #{item['user_id']}")
        result.append(item)

    return jsonify({"feedback": result}), 200


@feedback_bp.post("/api/feedback")
@token_required
def submit_feedback():
    """Submit a food review into MongoDB food_feedback."""
    data = request.get_json(silent=True) or {}
    food_item = (data.get("food_item") or "").strip()
    comment = (data.get("comment") or "").strip()
    order_id = data.get("order_id")
    tags = data.get("tags") or []

    try:
        rating = int(data.get("rating"))
    except (TypeError, ValueError):
        rating = 0

    if not food_item or rating < 1 or rating > 5:
        return jsonify({"error": "Please select a food item and a rating between 1 and 5."}), 400
    if not comment:
        return jsonify({"error": "Please enter a review comment."}), 400
    if not isinstance(tags, list):
        tags = []
    clean_tags = [str(t).strip() for t in tags if str(t).strip()]

    parsed_order_id = None
    if order_id is not None and str(order_id).strip() != "":
        try:
            parsed_order_id = int(order_id)
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid order_id."}), 400

    matched_item = None
    try:
        matched_item = query_one(
            "SELECT item_id FROM FOOD_ITEMS WHERE LOWER(item_name) = LOWER(:name)",
            {"name": food_item},
        )
    except Exception:
        pass

    current = g.current_user
    doc = {
        "_id": f"FB-{uuid.uuid4().hex[:8].upper()}",
        "user_id": int(current["user_id"]),
        "user_name": current["full_name"],
        "order_id": parsed_order_id,
        "item_id": int(matched_item["item_id"]) if matched_item else data.get("item_id"),
        "food_item": food_item,
        "rating": rating,
        "comment": comment,
        "tags": clean_tags,
        "created_at": datetime.now().isoformat(timespec="seconds"),
    }

    try:
        mongo_db = get_mongo_db()
        mongo_db["food_feedback"].insert_one(doc)
    except Exception as exc:
        return jsonify({"error": f"Failed to save feedback: {exc}"}), 500

    return jsonify({"message": "Feedback submitted successfully.", "feedback": serialize_feedback(doc)}), 201
