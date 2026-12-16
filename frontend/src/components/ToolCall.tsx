import type { Part } from "../useChat";

export function ToolCall({ call }: { call: Extract<Part, { type: "tool" }> }) {
  const state = call.output === undefined ? "running" : call.isError ? "failed" : "done";

  return (
    <details className={`tool ${state}`}>
      <summary>
        <code>{call.name}</code>
        <span>{state}</span>
      </summary>
      <h3>Input</h3>
      <pre>{JSON.stringify(call.input, null, 2)}</pre>
      {call.output !== undefined && (
        <>
          <h3>Output</h3>
          <pre>{pretty(call.output)}</pre>
        </>
      )}
    </details>
  );
}

function pretty(text: string) {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}
