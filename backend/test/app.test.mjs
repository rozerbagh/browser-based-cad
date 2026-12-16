import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

const base = "http://127.0.0.1:3999";
let server;

before(async () => {
  // Empty values win over .env, so the tests never call the real Claude API
  const env = { ...process.env, PORT: "3999", HOST: "", MCP_URL: "", MCP_TOKEN: "test", ANTHROPIC_API_KEY: "" };
  server = spawn(process.execPath, ["dist/main.js"], { env, stdio: "inherit" });
  for (let i = 0; i < 50; i++) {
    if (await fetch(`${base}/api/data`).catch(() => null)) return;
    await sleep(200);
  }
  throw new Error("The server did not start");
});

after(() => server.kill());

async function chat(content) {
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content }] }),
  });
  const body = await res.text();
  return body.split("\n\n").filter(Boolean).map((line) => JSON.parse(line.slice(6)));
}

test("/mcp rejects a missing token", async () => {
  const res = await fetch(`${base}/mcp`, { method: "POST" });
  assert.equal(res.status, 401);
});

test("status lists the MCP tools", async () => {
  const { tools, demo } = await (await fetch(`${base}/api/status`)).json();
  assert.equal(demo, true);
  assert.deepEqual(tools.map((t) => t.name), ["list_orders", "get_order", "create_support_ticket"]);
});

test("a chat message calls a tool through MCP", async () => {
  const events = await chat("Where is order A100?");
  assert.equal(events.find((e) => e.type === "tool_call").name, "get_order");
  assert.match(events.find((e) => e.type === "tool_result").output, /shipped/);
  assert.equal(events.at(-1).type, "done");
});

test("an unknown order comes back as a tool error", async () => {
  const events = await chat("Where is order Z999?");
  assert.equal(events.find((e) => e.type === "tool_result").isError, true);
});

test("creating a ticket saves it", async () => {
  await chat("Order A102 arrived damaged");
  const { tickets } = await (await fetch(`${base}/api/data`)).json();
  assert.equal(tickets[0].orderId, "A102");
});

test("bad input gets a 400", async () => {
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [] }),
  });
  assert.equal(res.status, 400);
});
