import { Module } from "@nestjs/common";
import { ChatModule } from "./chat/chat.module.js";
import { ConfigurationModule } from "./app-config.js";
import { McpModule } from "./mcp/mcp.module.js";
import { OrdersModule } from "./orders/orders.module.js";

@Module({
  imports: [ConfigurationModule, OrdersModule, McpModule, ChatModule],
})
export class AppModule {}
