"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Config:
    """Central configuration for Flask, Oracle Database, and MongoDB."""

    SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-in-env")
    TOKEN_EXPIRY_HOURS = int(os.getenv("TOKEN_EXPIRY_HOURS", "24"))

    ORACLE_USER = os.getenv("ORACLE_USER", "canteen")
    ORACLE_PASSWORD = os.getenv("ORACLE_PASSWORD", "")
    ORACLE_DSN = os.getenv("ORACLE_DSN", "localhost:1521/freepdb1")

    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
    MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "canteen_db")

    FRONTEND_DIR = BASE_DIR / "frontend"
