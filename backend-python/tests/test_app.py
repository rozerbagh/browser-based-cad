"""Same tests as backend/test/app.test.mjs. Run with: python -m pytest"""

import asyncio
import json
import threading
import time
from collections.abc import Iterator

import httpx2
import pytest
import uvicorn

from app.app_config import AppConfig
from app.app_module import create_app
from app.chat.chat_service import ChatService
from app.chat.chat_types import ChatMessage, ChatRequest, ErrorEvent
from app.chat.llm.llm_provider import LlmProvider, LlmTurn
from app.chat.mcp_client_service import McpClientService

BASE = "http://127.0.0.1:3998"
# Values passed here win over .env, so the tests never call the real Claude API
CONFIG = AppConfig(
    port=3998, host="127.0.0.1", mcp_url=None, mcp_token="test", anthropic_api_key=None
)


# A fixture prepares something for the tests. autouse runs it for all of them.
@pytest.fixture(scope="module", autouse=True)
def server() -> Iterator[None]:
    web = uvicorn.Server(uvicorn.Config(create_app(CONFIG), port=3998, log_level="warning"))
    thread = threading.Thread(target=web.run)
    thread.start()
    while not web.started and thread.is_alive():
        time.sleep(0.05)
    yield
    web.should_exit = True
    thread.join()


def chat(content: str) -> list[dict]:
    body = {"messages": [{"role": "user", "content": content}]}
    response = httpx2.post(f"{BASE}/api/chat", json=body)
    lines = response.text.strip().split("\n\n")
    return [json.loads(line.removeprefix("data: ")) for line in lines]


def first(events: list[dict], event_type: str) -> dict:
    return next(event for event in events if event["type"] == event_type)


def test_mcp_rejects_a_missing_token():
    assert httpx2.post(f"{BASE}/mcp").status_code == 401


def test_status_lists_the_mcp_tools():
    status = httpx2.get(f"{BASE}/api/status").json()
    assert status["demo"] is True
    assert [tool["name"] for tool in status["tools"]] == [
        "list_orders",
        "get_order",
        "create_support_ticket",
    ]


def test_a_chat_message_calls_a_tool_through_mcp():
    events = chat("Where is order A100?")
    assert first(events, "tool_call")["name"] == "get_order"
    assert "shipped" in first(events, "tool_result")["output"]
    assert events[-1]["type"] == "done"


def test_an_unknown_order_comes_back_as_a_tool_error():
    result = first(chat("Where is order Z999?"), "tool_result")
    assert result["isError"] is True
    assert "No order with ID Z999" in result["output"]


def test_creating_a_ticket_saves_it():
    chat("Order A102 arrived damaged")
    tickets = httpx2.get(f"{BASE}/api/data").json()["tickets"]
    assert tickets[0]["orderId"] == "A102"


def test_bad_input_gets_a_422():
    assert httpx2.post(f"{BASE}/api/chat", json={"messages": []}).status_code == 422


class RefusingLlm(LlmProvider):
    label = "test"
    is_demo = False

    async def stream(self, request):
        yield LlmTurn(content=[], stop_reason="refusal")


def test_a_failed_answer_shows_a_clear_message():
    async def collect():
        service = ChatService(RefusingLlm(), McpClientService(CONFIG))
        request = ChatRequest(messages=[ChatMessage(role="user", content="hi")])
        return [event async for event in service.chat(request)]

    events = asyncio.run(collect())
    assert events == [ErrorEvent(message="The model declined to answer this.")]
