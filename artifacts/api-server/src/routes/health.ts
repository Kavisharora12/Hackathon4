import { Router, type IRouter } from "express";
import { z } from "zod";

const HealthCheckResponse = z.object({
  status: z.string(),
});

const router: IRouter = Router();

// Simple liveness check — used to confirm the server process is up and
// responding, independent of whether any proxied request succeeds.
router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

export default router;
