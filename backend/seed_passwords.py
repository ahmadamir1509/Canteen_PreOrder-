"""Populate real Werkzeug password hashes for seeded Oracle APP_USERS rows."""

from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.auth import hash_password
from backend.oracle_db import get_oracle_connection

SEED_PASSWORDS = {
    "admin@university.edu": "admin123",
    "ayesha@student.edu": "student123",
    "bilal@student.edu": "student123",
}


def main():
    with get_oracle_connection() as conn:
        with conn.cursor() as cur:
            for email, plain_pw in SEED_PASSWORDS.items():
                cur.execute(
                    """
                    UPDATE APP_USERS
                    SET password_hash = :pw_hash
                    WHERE LOWER(email) = LOWER(:email)
                    """,
                    {"pw_hash": hash_password(plain_pw), "email": email},
                )
                print(f"Updated password hash for {email}: {cur.rowcount} row(s)")
        conn.commit()
    print("Done. Seeded users can now log in via /api/login.")


if __name__ == "__main__":
    main()
