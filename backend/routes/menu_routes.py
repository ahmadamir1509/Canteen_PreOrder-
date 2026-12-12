"""Menu, food items, categories, and settings routes."""

from flask import Blueprint, jsonify, request
import oracledb

from backend.auth import roles_required
from backend.mongo_db import get_mongo_db
from backend.oracle_db import (
    format_oracle_error,
    get_oracle_connection,
    query_all,
    query_one,
)

menu_bp = Blueprint("menu", __name__)


def _get_feedback_stats_by_item():
    """Aggregate average rating and review count per item from MongoDB."""
    stats_by_id = {}
    stats_by_name = {}
    try:
        mongo_db = get_mongo_db()
        docs = list(
            mongo_db["food_feedback"].find(
                {}, {"item_id": 1, "food_item": 1, "rating": 1}
            )
        )
        grouped_id = {}
        grouped_name = {}
        for d in docs:
            rating = d.get("rating")
            if rating is None:
                continue
            rating_val = float(rating)
            if d.get("item_id") is not None:
                grouped_id.setdefault(int(d["item_id"]), []).append(rating_val)
            if d.get("food_item"):
                grouped_name.setdefault(str(d["food_item"]), []).append(rating_val)

        for k, vals in grouped_id.items():
            stats_by_id[k] = (round(sum(vals) / len(vals), 1), len(vals))
        for k, vals in grouped_name.items():
            stats_by_name[k] = (round(sum(vals) / len(vals), 1), len(vals))
    except Exception:
        # Keep menu working even if MongoDB is temporarily offline
        pass
    return stats_by_id, stats_by_name


@menu_bp.get("/api/menu")
def get_menu():
    """Return categories, menu items (with MongoDB rating summaries), and settings."""
    try:
        categories = query_all(
            """
            SELECT category_id, category_name, parent_category_id
            FROM FOOD_CATEGORIES
            ORDER BY category_id
            """
        )
        items = query_all(
            """
            SELECT
                f.item_id,
                f.category_id,
                c.category_name,
                f.item_name,
                f.description,
                f.price,
                f.is_available,
                f.emoji,
                f.created_at
            FROM FOOD_ITEMS f
            JOIN FOOD_CATEGORIES c ON f.category_id = c.category_id
            ORDER BY f.item_id
            """
        )
        settings = query_all(
            """
            SELECT setting_id, setting_name, setting_value
            FROM APP_SETTINGS
            ORDER BY setting_id
            """
        )
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    stats_by_id, stats_by_name = _get_feedback_stats_by_item()
    for item in items:
        item_id = int(item["item_id"])
        stat = stats_by_id.get(item_id) or stats_by_name.get(item["item_name"])
        if stat:
            item["avg_rating"], item["review_count"] = stat
        else:
            item["avg_rating"] = None
            item["review_count"] = 0

    return jsonify({"categories": categories, "items": items, "settings": settings}), 200


@menu_bp.post("/api/items")
@roles_required("ADMIN")
def create_item():
    """Create a new food item (ADMIN only)."""
    data = request.get_json(silent=True) or {}
    item_name = (data.get("item_name") or "").strip()
    category_id = data.get("category_id")
    description = (data.get("description") or "").strip()
    is_available = "N" if data.get("is_available") == "N" else "Y"
    emoji = (data.get("emoji") or "🍽️").strip()[:20]

    try:
        price = float(data.get("price"))
        category_id = int(category_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Valid category_id and positive price are required."}), 400

    if not item_name:
        return jsonify({"error": "Item name is required."}), 400
    if price <= 0:
        return jsonify({"error": "Price must be greater than 0."}), 400

    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                item_id_var = cur.var(oracledb.NUMBER)
                cur.execute(
                    """
                    INSERT INTO FOOD_ITEMS
                        (category_id, item_name, description, price, is_available, emoji)
                    VALUES
                        (:category_id, :item_name, :description, :price, :is_available, :emoji)
                    RETURNING item_id INTO :item_id
                    """,
                    {
                        "category_id": category_id,
                        "item_name": item_name,
                        "description": description or None,
                        "price": price,
                        "is_available": is_available,
                        "emoji": emoji or "🍽️",
                        "item_id": item_id_var,
                    },
                )
                conn.commit()
                raw_id = item_id_var.getvalue()
                new_id = int(raw_id[0] if isinstance(raw_id, list) else raw_id)
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    created = query_one(
        """
        SELECT f.item_id, f.category_id, c.category_name, f.item_name,
               f.description, f.price, f.is_available, f.emoji, f.created_at
        FROM FOOD_ITEMS f
        JOIN FOOD_CATEGORIES c ON f.category_id = c.category_id
        WHERE f.item_id = :item_id
        """,
        {"item_id": new_id},
    )
    return jsonify({"message": "Food item added.", "item": created}), 201


@menu_bp.put("/api/items/<int:item_id>")
@roles_required("ADMIN")
def update_item(item_id):
    """Update food item fields or toggle availability (ADMIN only)."""
    data = request.get_json(silent=True) or {}
    existing = query_one(
        "SELECT item_id FROM FOOD_ITEMS WHERE item_id = :item_id",
        {"item_id": item_id},
    )
    if not existing:
        return jsonify({"error": "Food item not found."}), 404

    updates = []
    params = {"item_id": item_id}

    if "item_name" in data:
        name = (data.get("item_name") or "").strip()
        if not name:
            return jsonify({"error": "Item name cannot be empty."}), 400
        updates.append("item_name = :item_name")
        params["item_name"] = name

    if "category_id" in data:
        try:
            params["category_id"] = int(data["category_id"])
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid category_id."}), 400
        updates.append("category_id = :category_id")

    if "price" in data:
        try:
            price = float(data["price"])
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid price."}), 400
        if price <= 0:
            return jsonify({"error": "Price must be greater than 0."}), 400
        updates.append("price = :price")
        params["price"] = price

    if "is_available" in data:
        avail = data["is_available"]
        if avail not in ("Y", "N"):
            return jsonify({"error": "is_available must be 'Y' or 'N'."}), 400
        updates.append("is_available = :is_available")
        params["is_available"] = avail

    if "description" in data:
        updates.append("description = :description")
        params["description"] = (data.get("description") or "").strip() or None

    if "emoji" in data:
        updates.append("emoji = :emoji")
        params["emoji"] = ((data.get("emoji") or "🍽️").strip()[:20]) or "🍽️"

    if not updates:
        return jsonify({"error": "No valid fields provided for update."}), 400

    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"UPDATE FOOD_ITEMS SET {', '.join(updates)} WHERE item_id = :item_id",
                    params,
                )
                conn.commit()
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    updated = query_one(
        """
        SELECT f.item_id, f.category_id, c.category_name, f.item_name,
               f.description, f.price, f.is_available, f.emoji, f.created_at
        FROM FOOD_ITEMS f
        JOIN FOOD_CATEGORIES c ON f.category_id = c.category_id
        WHERE f.item_id = :item_id
        """,
        {"item_id": item_id},
    )
    return jsonify({"message": "Food item updated.", "item": updated}), 200


@menu_bp.delete("/api/items/<int:item_id>")
@roles_required("ADMIN")
def delete_item(item_id):
    """Delete a food item if it is not referenced by existing orders (ADMIN only)."""
    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "DELETE FROM FOOD_ITEMS WHERE item_id = :item_id",
                    {"item_id": item_id},
                )
                if cur.rowcount == 0:
                    return jsonify({"error": "Food item not found."}), 404
                conn.commit()
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        if status == 409:
            msg = "Cannot delete item referenced by existing orders. Mark it Unavailable (N) instead."
        return jsonify({"error": msg}), status

    return jsonify({"message": "Food item deleted."}), 200


@menu_bp.post("/api/categories")
@roles_required("ADMIN")
def create_category():
    """Add a new food category (ADMIN only)."""
    data = request.get_json(silent=True) or {}
    name = (data.get("category_name") or "").strip()
    parent_id = data.get("parent_category_id")

    if not name:
        return jsonify({"error": "Category name is required."}), 400
    if parent_id is not None and parent_id != "":
        try:
            parent_id = int(parent_id)
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid parent_category_id."}), 400
    else:
        parent_id = None

    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                cat_id_var = cur.var(oracledb.NUMBER)
                cur.execute(
                    """
                    INSERT INTO FOOD_CATEGORIES (category_name, parent_category_id)
                    VALUES (:category_name, :parent_category_id)
                    RETURNING category_id INTO :category_id
                    """,
                    {
                        "category_name": name,
                        "parent_category_id": parent_id,
                        "category_id": cat_id_var,
                    },
                )
                conn.commit()
                raw_id = cat_id_var.getvalue()
                new_id = int(raw_id[0] if isinstance(raw_id, list) else raw_id)
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        if status == 409:
            msg = "Category name must be unique."
        return jsonify({"error": msg}), status

    created = query_one(
        "SELECT category_id, category_name, parent_category_id FROM FOOD_CATEGORIES WHERE category_id = :id",
        {"id": new_id},
    )
    return jsonify({"message": "Category added.", "category": created}), 201


@menu_bp.put("/api/categories/<int:category_id>")
@roles_required("ADMIN")
def update_category(category_id):
    """Update an existing category (ADMIN only)."""
    data = request.get_json(silent=True) or {}
    name = (data.get("category_name") or "").strip()
    parent_id = data.get("parent_category_id")

    if not name:
        return jsonify({"error": "Category name is required."}), 400
    if parent_id is not None and parent_id != "":
        try:
            parent_id = int(parent_id)
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid parent_category_id."}), 400
        if parent_id == category_id:
            return jsonify({"error": "A category cannot be its own parent."}), 400
    else:
        parent_id = None

    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE FOOD_CATEGORIES
                    SET category_name = :category_name,
                        parent_category_id = :parent_category_id
                    WHERE category_id = :category_id
                    """,
                    {
                        "category_name": name,
                        "parent_category_id": parent_id,
                        "category_id": category_id,
                    },
                )
                if cur.rowcount == 0:
                    return jsonify({"error": "Category not found."}), 404
                conn.commit()
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    updated = query_one(
        "SELECT category_id, category_name, parent_category_id FROM FOOD_CATEGORIES WHERE category_id = :id",
        {"id": category_id},
    )
    return jsonify({"message": "Category updated.", "category": updated}), 200


@menu_bp.delete("/api/categories/<int:category_id>")
@roles_required("ADMIN")
def delete_category(category_id):
    """Delete an unused food category (ADMIN only)."""
    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "DELETE FROM FOOD_CATEGORIES WHERE category_id = :category_id",
                    {"category_id": category_id},
                )
                if cur.rowcount == 0:
                    return jsonify({"error": "Category not found."}), 404
                conn.commit()
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        if status == 409:
            msg = "Category is in use by food items or subcategories and cannot be deleted."
        return jsonify({"error": msg}), status

    return jsonify({"message": "Category deleted."}), 200


@menu_bp.get("/api/settings")
def get_settings():
    """Fetch application settings from APP_SETTINGS."""
    try:
        settings = query_all(
            "SELECT setting_id, setting_name, setting_value FROM APP_SETTINGS ORDER BY setting_id"
        )
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status
    return jsonify({"settings": settings}), 200


@menu_bp.put("/api/settings")
@roles_required("ADMIN")
def update_settings():
    """Update canteen settings in APP_SETTINGS (ADMIN only)."""
    data = request.get_json(silent=True) or {}
    if not data:
        return jsonify({"error": "No settings provided."}), 400

    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                for key, value in data.items():
                    clean_key = str(key).strip()
                    clean_val = str(value).strip()
                    if not clean_key or not clean_val:
                        continue
                    cur.execute(
                        """
                        MERGE INTO APP_SETTINGS s
                        USING (SELECT :setting_name AS setting_name FROM DUAL) src
                        ON (s.setting_name = src.setting_name)
                        WHEN MATCHED THEN
                            UPDATE SET s.setting_value = :setting_value,
                                       s.updated_at = SYSTIMESTAMP
                        WHEN NOT MATCHED THEN
                            INSERT (setting_name, setting_value)
                            VALUES (:setting_name, :setting_value)
                        """,
                        {"setting_name": clean_key, "setting_value": clean_val},
                    )
                conn.commit()
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    settings = query_all(
        "SELECT setting_id, setting_name, setting_value FROM APP_SETTINGS ORDER BY setting_id"
    )
    return jsonify({"message": "Canteen settings updated.", "settings": settings}), 200
