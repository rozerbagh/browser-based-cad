"""Same job as chat.service.ts. This is the most important file to compare."""

import logging
from collections.abc import AsyncIterator
from typing import Any

import anthropic
from mcp import Client

from app.chat.chat_types import (
    ChatEvent,
    ChatRequest,
    DoneEvent,
    ErrorEvent,
    Status,
    TextEvent,
    ToolCallEvent,
    ToolInfo,
    ToolResultEvent,
)
from app.chat.llm.llm_provider import LlmProvider, LlmRequest, LlmTurn
from app.chat.mcp_client_service import McpClientService

log = logging.getLogger("app.chat")

MAX_TURNS = 8

SYSTEM_PROMPT = """You are a support assistant for an online electronics shop.
Use the tools for anything about orders; never guess order details.
Before you open a support ticket, make sure you know the order ID and the problem.
Keep answers short."""


class ChatError(Exception):
    """An error whose message is safe to show to the user."""


class ChatService:
    def __init__(self, llm: LlmProvider, mcp: McpClientService) -> None:
        self._llm = llm
        self._mcp = mcp

    async def status(self) -> Status:
        async with self._mcp.connect() as client:
            result = await client.list_tools()
        return Status(
            model=self._llm.label,
            demo=self._llm.is_demo,
            tools=[ToolInfo(name=tool.name, description=tool.description) for tool in result.tools],
        )

    async def chat(self, request: ChatRequest) -> AsyncIterator[ChatEvent]:
        try:
            async with self._mcp.connect() as client:
                # Catch errors inside this block. If one leaves it, the MCP client
                # wraps it in an ExceptionGroup and explain() can't recognise it.
                try:
                    # Python has no "yield*" for async generators, so pass each item on
                    async for event in self._run_loop(client, request):
                        yield event
                    yield DoneEvent()
                except Exception as error:
                    yield failed(error)
        except Exception as error:  # could not connect to the MCP server
            yield failed(error)

    async def _run_loop(self, client: Client, request: ChatRequest) -> AsyncIterator[ChatEvent]:
        """Ask the model, run the tools it picks, send back the results, repeat."""
        listed = await client.list_tools()
        tools = [
            {
                "name": tool.name,
                "description": tool.description or "",
                "input_schema": tool.input_schema,
            }
            for tool in listed.tools
        ]
        messages: list[dict[str, Any]] = [message.model_dump() for message in request.messages]

        for _ in range(MAX_TURNS):  # _ means "I don't need this variable"
            turn: LlmTurn | None = None
            llm_request = LlmRequest(system=SYSTEM_PROMPT, messages=messages, tools=tools)
            async for item in self._llm.stream(llm_request):
                if isinstance(item, LlmTurn):
                    turn = item
                else:
                    yield TextEvent(text=item)

            if turn is None:
                raise RuntimeError("The LLM provider did not yield an LlmTurn")
            if turn.stop_reason == "max_tokens":
                raise ChatError("The answer was too long and got cut off.")
            if turn.stop_reason == "refusal":
                raise ChatError("The model declined to answer this.")
            if turn.stop_reason != "tool_use":
                return

            messages.append({"role": "assistant", "content": turn.content})
            results: list[dict[str, Any]] = []

            for block in turn.content:
                if block["type"] != "tool_use":
                    continue
                yield ToolCallEvent(id=block["id"], name=block["name"], input=block["input"])

                # A function can return two values. TypeScript: const { output, isError } = ...
                output, is_error = await self._call_tool(client, block["name"], block["input"])
                yield ToolResultEvent(id=block["id"], output=output, is_error=is_error)
                results.append(
                    {
                        "type": "tool_result",
                        "tool_use_id": block["id"],
                        "content": output,
                        "is_error": is_error,
                    }
                )
            messages.append({"role": "user", "content": results})

        raise ChatError(f"Stopped after {MAX_TURNS} rounds of tool calls.")

    async def _call_tool(
        self, client: Client, name: str, arguments: dict[str, Any]
    ) -> tuple[str, bool]:
        try:
            result = await client.call_tool(name, arguments)
        except Exception as error:
            # Give the error to the model so it can correct its input or explain
            return str(error), True
        parts = [
            item.text if item.type == "text" else f"[{item.type} content]"
            for item in result.content
        ]
        return "\n".join(parts), bool(result.is_error)


def failed(error: Exception) -> ErrorEvent:
    log.error("Chat failed", exc_info=error)
    return ErrorEvent(message=explain(error))


def explain(error: Exception) -> str:
    if isinstance(error, ChatError):
        return str(error)
    if isinstance(error, anthropic.AuthenticationError):
        return "The Claude API rejected the key. Check ANTHROPIC_API_KEY in .env and restart."
    if isinstance(error, anthropic.RateLimitError):
        return "The Claude API rate limit was reached. Wait a moment and try again."
    if isinstance(error, anthropic.APIError):
        return f"Claude API error: {error.message}"
    return "Something went wrong. The backend terminal has the details."
