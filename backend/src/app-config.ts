import { randomUUID } from "node:crypto";
import { Global, Injectable, Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";

/** Every environment variable the backend reads, in one typed place. */
@Injectable()
export class AppConfig {
  readonly port: number;
  readonly host: string;
  readonly anthropicApiKey: string | undefined;
  readonly model: string;
  readonly mcpToken: string;
  readonly mcpUrl: string;

  constructor(env: ConfigService) {
    const read = (name: string) => env.get<string>(name)?.trim() || undefined;

    this.port = Number(read("PORT") ?? 3000);
    // Only this computer can connect by default. Use HOST=0.0.0.0 in a container.
    this.host = read("HOST") ?? "127.0.0.1";
    this.anthropicApiKey = read("ANTHROPIC_API_KEY");
    this.model = read("ANTHROPIC_MODEL") ?? "claude-opus-5-5";
    // With no token set, /mcp is still locked: only this process knows the value.
    this.mcpToken = read("MCP_TOKEN") ?? randomUUID();
    this.mcpUrl = read("MCP_URL") ?? `http://127.0.0.1:${this.port}/mcp`;
  }
}

@Global()
@Module({
  imports: [ConfigModule.forRoot({ envFilePath: [".env", "../.env"] })],
  providers: [AppConfig],
  exports: [AppConfig],
})
export class ConfigurationModule {}
