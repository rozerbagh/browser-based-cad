"""Same job as mcp-tools.service.ts. Add your own tools here.

The SDK builds each tool from a plain function: its name, its docstring (the
description the LLM reads) and its type hints (the input schema). In TypeScript
you write those separately with registerTool and Zod.
"""

import json
from typing import Annotated

from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ToolAnnotations
from pydantic import BaseModel, Field

from app.orders.orders_service import Order, OrdersService, OrderStatus

# Annotated adds rules to a type. Zod: z.string().describe("...")
OrderId = Annotated[str, Field(description="Order ID, for example A100")]
Issue = Annotated[
    str,
    Field(min_length=3, max_length=500, description="What went wrong, in one sentence"),
]


def to_json(data: BaseModel | list[Order]) -> str:
    if isinstance(data, list):
        return json.dumps([item.model_dump() for item in data])
    return data.model_dump_json()


class McpToolsService:
    def __init__(self, orders: OrdersService) -> None:
        self._orders = orders

    def create_server(self) -> MCPServer:
        server = MCPServer("orders-mcp", version="1.0.0")
        orders = self._orders

        @server.tool(annotations=ToolAnnotations(read_only_hint=True), structured_output=False)
        async def list_orders(status: OrderStatus | None = None) -> str:
            """List customer orders, optionally only those with one status"""
            return to_json(orders.list_orders(status))

        @server.tool(annotations=ToolAnnotations(read_only_hint=True), structured_output=False)
        async def get_order(order_id: OrderId) -> str:
            """Get one order by its ID, including status and delivery date"""
            return to_json(find_or_fail(order_id))

        @server.tool(
            annotations=ToolAnnotations(read_only_hint=False, destructive_hint=False),
            structured_output=False,
        )
        async def create_support_ticket(order_id: OrderId, issue: Issue) -> str:
            """Open a support ticket for a problem with an existing order"""
            order = find_or_fail(order_id)
            return to_json(orders.create_ticket(order.id, issue))

        def find_or_fail(order_id: str) -> Order:
            order = orders.find(order_id)
            if order is None:
                # The SDK turns this into a result with isError: true
                raise ToolError(f"No order with ID {order_id}")
            return order

        return server
