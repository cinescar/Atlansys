from fastapi import APIRouter
from atlansys.banking.db import connect, get_transactions, insert_transaction
from pydantic import BaseModel, Field
from typing import Literal
import uuid
from datetime import datetime, timezone

router = APIRouter()
class NewTransaction(BaseModel):
    description: str
    amount_cents: int = Field(gt=0)
    kind: Literal["expense","income"]
    occurred_at: str | None = None

@router.get("/transactions")
def transactions():
    conn = connect()
    rows = get_transactions(conn)
    conn.close()
    return rows

@router.post("/transactions", status_code=201)
def create_transaction(tx: NewTransaction):
    external_id = str(uuid.uuid4())
    occurred_at = tx.occurred_at or datetime.now(timezone.utc).isoformat()
    amount = -tx.amount_cents if tx.kind == "expense" else tx.amount_cents
    conn = connect()
    insert_transaction(conn, "manual", external_id, occurred_at, amount, tx.kind, tx.description)
    conn.commit()
    conn.close()
    return {"external_id": external_id}