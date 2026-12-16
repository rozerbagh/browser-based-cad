# MCP chat starter: NestJS + React

A chat app where the LLM answers by calling tools on your own MCP server.

```
React (5173) ──POST /api/chat──▶ NestJS ChatService ──▶ Claude API
     ▲                                │
     └── streamed text and tool calls ┤
                                      ▼ MCP over HTTP + token
                               NestJS /mcp (3000) ──▶ OrdersService
```

The chat service and the MCP server share one NestJS process, but they only talk
over HTTP. You can move the MCP server to its own host later by setting `MCP_URL`.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173.

With no API key the app runs in **demo mode**: simple keyword rules pick the
tool in place of an LLM, but the MCP calls are real.

## Python version

`backend-python/` is the same backend written with FastAPI. Its README explains how to
run it and compares the two, file by file.

## Use Claude

1. Copy `.env.example` to `.env`.
   - macOS or Linux: `cp .env.example .env`
   - Windows: `copy .env.example .env`
2. Set `ANTHROPIC_API_KEY`. API usage is billed to your account.
3. Restart `npm run dev`. The header now shows the model name.

## Where to change things

| To do this | Edit |
|---|---|
| Add or change a tool | `backend/src/mcp/mcp-tools.service.ts` |
| Use a real database | `backend/src/orders/orders.service.ts` |
| Change the system prompt or the tool loop | `backend/src/chat/chat.service.ts` |
| Use another LLM | Add a class in `backend/src/chat/llm/`, then select it in `chat.module.ts` |
| Change the UI | `frontend/src/` |

## Other commands

```bash
npm test        # end-to-end API tests, always in demo mode
npm run build   # production build of both apps
```

To try the MCP server without the chat, run `npx @modelcontextprotocol/inspector`,
connect to `http://localhost:3000/mcp` with Streamable HTTP, and add the header
`Authorization: Bearer local-dev-token`. This needs the `MCP_TOKEN` from `.env`;
without one, the backend picks a random token on each start.

## Before you put this online

This is set up for local use, and the backend accepts connections from your
computer only. First add user login and rate limits to `/api/chat`, because anyone
who can reach it spends your API credit. Use OAuth on `/mcp` if each user has
their own data, and ask the user to confirm any tool that deletes or pays.
