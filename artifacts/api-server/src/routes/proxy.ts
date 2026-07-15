import { Router, type IRouter } from "express";
import { z } from "zod";
import { forwardRequest, ProxyRequestError } from "../lib/httpProxy";

// Shape the frontend must send to POST /api/proxy. Validated with Zod so a
// malformed request is rejected with a 400 before it ever reaches httpProxy.
const SendProxyRequestBody = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "QUERY"]),
  url: z.string().min(1),
  headers: z.record(z.string(), z.string()).optional(),
  params: z.record(z.string(), z.string()).optional(),
  body: z.string().nullish(),
  authType: z.enum(["none", "bearer", "basic", "apiKey"]).optional(),
  authConfig: z
    .object({
      token: z.string().optional(),
      username: z.string().optional(),
      password: z.string().optional(),
      key: z.string().optional(),
      value: z.string().optional(),
      addTo: z.enum(["header", "query"]).optional(),
    })
    .optional(),
});

const SendProxyRequestResponse = z.object({
  status: z.number(),
  statusText: z.string(),
  headers: z.record(z.string(), z.string()),
  body: z.string(),
  timeMs: z.number(),
  sizeBytes: z.number(),
});

const router: IRouter = Router();

// The one route this whole backend exists for: take a request description
// from the frontend, forward it server-side (so the browser never hits a
// CORS wall), and hand back the raw response plus timing/size metadata.
router.post("/proxy", async (req, res): Promise<void> => {
  const parsed = SendProxyRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const result = await forwardRequest(parsed.data);
    res.status(200).json(SendProxyRequestResponse.parse(result));
  } catch (err) {
    // A ProxyRequestError means the *target* server/URL was the problem
    // (timeout, bad host, refused connection) — surfaced as a 502 with the
    // original message so the user can see what went wrong.
    if (err instanceof ProxyRequestError) {
      req.log.warn({ err }, "Proxy request failed");
      res.status(502).json({ error: err.message });
      return;
    }

    // Anything else is a bug in this server, not the target — log the full
    // error but don't leak internals to the client.
    req.log.error({ err }, "Unexpected error while proxying request");
    res.status(502).json({ error: "Unexpected error while proxying request" });
  }
});

export default router;
