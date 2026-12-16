"""Same job as chat.types.ts. Pydantic does what Zod does in the NestJS version."""

from typing import Annotated, Any, Literal, Self

from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.camel_model import CamelModel

# Zod: z.string().trim().min(1).max(8000)
MessageText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8000)
]


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: MessageText


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=40)

    # Zod: .refine(...)
    @model_validator(mode="after")
    def check_order(self) -> Self:
        # messages[-1] is the last item. TypeScript: messages.at(-1)
        if self.messages[0].role != "user" or self.messages[-1].role != "user":
            raise ValueError("The first and last messages must be from the user")
        return self


class TextEvent(CamelModel):
    type: Literal["text"] = "text"
    text: str


class ToolCallEvent(CamelModel):
    type: Literal["tool_call"] = "tool_call"
    id: str
    name: str
    input: dict[str, Any]


class ToolResultEvent(CamelModel):
    type: Literal["tool_result"] = "tool_result"
    id: str
    output: str
    is_error: bool


class ErrorEvent(CamelModel):
    type: Literal["error"] = "error"
    message: str


class DoneEvent(CamelModel):
    type: Literal["done"] = "done"


# Sent to the browser one by one. Keep in sync with frontend/src/api.ts.
ChatEvent = TextEvent | ToolCallEvent | ToolResultEvent | ErrorEvent | DoneEvent


class ToolInfo(CamelModel):
    name: str
    description: str | None


class Status(CamelModel):
    model: str
    demo: bool
    tools: list[ToolInfo]
