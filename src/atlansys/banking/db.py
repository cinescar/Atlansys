import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
SCHEMA_PATH = Path(__file__).with_name("bankdb.sql")
DB_PATH = BASE_DIR / "data" / "banking.db"