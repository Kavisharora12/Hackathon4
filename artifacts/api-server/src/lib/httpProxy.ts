import http from "node:http";
import https from "node:https";
import { URL } from "node:url";

export interface ProxyRequestOptions {
  method: string;
  url: string;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  body?: string | null;
  authType?: "none" | "bearer" | "basic" | "apiKey";
  authConfig?: {
    token?: string;
    username?: string;
    password?: string;
    key?: string;
    value?: string;
    addTo?: "header" | "query";
  };
}

export interface ProxyResult {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  timeMs: number;
  sizeBytes: number;
}

export class ProxyRequestError extends Error {}

const REQUEST_TIMEOUT_MS = 20_000;
// Methods that must not carry a request body per the HTTP spec / Node's http client.
const BODYLESS_METHODS = new Set(["GET", "HEAD"]);

// Mutates `headers` (and `target`'s query string, for apiKey-in-query) to
// inject the credentials the user configured in the Auth tab, so the
// frontend never has to build the Authorization header itself.
function applyAuth(
  target: URL,
  headers: Record<string, string>,
  authType?: ProxyRequestOptions["authType"],
  authConfig?: ProxyRequestOptions["authConfig"],
): void {
  if (!authType || authType === "none") return;

  if (authType === "bearer" && authConfig?.token) {
    headers["Authorization"] = `Bearer ${authConfig.token}`;
    return;
  }

  if (authType === "basic" && (authConfig?.username || authConfig?.password)) {
    const encoded = Buffer.from(
      `${authConfig.username ?? ""}:${authConfig.password ?? ""}`,
    ).toString("base64");
    headers["Authorization"] = `Basic ${encoded}`;
    return;
  }

  if (authType === "apiKey" && authConfig?.key) {
    const value = authConfig.value ?? "";
    if (authConfig.addTo === "query") {
      target.searchParams.set(authConfig.key, value);
    } else {
      headers[authConfig.key] = value;
    }
  }
}

/**
 * Forwards a request to a target URL and returns the raw response with
 * timing/size metadata. Uses Node's raw http/https client (rather than
 * fetch) because it supports arbitrary methods, including the non-standard
 * "QUERY" method, which fetch/undici reject.
 */
export function forwardRequest(
  options: ProxyRequestOptions,
): Promise<ProxyResult> {
  return new Promise((resolve, reject) => {
    let target: URL;
    try {
      target = new URL(options.url);
    } catch {
      reject(new ProxyRequestError(`Invalid URL: "${options.url}"`));
      return;
    }

    if (target.protocol !== "http:" && target.protocol !== "https:") {
      reject(
        new ProxyRequestError(
          `Unsupported protocol "${target.protocol}" — only http and https are allowed`,
        ),
      );
      return;
    }

    for (const [key, value] of Object.entries(options.params ?? {})) {
      target.searchParams.set(key, value);
    }

    const headers: Record<string, string> = { ...(options.headers ?? {}) };
    applyAuth(target, headers, options.authType, options.authConfig);

    const method = options.method.toUpperCase();
    const canHaveBody = !BODYLESS_METHODS.has(method);
    const bodyPayload = canHaveBody && options.body != null ? options.body : null;
    if (bodyPayload != null) {
      headers["Content-Length"] = Buffer.byteLength(bodyPayload).toString();
    }

    const transport = target.protocol === "https:" ? https : http;
    const startedAt = Date.now();

    const req = transport.request(
      target,
      { method, headers, timeout: REQUEST_TIMEOUT_MS },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const buffer = Buffer.concat(chunks);
          const responseHeaders: Record<string, string> = {};
          for (const [key, value] of Object.entries(res.headers)) {
            if (value === undefined) continue;
            responseHeaders[key] = Array.isArray(value)
              ? value.join(", ")
              : value;
          }

          resolve({
            status: res.statusCode ?? 0,
            statusText: res.statusMessage ?? "",
            headers: responseHeaders,
            body: buffer.toString("utf-8"),
            timeMs: Date.now() - startedAt,
            sizeBytes: buffer.byteLength,
          });
        });
      },
    );

    req.on("timeout", () => {
      req.destroy(new ProxyRequestError(`Request timed out after ${REQUEST_TIMEOUT_MS}ms`));
    });

    req.on("error", (err) => {
      reject(new ProxyRequestError(err.message));
    });

    if (bodyPayload != null) {
      req.write(bodyPayload);
    }
    req.end();
  });
}
