import express from "express";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import authRoutes from "../src/routes/authRoutes";
import noteRoutes from "../src/routes/noteRoutes";
import errorHandler from "../src/middleware/errorHandler";

export const TEST_JWT_SECRET = "mocha-test-secret";
process.env.JWT_SECRET = TEST_JWT_SECRET;

export function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes);
  app.use("/api/notes", noteRoutes);
  app.use(errorHandler);
  return app;
}

export function tokenFor(userId: string): string {
  return jwt.sign({ sub: userId }, TEST_JWT_SECRET, { expiresIn: "1h" });
}

export function objectId(): string {
  return new Types.ObjectId().toString();
}
