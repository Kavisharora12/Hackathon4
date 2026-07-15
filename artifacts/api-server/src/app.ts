import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

// Log every request/response (method, path, status) — strip the query
// string so logged URLs never leak tokens/keys passed as query params.
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// Wide-open CORS: this server only ever proxies outbound requests on behalf
// of the frontend, it doesn't hold any session/cookie state to protect.
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// All routes (currently just /proxy and /healthz) live under /api.
app.use("/api", router);

export default app;
