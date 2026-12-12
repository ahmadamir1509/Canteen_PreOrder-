"""Oracle Database helper utilities using python-oracledb Thin mode."""

from contextlib import contextmanager
from datetime import date, datetime
from decimal import Decimal
import oracledb

from backend.config import Config


def _serialize_value(val):
    """Convert Oracle Python types into JSON-safe primitives."""
    if isinstance(val, oracledb.LOB):
        return val.read()
    if isinstance(val, Decimal):
        return float(val)
    if isinstance(val, (datetime, date)):
        return val.isoformat()
    return val


def _rows_to_dicts(cursor, rows):
    """Map cursor rows to lowercase column dictionaries matching the frontend API."""
    columns = [col[0].lower() for col in cursor.description]
    return [
        {col: _serialize_value(val) for col, val in zip(columns, row)}
        for row in rows
    ]


@contextmanager
def get_oracle_connection():
    """Yield an Oracle connection configured from environment variables."""
    if not Config.ORACLE_PASSWORD:
        raise RuntimeError(
            "ORACLE_PASSWORD is not set. Copy .env.example to .env and configure your Oracle credentials."
        )
    conn = oracledb.connect(
        user=Config.ORACLE_USER,
        password=Config.ORACLE_PASSWORD,
        dsn=Config.ORACLE_DSN,
    )
    try:
        yield conn
    finally:
        conn.close()


def query_all(sql, params=None):
    """Execute a SELECT query with bind parameters and return a list of dicts."""
    with get_oracle_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params or {})
            rows = cur.fetchall()
            return _rows_to_dicts(cur, rows)


def query_one(sql, params=None):
    """Execute a SELECT query with bind parameters and return one dict or None."""
    with get_oracle_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params or {})
            row = cur.fetchone()
            if row is None:
                return None
            return _rows_to_dicts(cur, [row])[0]


def format_oracle_error(exc):
    """Extract a readable message and HTTP status code from an Oracle DatabaseError."""
    raw = str(exc)
    if "ORA-00001" in raw:
        return "Duplicate record violates a unique constraint.", 409
    if "ORA-02292" in raw:
        return "Record is referenced by existing data and cannot be deleted.", 409
    if "ORA-02291" in raw:
        return "Referenced parent record does not exist.", 400
    if "ORA-02290" in raw:
        return "Input violates a database CHECK constraint.", 400

    # Extract custom ORA-200xx message raised via RAISE_APPLICATION_ERROR
    first_line = raw.splitlines()[0] if raw else "Database error occurred."
    if "ORA-20010:" in first_line or "ORA-20016:" in first_line:
        msg = first_line.split(":", 1)[1].strip() if ":" in first_line else first_line
        return msg, 409
    if "ORA-20" in first_line:
        msg = first_line.split(":", 1)[1].strip() if ":" in first_line else first_line
        return msg, 400
    return first_line, 500
