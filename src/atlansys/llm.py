from dotenv import load_dotenv
import anthropic

load_dotenv()
client = anthropic.Anthropic()
MODEL = "claude-haiku-5-5"

def chat(system, messages, model=MODEL):
    response = client.messages.create(model=model, max_tokens=1024, system=system, messages=messages)
    for block in response.content:
        if block.type == "text":
            return block.text