"""Same job as mcp-auth.guard.ts and mcp.controller.ts."""

import secrets

from starlette.datastructures import Headers
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send


class McpAuthGuard:
    """Checks the token, then hands the request to the MCP app.

    One shared token. Replace with OAuth when each user has their own data.
    """

    def __init__(self, app: ASGIApp, token: str) -> None:
        self._app = app
        self._expected = f"Bearer {token}"

    # __call__ lets an object be called like a function: guard(scope, receive, send).
    # Those three arguments are ASGI, Python's standard (req, res) for async servers.
    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        header = Headers(scope=scope).get("authorization", "")
        if secrets.compare_digest(header.encode(), self._expected.encode()):
            await self._app(scope, receive, send)
        else:
            response = JSONResponse({"message": "Unauthorized"}, status_code=401)
            await response(scope, receive, send)
