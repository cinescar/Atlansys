import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
SCHEMA_PATH = Path(__file__).with_name("bankdb.sql")
DB_PATH = BASE_DIR / "data" / "banking.db"

def connect():
  conn = sqlite3.connect(DB_PATH) 
  conn.execute("PRAGMA foreign_keys = ON")
  return conn

def init_db():
  DB_PATH.parent.mkdir(parents=True, exist_ok=True)
  conn = connect()
  schema = SCHEMA_PATH.read_text()
  conn.executescript(schema)
  conn.commit()
  conn.close()