# API Tester

A lightweight, Postman-style tool for building HTTP requests, sending them from your browser, and inspecting the responses — with scripting, environments, collections, WebSockets, and response diffing built in.

**No server. No database. No account. Everything you save lives in your browser.**

## Screenshots

| Landing | Workspace |
| --- | --- |
| ![Landing page](docs/screenshots/landing.jpg) | ![Request builder workspace](docs/screenshots/workspace.jpg) |

---

## Run & development

This repository is a workspace with two primary artifacts you may run locally:

- artifacts/api-server — an Express-based server used as a proxy for the frontend (routes: `/api/healthz`, `/api/proxy`).
- artifacts/api-tester — the React + Vite frontend (the main UI).

### Prerequisites

| Tool | Version | Install |
| --- | --- | --- |
| Node.js | 18 or later (Node 20+ recommended) | https://nodejs.org |
| pnpm | 9 or later | `npm install -g pnpm` |

### Install (once)

From the repository root:

```bash
git clone <your-repo-url>
cd <repo-folder>
pnpm install
```

This installs dependencies for all workspace packages.

### Start the API server

The API server is located at `artifacts/api-server`. It is a small Node/Express app and is built with esbuild before running.

Bash / macOS / WSL (recommended):

```bash
# build and start with PORT=3000
cd artifacts/api-server
PORT=3000 pnpm run build
PORT=3000 pnpm start
```

PowerShell (Windows):

```powershell
# build and start with PORT=3000
Set-Location artifacts\api-server
$env:PORT = '3000'
pnpm run build
pnpm start
```

Notes:
- The server reads PORT and will use it if provided. For local development the server will fall back to port 3000 if PORT is not set.
- To run the server in development mode (rebuild on change) use the `dev` script in the package: `pnpm run dev` from the package folder.

### Start the frontend (api-tester)

The frontend is in `artifacts/api-tester` and uses Vite. By default it serves on port 5173.

Bash:

```bash
cd artifacts/api-tester
pnpm run dev
# or to change the port:
PORT=5173 pnpm run dev
```

PowerShell:

```powershell
Set-Location artifacts\api-tester
$env:PORT = '5173'
pnpm run dev
```

Once the frontend is running, open http://localhost:5173.

### Health check

The API server exposes a liveness endpoint:

```bash
curl http://localhost:3000/api/healthz
# expected response: {"status":"ok"}
```

You can exercise the frontend -> backend proxy end-to-end by using the app UI to send a request or by POSTing to `/api/proxy` on the server. Example (server-side proxy call):

```bash
curl -sS -X POST http://localhost:3000/api/proxy \
  -H 'Content-Type: application/json' \
  -d '{"method":"GET","url":"https://httpbin.org/get"}' | jq
```

### Troubleshooting

- Native-binding / optional-dependency errors during `pnpm run dev` (e.g. "Cannot find native binding"):
  - Remove `node_modules` and reinstall: `rm -rf node_modules && pnpm install` (Bash) or `Remove-Item -Recurse -Force node_modules; pnpm install` (PowerShell).
  - Ensure you're using pnpm (the repo enforces pnpm via preinstall hooks).

- `EADDRINUSE` when starting the API server: another process is using the port. Pick a different PORT or stop the process using that port.

- If `esbuild` import errors occur during the api-server build, ensure `esbuild` is installed in the workspace (pnpm install should have added it). Running `pnpm --filter @workspace/api-server add -D esbuild` can help in rare cases.

### Common commands summary

From the repo root:

```bash
# install all deps
pnpm install

# start backend (from package folder)
cd artifacts/api-server
# build & start
pnpm run build && pnpm start

# start frontend
cd ../api-tester
pnpm run dev
```

---


---
**The fix: don't put it in the URL at all.**
Go back to: `https://api.github.com/users/octocat`

**And add the header in the Headers tab specifically (not the Params tab), as a key-value pair:**

**Key**:   User-Agent

**Value**: PostmanLite-Test

---
## Testing WebSocket Support

Use these free public WebSocket echo servers to test the connect → send → receive → close cycle — no auth required, no setup needed.

### 1. Echo Server (simplest)
wss://echo.websocket.org
Connect, send any message, and you'll get the exact same message echoed back immediately. This is the fastest way to confirm the core WebSocket plumbing works end-to-end.

### 2. Postman's Public Echo Server
wss://ws.postman-echo.com/raw
Same behavior — echoes raw messages back. Included since this project is a Postman-inspired tool.

**Suggested test flow:**
1. Connect to `wss://echo.websocket.org`
2. Send a message (e.g. `hello world`) — confirm it echoes back
3. Send 2–3 messages in a row — confirm none are dropped or reordered
4. Disconnect — confirm the UI reflects the closed state cleanly
5. Try connecting to an invalid URL (e.g. `wss://this-does-not-exist.invalid`) — confirm a clean error state, not a hang or crash
Want me to also add matching sections for testing the HTTP proxy (e.g. public REST APIs like https://jsonplaceholder.typicode.com or https://api.github.com, plus the GitHub User-Agent gotcha) so your README has one consistent "how to test this app" section covering both HTTP and WebSocket?IN one paraTesting WebSocket Support: To verify the WebSocket feature end-to-end, connect to a free public echo server such as wss://echo.websocket.org or Postman's own wss://ws.postman-echo.com/raw — both simply echo back whatever message you send, so you can confirm the full connect → send → receive → close cycle works correctly. Send a test message (e.g. hello world) and confirm it's echoed back immediately, try sending a few messages in a row to check none are dropped or reordered, then disconnect and confirm the UI reflects the closed state cleanly; you can also test error handling by connecting to an invalid URL like wss://this-does-not-exist.invalid and confirming it fails gracefully rather than hanging.
---
## How to use it

1. **Build a request** — pick an HTTP method, type a URL, and add any params / headers / body you need.
2. **Hit Send** (or press `Ctrl`/`Cmd` + `Enter`) — the request goes out directly from your browser.
3. **Read the response** — status code (color-coded by class), response time, size, pretty-printed JSON, and raw headers.
4. **Save to a collection** — click the save icon to file the request under a named collection in the sidebar.
5. **Use environments** — create a named environment (e.g. "Local", "Staging") with key/value pairs, then reference them anywhere with `{{VAR}}` tokens.

Everything you save (collections, environments, history) is stored in your browser's `localStorage` and survives page reloads automatically.

---

## Features

### Request builder
- All standard HTTP methods, plus the non-standard **`QUERY`** method (GET semantics with a body).
- **Params / Headers / Body / Auth / Scripts** tabs.
- Body types: JSON (with format-on-blur), Raw, Form Data, `x-www-form-urlencoded`.
- Auth helpers: Bearer token, Basic auth, API key (header or query string) — auto-injected as the right header/param, never hand-typed.
- `Ctrl`/`Cmd` + `Enter` to send from anywhere in the request pane.

### Response viewer
- Status code, color-coded by class (2xx green, 3xx/4xx amber, 5xx red).
- Response time (ms) and size (KB).
- Pretty-printed, syntax-highlighted JSON body, plus a raw response-headers list.

### Environments & variable substitution
- Named environments, each holding its own key/value pairs.
- `{{VAR}}` tokens are substituted into the URL, headers, body, and auth fields before the request is sent.

### Collections
- Save any request into a named collection, organized in a sidebar tree.
- Load, rename, or delete saved requests without leaving the workspace.

### Request history
- The last 50 sent requests (with their responses) are kept automatically and can be reloaded with one click.

### Request/response scripting (Postman-compatible)
- Pre-request and post-response JavaScript, run in a sandboxed function scope.
- A `pm` API: `pm.request.setHeader()/removeHeader()`, `pm.environment.get()/set()`, `pm.response.json()/text()`, `pm.test(name, fn)`, and a Chai-style `pm.expect()`.
- Test pass/fail results and `console.log` output surface in the Scripts tab of the response pane.

### Response diffing
- "Pin" any response, send another request, and the Diff tab shows a line-by-line +/− comparison against the pinned response — handy for regression-checking an API across changes.

### WebSocket mode
- Point the URL bar at a `ws://` or `wss://` endpoint to switch into WebSocket mode: connect/disconnect, a live message log, sending messages, and subprotocol negotiation.

### Copy as code
- Every built request can be exported as a ready-to-run **cURL command**, **JavaScript `fetch` call**, or **Python `requests` script** via the `</>` button next to Send.

### Dark mode
- Ships in dark theme by default, with light-mode support via Tailwind's `dark:` variants.

---

## Project structure

```
artifacts/
  api-tester/                 React + Vite frontend (the whole app)
    src/
      pages/
        home.tsx               Landing + workspace layout (resizable panels)
      components/
        workspace/
          RequestPane.tsx      Request builder (params/headers/body/auth/scripts, send logic)
          ResponsePane.tsx     Response viewer, line-diff engine, script results
          Sidebar.tsx          Collections, history, environments
          WsPane.tsx           WebSocket mode container
          CodeSnippetDialog.tsx "Copy as code" dialog (curl / fetch / python)
        landing/
          HeroNetwork.tsx      Landing-page hero visual
        ui/                    Reusable shadcn-style primitives (button, tabs, dialog, ...)
      lib/
        store.tsx              Client-side state + localStorage persistence
        proxyClient.ts         Browser fetch wrapper + React Query hooks (sends requests)
        scriptRunner.ts        Sandboxed pre/post-request script engine (the `pm` API)
        codeSnippet.ts         curl / fetch / python snippet generators
        syntax-highlight.ts    Minimal JSON syntax highlighter
        utils.ts               Small shared helpers
```

---

## Technologies used

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | React 19 + Vite | Fast dev server, standard SPA tooling |
| Styling | Tailwind CSS v4 | Utility-first styling, dark mode via `dark:` variants |
| State/data | React Query + a small Context store | Query handles request lifecycle (loading/error/retry); Context + `localStorage` handles persistence |
| Animation | Framer Motion | Row add/remove transitions, hero visuals, loading spinner |
| Persistence | Browser `localStorage` | No database anywhere in this project |

---

## How requests are sent

All requests go **directly from your browser** using the browser's native `fetch` API. There is no backend server involved — the app is a pure frontend single-page application.

This means:
- **Public APIs** (e.g. `https://jsonplaceholder.typicode.com/users`) work out of the box.
- **Your own local APIs** (e.g. `http://localhost:3000`) work when the app is running on the same machine, as long as your local server has CORS enabled.
- **Cross-origin requests** to third-party servers that do not send CORS headers will be blocked by the browser — this is a browser security policy that cannot be bypassed from JavaScript. If you hit this, the error message in the response pane will explain what happened.

---

## Architecture decisions

- **No backend server.** All product state (collections, environments, history, the in-progress request) lives in the browser via `localStorage`. Requests are sent directly from the browser with `fetch()`.
- **`pm` scripting sandbox uses `new Function(...)`, not `eval`.** Scripts get an explicit `pm` and `console` object passed in as arguments — they can't reach outer closures, and any error inside a script is caught and surfaced as a script-level error rather than crashing the app.

---

