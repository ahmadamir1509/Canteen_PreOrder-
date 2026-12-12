"""Order placement, tracking, and status management routes."""

from datetime import datetime
import json
from flask import Blueprint, g, jsonify, request
import oracledb

from backend.auth import roles_required, token_required
from backend.oracle_db import (
    format_oracle_error,
    get_oracle_connection,
    query_all,
    query_one,
)

order_bp = Blueprint("orders", __name__)

VALID_STATUSES = ("PENDING", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED")


def _parse_pickup_time(raw_value):
    """Parse an ISO-8601 pickup_time string into a naive Python datetime for Oracle TIMESTAMP."""
    if not raw_value:
        return None
    text = str(raw_value).strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    dt = datetime.fromisoformat(text)
    if dt.tzinfo is not None:
        dt = dt.astimezone().replace(tzinfo=None)
    return dt


@order_bp.post("/api/orders")
@roles_required("STUDENT")
def place_order():
    """Place a new pre-order via Oracle SP_PLACE_ORDER with idempotent retry handling."""
    data = request.get_json(silent=True) or {}
    client_request_id = (data.get("client_request_id") or "").strip()
    request_hash = (data.get("request_hash") or "").strip()
    items = data.get("items")

    if not client_request_id or not request_hash:
        return jsonify({"error": "client_request_id and request_hash are required."}), 400
    if not isinstance(items, list) or len(items) == 0:
        return jsonify({"error": "Order must contain at least one food item."}), 400

    try:
        pickup_dt = _parse_pickup_time(data.get("pickup_time"))
    except ValueError:
        return jsonify({"error": "Invalid pickup_time format."}), 400

    items_json = json.dumps(items)
    user_id = int(g.current_user["user_id"])

    try:
        existing_before = query_one(
            "SELECT order_id FROM ORDERS WHERE client_request_id = :rid",
            {"rid": client_request_id},
        )
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                order_id_var = cur.var(oracledb.NUMBER)
                cur.callproc(
                    "SP_PLACE_ORDER",
                    [
                        user_id,
                        client_request_id,
                        request_hash,
                        items_json,
                        pickup_dt,
                        order_id_var,
                    ],
                )
                conn.commit()
                raw_id = order_id_var.getvalue()
                order_id = int(raw_id[0] if isinstance(raw_id, list) else raw_id)
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    order = query_one(
        """
        SELECT
            o.order_id, o.user_id, u.full_name, o.client_request_id,
            o.request_hash, o.total_amount, o.order_status,
            o.pickup_time, o.created_at
        FROM ORDERS o
        JOIN APP_USERS u ON o.user_id = u.user_id
        WHERE o.order_id = :order_id
        """,
        {"order_id": order_id},
    )

    is_retry = existing_before is not None
    return (
        jsonify(
            {
                "message": (
                    "Duplicate request detected with matching details. Returning existing order."
                    if is_retry
                    else "Order placed successfully."
                ),
                "duplicate_retry": is_retry,
                "order": order,
            }
        ),
        200 if is_retry else 201,
    )


@order_bp.get("/api/orders")
@token_required
def get_orders():
    """Return all orders for ADMIN, or only the authenticated student's own orders."""
    current = g.current_user
    try:
        if current["role"] == "ADMIN":
            orders = query_all(
                """
                SELECT
                    o.order_id, o.user_id, u.full_name, o.client_request_id,
                    o.request_hash, o.total_amount, o.order_status,
                    o.pickup_time, o.created_at
                FROM ORDERS o
                JOIN APP_USERS u ON o.user_id = u.user_id
                ORDER BY o.created_at DESC, o.order_id DESC
                """
            )
            details = query_all(
                """
                SELECT
                    d.order_detail_id, d.order_id, d.item_id, f.item_name,
                    d.quantity, d.unit_price, d.line_total
                FROM ORDER_DETAILS d
                JOIN FOOD_ITEMS f ON d.item_id = f.item_id
                ORDER BY d.order_detail_id
                """
            )
        else:
            uid = int(current["user_id"])
            orders = query_all(
                """
                SELECT
                    o.order_id, o.user_id, u.full_name, o.client_request_id,
                    o.request_hash, o.total_amount, o.order_status,
                    o.pickup_time, o.created_at
                FROM ORDERS o
                JOIN APP_USERS u ON o.user_id = u.user_id
                WHERE o.user_id = :user_id
                ORDER BY o.created_at DESC, o.order_id DESC
                """,
                {"user_id": uid},
            )
            details = query_all(
                """
                SELECT
                    d.order_detail_id, d.order_id, d.item_id, f.item_name,
                    d.quantity, d.unit_price, d.line_total
                FROM ORDER_DETAILS d
                JOIN ORDERS o ON d.order_id = o.order_id
                JOIN FOOD_ITEMS f ON d.item_id = f.item_id
                WHERE o.user_id = :user_id
                ORDER BY d.order_detail_id
                """,
                {"user_id": uid},
            )
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    details_by_order = {}
    for d in details:
        details_by_order.setdefault(int(d["order_id"]), []).append(d)

    for o in orders:
        o["items"] = details_by_order.get(int(o["order_id"]), [])

    return jsonify({"orders": orders}), 200


@order_bp.get("/api/orders/<int:order_id>")
@token_required
def get_order_details(order_id):
    """Return full order header, line items, and status history."""
    current = g.current_user
    try:
        order = query_one(
            """
            SELECT
                o.order_id, o.user_id, u.full_name, o.client_request_id,
                o.request_hash, o.total_amount, o.order_status,
                o.pickup_time, o.created_at
            FROM ORDERS o
            JOIN APP_USERS u ON o.user_id = u.user_id
            WHERE o.order_id = :order_id
            """,
            {"order_id": order_id},
        )
        if not order:
            return jsonify({"error": "Order not found."}), 404

        if current["role"] != "ADMIN" and int(order["user_id"]) != int(current["user_id"]):
            return jsonify({"error": "Access denied."}), 403

        order_details = query_all(
            """
            SELECT
                d.order_detail_id, d.order_id, d.item_id, f.item_name,
                d.quantity, d.unit_price, d.line_total
            FROM ORDER_DETAILS d
            JOIN FOOD_ITEMS f ON d.item_id = f.item_id
            WHERE d.order_id = :order_id
            ORDER BY d.order_detail_id
            """,
            {"order_id": order_id},
        )
        status_history = query_all(
            """
            SELECT
                h.history_id, h.order_id, h.changed_by,
                u.full_name AS changed_by_name,
                h.old_status, h.new_status, h.changed_at
            FROM ORDER_STATUS_HISTORY h
            JOIN APP_USERS u ON h.changed_by = u.user_id
            WHERE h.order_id = :order_id
            ORDER BY h.changed_at, h.history_id
            """,
            {"order_id": order_id},
        )
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    return (
        jsonify(
            {
                "order": order,
                "order_details": order_details,
                "status_history": status_history,
            }
        ),
        200,
    )


@order_bp.put("/api/orders/<int:order_id>/status")
@roles_required("ADMIN")
def update_order_status(order_id):
    """Update order status via Oracle SP_UPDATE_ORDER_STATUS (ADMIN only)."""
    data = request.get_json(silent=True) or {}
    new_status = (data.get("order_status") or "").strip().upper()
    if new_status not in VALID_STATUSES:
        return jsonify({"error": "Invalid order status."}), 400

    admin_id = int(g.current_user["user_id"])
    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                cur.callproc(
                    "SP_UPDATE_ORDER_STATUS",
                    [order_id, new_status, admin_id],
                )
                conn.commit()
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    order = query_one(
        """
        SELECT
            o.order_id, o.user_id, u.full_name, o.client_request_id,
            o.request_hash, o.total_amount, o.order_status,
            o.pickup_time, o.created_at
        FROM ORDERS o
        JOIN APP_USERS u ON o.user_id = u.user_id
        WHERE o.order_id = :order_id
        """,
        {"order_id": order_id},
    )
    return (
        jsonify(
            {
                "message": f"Order #{order_id} updated to {new_status}.",
                "order": order,
            }
        ),
        200,
    )
