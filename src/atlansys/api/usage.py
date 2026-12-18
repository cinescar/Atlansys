from fastapi import APIRouter
from atlansys.usage.report import get_cost_report

router = APIRouter()
@router.get("/usage")
def usage():
    return get_cost_report()
