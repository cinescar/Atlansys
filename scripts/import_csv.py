"""Importa movimientos desde un CSV a la base de datos.

Uso: uv run python scripts/import_csv.py data/revolut_diciembre.csv
Columnas: date (AAAA-MM-DD), time (HH:MM), description, amount_cents.
Se puede ejecutar varias veces: los repetidos se saltan.
"""
import csv
import sqlite3
import sys
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from atlansys.banking.db import connect, init_db, insert_transaction

MADRID = ZoneInfo("Europe/Madrid")


def to_utc_iso(date_text, time_text):
    local = datetime.strptime(f"{date_text} {time_text}", "%Y-%m-%d %H:%M")
    return local.replace(tzinfo=MADRID).astimezone(timezone.utc).isoformat()


def make_external_id(row):
    description = "".join(c for c in row["description"].lower() if c.isalnum())
    time_text = row["time"].replace(":", "")
    return f"csv-{row['date']}-{time_text}-{row['amount_cents']}-{description}"


def main(path):
    init_db()
    conn = connect()
    inserted = 0
    skipped = 0
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            amount_cents = int(row["amount_cents"])
            kind = "expense" if amount_cents < 0 else "income"
            try:
                insert_transaction(conn, "manual", make_external_id(row),
                                   to_utc_iso(row["date"], row["time"]),
                                   amount_cents, kind, row["description"])
                inserted += 1
            except sqlite3.IntegrityError:
                skipped += 1
    conn.commit()
    conn.close()
    print(f"Insertados: {inserted} · ya existentes: {skipped}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Uso: uv run python scripts/import_csv.py <fichero.csv>")
    main(sys.argv[1])
