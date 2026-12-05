import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/jwt";
import logger from "../config/logger";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let secret: string;

  try {
    secret = getJwtSecret();
  } catch (error: unknown) {
    logger.error({ err: error }, "JWT configuration error");
    res.status(500).json({ message: "Authentication is not configured." });
    return;
  }

  const authorization = req.get("authorization")?.trim();
  const bearerMatch = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!bearerMatch) {
    res.status(401).json({ message: "A Bearer token is required." });
    return;
  }

  let userId: string;

  try {
    const payload = jwt.verify(bearerMatch[1], secret, { complete: false });

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      payload.sub.trim() === ""
    ) {
      res.status(401).json({ message: "Invalid or expired token." });
      return;
    }

    userId = payload.sub;
  } catch {
    res.status(401).json({ message: "Invalid or expired token." });
    return;
  }

  req.userId = userId;
  next();
};

export default authenticateToken;
