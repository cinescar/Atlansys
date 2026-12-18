import sqlite3
from datetime import timezone, datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
SCHEMA_PATH = Path(__file__).with_name("usage.sql")
DB_PATH = BASE_DIR / "data" / "usage.db"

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

def record_usage(conn, agent, model, input_tokens, output_tokens):
  created_at = datetime.now(timezone.utc).isoformat()
  conn.execute("INSERT INTO llm_usage (agent, model, input_tokens, output_tokens, created_at) VALUES (?, ?, ?, ?, ?)", (agent, model, input_tokens, output_tokens, created_at))

def get_usage_by_agent(conn):
  filas = conn.execute("SELECT agent, model, SUM(input_tokens) AS input_tokens, SUM(output_tokens) AS output_tokens FROM llm_usage GROUP BY agent, model").fetchall()
  return [dict(fila) for fila in filas]