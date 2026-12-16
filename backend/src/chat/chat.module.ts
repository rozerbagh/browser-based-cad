import { Module } from "@nestjs/common";
import { AppConfig } from "../app-config.js";
import { ChatController } from "./chat.controller.js";
import { ChatService } from "./chat.service.js";
import { ClaudeProvider } from "./llm/claude.provider.js";
import { DemoProvider } from "./llm/demo.provider.js";
import { LlmProvider } from "./llm/llm-provider.js";
import { McpClientService } from "./mcp-client.service.js";

@Module({
  controllers: [ChatController],
  providers: [
    ChatService,
    McpClientService,
    {
      provide: LlmProvider,
      inject: [AppConfig],
      useFactory: (config: AppConfig) =>
        config.anthropicApiKey
          ? new ClaudeProvider(config.anthropicApiKey, config.model)
          : new DemoProvider(),
    },
  ],
})
export class ChatModule {}
