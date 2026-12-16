"""Same job as chat.controller.ts."""

from collections.abc import AsyncIterator

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.chat.chat_service import ChatService
from app.chat.chat_types import ChatRequest, Status


def create_chat_router(chat: ChatService) -> APIRouter:
    router = APIRouter(prefix="/api")

    @router.get("/status")
    async def status() -> Status:
        return await chat.status()

    # FastAPI sees the ChatRequest type, so it reads and validates the JSON body
    # for you. Invalid input gets a 422 answer, where the NestJS version sends 400.
    @router.post("/chat")
    async def send(request: ChatRequest) -> StreamingResponse:
        async def events() -> AsyncIterator[str]:
            async for event in chat.chat(request):
                yield f"data: {event.model_dump_json()}\n\n"

        # If the user presses Stop, Starlette cancels events(), so there is no
        # AbortController here
        return StreamingResponse(
            events(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
        )

    return router
