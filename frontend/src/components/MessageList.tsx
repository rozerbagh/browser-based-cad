import { useEffect, useRef } from "react";
import Markdown from "react-markdown";
import type { Message, Part } from "../useChat";
import { ToolCall } from "./ToolCall";

const EXAMPLES = ["Show me all orders", "Where is order A100?", "Order A102 arrived damaged"];

interface Props {
  messages: Message[];
  busy: boolean;
  ready: boolean;
  onPick: (text: string) => void;
}

export function MessageList({ messages, busy, ready, onPick }: Props) {
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="messages empty">
        <h2>What do you need to know?</h2>
        <p>Each answer shows the MCP tools it called and what they returned.</p>
        <ul>
          {EXAMPLES.map((example) => (
            <li key={example}>
              <button type="button" className="example" disabled={!ready} onClick={() => onPick(example)}>
                {example}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="messages" ref={list}>
      {messages.map((message, index) => (
        <article key={message.id} className={`message ${message.role}`}>
          <h2 className="sr-only">{message.role === "user" ? "You" : "Assistant"}</h2>
          {message.parts.map((part, i) => (
            <PartView key={i} part={part} role={message.role} />
          ))}
          {busy && index === messages.length - 1 && <span className="working">Working…</span>}
        </article>
      ))}
    </div>
  );
}

function PartView({ part, role }: { part: Part; role: Message["role"] }) {
  switch (part.type) {
    case "tool":
      return <ToolCall call={part} />;
    case "error":
      return <p className="error" role="alert">{part.message}</p>;
    case "text":
      return role === "user" ? <p>{part.text}</p> : <Markdown>{part.text}</Markdown>;
  }
}
