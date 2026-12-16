import Anthropic from "@anthropic-ai/sdk";
import { Injectable, Logger } from "@nestjs/common";
import type { Client } from "@modelcontextprotocol/client";
import type { ChatEvent, ChatRequest } from "./chat.types.js";
import { LlmProvider } from "./llm/llm-provider.js";
import { McpClientService } from "./mcp-client.service.js";

const MAX_TURNS = 8;

const SYSTEM_PROMPT = `You are a support assistant for an online electronics shop.
Use the tools for anything about orders; never guess order details.
Before you open a support ticket, make sure you know the order ID and the problem.
Keep answers short.`;

@Injectable()
export class ChatService {
  private readonly log = new Logger(ChatService.name);

  constructor(
    private readonly llm: LlmProvider,
    private readonly mcp: McpClientService,
  ) {}

  async status() {
    const client = await this.mcp.connect();
    try {
      const { tools } = await client.listTools();
      return {
        model: this.llm.label,
        demo: this.llm.isDemo,
        tools: tools.map(({ name, description }) => ({ name, description })),
      };
    } finally {
      await client.close();
    }
  }

  async *chat(request: ChatRequest, signal: AbortSignal): AsyncGenerator<ChatEvent> {
    let client: Client | undefined;
    try {
      client = await this.mcp.connect();
      yield* this.runLoop(client, request, signal);
      yield { type: "done" };
    } catch (error) {
      if (signal.aborted) return;
      this.log.error(error);
      yield { type: "error", message: explain(error) };
    } finally {
      await client?.close();
    }
  }

  /** Ask the model, run the tools it picks, send back the results, repeat. */
  private async *runLoop(
    client: Client,
    request: ChatRequest,
    signal: AbortSignal,
  ): AsyncGenerator<ChatEvent> {
    const { tools: mcpTools } = await client.listTools();
    const tools = mcpTools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.inputSchema as Anthropic.Tool.InputSchema,
    }));
    const messages: Anthropic.MessageParam[] = [...request.messages];

    for (let turn = 0; turn < MAX_TURNS; turn++) {
      const stream = this.llm.stream({ system: SYSTEM_PROMPT, messages, tools, signal });
      let step = await stream.next();
      while (!step.done) {
        yield { type: "text", text: step.value };
        step = await stream.next();
      }

      const { content, stopReason } = step.value;
      if (stopReason === "max_tokens") throw new ChatError("The answer was too long and got cut off.");
      if (stopReason === "refusal") throw new ChatError("The model declined to answer this.");
      if (stopReason !== "tool_use") return;

      messages.push({ role: "assistant", content });
      const results: Anthropic.ToolResultBlockParam[] = [];

      for (const block of content) {
        if (block.type !== "tool_use") continue;
        yield { type: "tool_call", id: block.id, name: block.name, input: block.input };

        const { output, isError } = await this.callTool(client, block.name, block.input);
        yield { type: "tool_result", id: block.id, output, isError };
        results.push({ type: "tool_result", tool_use_id: block.id, content: output, is_error: isError });
      }
      messages.push({ role: "user", content: results });
    }
    throw new ChatError(`Stopped after ${MAX_TURNS} rounds of tool calls.`);
  }

  private async callTool(client: Client, name: string, input: unknown) {
    try {
      const result = await client.callTool({ name, arguments: input as Record<string, unknown> });
      const output = result.content
        .map((item) => (item.type === "text" ? item.text : `[${item.type} content]`))
        .join("\n");
      return { output, isError: result.isError ?? false };
    } catch (error) {
      // Give the error to the model so it can correct its input or explain
      return { output: error instanceof Error ? error.message : String(error), isError: true };
    }
  }
}

/** An error whose message is safe to show to the user. */
class ChatError extends Error {}

function explain(error: unknown): string {
  if (error instanceof ChatError) return error.message;
  if (error instanceof Anthropic.AuthenticationError) {
    return "The Claude API rejected the key. Check ANTHROPIC_API_KEY in .env and restart.";
  }
  if (error instanceof Anthropic.RateLimitError) {
    return "The Claude API rate limit was reached. Wait a moment and try again.";
  }
  if (error instanceof Anthropic.APIError) return `Claude API error: ${error.message}`;
  return "Something went wrong. The backend terminal has the details.";
}
