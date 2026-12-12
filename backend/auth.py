"""Authentication, password hashing, and role-based access control helpers."""

from datetime import datetime, timedelta, timezone
from functools import wraps
from flask import g, jsonify, request
import jwt
from werkzeug.security import check_password_hash, generate_password_hash

from backend.config import Config


def hash_password(plain_password):
    """Hash a plaintext password using Werkzeug's PBKDF2/scrypt hashing."""
    return generate_password_hash(plain_password)


def verify_password(stored_hash, plain_password):
    """Verify a password against a stored Werkzeug hash."""
    if not stored_hash or stored_hash.startswith("REPLACE_WITH_"):
        return False
    return check_password_hash(stored_hash, plain_password)


def create_access_token(user):
    """Create a signed JWT token containing user identity and role."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user["user_id"]),
        "user_id": int(user["user_id"]),
        "full_name": user["full_name"],
        "email": user["email"],
        "role": user["role"],
        "iat": now,
        "exp": now + timedelta(hours=Config.TOKEN_EXPIRY_HOURS),
    }
    return jwt.encode(payload, Config.SECRET_KEY, algorithm="HS256")


def decode_access_token(token):
    """Decode and validate a JWT Bearer token."""
    return jwt.decode(token, Config.SECRET_KEY, algorithms=["HS256"])


def _extract_bearer_token():
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    return None


def roles_required(*allowed_roles):
    """Require a valid JWT and, if specified, an authorized user role."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            token = _extract_bearer_token()
            if not token:
                return jsonify({"error": "Authentication required. Please log in."}), 401
            try:
                claims = decode_access_token(token)
            except jwt.ExpiredSignatureError:
                return jsonify({"error": "Session expired. Please log in again."}), 401
            except jwt.InvalidTokenError:
                return jsonify({"error": "Invalid authentication token."}), 401

            if allowed_roles and claims.get("role") not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": "Access denied. Insufficient permissions for this operation."
                        }
                    ),
                    403,
                )
            g.current_user = claims
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def token_required(fn):
    """Require any authenticated user (STUDENT or ADMIN)."""
    return roles_required("STUDENT", "ADMIN")(fn)
