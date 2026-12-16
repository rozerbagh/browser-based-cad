import { Injectable } from "@nestjs/common";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { AppConfig } from "../app-config.js";

@Injectable()
export class McpClientService {
  constructor(private readonly config: AppConfig) {}

  /** The caller must close the client when finished. */
  async connect(): Promise<Client> {
    const client = new Client({ name: "nest-chat", version: "1.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(this.config.mcpUrl), {
        requestInit: { headers: { Authorization: `Bearer ${this.config.mcpToken}` } },
      }),
    );
    return client;
  }
}
