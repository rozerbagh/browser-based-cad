import { useState, type FormEvent, type KeyboardEvent } from "react";

interface Props {
  ready: boolean;
  busy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function Composer({ ready, busy, onSend, onStop }: Props) {
  const [text, setText] = useState("");
  const canSend = ready && !busy && text.trim() !== "";

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  }

  function onKeyDown(event: KeyboardEvent) {
    // isComposing: Enter is also used to confirm text in Indic and CJK keyboards
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        aria-label="Message"
        placeholder="Ask about an order"
        rows={1}
        maxLength={8000}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {busy ? (
        <button type="button" onClick={onStop}>Stop</button>
      ) : (
        <button type="submit" disabled={!canSend}>Send</button>
      )}
    </form>
  );
}
