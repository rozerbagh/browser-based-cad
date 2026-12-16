# The same backend in Python (FastAPI)

Every file here matches one in `../backend`, so you can open the two side by side.
The React app works with either one, because both use port 3000 and the same API.

## Run it

You need Python 3.11 or newer. Stop the NestJS backend first, since both use port 3000.

**Terminal 1: Python backend**, from this folder

```bash
python3 -m venv .venv            # Windows: py -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m app.main
```

A venv is this project's private copy of Python packages, like `node_modules`.
Activate it again in each new terminal.

**Terminal 2: React**, from the project's main folder

```bash
npm install
npm run dev -w frontend
```

Open http://localhost:5173. The `.env` file in the main folder is shared by both backends.

Run the tests with `python -m pytest`. FastAPI also gives you a page to try the API:
http://localhost:3000/docs

## Reading order

Start with the easy files. Paths are inside `backend/src` and `backend-python/app`.

| # | NestJS | Python | What you learn |
|---|---|---|---|
| 1 | `orders/orders.service.ts` | `orders/orders_service.py` | Classes, types, lists |
| 2 | `orders/orders.controller.ts` | `orders/orders_controller.py` | Routes |
| 3 | `app-config.ts` | `app_config.py` | Settings from `.env` |
| 4 | `mcp/mcp-tools.service.ts` | `mcp/mcp_tools_service.py` | Decorators, MCP tools |
| 5 | `chat/chat.types.ts` | `chat/chat_types.py` | Validation: Zod and Pydantic |
| 6 | `chat/llm/*.ts` | `chat/llm/*.py` | Abstract classes, generators |
| 7 | `chat/mcp-client.service.ts` | `chat/mcp_client_service.py` | `async with` |
| 8 | `chat/chat.service.ts` | `chat/chat_service.py` | The full tool loop |
| 9 | `chat/chat.controller.ts` | `chat/chat_controller.py` | Streaming |
| 10 | `mcp/mcp-auth.guard.ts`, `mcp/mcp.controller.ts` | `mcp/mcp_auth_guard.py` | Guards and ASGI |
| 11 | `app.module.ts`, `*.module.ts`, `main.ts` | `app_module.py`, `main.py` | Connecting everything |

`camel_model.py` exists only in Python. It turns `order_id` into `orderId` in the JSON.

## Syntax side by side

| TypeScript | Python |
|---|---|
| `const name = "Asha"` | `name = "Asha"` |
| `{ }` around a block | `:` and indentation |
| `null`, `undefined` | `None` |
| `true`, `false` | `True`, `False` |
| `a && b`, `a \|\| b`, `!a` | `a and b`, `a or b`, `not a` |
| `a === b` | `a == b` |
| `x === null` | `x is None` |
| `this.orders` | `self._orders` |
| `private` | A `_` at the start of the name, by convention only |
| `constructor()` | `def __init__(self)` |
| `` `Order ${id}` `` | `f"Order {id}"` |
| `string \| undefined` | `str \| None` |
| `Order[]` | `list[Order]` |
| `Record<string, unknown>` | `dict[str, Any]` |
| `(x) => x.id` | `lambda x: x.id` |
| `list.map((o) => o.id)` | `[o.id for o in list]` |
| `list.filter((o) => o.ok)` | `[o for o in list if o.ok]` |
| `list.find((o) => o.ok)` | `next((o for o in list if o.ok), None)` |
| `list.push(x)` | `list.append(x)` |
| `list.length` | `len(list)` |
| `list.at(-1)` | `list[-1]` |
| `for (const x of list)` | `for x in list:` |
| `throw new Error("x")` | `raise Exception("x")` |
| `try { } catch (e) { }` | `try:` / `except Exception as e:` |
| `import { A } from "./a.js"` | `from app.a import A` |

## Tools side by side

| NestJS project | Python project |
|---|---|
| npm, `package.json` | pip, `requirements.txt` |
| `node_modules` | `.venv` |
| NestJS | FastAPI |
| Express | Starlette, with Uvicorn running it |
| Zod | Pydantic |
| `interface` | A Pydantic model or a `@dataclass` |
| `node --test` | pytest |

## Where the logic has to differ

1. **Dependency injection.** NestJS creates your services from the `@Module` decorators.
   `app_module.py` creates them by hand. FastAPI has its own system called `Depends`,
   which is worth learning next.
2. **Generators.** A TypeScript async generator can `yield` text and then `return` the
   whole turn. A Python one can only `yield`, so the turn is the last item.
3. **Cleanup.** TypeScript closes the MCP client in `finally`. Python uses `async with`,
   which closes it automatically.
4. **Errors.** The Python MCP client wraps errors that leave its `async with` block in an
   `ExceptionGroup`, so `chat_service.py` catches them inside the block.
5. **Stop button.** NestJS needs an `AbortController`. In Python the server cancels the
   running code itself.
6. **MCP server.** The TypeScript code builds a new server object for each request. The
   Python SDK uses one object, and `stateless_http=True` keeps requests independent.
7. **Small API differences.** Invalid input gives a 422 here and a 400 in NestJS. Tool
   inputs are named `order_id` here and `orderId` there.

## Practice

Add a `cancel_order` tool here first, then compare it with how you would write it in
TypeScript. You need one method in `orders_service.py` and one tool in
`mcp_tools_service.py`.
