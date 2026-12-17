import sqlite3
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
SCHEMA_PATH = Path(__file__).with_name("bankdb.sql")
DB_PATH = BASE_DIR / "data" / "banking.db"

def connect():
  conn = sqlite3.connect(DB_PATH) 
  conn.execute("PRAGMA foreign_keys = ON")
  conn.row_factory = sqlite3.Row
  return conn

def init_db():
  DB_PATH.parent.mkdir(parents=True, exist_ok=True)
  conn = connect()
  schema = SCHEMA_PATH.read_text()
  conn.executescript(schema)
  conn.commit()
  conn.close()

def insert_transaction(conn,source,external_id,occurred_at,amount_cents,kind,description=None):
  created_at = datetime.now(timezone.utc).isoformat()
  cur = conn.execute("INSERT OR IGNORE INTO transactions (source, external_id, occurred_at, amount_cents, description, kind, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", (source, external_id, occurred_at, amount_cents, description, kind, created_at))
  return cur.rowcount == 1

def get_transactions(conn):
  filas = conn.execute("SELECT * FROM transactions ORDER BY occurred_at").fetchall()
  return [dict(fila) for fila in filas]