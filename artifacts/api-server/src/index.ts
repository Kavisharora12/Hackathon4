import app from "./app";
import { logger } from "./lib/logger";

// Replit assigns a unique port per service via this env var — never
// hardcode a port here, or the workflow proxy won't be able to reach it.
const rawPort = process.env["PORT"];
const DEFAULT_PORT = 3000;

let port = DEFAULT_PORT;

if (rawPort) {
  const parsed = Number(rawPort);
  if (!Number.isNaN(parsed) && parsed > 0) {
    port = parsed;
  } else {
    logger.warn({ rawPort }, `Invalid PORT value: "${rawPort}", falling back to default ${DEFAULT_PORT}`);
  }
} else {
  logger.warn(`PORT environment variable not set; falling back to default ${DEFAULT_PORT}`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});
