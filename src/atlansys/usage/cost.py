PRICES = {"claude-haiku-5-5": (10, 50)}

def cost_cents(model, input_tokens, output_tokens):
    input_price, output_price = PRICES[model]
    total = input_tokens * input_price + output_tokens * output_price
    return round(total / 1_000_000)