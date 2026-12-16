import { Injectable } from "@nestjs/common";
import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod";
import { ORDER_STATUSES, OrdersService } from "../orders/orders.service.js";

const ok = (data: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});

const fail = (message: string) => ({
  content: [{ type: "text" as const, text: message }],
  isError: true,
});

const orderId = z.string().describe("Order ID, for example A100");

/** Add your own tools here. The descriptions are what the LLM reads to choose one. */
@Injectable()
export class McpToolsService {
  constructor(private readonly orders: OrdersService) {}

  /** Runs once per HTTP request, so keep shared state in services, not in here. */
  createServer(): McpServer {
    const server = new McpServer({ name: "orders-mcp", version: "1.0.0" });

    server.registerTool(
      "list_orders",
      {
        description: "List customer orders, optionally only those with one status",
        inputSchema: z.object({ status: z.enum(ORDER_STATUSES).optional() }),
        annotations: { readOnlyHint: true },
      },
      async ({ status }) => ok(this.orders.list(status)),
    );

    server.registerTool(
      "get_order",
      {
        description: "Get one order by its ID, including status and delivery date",
        inputSchema: z.object({ orderId }),
        annotations: { readOnlyHint: true },
      },
      async ({ orderId }) => {
        const order = this.orders.find(orderId);
        return order ? ok(order) : fail(`No order with ID ${orderId}`);
      },
    );

    server.registerTool(
      "create_support_ticket",
      {
        description: "Open a support ticket for a problem with an existing order",
        inputSchema: z.object({
          orderId,
          issue: z.string().min(3).max(500).describe("What went wrong, in one sentence"),
        }),
        annotations: { readOnlyHint: false, destructiveHint: false },
      },
      async ({ orderId, issue }) => {
        const order = this.orders.find(orderId);
        return order
          ? ok(this.orders.createTicket(order.id, issue))
          : fail(`No order with ID ${orderId}`);
      },
    );

    return server;
  }
}
