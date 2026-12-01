import pino from "pino";

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: {
    paths: ["req.headers.cookie", "req.headers.authorization"],
    censor: "[REDACTED]",
  },
});

export default logger;