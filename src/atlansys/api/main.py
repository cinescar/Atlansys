from fastapi import FastAPI
from atlansys.banking.db import get_transactions
from fastapi.middleware.cors import CORSMiddleware
from atlansys.api.usage import router as usage_router
from atlansys.api.transactions import router as transaction_router

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://192.168.0.27:5173"],
    allow_methods=["GET", "POST"],
    allow_headers = ["*"]
)

app.include_router(usage_router)
app.include_router(transaction_router)