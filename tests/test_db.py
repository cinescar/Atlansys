import sqlite3
from atlansys.banking.db import insert_transaction, SCHEMA_PATH, get_transactions

def test_same_transaction_twice():
  conn = sqlite3.connect(":memory:")
  conn.executescript(SCHEMA_PATH.read_text())
  first = insert_transaction(conn, "bank", "1", "2026-12-01T10:00:00+00:00", -250, "expense")
  second = insert_transaction(conn, "bank", "1", "2026-12-01T10:00:00+00:00", -250, "expense")
  assert first == True
  assert second == False
  assert conn.execute("SELECT COUNT(*) FROM transactions").fetchone()[0] == 1

def test_get_transactions_ordered_by_date():
  conn = sqlite3.connect(":memory:")
  conn.row_factory = sqlite3.Row
  conn.executescript(SCHEMA_PATH.read_text())
  insert_transaction(conn,"bank","1","2026-12-01T10:00:00+00:00",-250,"expense")
  insert_transaction(conn,"bank","2","2026-12-01T09:00:00+00:00",-250,"expense")
  result = get_transactions(conn)
  assert len(result) == 2
  assert result[0]["external_id"] == "2"
  assert result[1]["external_id"] == "1"

def test_schema_can_be_loaded_twice():
  conn = sqlite3.connect(":memory:")
  conn.executescript(SCHEMA_PATH.read_text())
  conn.executescript(SCHEMA_PATH.read_text())
  count = conn.execute("SELECT COUNT(*) FROM categories").fetchone()[0]
  assert count == 1