"""Same job as app-config.ts: every environment variable, in one typed place."""

from pathlib import Path
from uuid import uuid4

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).parents[2]


class AppConfig(BaseSettings):
    # Each field reads the variable with the same name: port reads PORT
    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_ignore_empty=True,
        extra="ignore",
    )

    port: int = 3000
    # Only this computer can connect by default. Use HOST=0.0.0.0 in a container.
    host: str = "127.0.0.1"
    anthropic_api_key: str | None = None
    anthropic_model: str = "claude-opus-5-5"
    # With no token set, /mcp is still locked: only this process knows the value.
    mcp_token: str = Field(default_factory=lambda: str(uuid4()))
    mcp_url: str | None = None

    @property
    def resolved_mcp_url(self) -> str:
        return self.mcp_url or f"http://127.0.0.1:{self.port}/mcp"
