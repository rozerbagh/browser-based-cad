"""Same job as demo.provider.ts."""

import asyncio
import json
import re
from collections.abc import AsyncIterator
from typing import Any
from uuid import uuid4

from app.chat.llm.llm_provider import LlmProvider, LlmRequest, LlmTurn

HELP = (
    "I'm running on demo rules. Try asking about all orders, order A100, "
    "or a damaged item in order A102."
)


class DemoProvider(LlmProvider):
    """Not an LLM. Simple keyword rules that pick a tool, so the app runs without
    an API key. The MCP calls it triggers are real.
    """

    label = "demo rules"
    is_demo = True

    async def stream(self, request: LlmRequest) -> AsyncIterator[str | LlmTurn]:
        last = request.messages[-1]["content"]

        # The user's message is a string. Tool results are a list of blocks.
        if isinstance(last, str):
            call = choose_tool(last)
            if call:
                # **call copies every key of the dict. TypeScript: { ...call }
                block = {"type": "tool_use", "id": f"demo_{uuid4()}", **call}
                yield LlmTurn(content=[block], stop_reason="tool_use")
                return
            reply = HELP
        else:
            reply = describe(last)

        for word in re.split(r"(?<=\s)", reply):
            await asyncio.sleep(0.015)
            yield word
        yield LlmTurn(content=[{"type": "text", "text": reply}], stop_reason="end_turn")


def choose_tool(text: str) -> dict[str, Any] | None:
    # := assigns and tests in one step. "match" is None when nothing is found.
    if match := re.search(r"\b[a-z]\d{3}\b", text, re.IGNORECASE):
        order_id = match.group().upper()
        if re.search(r"ticket|damaged|broken|problem|missing|wrong", text, re.IGNORECASE):
            # text[:500] is the first 500 characters. TypeScript: text.slice(0, 500)
            return {
                "name": "create_support_ticket",
                "input": {"order_id": order_id, "issue": text[:500]},
            }
        return {"name": "get_order", "input": {"order_id": order_id}}

    if "order" in text.lower():
        match = re.search(r"packing|shipped|delivered|cancelled", text, re.IGNORECASE)
        return {"name": "list_orders", "input": {"status": match.group().lower()} if match else {}}

    return None


def describe(content: list[dict[str, Any]]) -> str:
    result = next(block for block in content if block["type"] == "tool_result")
    if result["is_error"]:
        return f"The tool reported a problem: {result['content']}"

    data = json.loads(result["content"])
    if isinstance(data, list):
        if not data:  # an empty list counts as false in Python, unlike in JavaScript
            return "No orders match."
        lines = [f"- **{order['id']}** {order['item']}: {order['status']}" for order in data]
        return f"I found {len(data)}:\n\n" + "\n".join(lines)
    if "issue" in data:
        return f"I opened ticket **{data['id']}** for order {data['orderId']}."
    return f"Order **{data['id']}** ({data['item']}) is {data['status']}. Delivery date: {data['eta']}."
