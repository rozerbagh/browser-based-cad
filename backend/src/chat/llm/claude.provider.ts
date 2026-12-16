import Anthropic from "@anthropic-ai/sdk";
import { LlmProvider, type LlmRequest, type LlmTurn } from "./llm-provider.js";

export class ClaudeProvider extends LlmProvider {
  readonly isDemo = false;
  private readonly client: Anthropic;

  constructor(
    apiKey: string,
    readonly label: string,
  ) {
    super();
    this.client = new Anthropic({ apiKey });
  }

  async *stream({ signal, ...request }: LlmRequest): AsyncGenerator<string, LlmTurn> {
    const stream = this.client.messages.stream(
      { model: this.label, max_tokens: 8000, ...request },
      { signal },
    );

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        yield event.delta.text;
      }
    }

    const message = await stream.finalMessage();
    return {
      content: message.content as Anthropic.ContentBlockParam[],
      stopReason: message.stop_reason,
    };
  }
}
