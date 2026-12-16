import type { ShopData, Status } from "../api";

export function SidePanel({ status, data }: { status: Status | null; data: ShopData | null }) {
  return (
    <aside className="panel">
      <section>
        <h2>Orders</h2>
        <ul>
          {data?.orders.map((order) => (
            <li key={order.id}>
              <div className="row">
                <code>{order.id}</code>
                <span className="muted">{order.status}</span>
              </div>
              {order.item}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Support tickets</h2>
        {data?.tickets.length === 0 && <p className="muted">None yet.</p>}
        <ul>
          {data?.tickets.map((ticket) => (
            <li key={ticket.id}>
              <div className="row">
                <code>{ticket.id}</code>
                <span className="muted">order {ticket.orderId}</span>
              </div>
              {ticket.issue}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>MCP tools</h2>
        <ul>
          {status?.tools.map((tool) => (
            <li key={tool.name}>
              <code>{tool.name}</code>
              <div className="muted">{tool.description}</div>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
