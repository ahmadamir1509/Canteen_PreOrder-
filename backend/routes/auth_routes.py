"""Authentication routes: /api/register, /api/login, /api/logout."""

import re
from flask import Blueprint, jsonify, request
import oracledb

from backend.auth import create_access_token, hash_password, verify_password
from backend.oracle_db import format_oracle_error, get_oracle_connection, query_one

auth_bp = Blueprint("auth", __name__)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.post("/api/register")
def register():
    """Register a new STUDENT account in Oracle APP_USERS."""
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if len(full_name) < 2:
        return jsonify({"error": "Full name is required (at least 2 characters)."}), 400
    if not EMAIL_RE.match(email):
        return jsonify({"error": "Please provide a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400

    pw_hash = hash_password(password)

    try:
        with get_oracle_connection() as conn:
            with conn.cursor() as cur:
                user_id_var = cur.var(oracledb.NUMBER)
                cur.execute(
                    """
                    INSERT INTO APP_USERS (full_name, email, password_hash, role)
                    VALUES (:full_name, :email, :password_hash, 'STUDENT')
                    RETURNING user_id INTO :user_id
                    """,
                    {
                        "full_name": full_name,
                        "email": email,
                        "password_hash": pw_hash,
                        "user_id": user_id_var,
                    },
                )
                conn.commit()
                raw_id = user_id_var.getvalue()
                new_user_id = int(raw_id[0] if isinstance(raw_id, list) else raw_id)
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        if status == 409:
            msg = "An account with this email already exists."
        return jsonify({"error": msg}), status

    return (
        jsonify(
            {
                "message": "Student account registered successfully.",
                "user": {
                    "user_id": new_user_id,
                    "full_name": full_name,
                    "email": email,
                    "role": "STUDENT",
                },
            }
        ),
        201,
    )


@auth_bp.post("/api/login")
def login():
    """Authenticate an ADMIN or STUDENT against Oracle APP_USERS."""
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    try:
        user = query_one(
            """
            SELECT user_id, full_name, email, password_hash, role
            FROM APP_USERS
            WHERE LOWER(email) = LOWER(:email)
            """,
            {"email": email},
        )
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    if not user or not verify_password(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    user_info = {
        "user_id": int(user["user_id"]),
        "full_name": user["full_name"],
        "email": user["email"],
        "role": user["role"],
    }
    token = create_access_token(user_info)
    return jsonify({"token": token, "user": user_info}), 200


@auth_bp.post("/api/logout")
def logout():
    """Stateless JWT logout endpoint."""
    return jsonify({"message": "Logged out successfully."}), 200
