import jwt, { type SignOptions } from "jsonwebtoken";
import { getJwtSecret } from "../config/jwt";

export function generateToken(userId: string): string {
  const expiresIn =
    (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"];

  return jwt.sign({ sub: userId }, getJwtSecret(), { expiresIn });
}
