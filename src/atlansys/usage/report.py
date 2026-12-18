from atlansys.usage.db import connect, get_usage_by_agent
from atlansys.usage.cost import cost_cents

def get_cost_report():
    conn = connect()
    rows = get_usage_by_agent(conn)
    conn.close()
    for row in rows:
        row["cost_cents"] = cost_cents(row["model"], row["input_tokens"], row["output_tokens"])
    return rows
