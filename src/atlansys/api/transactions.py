from fastapi import APIRouter
from atlansys.banking.db import connect, get_transactions

router = APIRouter()
@router.get("/transactions")
def transactions():
    conn = connect()
    rows = get_transactions(conn)
    conn.close()
    return rows


