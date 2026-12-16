"""Same job as llm-provider.ts."""

from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Any


@dataclass
class LlmRequest:
    """@dataclass writes the constructor for you from these fields."""

    system: str
    messages: list[Any]  # each item is a dict in the Claude API's format
    tools: list[Any]


@dataclass
class LlmTurn:
    content: list[dict[str, Any]]
    stop_reason: str | None


class LlmProvider(ABC):  # ABC means "abstract base class"
    """To use another LLM, inherit from this and change create_llm in app_module.py."""

    label: str
    is_demo: bool

    @abstractmethod
    def stream(self, request: LlmRequest) -> AsyncIterator[str | LlmTurn]:
        """One model turn: yields text as it arrives, then the whole turn last.

        TypeScript can "return" the turn from the generator. A Python async
        generator can only yield, so the turn is the final item instead.
        """
