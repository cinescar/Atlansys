from fastapi import FastAPI
from atlansys.usage.report import get_cost_report
from atlansys.banking.db import get_transactions

app = FastAPI()
@app.get("/usage")
def usage():
    return get_cost_report()