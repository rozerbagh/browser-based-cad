"""Same job as app.module.ts and the other *.module.ts files.

NestJS reads the @Module decorators and creates every object for you. Here we
create them by hand, in order, and pass each one to the next.
"""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from starlette.routing import Route

from app.app_config import AppConfig
from app.chat.chat_controller import create_chat_router
from app.chat.chat_service import ChatService
from app.chat.llm.claude_provider import ClaudeProvider
from app.chat.llm.demo_provider import DemoProvider
from app.chat.llm.llm_provider import LlmProvider
from app.chat.mcp_client_service import McpClientService
from app.mcp.mcp_auth_guard import McpAuthGuard
from app.mcp.mcp_tools_service import McpToolsService
from app.orders.orders_controller import create_orders_router
from app.orders.orders_service import OrdersService

log = logging.getLogger("app")


def create_llm(config: AppConfig) -> LlmProvider:
    if config.anthropic_api_key:
        return ClaudeProvider(config.anthropic_api_key, config.anthropic_model)
    return DemoProvider()


def create_app(config: AppConfig | None = None) -> FastAPI:
    logging.basicConfig(level=logging.WARNING)
    log.setLevel(logging.INFO)
    config = config or AppConfig()

    # OrdersModule
    orders = OrdersService()

    # McpModule
    mcp_server = McpToolsService(orders).create_server()
    mcp_app = mcp_server.streamable_http_app(stateless_http=True, host=config.host)

    # ChatModule
    llm = create_llm(config)
    chat = ChatService(llm, McpClientService(config))

    # Code before "yield" runs at startup, and code after it at shutdown.
    # NestJS: onModuleInit and onModuleDestroy.
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        async with mcp_server.session_manager.run():
            log.info("API and MCP server on http://localhost:%s", config.port)
            log.info("Demo mode, no ANTHROPIC_API_KEY" if llm.is_demo else f"Using {llm.label}")
            yield

    app = FastAPI(title="MCP chat starter", lifespan=lifespan)
    app.include_router(create_orders_router(orders))
    app.include_router(create_chat_router(chat))
    app.router.routes.append(Route("/mcp", McpAuthGuard(mcp_app, config.mcp_token)))
    return app
