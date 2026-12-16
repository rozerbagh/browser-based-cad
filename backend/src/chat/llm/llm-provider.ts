import type Anthropic from "@anthropic-ai/sdk";

export interface LlmRequest {
  system: string;
  messages: Anthropic.MessageParam[];
  tools: Anthropic.Tool[];
  signal: AbortSignal;
}

export interface LlmTurn {
  content: Anthropic.ContentBlockParam[];
  stopReason: string | null;
}

/**
 * One model turn: yields text as it arrives, then returns the whole turn.
 * To use another LLM, implement this class and change chat.module.ts.
 */
export abstract class LlmProvider {
  abstract readonly label: string;
  abstract readonly isDemo: boolean;
  abstract stream(request: LlmRequest): AsyncGenerator<string, LlmTurn>;
}
