import type { ErrorRequestHandler } from "express";

const isMalformedJsonError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "type" in error &&
  error.type === "entity.parse.failed";

const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (isMalformedJsonError(error)) {
    res.status(400).json({ message: "Invalid JSON request body." });
    return;
  }

  next(error);
};

export default errorHandler;
