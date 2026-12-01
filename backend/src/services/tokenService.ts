import jwt, { type SignOptions } from "jsonwebtoken";

export function generateToken(userId: string): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing from the environment configuration.");
  }

  const expiresIn =
    (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"];

  return jwt.sign({ sub: userId }, secret, { expiresIn });
}
