import { useRef, useState } from "react";
import { streamChat, type ChatEvent, type HistoryMessage } from "./api";

export type Part =
  | { type: "text"; text: string }
  | { type: "tool"; id: string; name: string; input: unknown; output?: string; isError?: boolean }
  | { type: "error"; message: string };

export interface Message {
  id: string;
  role: "user" | "assistant";
  parts: Part[];
}

const MAX_HISTORY = 30;

export function useChat(onFinish: () => void) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);

  async function send(text: string) {
    const user = newMessage("user", [{ type: "text", text }]);
    const reply = newMessage("assistant", []);
    const history = toHistory([...messages, user]);
    const update = (event: ChatEvent) =>
      setMessages((all) =>
        all.map((m) => (m.id === reply.id ? { ...m, parts: applyEvent(m.parts, event) } : m)),
      );

    setMessages((all) => [...all, user, reply]);
    setBusy(true);
    const controller = new AbortController();
    abort.current = controller;

    try {
      for await (const event of streamChat(history, controller.signal)) update(event);
    } catch (error) {
      const message = controller.signal.aborted
        ? "Stopped."
        : `Could not reach the backend. ${error instanceof Error ? error.message : ""}`;
      update({ type: "error", message });
    } finally {
      setBusy(false);
      onFinish();
    }
  }

  return {
    messages,
    busy,
    send,
    stop: () => abort.current?.abort(),
    clear: () => setMessages([]),
  };
}

const newMessage = (role: Message["role"], parts: Part[]): Message => ({
  id: crypto.randomUUID(),
  role,
  parts,
});

function applyEvent(parts: Part[], event: ChatEvent): Part[] {
  switch (event.type) {
    case "text": {
      const last = parts.at(-1);
      return last?.type === "text"
        ? [...parts.slice(0, -1), { type: "text", text: last.text + event.text }]
        : [...parts, { type: "text", text: event.text }];
    }
    case "tool_call":
      return [...parts, { type: "tool", id: event.id, name: event.name, input: event.input }];
    case "tool_result":
      return parts.map((part) =>
        part.type === "tool" && part.id === event.id
          ? { ...part, output: event.output, isError: event.isError }
          : part,
      );
    case "error":
      return [...parts, { type: "error", message: event.message }];
    case "done":
      return parts;
  }
}

/** The API takes plain text, must start with a user message, and has a length limit. */
function toHistory(messages: Message[]): HistoryMessage[] {
  const history = messages
    .map(({ role, parts }) => ({
      role,
      content: parts
        .flatMap((part) => (part.type === "text" ? [part.text] : []))
        .join("\n\n")
        .trim()
        .slice(0, 8000),
    }))
    .filter((message) => message.content)
    .slice(-MAX_HISTORY);
  return history.slice(history.findIndex((message) => message.role === "user"));
}
