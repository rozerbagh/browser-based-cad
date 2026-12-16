"""Same job as mcp-client.service.ts."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx2
from mcp import Client
from mcp.client.streamable_http import streamable_http_client

from app.app_config import AppConfig


class McpClientService:
    def __init__(self, config: AppConfig) -> None:
        self._config = config

    # Use it as "async with service.connect() as client:". The connection closes
    # when that block ends, even after an error. TypeScript: try { } finally { close() }
    @asynccontextmanager
    async def connect(self) -> AsyncIterator[Client]:
        headers = {"Authorization": f"Bearer {self._config.mcp_token}"}
        async with httpx2.AsyncClient(headers=headers, timeout=30) as http:
            transport = streamable_http_client(self._config.resolved_mcp_url, http_client=http)
            async with Client(transport) as client:
                yield client
