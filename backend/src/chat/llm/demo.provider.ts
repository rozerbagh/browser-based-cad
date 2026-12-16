import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import type Anthropic from "@anthropic-ai/sdk";
import { LlmProvider, type LlmRequest, type LlmTurn } from "./llm-provider.js";

/**
 * Not an LLM. Simple keyword rules that pick a tool, so the app runs without
 * an API key. The MCP calls it triggers are real.
 */
export class DemoProvider extends LlmProvider {
  readonly label = "demo rules";
  readonly isDemo = true;

  async *stream({ messages }: LlmRequest): AsyncGenerator<string, LlmTurn> {
    const last = messages.at(-1)?.content ?? "";

    if (typeof last === "string") {
      const call = chooseTool(last);
      if (call) {
        return {
          content: [{ type: "tool_use", id: `demo_${randomUUID()}`, ...call }],
          stopReason: "tool_use",
        };
      }
    }

    const reply =
      typeof last === "string"
        ? "I'm running on demo rules. Try asking about all orders, order A100, or a damaged item in order A102."
        : describe(last);

    for (const word of reply.split(/(?<=\s)/)) {
      await sleep(15);
      yield word;
    }
    return { content: [{ type: "text", text: reply }], stopReason: "end_turn" };
  }
}

function chooseTool(text: string) {
  const orderId = text.match(/\b[a-z]\d{3}\b/i)?.[0].toUpperCase();
  if (orderId && /ticket|damaged|broken|problem|missing|wrong/i.test(text)) {
    return { name: "create_support_ticket", input: { orderId, issue: text.slice(0, 500) } };
  }
  if (orderId) return { name: "get_order", input: { orderId } };
  if (/order/i.test(text)) {
    const status = text.match(/packing|shipped|delivered|cancelled/i)?.[0].toLowerCase();
    return { name: "list_orders", input: status ? { status } : {} };
  }
  return undefined;
}

function describe(content: Anthropic.ContentBlockParam[]): string {
  const result = content.find((block) => block.type === "tool_result");
  const text = typeof result?.content === "string" ? result.content : "";
  if (result?.is_error) return `The tool reported a problem: ${text}`;

  const data = JSON.parse(text);
  if (Array.isArray(data)) {
    if (data.length === 0) return "No orders match.";
    return `I found ${data.length}:\n\n${data.map((o) => `- **${o.id}** ${o.item}: ${o.status}`).join("\n")}`;
  }
  if ("issue" in data) return `I opened ticket **${data.id}** for order ${data.orderId}.`;
  return `Order **${data.id}** (${data.item}) is ${data.status}. Delivery date: ${data.eta}.`;
}
