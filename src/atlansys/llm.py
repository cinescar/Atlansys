from dotenv import load_dotenv
import anthropic
from atlansys.usage.db import init_db, connect, record_usage

load_dotenv()
client = anthropic.Anthropic()
MODEL = "claude-haiku-5-5"

def chat(system, messages, agent, model=MODEL):
    response = client.messages.create(model=model, max_tokens=1024, system=system, messages=messages)
    init_db()
    conn = connect()
    record_usage(conn, agent, model, response.usage.input_tokens, response.usage.output_tokens)
    conn.commit()
    conn.close()
    for block in response.content:
        if block.type == "text":
            return block.text