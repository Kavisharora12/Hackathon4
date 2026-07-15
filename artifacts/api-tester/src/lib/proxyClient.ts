import { useMutation } from "@tanstack/react-query";

// Talks to the one backend endpoint this app needs: the Express proxy at
// /api/proxy. No generated client, no OpenAPI codegen — just a typed fetch
// wrapper, since a single endpoint doesn't warrant that machinery.

export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS"
  | "QUERY";

export type AuthType = "none" | "bearer" | "basic" | "apiKey";

export interface ProxyAuthConfig {
  token?: string;
  username?: string;
  password?: string;
  key?: string;
  value?: string;
  addTo?: "header" | "query";
}

export interface ProxyRequestInput {
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  body?: string | null;
  authType?: AuthType;
  authConfig?: ProxyAuthConfig;
}

export interface ProxyResult {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  timeMs: number;
  sizeBytes: number;
}

export class ProxyApiError extends Error {
  status: number;
  statusText: string;
  body: unknown;

  constructor(status: number, statusText: string, body: unknown) {
    super(`Proxy request failed (${status} ${statusText})`);
    this.status = status;
    this.statusText = statusText;
    this.body = body;
  }
}

async function sendProxyRequest(input: ProxyRequestInput): Promise<ProxyResult> {
  const res = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const message = json && typeof json === "object" && "error" in json ? (json as { error: string }).error : res.statusText;
    throw new ProxyApiError(res.status, res.statusText, { error: message });
  }

  return json as ProxyResult;
}

export function useSendProxyRequest() {
  return useMutation({
    mutationFn: sendProxyRequest,
  });
}

// --- Direct-from-browser sending, for local/private targets ---
//
// The proxy above runs on the server (in production, on Replit's servers),
// so it can never reach a target on the developer's own machine — a request
// to "http://localhost:3000" from that server hits the server's own
// loopback, not the machine viewing the page. Only the browser itself is
// guaranteed to share a network namespace with "localhost" for whoever is
// using the app, so for local/private targets we skip the backend and issue
// the request straight from the browser via fetch().
//
// This does NOT fully replicate Postman: Postman is a native desktop app,
// so it never goes through a browser's CORS sandbox. This app runs inside a
// browser tab, so cross-origin reads are still blocked by CORS unless the
// local server explicitly allows them (Access-Control-Allow-Origin, and for
// some browsers Access-Control-Allow-Private-Network on the preflight).
// That's a browser security policy, not something we can bypass from JS —
// if the local server is one you control, enabling CORS on it is the fix.

const PRIVATE_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /^127\.\d+\.\d+\.\d+$/,
  /^\[?::1\]?$/,
  /^10\.\d+\.\d+\.\d+$/,
  /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /\.local$/i,
];

export function isLocalTarget(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
  } catch {
    return false;
  }
}

export class DirectRequestError extends Error {
  status = 0;
  statusText = "Network Error";
  body: { error: string };

  constructor(message: string) {
    super(message);
    this.body = { error: message };
  }
}

const BODYLESS_METHODS = new Set(["GET", "HEAD"]);

async function sendDirectRequest(input: ProxyRequestInput): Promise<ProxyResult> {
  const started = performance.now();
  const method = input.method.toUpperCase();

  let response: Response;
  try {
    response = await fetch(input.url, {
      method,
      headers: input.headers,
      body: !BODYLESS_METHODS.has(method) && input.body != null ? input.body : undefined,
      mode: "cors",
    });
  } catch {
    throw new DirectRequestError(
      "Your browser couldn't complete this request. " +
        "This is usually a CORS issue — the target server needs to send an Access-Control-Allow-Origin header that allows your origin. " +
        "If the server is one you control, enabling CORS on it is the fix. " +
        "If the URL, host, or port is wrong, or the server isn't running, that will also show up as this error.",
    );
  }

  const buffer = await response.arrayBuffer();
  const headers: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    headers[key] = value;
  });

  return {
    status: response.status,
    statusText: response.statusText,
    headers,
    body: new TextDecoder("utf-8").decode(buffer),
    timeMs: Math.round(performance.now() - started),
    sizeBytes: buffer.byteLength,
  };
}

export function useSendDirectRequest() {
  return useMutation({
    mutationFn: sendDirectRequest,
  });
}
