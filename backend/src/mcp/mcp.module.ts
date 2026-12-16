import { Module } from "@nestjs/common";
import { OrdersModule } from "../orders/orders.module.js";
import { McpToolsService } from "./mcp-tools.service.js";
import { McpController } from "./mcp.controller.js";

@Module({
  imports: [OrdersModule],
  controllers: [McpController],
  providers: [McpToolsService],
})
export class McpModule {}
