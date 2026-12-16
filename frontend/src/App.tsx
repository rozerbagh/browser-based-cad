import { useCallback, useEffect, useState } from "react";
import { getData, getStatus, type ShopData, type Status } from "./api";
import { Composer } from "./components/Composer";
import { MessageList } from "./components/MessageList";
import { SidePanel } from "./components/SidePanel";
import { useChat } from "./useChat";

export function App() {
  const [status, setStatus] = useState<Status | null>(null);
  const [data, setData] = useState<ShopData | null>(null);

  const refreshData = useCallback(() => {
    getData().then(setData, () => {});
  }, []);
  const chat = useChat(refreshData);

  // The backend takes a few seconds to compile, so keep trying until it answers
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const connect = async () => {
      try {
        const next = await getStatus();
        if (!active) return;
        setStatus(next);
        refreshData();
      } catch {
        if (active) timer = setTimeout(connect, 1500);
      }
    };
    connect();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [refreshData]);

  return (
    <div className="app">
      <header className="topbar">
        <h1>Order support</h1>
        <span className="model" role="status">
          {!status && "Waiting for the backend…"}
          {status && (status.demo ? "Demo mode, no API key" : status.model)}
        </span>
        <button
          type="button"
          className="quiet"
          onClick={chat.clear}
          disabled={chat.busy || chat.messages.length === 0}
        >
          New chat
        </button>
      </header>

      <main className="chat">
        <MessageList messages={chat.messages} busy={chat.busy} onPick={chat.send} ready={!!status} />
        <Composer ready={!!status} busy={chat.busy} onSend={chat.send} onStop={chat.stop} />
      </main>

      <SidePanel status={status} data={data} />
    </div>
  );
}
