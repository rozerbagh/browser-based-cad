"""Same job as claude.provider.ts."""

from collections.abc import AsyncIterator

from anthropic import AsyncAnthropic

from app.chat.llm.llm_provider import LlmProvider, LlmRequest, LlmTurn


class ClaudeProvider(LlmProvider):
    is_demo = False

    def __init__(self, api_key: str, model: str) -> None:
        self.label = model
        self._client = AsyncAnthropic(api_key=api_key)

    async def stream(self, request: LlmRequest) -> AsyncIterator[str | LlmTurn]:
        async with self._client.messages.stream(
            model=self.label,
            max_tokens=8000,
            system=request.system,
            messages=request.messages,
            tools=request.tools,
        ) as stream:
            async for text in stream.text_stream:
                yield text
            message = await stream.get_final_message()

        yield LlmTurn(
            content=[block.model_dump(mode="json", exclude_none=True) for block in message.content],
            stop_reason=message.stop_reason,
        )
