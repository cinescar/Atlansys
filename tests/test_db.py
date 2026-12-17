import sqlite3
from atlansys.banking.db import insert_transaction, SCHEMA_PATH

def test_same_transaction_twice():
  conn = sqlite3.connect(":memory:")
  conn.executescript(SCHEMA_PATH.read_text())
  first = insert_transaction(conn, "bank", "1", "2026-12-01T10:00:00+00:00", -250, "expense")
  second = insert_transaction(conn, "bank", "1", "2026-12-01T10:00:00+00:00", -250, "expense")
  assert first == True
  assert second == False
  assert conn.execute("SELECT COUNT(*) FROM transactions").fetchone()[0] == 1