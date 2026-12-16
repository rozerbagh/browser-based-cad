export interface Status {
  model: string;
  demo: boolean;
  tools: { name: string; description?: string }[];
}

export interface ShopData {
  orders: { id: string; customer: string; item: string; status: string; eta: string }[];
  tickets: { id: string; orderId: string; issue: string }[];
}

export interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

/** Keep in sync with backend/src/chat/chat.types.ts. */
export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "tool_call"; id: string; name: string; input: unknown }
  | { type: "tool_result"; id: string; output: string; isError: boolean }
  | { type: "error"; message: string }
  | { type: "done" };

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
}

export const getStatus = () => getJson<Status>("/api/status");
export const getData = () => getJson<ShopData>("/api/data");

/** EventSource only supports GET, so this reads the event stream from fetch. */
export async function* streamChat(
  messages: HistoryMessage[],
  signal: AbortSignal,
): AsyncGenerator<ChatEvent> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`The backend returned ${res.status}`);

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += value;
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? ""; // the last piece may be incomplete
    for (const event of events) yield JSON.parse(event.slice("data: ".length));
  }
}
